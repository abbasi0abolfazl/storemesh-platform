# Project baseline

This baseline records the decisions supplied by the project owner on 2026-12-09. It does not replace the detailed requirements or certify implementation. Central repository: `abbasi0abolfazl/storemesh-platform`; stable branch: `main`. The baseline was prepared on `docs/stable-baseline` from commit `f6c220a1778a4b2e6455f7be0fbc12c8f4d06621` (local `origin/main` at inspection; remote freshness was not verified).

## Requirements and provenance

Company management has approved the business requirements and project documentation, as confirmed by the project owner. The complete [Anbarsys specification](anbarsys-spec.md), including normative Addendum 01 and later recorded decisions, is retained. Read it together with the dated [UI/backend change record](ui-backend-change-control.md), [domain rules](domain-rules.md), [architecture](architecture.md), and applicable [fix requests](fix-requests/README.md). Individual entries marked proposal or UI-only are not automatically backend decisions. Audit and review files are historical evidence, not proof of current implementation or acceptance.

Both approved references are for `apps/figma-make-ui`: the original visual reference is commit `9abc305ed808e31a928cf35f313ebcb53d19004b` (tree `60fe892d288b824a39f3f5e7b2d3e45cb6bd0e68`); the modular UI reference is commit `e4b36181e794adb3c26f1628a4bd81d62c6438f1` (tree `d8327197924153b61aca5df4271826e833336c54`). Both commits and trees were verified locally. The modular commit is the local `integration/ui-backend` branch tip and is not an ancestor of local `main` at inspection; the baseline checkout is based on `main` and has the original UI tree, not the modular tree. These references identify approved designs, not proof that either implementation has passed current validation. Existing UI workflows are approved subject to minor corrections. Future UI development is directly in source code. Under DEC-MVP-001, integration-first pilot delivery supersedes the earlier UI-first execution order; verify UI and Backend together within the restricted pilot workflow.

### Source fingerprints

SHA-256 hashes below describe the files in the baseline checkout before these documentation changes. The commit is the last commit touching each file in this checkout, not necessarily its original author or an approval record.

| Document | Last change commit | SHA-256 |
| --- | --- | --- |
| `anbarsys-spec.md` | `29dd5d9a6206670313d9b1d41ff1a0611b20bbc7` | `bea826cc88b599f767bd7aea842ee1cb5641fd61a4f298b78289fd03268b0e76` |
| `ui-backend-change-control.md` | `9ed9d4f0d0669445443b2e231cd00f2bf2e9ff77` | `93891d536cebdec7b61d45c71ac65667e1e342c1e9c3459ba25f536a5a348bb7` |
| `domain-rules.md` | `9abc305ed808e31a928cf35f313ebcb53d19004b` | `8dda71fbf5971f41cd578d057166f31297811a3acd7b92a75de411bd77d89463` |
| `architecture.md` | `9abc305ed808e31a928cf35f313ebcb53d19004b` | `233b837c73a6b6bbec27e930a31b13fa68db89d3a0ba65d95160987e22037e62` |
| `roadmap.md` | `9abc305ed808e31a928cf35f313ebcb53d19004b` | `efa1ab179148aa64559a39212900818dcc23019784a5821829731b4501b5987d` |

Comparison on 2026-12-09 with accessible `mohaeri/storemesh-platform` HEAD `60016132cd5fcc3bb9a0c9ae8bba75586bebe503`: its `docs/anbarsys-spec.md` SHA-256 is `54912f260420ae4e6cdaace309f28eeca68756af0e195d159f91def5a41e5adc`; it differs from this checkout and lacks Addendum 01. Its `docs/architecture.md` SHA-256 is `3253db8a112b417569789b8775242acf107cad2d85839b0e20303b510ab704e5`. It has no matching `ui-backend-change-control.md`, `domain-rules.md`, or `roadmap.md` at that commit. This comparison does not establish approval or chronology of every difference; do not replace the current specification with that copy.

## Responsibilities

- Abolfazl: architecture, integration, technical coordination and review.
- Ilia and Yahya: frontend and UI/UX.
- Mohammad Hossein: backend and modularization.
- Company management: business requirements and product decisions.

## Status and priorities

The approved UI is a prototype: its browser-local data and simulated equipment are not operational integration. Web, Terminal, PDA, site server, Cloud and contracts exist, but end-to-end operational readiness is not established by visual approval or historical test reports. Preserve the approved UI and integrate the existing code against approved rules and contracts. The current [active pilot roadmap](roadmap.md) defines the restricted execution order under DEC-MVP-001. The previous priorities are historical; production acceptance and all applicable engineering requirements remain unchanged.

## Questions and discrepancies

- Specification section 13.12 says Version 1 UI language is English; the change record documents a Persian sidebar and existing project guidance requires RTL. Confirm the intended language and locale scope with management; do not silently rewrite the specification.
- The change record distinguishes UI-only proposals and open UI/backend alignment from approved backend changes. Confirm the affected workflow rules before integrating them; visual/workflow approval does not by itself specify API or hardware behavior.
- Several numbered requests appear in both `open/` and `done/`. The folder guide describes historical verification and superseded stubs; inspect each pair and verification evidence before treating it as open or complete. Files in `needs-decision/` currently include resolved notices despite the directory name; read their contents.
- The historical roadmap and earlier UI-first sequence are retained as history. DEC-MVP-001 and the active pilot roadmap define current execution priority; review status before assigning work.
- The deployment guide and existing launcher describe a unified local run, but `launcher.mjs` and `seed-all-data.mjs` refer to absent `workspace/storemesh-*` paths. Docker paths are also flagged for review in the architecture and roadmap. Verify and repair separately before relying on those instructions.

## Documentation change control

Read the relevant specification, addenda, dated decisions and fix requests before changing behavior. Record the decision, decision maker, date, affected workflows, contracts, data and compatibility, and links to supporting evidence in the appropriate document and pull request. Preserve historical decisions and provenance; do not replace newer requirements with older copies. Escalate unresolved business questions to management and architecture/integration questions to Abolfazl. Coordinate UI/backend changes using the [change-control record](ui-backend-change-control.md); review documentation alongside code in the same change where applicable.

## Active single-product baseline (DEC-UI-001)

Figma remains the primary approved design/workflow authority. The current migration must leave one maintained executable Frontend, `apps/react-clients`, and one active Site Backend, `apps/site-server`, with PostgreSQL 17. No independent preview/demo/prototype runtime. Test and demonstrate the actual product with isolated synthetic data. Historical Figma code is retained only as a pinned design reference; the older prototype validation below documents the reference history, not the current development/startup path. The current acceptance gate requires actual source/build/launcher architecture evidence and visual/operational parity. See [UI change control](ui-backend-change-control.md#current-ui-parity-gate).

## Prototype validation

For the target commit, use Node.js 22 and npm, record their versions, and verify reproducible installation from `package-lock.json` (`npm ci --include=optional`), then run `npm run build` in `apps/figma-make-ui`. Start the development server bound only to localhost as shown in the [README](../README.md). In a browser smoke-test the prototype's Web, Terminal and PDA views; compare appearance and approved workflows with the applicable approved references and record visual and workflow regressions, evidence, environment and limitations. Clearly identify simulated devices and browser-local prototype data; neither represents server-validated operational data. Record actual results and do not claim checks were run without evidence.

## Frontend CI

The [frontend-ci workflow](../.github/workflows/frontend-ci.yml) is configured in this proposed change to run for pull requests targeting `main` and pushes to `main` and `team/development`, without path filters. On Ubuntu with Node.js 22, it caches npm using the prototype lockfile, installs optional dependencies with `npm ci --include=optional`, runs `npm audit --audit-level=high`, and builds `apps/figma-make-ui`. Each step must succeed. It is separate from the existing backend CI and does not replace browser, visual, workflow, hardware or operational acceptance. Branch protection is not asserted to be enabled.

## Prototype technical debt

The current Vite build warns that `vite.config.ts` uses `__dirname` and a JSON import without import attributes, which are incompatible with the planned future native config loader default. The production JavaScript bundle also exceeds Vite’s 500 kB minified chunk warning threshold. Review configuration compatibility and bundle splitting separately; these warnings are not evidence of a failed build.

Legacy root launchers and prototype scripts target the separate `workspace/figma-make-ui-prototype` source and still use pnpm; they do not install or build `apps/figma-make-ui` and are not the npm workflow for this checkout.

## Stable Development Baseline acceptance

The development baseline must be reproducible from identified sources with documented setup and a successful production build, visually approved against the applicable references, and suitable for team collaboration through the documented contribution and review process. Complete and record the prototype validation above, identify known limitations and unresolved decisions, and retain the engineering and change-specific requirements in [CONTRIBUTING](../CONTRIBUTING.md) and [agent rules](../AGENTS.md). Acceptance of this baseline does not establish operational completeness or production readiness.

## Production Release acceptance

In addition to the applicable development baseline criteria, a production candidate needs reviewed changes against current `main`, approved requirements and visual/workflow acceptance, documented resolution of applicable open decisions, and all applicable [roadmap Go/No-Go criteria](roadmap.md). This includes full site-server and Cloud tests against real PostgreSQL 17 with `DATABASE_URL` and zero skips, applicable contract, client and end-to-end tests, production security configuration, and factory tests of scanners, scales and printers. Record actual results, limitations and release approval. Historical test reports and simulated prototype behavior are not release evidence. No release or production readiness is asserted here.

## Team development policy (updated 2026-12-26)

Under [DEC-GIT-003](desicion.md#dec-git-003--feature-branches-to-teamdevelopment-and-release-to-main), contributors and features branch from `team/development` (`feat/...`, `fix/...`, `docs/...`, `test/...`), complete a Fresh Review Session (`ultratruffle-quality`), and merge via Pull Request into `team/development` for integration and testing. Approved, tested changes are then promoted from `team/development` to `main` (production) via a release Pull Request. Direct commits or pushes to `main` or `team/development` are prohibited. See [docs/onboarding/](onboarding/README.md), [instructure.md](instructure.md), and [`.agents/skills/`](../.agents/skills/ultratruffle-core/SKILL.md). Stable Development and Production Release remain distinct acceptance levels above.

## Limited Operational Pilot (2026-12-13)

DEC-MVP-001 establishes a distinct acceptance level for a controlled single-site user evaluation with synthetic data, real Site API/PostgreSQL and integrated React clients. See the [pilot roadmap and gates](roadmap.md). This is not a reduction of Phase 4 or Production gates and not authority to use live operational data or release to production. Open business decisions remain pending, pilot dependencies must be approved or kept inaccessible, and prototype simulation is never operational hardware evidence.
