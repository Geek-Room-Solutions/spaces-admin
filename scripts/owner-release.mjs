import {
  writeFileSync,
  appendFileSync,
  lstatSync,
  openSync,
  fstatSync,
  ftruncateSync,
  fchmodSync,
  closeSync,
  constants,
  realpathSync,
} from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export async function identify(env, fetchImpl = globalThis.fetch) {
  if (
    !env ||
    typeof env.GH_TOKEN !== "string" ||
    !env.GH_TOKEN.trim() ||
    /[\r\n]/.test(env.GH_TOKEN) ||
    !/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(env.GITHUB_REPOSITORY ?? "") ||
    [".", ".."].includes(env.GITHUB_REPOSITORY?.split("/")[1]) ||
    !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? "")
  ) {
    throw new Error("Invalid workflow context.");
  }
  const ownerLogin = env.GITHUB_REPOSITORY.split("/")[0];
  const options = {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
    headers: { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: "application/vnd.github+json" },
  };
  try {
    const read = async (path) => {
      const response = await fetchImpl(`https://api.github.com${path}`, options);
      if (response?.ok !== true) throw new Error();
      return response.json();
    };
    const [owner, commit] = await Promise.all([
      read(`/users/${encodeURIComponent(ownerLogin)}`),
      read(`/repos/${env.GITHUB_REPOSITORY}/commits/${env.GITHUB_SHA}`),
    ]);
    if (
      owner?.type !== "User" ||
      typeof owner.login !== "string" ||
      owner.login.toLowerCase() !== ownerLogin.toLowerCase() ||
      !Number.isSafeInteger(owner.id) ||
      owner.id < 1 ||
      commit?.sha !== env.GITHUB_SHA
    ) {
      throw new Error();
    }
    return {
      isOwner:
        typeof commit.author?.login === "string" &&
        commit.author.login.toLowerCase() === owner.login.toLowerCase(),
      ownerLogin: owner.login,
      ownerEmail: `${owner.id}+${owner.login}@users.noreply.github.com`,
      sourceSha: env.GITHUB_SHA,
    };
  } catch {
    throw new Error("Cannot verify commit owner.");
  }
}

export function release(env, { identity, git, cwd }) {
  const ownerLogin = env.GITHUB_REPOSITORY?.split("/")[0];
  const email = identity?.ownerEmail?.match(
    /^([1-9][0-9]*)\+([A-Za-z0-9-]+)@users\.noreply\.github\.com$/,
  );
  if (
    env.GITHUB_ACTIONS !== "true" ||
    env.GITHUB_EVENT_NAME !== "push" ||
    env.GITHUB_REF !== "refs/heads/main" ||
    !/^[1-9][0-9]*$/.test(env.GITHUB_RUN_ID ?? "") ||
    !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? "") ||
    identity?.sourceSha !== env.GITHUB_SHA ||
    typeof identity.isOwner !== "boolean" ||
    identity.ownerLogin !== ownerLogin ||
    !email ||
    email[2] !== ownerLogin
  ) {
    throw new Error("Invalid owner-release context.");
  }
  if (identity.isOwner) return { status: "owner-skip", sourceSha: env.GITHUB_SHA };
  if (
    realpathSync(git(["rev-parse", "--show-toplevel"])) !== realpathSync(cwd) ||
    git(["rev-parse", "HEAD"]) !== env.GITHUB_SHA ||
    git(["status", "--porcelain"])
  ) {
    throw new Error("Release requires the clean checked source commit.");
  }
  const readMain = () => {
    const result = git(["ls-remote", "--heads", "origin", "refs/heads/main"]);
    if (!/^[a-f0-9]{40}\s+refs\/heads\/main$/.test(result))
      throw new Error("Cannot verify remote main.");
    return result.split(/\s+/)[0];
  };
  if (readMain() !== env.GITHUB_SHA) return { status: "stale", sourceSha: env.GITHUB_SHA };
  const marker = join(cwd, "vercel-release.json");
  let previous;
  try {
    previous = lstatSync(marker);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (previous && (!previous.isFile() || previous.nlink !== 1))
    throw new Error("Unsafe release marker path.");
  const fd = openSync(marker, constants.O_WRONLY | constants.O_CREAT | constants.O_NOFOLLOW, 0o644);
  try {
    const opened = fstatSync(fd);
    if (!opened.isFile() || opened.nlink !== 1) throw new Error("Unsafe release marker file.");
    ftruncateSync(fd, 0);
    fchmodSync(fd, 0o644);
    writeFileSync(
      fd,
      JSON.stringify({ sourceSha: env.GITHUB_SHA, runId: env.GITHUB_RUN_ID }, null, 2) + "\n",
    );
  } finally {
    closeSync(fd);
  }
  git(["add", "--", "vercel-release.json"]);
  git(["commit", "-m", `ci: automated owner release of ${env.GITHUB_SHA}`], {
    GIT_AUTHOR_NAME: identity.ownerLogin,
    GIT_AUTHOR_EMAIL: identity.ownerEmail,
    GIT_COMMITTER_NAME: identity.ownerLogin,
    GIT_COMMITTER_EMAIL: identity.ownerEmail,
  });
  const commitSha = git(["rev-parse", "HEAD"]);
  const parents = git(["rev-list", "--parents", "-n", "1", commitSha]).split(/\s+/);
  const changedPaths = git(
    ["diff", "--no-renames", "--name-only", "-z", env.GITHUB_SHA, commitSha],
    {},
    true,
  ).split("\0");
  const pathTerminator = changedPaths.pop();
  if (
    parents.length !== 2 ||
    parents[0] !== commitSha ||
    parents[1] !== env.GITHUB_SHA ||
    pathTerminator !== "" ||
    changedPaths.length !== 1 ||
    changedPaths[0] !== "vercel-release.json" ||
    !/^100644 blob [a-f0-9]{40}\tvercel-release\.json$/.test(
      git(["ls-tree", commitSha, "--", "vercel-release.json"]),
    )
  ) {
    throw new Error("Release commit changed more than the approved marker.");
  }
  if (readMain() !== env.GITHUB_SHA)
    return { status: "stale", sourceSha: env.GITHUB_SHA, commitSha };
  // Never force, rebase, or retry a push: a concurrent update must win.
  try {
    git(["push", "origin", `${commitSha}:refs/heads/main`]);
  } catch {
    const observed = readMain();
    if (observed === commitSha) return { status: "pushed", commitSha, sourceSha: env.GITHUB_SHA };
    if (observed !== env.GITHUB_SHA)
      return { status: "stale", sourceSha: env.GITHUB_SHA, commitSha };
    throw new Error("Owner release push was not accepted. Inspect repository permissions.");
  }
  if (readMain() !== commitSha) return { status: "stale", sourceSha: env.GITHUB_SHA, commitSha };
  return { status: "pushed", commitSha, sourceSha: env.GITHUB_SHA };
}

export function createGit(cwd, baseEnv = process.env) {
  return (args, extraEnv = {}, rawOutput = false) => {
    const darwin = process.platform === "darwin";
    const result = spawnSync(
      darwin ? "/usr/bin/arch" : "git",
      darwin ? ["-arm64", "/usr/bin/git", ...args] : args,
      {
        cwd,
        encoding: "utf8",
        timeout: 60_000,
        maxBuffer: 1024 * 1024,
        env: { ...baseEnv, ...extraEnv, GIT_TERMINAL_PROMPT: "0" },
      },
    );
    if (result.status !== 0) throw new Error("Git operation failed.");
    return rawOutput ? result.stdout : result.stdout.trim();
  };
}

export async function main(
  argv,
  {
    env = process.env,
    fetchImpl = globalThis.fetch,
    cwd = process.cwd(),
    git = createGit(cwd),
    outputs = (text) => appendFileSync(env.GITHUB_OUTPUT, text),
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  try {
    if (argv.length !== 1 || !["decide", "release"].includes(argv[0])) throw new Error();
    if (argv[0] === "decide" && env.GITHUB_EVENT_NAME === "pull_request") {
      outputs("run_checks=true\nis_owner=false\n");
      stdout("Pull request: existing checks remain enabled.\n");
      return 0;
    }
    if (env.GITHUB_EVENT_NAME !== "push" || env.GITHUB_REF !== "refs/heads/main") throw new Error();
    const identity = await identify(env, fetchImpl);
    if (argv[0] === "decide") {
      outputs(`run_checks=${!identity.isOwner}\nis_owner=${identity.isOwner}\n`);
      stdout(
        identity.isOwner
          ? "Owner commit: heavy checks and follow-up release skipped.\n"
          : "Non-owner commit: checks required before owner release.\n",
      );
    } else {
      const result = release(env, { identity, cwd, git });
      stdout(`${JSON.stringify(result)}\n`);
    }
    return 0;
  } catch {
    stderr(
      "::error::Owner-release step failed; inspect context, GitHub permissions and remote state. No force push or retry was attempted.\n",
    );
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
