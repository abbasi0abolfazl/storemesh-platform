# Journal

Append new dated entries; do not rewrite historical evidence.

## 2026-12-10 — onboarding preparation

- Local cached `origin/main`, `origin/team/development` and documentation worktree start at `85e0236305870320e71a9decc60b54c658f4803e`, the supplied Stable baseline and PR #3 merge commit. The user reports the team branch was created at this commit; creation time and live remote state are not independently verified.
- Local `integration/ui-backend` is `e4b36181e794adb3c26f1628a4bd81d62c6438f1`. The integration PR was not merged. Existing dirty worktrees were preserved.
- Governance and CI preparation is local and pending approval and publication. GitHub CLI authentication was invalid and network access failed; live rules, access, actions and remote heads could not be verified. No access settings or invitations were changed.
- Test evidence and remaining limitations must be appended after execution; no historical tests are inferred here.
- Local validation: Node 22.23.5 `npm ci --include=optional` and `npm run build` succeeded; build reported Vite config compatibility and >500 kB chunk warnings. `npm audit --audit-level=high` failed because the registry was unreachable; audit result is unknown. `git diff --check` passed. No browser or GitHub Actions validation was run.

## 2026-12-10 — live access verification

- GitHub reported `main` and `team/development` at `85e0236305870320e71a9decc60b54c658f4803e`, owner admin, two existing Write collaborators and one pending Write invitation. No invitation or role was changed. PR #2 remains open.
- Four active repository rulesets were created and read back: non-team branches, shared branch, main quality gate and all tags. Effective rules were queried for main, team/development, integration/ui-backend, feat/figma-ui-baseline and future/example. No non-admin push test was performed. Main requires one independent approval and the `figma-ui` GitHub Actions check; reviewer availability for a particular PR must be confirmed.
- Repository Actions defaults to read permissions; no repository secrets, environments or repository-level self-hosted runners were listed. This is not a guarantee about external credentials or all possible workflows. Existing settings were exported outside the repository to a private temporary directory.
- Local validation: Node 22.23.5 `npm ci --include=optional`, `npm audit --audit-level=high` (zero vulnerabilities) and `npm run build` succeeded; Vite reported config compatibility and bundle-size warnings. YAML parsed, Skill metadata validation and Python syntax passed. Isolated preflight tests passed for wrong branch/missing documents, preserved dirty work, and untrusted origin. Browser tests and non-admin enforcement tests were not run.
