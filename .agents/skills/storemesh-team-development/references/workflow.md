# Team workflow and preservation procedures

## New contributor

Prerequisites: the owner has confirmed the exact account, team access and active repository protections. Verify Git and Node.js 22 are available. Never use the owner's credentials. If there is a previous local project directory, leave it intact. Clone into a new, non-existing directory:

```bash
git clone --single-branch --branch team/development https://github.com/abbasi0abolfazl/storemesh-platform.git StoreMesh-team
after_clone=StoreMesh-team
cd "$after_clone"
git status --short --branch
```

The clone creates a local tracking branch for the existing remote branch. It does not create a remote branch. Do not clone into an existing populated directory. Verify the origin and live team ref before work; if access fails, contact Abolfazl.

## Existing contributor or previous repository

1. Inspect `git status --short --branch`, `git branch -vv`, `git worktree list` and `git log -5 --oneline` in the old checkout. Inspect remotes carefully; redact embedded credentials. Do not paste credentials, private data or complete sensitive file contents into reports.
2. Record current branch and HEAD, local ahead/behind state if known, staged/unstaged changes, and untracked/ignored files that could be valuable. Never assume a clean tracked tree means no valuable local files. Leave the old checkout and its worktrees untouched.
3. If already on the verified central team branch, keep the same checkout. If wrong repository or wrong branch, prefer a fresh clone into a separate path. A clean checkout may switch to the already-existing local team branch with explicit approval only after inspecting local commits and ensuring the branch is not checked out in another worktree. If no local tracking branch exists, `git switch --track -c team/development origin/team/development` is the narrow exception after verifying the remote ref and receiving approval. Do not create any other branch.
4. Review the old changes and relevant commit/diff against the new shared code, including committed and uncommitted changes. Transfer only agreed changes selectively, after owner coordination. Do not copy the full tree, .git, node_modules, .env, local databases, secrets or generated artifacts. Do not automatically cherry-pick or apply a patch. Preserve source evidence and original checkout; require a reviewed migration plan and approval. If there is a conflict, stop rather than choosing a side automatically.

## Synchronization and shared branch

Run read-only preflight first. Fetch only the existing remote team ref using the explicit non-forced refspec in SKILL.md. Compare live SHA with the local tracking ref. Clean and behind: fast-forward only (`git pull --ff-only origin team/development`), then rerun the check. Clean and equal: proceed with assigned task. Ahead-only or dirty and otherwise synchronized: first explain what is local and get explicit permission to work without overwriting it; do not pull blindly. Dirty and behind, both ahead and behind, rewritten remote, conflicts or in-progress operations: BLOCKED, preserve all work and contact the owner. Never rebase/reset/stash to fix a rejected push automatically.

Coordinate overlapping edits before starting. Two contributors may have changes to the same status or journal file; merge them deliberately under owner coordination and retain both entries. No automatic conflict resolution by taking ours/theirs wholesale.

## Local prototype run

From the project root (after preflight and documentation checks):

```bash
cd apps/figma-make-ui
node --version
npm --version
npm ci --include=optional
npm audit --audit-level=high
npm run build
npm run dev -- --host 127.0.0.1 --port 8443
```

Use a free port; never kill unrelated processes. The UI is a development prototype with synthetic browser-local data and simulated hardware. Check relevant browser behavior and responsive layouts. Use existing Playwright setup if present; never imply that the deferred candidate's QA suite is on the shared branch without checking. Follow current project docs for backend and operational tests rather than using UI build as operational acceptance.

## Explicitly approved publication

1. Fetch/verify again; inspect live and local refs. If remote is ahead or diverged, stop and coordinate. If the branch, origin, authorization or current state cannot be verified, do not publish.
2. Inspect `git status --short --branch`, `git diff`, `git diff --cached` and relevant untracked files. Do not stage unrelated changes, secrets, generated output, or overwrite pre-existing staged work. If the index already has unrelated staged changes, stop and get a safe staging plan; no broad `git add .` or `git commit -a`.
3. With explicit user approval, stage only exact agreed paths (`git add -- path1 path2`), inspect `git diff --cached --stat`, `git diff --cached`, and `git diff --cached --check`; confirm every staged change belongs to this task. Commit with a focused message. Do not modify prior commits.
4. Verify remote again. Check branch identity, target ref, and that the local branch includes the verified remote tip; inspect `git log --oneline origin/team/development..HEAD` so no unexpected pre-existing commits are pushed. If those commits were not authorized, stop. Use only a normal push:

```bash
git push origin HEAD:refs/heads/team/development
```

5. If rejected, retain local commit and all files. No force push, new branch, rebase or automatic merge. Contact the owner. After success, read `git ls-remote --heads origin refs/heads/team/development`; record the actual remote SHA and any concurrent advancement. CI after push is a separate check, not inferred from a successful push. Do not alter workflow settings or deployment permissions.

## Initial report template (Persian, no emojis)

- نتیجه: READY FOR TASK / BLOCKED (only for ordinary development, not release)
- مخزن و شاخه فعال؛ HEAD محلی؛ SHA شاخه تیم و زمان/نتیجه تأیید زنده
- تغییرات قبلی: staged / unstaged / untracked / ignored (where applicable); commitهای محلی؛ وضعیت همگام‌سازی
- اسناد موجود/مفقود؛ تعارض‌های دستورالعمل؛ محدوده وظیفه
- اقدام بعدی ایمن؛ در صورت عدم وجود وظیفه، فقط گزارش اولیه

## Task report template

- وظیفه و فایل‌های مرتبط؛ تغییرات قبلی حفظ‌شده؛ موارد خارج از محدوده
- تست‌ها: فرمان و نتیجه واقعی، تعداد pass/fail/skip/blocked، محدودیت‌ها
- status/journal/decision: updates actually made; no invented approvals
- commit/push: not performed unless explicitly approved; exact SHA/ref if performed
- READY FOR REVIEW / BLOCKED and remaining owner actions
