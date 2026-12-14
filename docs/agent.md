# Agent instructions

Read [root instructions](../AGENTS.md), [onboarding](instructure.md), [baseline](project-baseline.md), relevant specifications, decisions and nested instructions before changing anything. Inspect `git status --short --branch` and the existing diff first. Preserve all user changes and other worktrees. Never automatically stash, reset, clean, overwrite, migrate changes or rewrite history.

Permanent branch policy: exactly `main` (stable) and `team/development` (development/integration). Ordinary agents work only on the existing `team/development`; never create branches. Legacy branches are transitional source material for owner-controlled consolidation only. `main` remains unchanged throughout the current two deliveries; no merge to `main`. No commit/push/merge/deploy or destructive cleanup without explicit owner authorization. Coordinate shared files, preserve all worktrees and local data, and stop on dirty/diverged synchronization. Use the [StoreMesh Team Development Skill](../.agents/skills/storemesh-team-development/SKILL.md) as the operational source of truth.

## Active pilot delivery track — 2026-12-13

Read [roadmap](roadmap.md), [status](status.md) and DEC-MVP-001 in [decisions](desicion.md). The first goal is consolidation and a limited user pilot, not broad feature development or full Phase 4 completion. Abolfazl controls the local integration/mvp-consolidation worktree on Debian; ordinary team branch policy stays unchanged. Use small coordinated batches, preserve existing work, verify the current source, test actual affected behavior, and run mandatory full checks at candidate gates. Do not start another milestone, infer a business decision, publish or deploy without authorization.

## Mandatory UI parity (DEC-UI-001)

Before UI work, read the [current parity record](ui-backend-change-control.md#current-ui-parity-gate) and compare the latest approved Figma reference with `apps/react-clients` (Web, Terminal, PDA). Preserve real API, auth, registered-device identity, persistence and approved business rules. Reuse shared components, never copy simulation code. Record real side-by-side browser/workflow evidence and explicitly approved out-of-scope deferrals. Run `python3 scripts/check-ui-parity.py`; `--fingerprints` identifies trees without approval. Keep the gate BLOCKED if required evidence is missing. No agent may self-approve missing review. Required before owner demo and release.

## Single product architecture (DEC-UI-001 final clarification)

Complete the canonical UI migration during MVP-02: Figma is the primary approved design/workflow authority, not a runtime application. One maintained Frontend in `apps/react-clients` (Web/Terminal/PDA with independent entry/build/runtime structure and direct URLs; no Hub) and one active Backend in `apps/site-server` with PostgreSQL 17. No separate preview/demo/prototype runtime, mock frontend or parallel UI track. Development, browser QA and owner demonstration run the actual product against isolated synthetic data. Preserve Figma snapshot and legacy/Cloud source/history, not an alternate official startup path. Future approved Figma changes update the canonical UI and tests directly. Record real architecture and parity evidence before passing the existing CI gate; never refresh hashes merely to unblock CI.

## Antigravity execution commands

Use Antigravity for implementation. Its native slash commands are user-invoked controls, not shell commands. Confirm availability in the actual client by typing /; do not pretend a command was invoked by a file instruction.

- /goal: execute only the currently authorized milestone from status.md and roadmap.md, with evidence-based completion. The terminal deliverable is READY FOR REVIEW with all applicable gate evidence, or BLOCKED with the exact approval/technical blocker, preserved work and safe next action. Never claim GO to finish a goal. Stop at an authorization boundary; no automatic next milestone, publication or deployment. If goal mode continues at a genuine blocker, the owner cancels it.
- /browser: verify the running authorized test candidate's real API workflow, console/network errors, 800x480 terminal and relevant PDA mobile viewport; use only synthetic data and permitted test identities. Record evidence without secrets. If /browser is unavailable, reuse existing browser tests or local Chrome Headless/CDP in the authorized isolated environment; report any remaining gap. Use exact target viewports: Terminal 800x480, Web/Hub 1280x800, PDA 390x844. Read approved test credentials locally without exposing them.
- /plan: only for an unresolved integration approach or material change of scope; reuse the approved roadmap rather than replanning each batch.
- /boost: optional for a reproduced difficult defect (authorization, concurrency, idempotency, data integrity), where supported; keep one integration owner and the fix narrowly scoped.
- /compact: checkpoint a long session only if supported; preserve actual evidence, pending decisions and the next step in the existing records first.

Default to one /goal per approved milestone and focused verification, not multi-agent orchestration or new workflows/skills. Tool approval policies remain in force. Reference: https://antigravity.google/docs/slash-commands/
