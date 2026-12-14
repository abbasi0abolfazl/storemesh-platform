# Contributor workflow

1. Run `scripts/preflight.py --mode contributor` from the repository root.
2. Read `AGENTS.md`, nested instructions, `CONTRIBUTING.md`, `docs/status.md`, `docs/desicion.md`, relevant specification and module references.
3. Confirm task scope, one primary owner, affected files, API impact, acceptance criteria and reviewer.
4. Fetch only existing `origin/main` and `origin/team/development` refs without force after verifying the canonical origin. Run preflight with `--verify-remote`.
5. If `team/development` is clean and strictly behind, fast-forward only. If dirty, ahead, diverged, or in another worktree, stop and coordinate.
6. Implement only the assigned task. No branches. Preserve staged, unstaged, untracked, ignored and other worktree content.
7. Run focused checks, inspect the exact diff, update status/journal and report.
8. Commit/push only after explicit authorization. Stage exact paths, verify sync again and push normally to `origin team/development`.

For onboarding, clone the existing `team/development` branch into a new non-existing directory. Never clone over an existing checkout. Do not use the owner's credentials.
