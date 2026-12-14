# Figma-to-operational UI workflow

1. Identify the owner-approved Figma commit/tree and the exact screen/state. Figma is design authority, not an operational app.
2. Identify affected apps (Web, Terminal, PDA), shared components and actual API contracts.
3. Assign one design owner and one implementation owner; list files and reviewer. Do not let a design-only change be reported as operationally complete.
4. Implement in the official app under `apps/react-clients`; no Hub, preview runtime or parallel prototype product.
5. Keep real API, auth, device identity, session ownership, persistence and approved business rules. Never copy mock data or simulated success into production paths.
6. Capture evidence from the actual candidate at relevant viewports and workflow states. Distinguish browser-simulated scanner/scale input from physical equipment validation.
7. Run the UI parity gate. The gate checks evidence freshness/completeness; human review is still required. Never self-approve or refresh hashes just to pass.
8. Record incomplete screens/behaviors as explicit TODOs with owner and acceptance criteria.
