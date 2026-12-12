# Agent instructions

Read [root instructions](../AGENTS.md), [onboarding](instructure.md), [baseline](project-baseline.md), relevant specifications, decisions and nested instructions before changing anything. Inspect `git status --short --branch` and the existing diff first. Preserve all user changes and other worktrees. Never automatically stash, reset, clean, overwrite, migrate changes or rewrite history.

Ordinary team agents work only on `team/development`. Do not create branches; a local tracking branch for the existing remote `team/development` is the sole exception. Do not commit, push, merge or deploy without explicit user authorization. Coordinate scope and shared files with Abolfazl; do not make business decisions or change unrelated work. Use fetch and fast-forward-only pull only when safe; if changes or conflicts prevent synchronization, stop and ask Abolfazl. Review the diff, run applicable checks from [CONTRIBUTING](../CONTRIBUTING.md), update the task register and journal with actual evidence, including failures, skipped checks and limitations.

## Phase 0 infrastructure assessment — owner-authorized exception

شاخه موجود `feat/infrastructure-foundation` برای ارزیابی مالک‌مجاز است؛ سیاست شاخه مشترک اعضای عادی برقرار است. محدوده و دروازه مصوب در [تصمیم‌ها](desicion.md#dec-inf-001--تصمیم-معماری-phase-0) و شواهد در [گزارش](journal.md#2026-12-10--phase-0-infrastructure-discovery) ثبت شده‌اند. هیچ تغییری در UI، قرارداد یا کد در Phase 0 مجاز نیست.

## پذیرش Phase 1

مالک Phase 1 را فقط برای توسعه محلی تک‌سایتی پذیرفته است؛ جزئیات و محدودیت‌ها در [تصمیم‌ها](desicion.md) و [وضعیت](status.md) ثبت شده‌اند. این پذیرش مجوز شروع Phase 2، انتشار، ادغام قابلیت‌های معوق یا تغییر سیاست شاخه و نیاز به مجوز صریح commit نیست.

## Phase 2 local development

The owner authorized single-site local infrastructure work on `feat/infrastructure-foundation`. Preserve the Phase 1 checkpoint and deferred product decisions. Use [local-development.md](local-development.md) for the new environment; existing multi-site and Cloud configurations remain separate. Do not infer production readiness or approval to start Phase 3.

Owner accepted Phase 2 for local single-site development only. This acceptance does not authorize Phase 3, production use, Cloud runtime, UI integration or deferred Backend features. See [decision record](desicion.md) and [status](status.md).

## Phase 3 database lifecycle

The owner authorized local database lifecycle implementation, not acceptance or Phase 4. Preserve Phase 1/2, existing data and deferred product decisions. See [local database lifecycle](local-development.md#database-lifecycle) and the evidence and limitations in the status and journal.

Owner accepted Phase 3 for local single-site development only. Preserve existing volumes and backups, use isolated restore, and do not infer production disaster-recovery readiness or authorization for Phase 4. Deferred product and integration decisions remain open.
