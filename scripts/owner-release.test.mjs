import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const helperUrl = new URL("./owner-release.mjs", import.meta.url);
const sha = "a".repeat(40);
const env = {
  GH_TOKEN: "synthetic-github-token",
  GITHUB_REPOSITORY: "maintainer/project",
  GITHUB_SHA: sha,
  GITHUB_ACTOR: "maintainer",
};

// Synthetic API fixtures only; no real credentials or requests.
function apiFixture(author = "contributor", owner = {}, commit = {}) {
  const calls = [];
  return {
    calls,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        json: async () =>
          new URL(url).pathname.startsWith("/users/")
            ? { login: "maintainer", id: 4242, type: "User", ...owner }
            : { sha, author: { login: author }, ...commit },
      };
    },
  };
}

async function helper() {
  assert.ok(existsSync(helperUrl), "owner-release helper is missing");
  return import(helperUrl.href);
}

function repository(t) {
  const directory = mkdtempSync(join(tmpdir(), "owner-release-git-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const cwd = join(directory, "checkout");
  const bare = join(directory, "remote.git");
  mkdirSync(cwd);
  const git = (args, extraEnv = {}, rawOutput = false) => {
    const darwin = process.platform === "darwin";
    const result = spawnSync(
      darwin ? "/usr/bin/arch" : "git",
      darwin ? ["-arm64", "/usr/bin/git", ...args] : args,
      {
        cwd,
        encoding: "utf8",
        env: {
          PATH: process.env.PATH,
          HOME: directory,
          TMPDIR: tmpdir(),
          GIT_CONFIG_NOSYSTEM: "1",
          GIT_CONFIG_GLOBAL: "/dev/null",
          GIT_TERMINAL_PROMPT: "0",
          GIT_AUTHOR_NAME: "Synthetic Contributor",
          GIT_AUTHOR_EMAIL: "contributor@example.invalid",
          GIT_COMMITTER_NAME: "Synthetic Contributor",
          GIT_COMMITTER_EMAIL: "contributor@example.invalid",
          ...extraEnv,
        },
      },
    );
    assert.equal(result.status, 0, result.stderr);
    return rawOutput ? result.stdout : result.stdout.trim();
  };
  git(["init", "--bare", "--initial-branch=main", bare]);
  git(["init", "--initial-branch=main"]);
  writeFileSync(join(cwd, "app.txt"), "synthetic application\n");
  git(["add", "app.txt"]);
  git(["commit", "-m", "Synthetic contributor change"]);
  git(["remote", "add", "origin", bare]);
  git(["push", "origin", "main"]);
  const sourceSha = git(["rev-parse", "HEAD"]);
  return {
    cwd,
    bare,
    git,
    env: {
      ...env,
      GITHUB_SHA: sourceSha,
      GITHUB_ACTIONS: "true",
      GITHUB_EVENT_NAME: "push",
      GITHUB_REF: "refs/heads/main",
      GITHUB_RUN_ID: "123456",
      GITHUB_RUN_ATTEMPT: "1",
    },
    identity: {
      sourceSha,
      isOwner: false,
      ownerLogin: "maintainer",
      ownerEmail: "4242+maintainer@users.noreply.github.com",
    },
  };
}

test("identifies a contributor by commit author, not an owner who pushed it", async () => {
  const { identify } = await helper();
  const fake = apiFixture();
  const identity = await identify(env, fake.fetchImpl);
  assert.equal(identity.isOwner, false);
  assert.equal(identity.ownerLogin, "maintainer");
  assert.equal(identity.ownerEmail, "4242+maintainer@users.noreply.github.com");
  assert.equal(identity.sourceSha, sha);
});

test("an owner-attributed bot push is recognized as owner and must skip heavy jobs", async () => {
  const { identify } = await helper();
  const identity = await identify(
    { ...env, GITHUB_ACTOR: "github-actions[bot]" },
    apiFixture("maintainer").fetchImpl,
  );
  assert.equal(identity.isOwner, true);
});

test("owner resolution fails closed on missing credentials or malformed identities", async () => {
  const { identify } = await helper();
  for (const overrides of [
    { GH_TOKEN: "" },
    { GITHUB_SHA: "bad" },
    { GITHUB_REPOSITORY: "maintainer/../project" },
  ]) {
    const fake = apiFixture();
    await assert.rejects(identify({ ...env, ...overrides }, fake.fetchImpl));
    assert.equal(fake.calls.length, 0);
  }
  for (const owner of [{ login: "another" }, { id: 0 }, { type: "Organization" }]) {
    await assert.rejects(identify(env, apiFixture("contributor", owner).fetchImpl));
  }
  await assert.rejects(
    identify(env, apiFixture("contributor", {}, { sha: "b".repeat(40) }).fetchImpl),
  );
});

test("API requests share a deadline, refuse redirects and never expose failure payloads", async () => {
  const { identify } = await helper();
  const fake = apiFixture();
  await identify(env, fake.fetchImpl);
  assert.ok(fake.calls[0].options.signal instanceof AbortSignal);
  assert.equal(fake.calls[0].options.signal, fake.calls[1].options.signal);
  for (const call of fake.calls) {
    assert.equal(new URL(call.url).origin, "https://api.github.com");
    assert.equal(call.options.redirect, "error");
    assert.equal(call.options.method, "GET");
  }
  let bodyRead = false;
  await assert.rejects(
    identify(env, async () => ({
      ok: false,
      json: async () => {
        bodyRead = true;
        throw new Error(env.GH_TOKEN);
      },
    })),
    /^Error: Cannot verify commit owner\.$/,
  );
  assert.equal(bodyRead, false);
  await assert.rejects(
    identify(env, async () => {
      throw new Error(env.GH_TOKEN);
    }),
    /^Error: Cannot verify commit owner\.$/,
  );
});

test("creates and pushes exactly one owner-attributed marker commit to a real local bare remote", async (t) => {
  const { release } = await helper();
  assert.equal(typeof release, "function", "release implementation is missing");
  const fixture = repository(t);
  const result = await release(fixture.env, fixture);
  assert.equal(result.status, "pushed");
  assert.equal(fixture.git(["rev-parse", "HEAD^"]), fixture.identity.sourceSha);
  assert.equal(
    fixture.git(["diff", "--name-only", fixture.identity.sourceSha, "HEAD"]),
    "vercel-release.json",
  );
  assert.equal(fixture.git(["show", "-s", "--format=%ae"]), fixture.identity.ownerEmail);
  assert.equal(fixture.git(["show", "-s", "--format=%ce"]), fixture.identity.ownerEmail);
  assert.equal(
    fixture.git(["ls-remote", "origin", "refs/heads/main"]).split(/\s+/)[0],
    result.commitSha,
  );
  assert.equal(
    JSON.parse(readFileSync(join(fixture.cwd, "vercel-release.json"))).sourceSha,
    fixture.identity.sourceSha,
  );
});

test("owner commits never create another follow-up commit", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  fixture.identity.isOwner = true;
  assert.equal(release(fixture.env, fixture).status, "owner-skip");
  assert.equal(fixture.git(["rev-parse", "HEAD"]), fixture.identity.sourceSha);
  assert.equal(existsSync(join(fixture.cwd, "vercel-release.json")), false);
});

for (const [name, overrides] of [
  ["outside Actions", { GITHUB_ACTIONS: "false" }],
  ["pull request", { GITHUB_EVENT_NAME: "pull_request" }],
  ["wrong branch", { GITHUB_REF: "refs/heads/feature" }],
  ["missing run identity", { GITHUB_RUN_ID: "" }],
]) {
  test(`release refuses ${name} without publishing`, async (t) => {
    const { release } = await helper();
    const fixture = repository(t);
    assert.throws(() => release({ ...fixture.env, ...overrides }, fixture));
    assert.equal(existsSync(join(fixture.cwd, "vercel-release.json")), false);
    assert.equal(
      fixture.git(["ls-remote", "origin", "refs/heads/main"]).split(/\s+/)[0],
      fixture.identity.sourceSha,
    );
  });
}

test("release refuses a dirty checkout", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  writeFileSync(join(fixture.cwd, "app.txt"), "local untested modification\n");
  assert.throws(() => release(fixture.env, fixture));
  assert.equal(existsSync(join(fixture.cwd, "vercel-release.json")), false);
});

test("release refuses a checkout different from the SHA that passed checks", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  fixture.env.GITHUB_SHA = "b".repeat(40);
  fixture.identity.sourceSha = fixture.env.GITHUB_SHA;
  assert.throws(() => release(fixture.env, fixture));
  assert.equal(existsSync(join(fixture.cwd, "vercel-release.json")), false);
});

test("PR decisions keep checks enabled for owner and contributor PRs without any API lookup", async () => {
  const { main } = await helper();
  assert.equal(typeof main, "function", "CLI entry point is missing");
  for (const actor of ["maintainer", "contributor"]) {
    let outputs = "";
    const code = await main(["decide"], {
      env: { ...env, GH_TOKEN: "", GITHUB_EVENT_NAME: "pull_request", GITHUB_ACTOR: actor },
      fetchImpl: async () => {
        throw new Error("PR must not need API lookup");
      },
      outputs: (text) => {
        outputs += text;
      },
      stdout: () => {},
      stderr: () => {},
    });
    assert.equal(code, 0);
    assert.match(outputs, /run_checks=true/);
    assert.match(outputs, /is_owner=false/);
  }
});

test("main decision skips owner commits but enables contributor checks", async () => {
  const { main } = await helper();
  assert.equal(typeof main, "function");
  for (const [author, runChecks] of [
    ["maintainer", false],
    ["contributor", true],
  ]) {
    let outputs = "";
    const code = await main(["decide"], {
      env: { ...env, GITHUB_EVENT_NAME: "push", GITHUB_REF: "refs/heads/main" },
      fetchImpl: apiFixture(author).fetchImpl,
      outputs: (text) => {
        outputs += text;
      },
      stdout: () => {},
      stderr: () => {},
    });
    assert.equal(code, 0);
    assert.ok(outputs.includes(`run_checks=${runChecks}`));
    assert.ok(outputs.includes(`is_owner=${!runChecks}`));
  }
});

test("CLI fails closed without emitting job decisions or raw errors", async () => {
  const { main } = await helper();
  assert.equal(typeof main, "function");
  for (const args of [[], ["invalid"], ["decide", "extra"]]) {
    let wrote = false;
    assert.equal(
      await main(args, {
        env,
        outputs: () => {
          wrote = true;
        },
        stdout: () => {},
        stderr: () => {},
      }),
      1,
    );
    assert.equal(wrote, false);
  }
  let error = "";
  let wrote = false;
  assert.equal(
    await main(["decide"], {
      env: { ...env, GITHUB_EVENT_NAME: "push", GITHUB_REF: "refs/heads/main" },
      fetchImpl: async () => {
        throw new Error(env.GH_TOKEN);
      },
      outputs: () => {
        wrote = true;
      },
      stdout: () => {},
      stderr: (text) => {
        error += text;
      },
    }),
    1,
  );
  assert.equal(wrote, false);
  assert.ok(!error.includes(env.GH_TOKEN));
});

test("the real Git runner can read a fixture repository without shell interpolation", async (t) => {
  const { createGit } = await helper();
  assert.equal(typeof createGit, "function");
  const fixture = repository(t);
  const git = createGit(fixture.cwd, {
    PATH: process.env.PATH,
    HOME: fixture.cwd,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null",
  });
  assert.equal(git(["rev-parse", "HEAD"]), fixture.identity.sourceSha);
});

test("actual CLI entry rejects missing context instead of silently succeeding", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(helperUrl), "release"], {
    env: {},
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /Owner-release step failed/);
});

test("the real Git runner preserves raw path bytes without changing normalized SHA reads", async (t) => {
  const { createGit } = await helper();
  const fixture = repository(t);
  writeFileSync(join(fixture.cwd, " "), "synthetic whitespace path\n");
  fixture.git(["add", "--", " "]);
  const git = createGit(fixture.cwd, {
    PATH: process.env.PATH,
    HOME: fixture.cwd,
    TMPDIR: tmpdir(),
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null",
  });
  assert.equal(git(["rev-parse", "HEAD"]), fixture.identity.sourceSha);
  assert.equal(git(["ls-files", "-z"], {}, true), " \0app.txt\0");
  assert.equal(git(["rev-parse", "HEAD"], {}, true), `${fixture.identity.sourceSha}\n`);
});

test("CLI release integrates canonical identity lookup with the real local Git remote", async (t) => {
  const { main } = await helper();
  const fixture = repository(t);
  let output = "";
  const result = await main(["release"], {
    env: fixture.env,
    cwd: fixture.cwd,
    git: fixture.git,
    fetchImpl: apiFixture("contributor", {}, { sha: fixture.env.GITHUB_SHA }).fetchImpl,
    stdout: (text) => {
      output += text;
    },
    stderr: () => {},
  });
  assert.equal(result, 0);
  const identity = JSON.parse(output);
  assert.equal(identity.status, "pushed");
  assert.equal(
    fixture.git(["ls-remote", "origin", "refs/heads/main"]).split(/\s+/)[0],
    identity.commitSha,
  );
});

function adoptSource(fixture) {
  fixture.git(["add", "--all"]);
  fixture.git(["commit", "-m", "Synthetic marker fixture"]);
  fixture.git(["push", "origin", "main"]);
  fixture.env.GITHUB_SHA = fixture.identity.sourceSha = fixture.git(["rev-parse", "HEAD"]);
}

test("a directory marker is rejected before writing", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  mkdirSync(join(fixture.cwd, "vercel-release.json"));
  writeFileSync(join(fixture.cwd, "vercel-release.json", "child"), "untouched\n");
  adoptSource(fixture);
  assert.throws(() => release(fixture.env, fixture));
  assert.equal(
    readFileSync(join(fixture.cwd, "vercel-release.json", "child"), "utf8"),
    "untouched\n",
  );
});

test("a marker symlink outside the checkout is never followed", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  const outside = join(fixture.cwd, "..", "outside.txt");
  writeFileSync(outside, "outside remains unchanged\n");
  symlinkSync(outside, join(fixture.cwd, "vercel-release.json"));
  adoptSource(fixture);
  assert.throws(() => release(fixture.env, fixture));
  assert.equal(readFileSync(outside, "utf8"), "outside remains unchanged\n");
});

test("an existing regular marker is replaced with one new release commit", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  writeFileSync(join(fixture.cwd, "vercel-release.json"), "{}\n");
  adoptSource(fixture);
  assert.equal(release(fixture.env, fixture).status, "pushed");
  assert.match(fixture.git(["ls-tree", "HEAD", "--", "vercel-release.json"]), /^100644 blob /);
});

test("unexpected files added by a commit hook cannot be published", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  const actualGit = fixture.git;
  fixture.git = (args, extraEnv, rawOutput) => {
    if (args[0] === "commit") {
      writeFileSync(join(fixture.cwd, "unexpected.txt"), "not checked by CI\n");
      actualGit(["add", "unexpected.txt"]);
    }
    return actualGit(args, extraEnv, rawOutput);
  };
  assert.throws(() => release(fixture.env, fixture));
  assert.equal(
    actualGit(["ls-remote", "origin", "refs/heads/main"]).split(/\s+/)[0],
    fixture.identity.sourceSha,
  );
});

for (const [name, path] of [
  ["space-only", " "],
  ["tab-only", "\t"],
  ["newline-only", "\n"],
  ["embedded-tab", "before\tafter"],
  ["embedded-newline", "before\nafter"],
]) {
  test(`commit-time ${name} path cannot be published`, async (t) => {
    const { release } = await helper();
    const fixture = repository(t);
    const actualGit = fixture.git;
    let pushCount = 0;
    fixture.git = (args, extraEnv, rawOutput) => {
      if (args[0] === "commit") {
        writeFileSync(join(fixture.cwd, path), "not checked by CI\n");
        actualGit(["add", "--", path]);
      }
      if (args[0] === "push") pushCount++;
      return actualGit(args, extraEnv, rawOutput);
    };
    let failure;
    try {
      release(fixture.env, fixture);
    } catch (error) {
      failure = error;
    }
    assert.deepEqual(
      actualGit(
        ["diff", "--no-renames", "--name-only", "-z", fixture.identity.sourceSha, "HEAD"],
        {},
        true,
      ).split("\0"),
      [path, "vercel-release.json", ""],
      "the commit hook model must really track both paths",
    );
    assert.equal(
      actualGit(["ls-remote", "origin", "refs/heads/main"]).split(/\s+/)[0],
      fixture.identity.sourceSha,
      "the extra path must not reach the local bare remote",
    );
    assert.equal(pushCount, 0, "the invalid commit must be rejected before any push attempt");
    assert.match(failure?.message ?? "", /Release commit changed more than the approved marker/);
  });
}

test("a racing push is rejected without force or rebasing", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  const actualGit = fixture.git;
  let newer;
  let pushCount = 0;
  const git = (args, extraEnv, rawOutput) => {
    if (args[0] === "push") {
      pushCount++;
      assert.ok(!args.some((value) => value.startsWith("--force") || value.startsWith("+")));
      newer = advanceRemote(fixture);
    }
    return actualGit(args, extraEnv, rawOutput);
  };
  assert.equal(release(fixture.env, { ...fixture, git }).status, "stale");
  assert.equal(pushCount, 1);
  assert.equal(actualGit(["ls-remote", "origin", "refs/heads/main"]).split(/\s+/)[0], newer);
});

test("a successful remote push is verified even if its acknowledgement was lost", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  const actualGit = fixture.git;
  let remoteReads = 0;
  const git = (args, extraEnv, rawOutput) => {
    if (args[0] === "ls-remote") remoteReads++;
    const output = actualGit(args, extraEnv, rawOutput);
    if (args[0] === "push") throw new Error("Synthetic lost network acknowledgement");
    return output;
  };
  const result = release(fixture.env, { ...fixture, git });
  assert.equal(result.status, "pushed");
  assert.ok(remoteReads >= 2, "must read actual remote state after write");
  assert.equal(
    actualGit(["ls-remote", "origin", "refs/heads/main"]).split(/\s+/)[0],
    result.commitSha,
  );
});

function advanceRemote(fixture) {
  const tree = fixture.git(["rev-parse", `${fixture.identity.sourceSha}^{tree}`]);
  const newer = fixture.git([
    "commit-tree",
    tree,
    "-p",
    fixture.identity.sourceSha,
    "-m",
    "Synthetic newer contributor commit",
  ]);
  fixture.git(["push", "origin", `${newer}:refs/heads/main`]);
  return newer;
}

test("a newer main commit is left untouched and never rebased into the release", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  const newer = advanceRemote(fixture);
  assert.equal(release(fixture.env, fixture).status, "stale");
  assert.equal(existsSync(join(fixture.cwd, "vercel-release.json")), false);
  assert.equal(fixture.git(["ls-remote", "origin", "refs/heads/main"]).split(/\s+/)[0], newer);
});

test("a tracked marker symlink cannot overwrite another file", async (t) => {
  const { release } = await helper();
  const fixture = repository(t);
  symlinkSync("app.txt", join(fixture.cwd, "vercel-release.json"));
  fixture.git(["add", "vercel-release.json"]);
  fixture.git(["commit", "-m", "Synthetic unsafe marker path"]);
  fixture.git(["push", "origin", "main"]);
  fixture.env.GITHUB_SHA = fixture.identity.sourceSha = fixture.git(["rev-parse", "HEAD"]);
  assert.throws(() => release(fixture.env, fixture));
  assert.equal(readFileSync(join(fixture.cwd, "app.txt"), "utf8"), "synthetic application\n");
});
