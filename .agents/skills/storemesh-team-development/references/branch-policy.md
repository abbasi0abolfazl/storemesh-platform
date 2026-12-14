# Branch policy — DEC-GIT-002

## Permanent state

Only two branch refs are permitted in the final repository:

- `main`: stable releases, changed only by owner-approved PR.
- `team/development`: only active development and integration branch.

No feature, fix, integration, infrastructure, personal or temporary branch remains after consolidation. Do not create branches for tasks. Work is coordinated directly on `team/development`; pushes are sequential and non-force. `main` is not a working branch.

## Transitional state

Legacy branches and worktrees are temporary source material during the owner-authorized cleanup. They remain read-only until their unique commits and dirty work are inventoried and transferred. The cleanup agent may inspect them but may not silently migrate or delete them.

## Remote scope

The exact target is two branches on canonical `origin`. Audit all other remote aliases and their URLs/branches, but do not delete aliases or archival remotes without a separate owner decision. Preserve tags. Do not confuse a local branch, remote-tracking ref, GitHub branch or another remote's branch.

## Main merge exclusion for current deliveries

The current Skill redesign and repository consolidation/cleanup deliveries must not merge, push or otherwise modify `main`. The final state of these deliveries may legitimately have `team/development` ahead of stable `main`. A future release is a separate explicit task.

## GitHub enforcement

Verify actual rulesets/protections, who can push, PR approvals, status checks, bypass actors and deletion restrictions. Documentation/Skill is not enforcement. Never change rulesets or permissions unless separately authorized.
