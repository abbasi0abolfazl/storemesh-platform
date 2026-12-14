# Integration Owner workflow

Integration is performed on the existing `team/development` branch; do not create an integration branch.

For each source worktree/branch:

1. Record repository root, branch, HEAD, upstream, remote URL identity (redact credentials), last commit, ahead/behind, full unique commit list, staged/unstaged diff, untracked and ignored files, and worktree state.
2. Inspect open PRs and GitHub branch state. Do not rely only on local remote-tracking refs; verify live refs.
3. Classify every unique change: `PORT`, `ALREADY_PRESENT`, `SUPERSEDED`, `DEFER`, `OWNER_DECISION`.
4. Review file-level and semantic overlap with current `team/development`. Preserve provenance and original source until destination tests pass.
5. Transfer selectively into a clean worktree of the existing `team/development` branch. Do not blindly merge, cherry-pick, copy whole trees, or resolve conflicts by choosing one side wholesale.
6. Run focused tests after each bounded batch. Run the required candidate regression suite before calling the consolidation ready.
7. Commit/push only with explicit owner authorization. No merge or push to `main` in the current two deliveries.

If source is dirty, has ignored data, local databases, untracked files, or another active worktree, preserve it and do not retire it. Ask the owner only for the specific decision that cannot safely be inferred.
