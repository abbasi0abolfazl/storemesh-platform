---
name: storemesh-team-development
description: "Team development, architecture boundaries, integration and controlled release for abbasi0abolfazl/storemesh-platform. Use for StoreMesh coding-agent onboarding, assigned Web/Terminal/PDA or Site Backend work, team coordination, integration, repository branch audit/cleanup, and stable release preparation. Enforce the permanent two-branch policy (main and team/development), preserve all existing work, use Figma as design authority and operational applications as implementation targets, and require explicit owner approval for publication, destructive cleanup, or release."
---
# StoreMesh Team Development

This is the single team Skill. Select the operating mode from the user's explicit task; do not create a second Skill or invent a new workflow.

## 1. Project and ownership

- Canonical repository: `abbasi0abolfazl/storemesh-platform`; canonical Git remote: `origin`.
- Permanent branches after the current consolidation: `main` (stable) and `team/development` (only active development/integration branch).
- Ordinary contributors and coding agents work only on the already-existing `team/development`. `main` is read-only for contributors and is changed only through an owner-approved release PR.
- The current owner-authorized consolidation worktree/branch and historical branches are transitional sources only. They are not permanent development lanes and must be preserved until their unique work is safely incorporated into `team/development` and cleanup is separately authorized.
- Roles: Ilia owns approved design decisions; Yahya owns assigned operational frontend implementation; Mohammad Hossein owns assigned Site Backend/contracts/data work; Abolfazl owns architecture, integration, infrastructure and repository administration. Confirm the task's actual assignee; names do not grant permissions.
- Product architecture: independent Web, Terminal and PDA applications; shared packages only for genuinely common UI/API/contracts; one active Site Backend and PostgreSQL. Figma is the design authority, not a second operational runtime. No Hub or independent preview product.

## 2. Select one operating mode

- **Contributor** — implement an assigned, bounded task on `team/development`; no branch creation.
- **Integration Owner** — audit and consolidate work into `team/development`; resolve overlap deliberately and preserve all evidence. This mode does not imply permission to publish or delete branches.
- **Release Manager** — prepare an owner-reviewed PR from `team/development` to `main`. Merging to `main` requires a separate explicit owner authorization. A task or cleanup request does not imply release authorization.
- **Repository Cleanup** — inventory, migrate and retire legacy branches/worktrees/remotes only under an explicit cleanup task. Audit is read-only by default; each destructive removal requires verified integration, a recoverable backup/reference and explicit owner authorization.

If the task does not identify a mode, choose Contributor for code changes, Integration Owner for consolidation, Release Manager for a requested release, or Repository Cleanup for a requested branch/worktree cleanup. Never infer a broader mode from access or technical ability.

## 3. Permanent two-branch policy

Target state on the canonical `origin` and in local branch refs:

```text
main              # stable, owner-approved releases only
team/development  # all team development and integration
```

- No feature, fix, integration, infrastructure, temporary or personal branches may remain after the authorized consolidation/cleanup is complete.
- Do not create a branch for a task. Contributors work on `team/development`; coordinate concurrent edits and push sequentially. Use separate clean worktrees of the same existing branch only when the repository owner explicitly authorizes that arrangement; do not create additional branch refs.
- `main` is not a second development branch. Do not merge to `main`, push to `main`, or create a release PR unless the user separately and explicitly requests that release. In particular, the current two-delivery consolidation/cleanup must end with `main` unchanged and no merge to `main`.
- During cleanup only, legacy branches may temporarily remain as read-only source references. Do not delete one until all unique commits and uncommitted/untracked work have been reviewed and safely transferred to `team/development` or explicitly retained by the owner. Never delete an unmerged or dirty branch/worktree merely to reach the branch count.
- The target is exactly two local branch refs and exactly two branch refs on canonical `origin`. Other remotes must be audited separately; do not delete remote aliases or archival repositories merely because they contain branches. Tags are not branches and must be preserved unless separately requested.
- A Skill is a convention, not a security boundary. Verify actual GitHub rulesets, branch protections, permissions, PR requirements and CI checks; never claim documentation enforces them.

See [branch policy](references/branch-policy.md), [integration](references/integration-workflow.md), [release](references/release-workflow.md), and [cleanup](references/cleanup-workflow.md).

## 4. Mandatory read-only preflight

Before any edit or Git operation, inspect the repository root, origin URL (never expose credential-bearing URLs), current branch/HEAD, all staged/unstaged/untracked/ignored changes, local commits, remote-tracking refs, live refs, unfinished Git operations and every worktree.

Run the read-only preflight from the repository root:

```bash
python3 .agents/skills/storemesh-team-development/scripts/preflight.py --mode contributor
```

Modes:

- `contributor`: current branch must be `team/development`.
- `integration`: current branch must be `team/development`; integration is performed on that branch, not on a new branch.
- `release`: inspect the `team/development` source and verify both `main` and `team/development`; do not merge.
- `stable`: read-only inspection of `main`.
- `cleanup`: may inspect a legacy branch only with `--owner-authorized`; the flag is only an operator assertion, not verified permission, and permits inspection only—not migration or deletion.

The script does not fetch, switch, edit, stage, commit, push, merge or delete. `--verify-remote` compares both live canonical branch SHAs using `git ls-remote` with local tracking refs. A cached tracking ref is not live proof. If live verification fails, report it as unverified.

For a safe synchronization, first confirm the working tree is clean, the correct existing ref is checked out, no other worktree has that branch checked out, and live `origin` refs are known. Fetch only the existing `main` and `team/development` refs without force. Fast-forward `team/development` only when it is strictly behind, clean and non-divergent. If dirty, ahead, diverged, rebased remotely, or in a Git operation, stop and preserve the state. Do not stash, reset, clean, rebase or resolve conflicts automatically.

Run the read-only inventory when asked to audit branches:

```bash
python3 .agents/skills/storemesh-team-development/scripts/branch-audit.py
```

It reports local/remote refs, unique commits relative to the two permanent branches, worktrees and dirty state. It never mutates Git. See [cleanup workflow](references/cleanup-workflow.md).

## 5. Contributor workflow

1. Read root and nested `AGENTS.md`, `CONTRIBUTING.md`, current decisions, status, relevant specification and the references for the assigned module.
2. Confirm one task, one primary owner, acceptance criteria, exact app/module and files, Figma reference if UI-related, API/contract impact, reviewer and test evidence.
3. Inspect existing implementation and other contributors' diffs before editing. Do not overwrite another contributor's staged/unstaged/untracked work.
4. Implement only the assigned scope. Do not create branches or duplicate apps, UI, business logic, API clients, contracts or dependencies.
5. Run focused tests and update existing status/journal records with actual results. Report blockers and deferred items; never claim unrun tests pass.
6. Commit/push only when explicitly authorized. Stage exact files and review the staged diff. Push normally to `origin team/development`; never force push.

## 6. Integration workflow

Integration Owner works on the existing `team/development` branch/worktree. Before applying changes from a legacy worktree, record its HEAD, full diff, staged and unstaged changes, untracked and ignored files, unique commits and evidence. Classify each item `PORT`, `ALREADY_PRESENT`, `SUPERSEDED`, `DEFER`, or `OWNER_DECISION`. Transfer only reviewed content; retain source worktrees until verification and owner acceptance. Do not cherry-pick or merge blindly. Preserve commit provenance in the journal. Coordinate shared-file edits; never choose `ours` or `theirs` wholesale.

For each batch: inspect exact diff → apply selective change → focused tests → relevant integration tests → update status/journal → owner review. Do not modify `main` during the current consolidation/cleanup deliveries. See [integration workflow](references/integration-workflow.md).

## 7. Release workflow — separate authorization

Stable release is a separate task, not an automatic consequence of successful tests or cleanup. Prepare a reviewed PR `team/development` → `main`, confirm required CI and independent owner approval, and wait for explicit owner authorization to merge. Never merge `main` as part of the current two-delivery cleanup. After a future authorized release, sync `team/development` from `origin/main` only by a safe fast-forward. See [release workflow](references/release-workflow.md).

## 8. Architecture and UI boundaries

- Three independent applications: `apps/react-clients/src/web`, `terminal`, and `pda`. Each owns its entry, navigation, layout and device-specific behavior.
- Shared UI, API client, auth primitives and contracts are consumed through deliberate shared modules/packages. Do not make one app import another app's internals. Do not extract a shared abstraction merely because two screens look similar; require stable common behavior and at least two real consumers.
- PDA offline queue/device identity remain app-specific. Terminal scanner/scale/device behavior remains Terminal-specific. Web management workflows remain Web-specific.
- `apps/site-server` is the active Backend; business rules, authorization, idempotency, audit/outbox and persistence stay server-side. Do not duplicate business rules in clients or add microservices for the MVP.
- `packages/contracts` is the HTTP contract source. Contract changes require coordinated frontend/backend review and parity tests.
- Figma is the approved design reference; implement the approved design in the operational app. No Hub or preview runtime. Do not treat Figma export code as a second live product.

See [architecture boundaries](references/architecture-boundaries.md) and [UI workflow](references/ui-change-workflow.md).

## 9. Testing, evidence and documentation

Use Node.js 22 and the package manager/version declared by the checked-in manifest/lockfile and CI. Do not mix npm and pnpm lockfiles or update tool versions incidentally. For React, run the repository's verified frozen-lockfile install, typecheck, three app builds and tests. For backend changes use the required PostgreSQL 17 suites; for contract changes run contracts and route parity. For UI, test the actual operational app and relevant viewport/workflow; Figma source parity, HTTP 200, unit tests or a hash alone is not visual acceptance.

Preserve auth, device identity, session ownership, idempotency, audit/outbox, database transactions, rollback and existing data. Synthetic data only. Do not expose secrets in logs, screenshots or reports. Do not clear browser storage or IndexedDB queues during origin changes without a verified preservation/migration plan.

Update `docs/status.md` and append to `docs/journal.md`; update `docs/desicion.md` only for an actual owner-approved decision. Preserve history and existing TODO IDs. Report commands and exact pass/fail/skip/blocked counts. See [testing standards](references/testing-standards.md).

## 10. Repository cleanup safety

Audit all local and remote branches and all worktrees. For every legacy branch, compare unique commits against both `main` and `team/development`; inspect open PRs, dirty/untracked/ignored files, worktree ownership, local databases, secrets/config and generated evidence. Never infer safe deletion from ancestry alone. Do not delete `main`, `team/development`, tags, remote aliases or archived repositories.

A legacy branch/worktree may be removed only after: (a) all unique commits and changes are integrated or explicitly deferred by the owner, (b) the destination is tested and its SHA recorded, (c) the source is clean and no longer checked out in an active worktree, (d) recoverability is confirmed, and (e) the owner explicitly approves the exact deletion list. Prefer safe `git branch -d`; remote deletion requires explicit approval for each exact ref. Never use `-D`, force, `git clean`, `worktree prune` or bulk deletion. If a dirty worktree cannot be safely retired, stop and report it; do not claim the two-branch target is achieved.

See [cleanup workflow](references/cleanup-workflow.md).

## 11. Initial and final reports

Initial report: repository/root, mode, branch/HEAD, canonical origin verified or not, both live branch SHAs, working-tree/worktree state, blockers and next safe action.

Final report in Persian: task/mode, branch and SHAs, preserved prior work, exact files changed, actual tests and counts, status/journal updates, open TODOs, commit/push/merge/deploy state, and owner actions. Use `READY FOR REVIEW`, `BLOCKED`, or `READY FOR RELEASE REVIEW` precisely. Never claim UAT, release, visual approval or cleanup completion without evidence.
