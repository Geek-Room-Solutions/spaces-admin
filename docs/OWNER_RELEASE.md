# Owner-attributed follow-up release

This is the requested Git-based approach, like the GitHub Green bot. It does **not** call
Vercel's API, need a Vercel token/team/project ID, or disable native Vercel Git deployment.
Application code and production environment values are unchanged.

## Flow

- A **non-owner main commit** runs the existing install/audit/lint/typecheck/format/tests/build.
- Only after all checks succeed, a separate job creates **one** owner-attributed child commit,
  changing only root `vercel-release.json`. Its parent is the exact commit that passed checks.
- The GitHub author/committer metadata uses the personal repository owner's public, canonical
  GitHub noreply identity. The message explicitly identifies automated owner release.
- Native Vercel Git integration then decides whether to deploy that marker commit.
- An **owner main commit** runs only the small readonly decision job; heavy checks and the
  follow-up job skip. The decision uses GitHub's canonical **commit author**, not push actor.
- **All PRs retain existing checks**, including owner PRs. PR decisions do not need an API lookup.

GitHub normally suppresses new push-triggered Actions workflows for pushes authenticated by the
builtin `GITHUB_TOKEN`. The explicit owner-author guard is additional recursion protection.
This Actions rule does NOT prove that Vercel will receive/accept the push; verify that live.
Do not add `[skip ci]` / `[ci skip]` to the marker message, because deployment providers may also
honor those markers.

## Exactly what is delegated

The owner authorizes this repository automation to create an owner-attributed release commit.
This preserves contributors' original commits. It does not authenticate a human owner, grant
an administrator bypass, or prove an entitlement to bypass Vercel plan restrictions. Author
metadata can be chosen by Git users; this is cooperative release automation, not a hostile-user
security boundary. Repository write/workflow-edit access remains a trust boundary.

Normal owner pushes keep their existing native Vercel behavior and bypass this heavy pipeline,
as requested. This is **not** a universal rule that every production deployment waits for CI.
No owner password, personal access token, signing key or Vercel credential is added or retrieved.

## Safety controls

- Readonly decision/check jobs; only the main follow-up job requests `contents: write`.
- Exact triggering SHA checkout and a clean-tree/root check before writing.
- Main must still equal the checked source. Newer commits cause a skip, never an untested rebase.
- One safe regular JSON marker only: symlinks/directories are rejected before writing, no-follow
  file open is used, and the final Git entry must be a normal non-executable file.
- Child commit must have exactly one parent equal to the checked SHA and exactly one changed path.
- Normal non-force push only; no pull, rebase, force push or automatic push retry.
- A racing update wins. The final remote SHA is read back, including after a lost acknowledgement.
- An ambiguous/unaccepted push fails or reports stale; inspect the actual remote before retrying.
- Check jobs may cancel older checks; the owner-commit job is serialized and not canceled by them.
- The write job does not install app dependencies or run app builds with its write credential.

The source helper uses public owner User ID/login to derive the supported GitHub noreply address.
Organization-owned repositories are rejected rather than inventing a personal identity. GitHub
branch protection/signature rules and effective Actions permissions may still reject a bot push.
If rejected, report the exact rule; do not loosen protections, switch credentials, or silently
add a PAT. Checkout's temporary builtin token is handled by the action and removed in its cleanup.

## Controlled live test — requires exact-action approval

1. Review the exact source commit and obtain approval for its push to the chosen app's `main`.
   Disclose both effects: GitHub CI may automatically push one owner-attributed marker, and native
   Vercel may create a production deployment. Do not treat an approval for the old API design as
   approval for this new version.
2. For the first test, use a non-owner-authored source commit with no application changes.
3. Observe the decision job and full checks for that source SHA. A failed/canceled check must
   produce no follow-up commit.
4. Verify exactly one marker child, its parent, changed-path whitelist, canonical GitHub author
   account and remote main SHA. Confirm no recursive commits/workflow loop.
5. Find Vercel's native deployment for that exact marker SHA and intended project/production
   target. Confirm Ready and check the public application; Git push success is not deployment proof.
6. If Vercel ignores or blocks the commit, report that actual result. Do not substitute a Vercel
   API deployment, extra trigger commit, account change or paid upgrade.
7. A frontend success proves frontend only; verify admin separately before claiming both work.

Native Vercel generally keeps the prior deployment when a new build fails. A successfully
published release with a runtime bug is different: do not assume automatic runtime rollback.
Any rollback or further deployment test needs its own reviewed action/approval.

## Local verification

```sh
node --test scripts/owner-release.test.mjs
```

Tests use explicitly synthetic API responses and real isolated local bare Git repositories.
They do not contact Vercel/GitHub or prove live account permissions. Validate the workflow with
Actionlint and inspect the job conditions/permissions. Full application checks remain required
in hosted CI; a local execution-guard denial is unexecuted, not a pass. Do not bypass that guard.
No dependency/lockfile or native Vercel project configuration change is needed.
