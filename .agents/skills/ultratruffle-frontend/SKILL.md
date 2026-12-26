---
name: ultratruffle-frontend
description: "Implement, debug, or review client-side UI, web/mobile-web screens, components, forms, RTL/LTR layouts, state management, and API integration across UltratruffleCO projects. Pair with ultratruffle-core and ultratruffle-quality; add ultratruffle-backend or ultratruffle-data-contracts when APIs or schemas change."
---
# UltratruffleCO Frontend Engineering

## Required context
Apply `ultratruffle-core`. Read the project's frontend structure, design references, routing, shared UI primitives, styling system, and relevant API contracts before editing. Identify target screens, user roles/permissions, target viewports/devices, and observable UI states.

## Workflow and constraints
1. **Architecture & Reuse:** Follow the repository's existing framework, folder boundaries, and design system (e.g., React, Vue, Next.js, Vite, Tailwind, or vanilla HTML/CSS/JS). Reuse shared UI primitives and API/auth helpers; do not introduce duplicate apps, alternate runtimes, or unapproved UI libraries.
2. **Real API & State Integrity:** Inspect actual API contracts before wiring requests. Explicitly handle all UI states: loading, empty, success, validation error, network/server failure, unauthorized/expired session, and duplicate-submit protection. Do not hardcode fake success states or bypass server-side validation.
3. **UX, RTL & Accessibility:** Preserve RTL (Persian) and LTR alignment as required by the project, responsive behavior across target viewports (desktop, tablet, mobile, or dedicated device sizes), keyboard navigation, readable error messages, and clean visual hierarchy.
4. **Client Security:** Never embed API keys, tokens, or secrets in frontend source code or logs. Preserve authentication, session isolation, and role-based UI guards while keeping authorization enforcement on the server.
5. **Verification:** Use the repository's checked-in package manager and lockfile. Run real typecheck, lint, build, and frontend tests. Inspect the running application in a real browser across target viewports and verify zero console errors, zero broken network calls, and expected visual/interactive behavior.

## Output / acceptance
Return affected screens/components, API/state impacts, exact build/typecheck/test commands with counts, real browser verification evidence (and screenshots/notes where relevant), and any unverified device or environment gaps marked as `BLOCKED` or `SKIPPED`.
