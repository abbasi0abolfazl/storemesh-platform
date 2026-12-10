---
name: storemesh-team-development
description: "Safe team development and onboarding for the StoreMesh platform (abbasi0abolfazl/storemesh-platform). Use when an ordinary StoreMesh contributor starts or resumes a coding-agent session, clones or synchronizes the shared team/development branch, implements an assigned UI or backend task, preserves earlier work, runs regression checks, updates project records, or prepares a commit or push. Verify repository identity, branch, remote freshness and existing changes before editing; prohibit additional branches, destructive Git commands, unauthorized publication and scope expansion. Not for repository administration or final integration."
---
# StoreMesh Team Development

## Fixed project policy

- Central repository: `https://github.com/abbasi0abolfazl/storemesh-platform.git`.
- Only ordinary team working branch: `team/development` (already created by the owner). Initial stable ancestor: `85e0236305870320e71a9decc60b54c658f4803e`. This is a historical anchor, not a reset target or latest commit.
- Ilia and Yahya: UI/frontend; Mohammad Hossein: backend/modularization. Abolfazl: architecture, infrastructure, integration and repository administration. Verify the actual assignment; never infer permission from a name alone.
- Preserve the existing repository, other worktrees, local commits, staged/unstaged changes, untracked and ignored files. Never create a new development branch, switch to another branch to do work, or create a remote branch. A local tracking branch for the already-existing remote `team/development` is the only branch-creation exception.
- Never use force push, hard reset, `git clean`, forced checkout/switch, branch/tag deletion, automatic stash, automatic merge/rebase, or history rewriting. Do not disable hooks or validation. Do not silently overwrite a previously edited file.
- Commit and push only on explicit user request, to the verified shared branch and exact central remote, after scope and sync checks. Do not modify rulesets, permissions, GitHub settings, release tags, CI/deployment workflows or perform final integration/deployment. Escalate those to Abolfazl.
- A Skill is a behavioral convention, not a security boundary. Do not assume GitHub restrictions are active; owner must verify them separately. Never share credentials or request access with the owner's account.

## 1. Start with read-only preflight

Before changing source, inspect the current directory and repository using `scripts/preflight.py` (Python 3 and Git required). Resolve the script relative to this skill folder; do not copy it into or modify the project just to run it. Run from the proposed project directory:

```bash
python3 /path/to/storemesh-team-development/scripts/preflight.py
```

The script reports repository identity, branch, local status, ancestry, ahead/behind counts, document availability and known remote SHA. Its default mode does not contact the remote. It intentionally reports BLOCKED until live freshness is checked. Never treat a cached remote ref as proof of the current server state.

If the repo/branch is wrong, missing, or has unfinished Git operations, stop before any checkout or edit; report and offer the preservation procedure in [references/workflow.md](references/workflow.md). For new users use the separate-directory clone workflow in that reference. Do not auto-clone over an existing directory.

When the central origin is verified, perform a non-forced fetch of the existing team ref only:

```bash
git fetch --no-tags origin refs/heads/team/development:refs/remotes/origin/team/development
python3 /path/to/storemesh-team-development/scripts/preflight.py --verify-remote
```

`--verify-remote` performs a read-only `ls-remote` and compares its result with the tracking ref. If fetch or live verification fails, stop and report that synchronization is unverified. If the branch is behind and the working tree is clean, update by `git pull --ff-only origin team/development` after confirming the pull ref is the intended branch; rerun preflight. If both sides diverge, remote history changed, a conflict exists, or local commits or edits already exist, do not auto-pull/merge/rebase/stash. Show the state and propose a safe plan. See [references/workflow.md](references/workflow.md).

A dirty tree or local commits are not a reason to discard work. Resume an assigned task on the correct branch only after the user confirms the specific existing changes to preserve, live remote tracking is current, there is no divergence or unfinished operation, and the new task can avoid overwriting unrelated work. If the remote is ahead while local work is present, escalate synchronization before editing. A script READY result is a Git/document preflight only, not a guarantee of application quality or access policy enforcement.

For an initial onboarding request without a concrete development task, stop after reporting readiness. Do not modify application code.

## 2. Read project instructions

Read `AGENTS.md` and every applicable nested `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, `docs/README.md`, `docs/project-baseline.md`, and the five required records: `docs/agent.md`, `docs/instructure.md`, `docs/status.md`, `docs/journal.md`, `docs/desicion.md`. Preserve the exact filenames. Consult relevant sections of `docs/anbarsys-spec.md` (including Addendum 01), `docs/ui-backend-change-control.md`, `docs/domain-rules.md`, `docs/architecture.md` and applicable fix requests. If a required document is missing or instructions conflict with the approved team-branch policy, report it and obtain owner clarification rather than inventing content, creating new branches, or silently overriding requirements.

## 3. Implement only the assigned task

- Clarify scope and acceptance criteria; inspect current implementation before changing it. Preserve all approved behavior and other contributors' work. Avoid unrelated refactors and dependencies. Coordinate shared-file edits with other team members.
- UI work: use `apps/figma-make-ui` as the approved prototype; preserve Persian RTL, existing Web/Terminal/PDA workflows and all 13 terminal stations. Test the applicable 800x480 terminal and mobile layouts. Prototype browser-local data and simulated hardware are not server validation or hardware certification.
- Backend work: change backend or contracts only when explicitly assigned and coordinated. Follow current OpenAPI-first rules, idempotency, append-only audit/outbox, migration and PostgreSQL requirements. Never copy mock prototype data or bypass auth into operational clients.
- Do not change infrastructure, deployment, repository governance, workflow permissions or approved requirements unless separately authorized by the owner outside this ordinary-team workflow. Never store secrets or real private data in source, reports, commits or test artifacts.
- Record pre-existing changes separately from the task. Review scoped diffs before writing any file already changed by another contributor. Stop if preserving their work safely is not possible.

## 4. Validate and document

Run the applicable tests in project docs. For UI use Node.js 22, npm and the checked-in lockfile. Run `npm ci --include=optional`, `npm run build`, `npm audit --audit-level=high`, available TypeScript checks and relevant Playwright/browser tests. Install only within authorized scope; never discard local work to repair dependency problems. Use synthetic data and mocked hardware. Backend and contract changes require the documented real PostgreSQL 17/zero-skip checks and contract parity as applicable. Run `git diff --check` and inspect the scoped diff. Do not mark unexecuted tests as passed.

Update `docs/status.md` for the assigned task, append an evidence-based entry to `docs/journal.md`, and record actual new approved decisions in `docs/desicion.md` (if none, report no new decision). Preserve prior entries and other contributors' records. If files are concurrently edited or absent, do not overwrite or invent records; escalate. Use [references/workflow.md](references/workflow.md) for precise synchronization, publishing and report format.

## 5. Finish or publish

Report in Persian, simple and without emojis: active branch, current local and verified remote SHA, existing work preserved, changes, tests with actual pass/fail/skip/blocked counts, documentation updates, open issues and whether anything was committed or pushed. Use READY FOR TASK, BLOCKED, or READY FOR REVIEW; never claim production release or team-wide access approval.

Only after explicit publication approval, stage exact task files, review staged diff and pre-existing staged changes, verify the remote again, then create the scoped commit and make a normal explicit push to `origin HEAD:refs/heads/team/development`. Stop if synchronization changed, a required check failed or a push is rejected. Do not force push or merge another branch. Verify the published SHA with `ls-remote`. If required authorization or local shell access is unavailable, report the limitation and provide safe commands; do not pretend to execute them through a connector.
