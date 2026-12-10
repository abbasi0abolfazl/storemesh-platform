# Decision record

## DEC-GOV-001 — shared team branch

- Date: 2026-12-10; owner: Abolfazl; status: approved policy; rulesets active, non-admin enforcement test pending.
- Context: non-technical collaborators use coding agents and need a shared baseline while the owner controls integration and release.
- Decision: ordinary team members and agents use only `team/development`; no new branches except a local tracking branch for the existing remote branch. Abolfazl may create authorized infrastructure and integration branches. `main` remains the stable default branch. Agents need explicit authorization for commit, push, merge and deployment.
- Rationale: simplify collaboration while limiting changes outside the shared branch.
- Consequences: coordinate shared files, fast-forward pushes and conflicts; GitHub rules and individual access must be verified before access. Earlier instructions in CONTRIBUTING and README to create feature branches are superseded for ordinary team members; historical branches remain preserved.

## DEC-GOV-002 — development priority

- Date: 2026-12-10; owner: Abolfazl; status: approved direction.
- Context: distribute the baseline without treating prototype acceptance as production readiness.
- Decision: (1) distribute Stable baseline, (2) complete onboarding and access controls, (3) prepare infrastructure independently, (4) continue UI and backend development in parallel, (5) integrate after readiness and acceptance.
- Rationale: protect existing work while unblocking coordinated development.
- Consequences: deferred integration and infrastructure work remain in [status](status.md); production release requires separate acceptance. Historical UI-first integration sequencing is superseded where it conflicts with this priority; approved requirements and UI stabilization before final integration remain applicable.
