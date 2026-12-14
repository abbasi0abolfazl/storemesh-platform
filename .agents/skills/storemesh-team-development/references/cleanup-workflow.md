# Repository branch and worktree cleanup

This procedure is read-only until the owner authorizes exact migration and deletion actions. The preflight `--owner-authorized` flag is an operator assertion only; it is not an authorization mechanism.

## Inventory

Run:

```bash
python3 .agents/skills/storemesh-team-development/scripts/branch-audit.py
python3 .agents/skills/storemesh-team-development/scripts/preflight.py --mode cleanup --owner-authorized
```

Record every local branch, every branch on canonical `origin`, branches on other remotes, remote aliases, local/remote SHAs, unique commits not reachable from either `main` or `team/development`, open PRs, worktrees, staged/unstaged/untracked/ignored files, tags and Git operations in progress.

## Consolidation target

All accepted work goes to the existing `team/development` branch. `main` remains unchanged. Never use `main` as a consolidation destination during these deliveries. Keep historical branch names and source worktrees until every unique commit and file change is classified and destination evidence passes.

## Before removing a local branch

- Its unique commits are reachable from `team/development` or explicitly owner-deferred with a recoverable reference.
- Its dirty and untracked/ignored content is empty or safely preserved elsewhere with owner approval.
- No active worktree has the branch checked out.
- Required tests and destination SHA are recorded.
- The owner explicitly approves this exact branch name.

Use safe `git branch -d <name>` only. If Git refuses, stop; never use `-D`.

## Before removing a remote branch

- Verify live `origin` branch SHA and its unique commits.
- Confirm any associated PR is merged/closed as intended.
- Confirm all changes are present in `team/development` and destination CI passes.
- Obtain explicit owner approval for the exact remote ref.
- Use normal `git push origin --delete <name>` only; never force.

## Worktrees and remotes

Do not remove a dirty worktree or run `git worktree prune` as a shortcut. Check ignored files, `.env`, local volumes/databases, browser profiles, queues and evidence. Remove a clean worktree only after owner approval and after the branch is no longer needed. Do not remove remote aliases, archived repositories or tags without separate approval.

## Final acceptance

- Local branch refs: exactly `main`, `team/development`.
- Canonical `origin` branch refs: exactly `main`, `team/development`.
- No unclassified unique commits or valuable untracked/ignored work.
- No unmerged PRs associated with retired branches.
- `main` SHA unchanged from cleanup start; no merge to `main`.
- `team/development` contains the accepted consolidation and passes required checks.
- All active worktrees and remotes documented; no false claim that worktree cleanup is complete if dirty worktrees remain.
