---
name: ultratruffle-infrastructure
description: "Operate, debug, or review local dev runtimes, Docker/Compose, environment configs, toolchains, CI/CD pipelines, health checks, backups, and release preparation across UltratruffleCO projects. Pair with ultratruffle-core and ultratruffle-quality; never infer deployment or publication permission."
---
# UltratruffleCO Infrastructure & Runtime

## Required context
Apply `ultratruffle-core`. Read the repository's runtime documentation, Docker/Compose files, CI workflows, manifests/lockfiles, and `.env.example` templates. Inspect active ports, containers, volumes, and target environment boundaries before running changes.

## Workflow and constraints
1. **Canonical Runtime & Toolchain:** Use the repository's official runtime setup, package manager, and checked-in lockfiles. Diagnose version or build conflicts at the root cause rather than silently upgrading dependencies or regenerating lockfiles.
2. **Resource Isolation & Safety:** Reproduce runtime or deployment issues using isolated synthetic data and unique project/volume names. Preserve existing containers, volumes, local databases, logs, and other worktrees. Never delete volumes/data or expose real credentials, tokens, or `.env` secrets.
3. **CI/CD Root-Cause Fixes:** When diagnosing CI failures, identify the exact commit/branch, failing job, and failing step. Fix the root cause; never disable linters, tests, or security gates merely to turn CI green.
4. **Health, Readiness & Recovery:** Verify reproducible install/build, service startup, health/readiness endpoints, graceful restart, and persistence where affected. Document backup/restore and rollback steps for any stateful or schema-touching operational change.
5. **Release Authorization:** Preparing release notes, checklists, or candidate checks does not authorize tagging, merging to `main`, or deploying. Production deploys, DNS/hosting changes, and secret rotations require separate explicit authorization.

## Output / acceptance
Return environment details, affected services/configs, exact commands run with pass/fail/skip/blocked counts, readiness/CI evidence, rollback steps, and explicit blockers. Clearly distinguish local readiness from CI pass, release approval, and production deployment.
