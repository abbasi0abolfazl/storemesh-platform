---
name: ultratruffle-core
description: "Coordinate bounded, evidence-based engineering work across all UltratruffleCO repositories using repository policies, read-only preflight, safe dual-mode Git collaboration, context hygiene, and structured handoff. Always apply this skill for any implementation, debugging, investigation, review, or release task; pair with relevant capability skills based on technical impact."
---
# UltratruffleCO Core Engineering Workflow

## Required context
- Read the target repository's root and nested `AGENTS.md`, `CONTRIBUTING.md`, architecture docs, and relevant specifications before modifying any file.
- Establish clear Task Definition inputs before coding: Project, Task, Objective, Allowed Scope (exact files/directories), Acceptance Criteria, Constraints (Out of Scope), and References.
- Distinguish environment phase: in isolated Week-1 Sandbox training tasks, explore general business-domain ambiguity with AI to propose a clean model; in real company repositories, never guess unresolved business rules, permissions, or data contracts — stop and ask the Tech Lead.
- When repository access, tools, or test environments are unavailable, state the exact limitation; never claim unexecuted work or tests as passed.

## Workflow and constraints
1. **Read-Only Preflight:** Inspect repository root, active branch, `git status --short`, staged/unstaged changes, untracked files, and any repository-defined read-only preflight script. If unrelated dirty/untracked teammate work or conflicts exist, preserve them untouched and escalate to the Tech Lead.
2. **Capability Selection:** Select only the additional capability skills required by the technical surface of the task: `ultratruffle-frontend`, `ultratruffle-backend`, `ultratruffle-data-contracts`, `ultratruffle-infrastructure`, and `ultratruffle-quality`. Combine capabilities when changes cross layers; use `ultratruffle-quality` in a fresh review session before delivery.
3. **Dual-Mode Git Policy (follow repository `AGENTS.md`):**
   - *Mode A (Isolated Branch + Draft PR — default & Sandbox):* Work on a dedicated short-lived branch (`feat/<name>-<task>`, `fix/<name>-<task>`, `docs/<name>-<task>`). Never touch `main` or `develop` directly.
   - *Mode B (Shared Development Branch, e.g., `team/development`):* Do not create new branches; stay strictly inside `Allowed Scope` and never overwrite, stash, or discard teammate changes.
4. **Bounded Implementation:** Reproduce defects before fixing. Make the smallest coherent change strictly within `Allowed Scope`. Reuse existing patterns and components; avoid incidental refactors, duplicate architectures, or unapproved dependencies.
5. **Context Hygiene (3-Strike Rule):** After 3 consecutive failed attempts on the same issue, or on any scope drift/hallucination, stop editing immediately. Extract a concise 5-part handoff summary (goal, key files, verified working parts, exact 3-line blocker, failed approaches not to repeat) and continue in a brand-new chat after re-reading files from disk.
6. **Validation:** Run real build, lint, and test commands defined in `CONTRIBUTING.md`, `package.json`, `pyproject.toml`, or repository manifests. Record exact counts (`pass / fail / skip / blocked`). Never report unrun or mocked checks as passed.
7. **Authorization Boundary:** The AI Agent is strictly prohibited from executing `git commit`, `git push`, `git merge`, `git reset --hard`, `git clean -fd`, `git push --force`, `git rebase`, or deployments automatically. Stop after implementation and hand off for an independent Fresh Review Session.

## Output / definition of done
Return the 10-point delivery structure: Executive Summary, Selected Skills, Implemented Changes, Changed Files (from `git status --short`), Test Results (commands + exact pass/fail/skip/blocked counts), Acceptance Criteria Status, Double-Check Verification status, Risks and Blockers, Git Status, and Final Verdict (`READY FOR REVIEW` or `BLOCKED`).
