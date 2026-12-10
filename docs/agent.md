# Agent instructions

Read [root instructions](../AGENTS.md), [onboarding](instructure.md), [baseline](project-baseline.md), relevant specifications, decisions and nested instructions before changing anything. Inspect `git status --short --branch` and the existing diff first. Preserve all user changes and other worktrees. Never automatically stash, reset, clean, overwrite, migrate changes or rewrite history.

Ordinary team agents work only on `team/development`. Do not create branches; a local tracking branch for the existing remote `team/development` is the sole exception. Do not commit, push, merge or deploy without explicit user authorization. Coordinate scope and shared files with Abolfazl; do not make business decisions or change unrelated work. Use fetch and fast-forward-only pull only when safe; if changes or conflicts prevent synchronization, stop and ask Abolfazl. Review the diff, run applicable checks from [CONTRIBUTING](../CONTRIBUTING.md), update the task register and journal with actual evidence, including failures, skipped checks and limitations.

## Phase 0 infrastructure assessment — owner-authorized exception

شاخه موجود `feat/infrastructure-foundation` برای ارزیابی مالک‌مجاز است؛ سیاست شاخه مشترک اعضای عادی برقرار است. محدوده و دروازه مصوب در [تصمیم‌ها](desicion.md#dec-inf-001--تصمیم-معماری-phase-0) و شواهد در [گزارش](journal.md#2026-12-10--phase-0-infrastructure-discovery) ثبت شده‌اند. هیچ تغییری در UI، قرارداد یا کد در Phase 0 مجاز نیست.

## پذیرش Phase 1

مالک Phase 1 را فقط برای توسعه محلی تک‌سایتی پذیرفته است؛ جزئیات و محدودیت‌ها در [تصمیم‌ها](desicion.md) و [وضعیت](status.md) ثبت شده‌اند. این پذیرش مجوز شروع Phase 2، انتشار، ادغام قابلیت‌های معوق یا تغییر سیاست شاخه و نیاز به مجوز صریح commit نیست.
