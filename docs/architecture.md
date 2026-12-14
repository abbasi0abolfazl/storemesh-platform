# معماری فنی و ساختار Monorepo پروژه StoreMesh

## ۱. نمای کلی معماری چندسایتی (Multi-Site Offline-First)

سامانه **StoreMesh** برای کارخانه‌های فرآوری و سردخانه‌ای (سایت‌های **ایران**، **دبی** و **رم**) طراحی شده است. اصل کلیدی معماری این است که **هر سایت کارخانه مستقل از اینترنت کار می‌کند** و تمام رویدادهای عملیاتی پس از ثبت قطعی محلی، از طریق الگوی **Transactional Outbox** به سرویس ابری مرکزی (`apps/cloud`) ارسال می‌شوند.

```mermaid
graph TD
    subgraph Clients["رابط‌های کاربری رسمی (apps/react-clients — DEC-UI-001)"]
        WEB["Web Operations<br/>apps/react-clients (8080)"]
        TERM["Station Terminal<br/>apps/react-clients (8081)"]
        PDA["Handheld PDA<br/>apps/react-clients (8082)"]
    end

    subgraph Site["سایت محلی کارخانه (Offline-First)"]
        API["Site Server<br/>apps/site-server (Node 22 / 3000)"]
        DB[(PostgreSQL 17 / JsonRepository)]
        OUTBOX["OutboxPublisher<br/>Backoff 1s-300s + Dead Letter"]
    end

    subgraph Central["سرویس ابری مرکزی"]
        CLOUD["Cloud Aggregator<br/>apps/cloud (4000)"]
        CDB[(Cloud PostgreSQL / JsonEventRepo)]
    end

    WEB -->|REST + JWT + Idempotency-Key| API
    TERM -->|REST + Scanner/Scale| API
    PDA -->|REST + OfflineQueue| API
    API --> DB
    API --> OUTBOX
    OUTBOX -->|Schema v2 Events| CLOUD
    CLOUD --> CDB
```

---

## ۲. ساختار پوشه‌های Monorepo (`storemesh-platform`)

| مسیر | نقش فنی | تکنولوژی / وضعیت |
|---|---|---|
| `apps/site-server/` | هسته قوانین دامین، احراز هویت، Audit، Outbox و Repositoryها (تنها Backend فعال پایلوت) | Node.js ESM (`>=20`) + `pg` + Migrationهای `001`–`083` |
| `apps/react-clients/` | **تنها Frontend رسمی محصول (`DEC-UI-001`)**: سه سرویس مستقیم و مستقل Web (`8080`)، Terminal (`8081`) و PDA (`8082`) بدون Hub | React 19 + TypeScript + Tailwind v4 + Vite 8 + `pnpm` |
| `apps/cloud/` | تجمیع رویدادهای چندسایتی، وضعیت سلامت سایت‌ها و خروجی CSV/NDJSON (غیرفعال در runtime پایلوت) | Node.js ESM + `pg` / `JsonEventRepository` |
| `apps/figma-make-ui/` | **مرجع طراحی پین‌شده (تاریخی / غیرعملیاتی)**؛ مسیر موازی توسعه محصول نیست | React 19 + Vite (فقط مرجع طراحی) |
| `apps/web/`, `apps/terminal/`, `apps/pda/` | کلاینت‌های کلاسیک (صرفاً برای سازگاری و مرجع تاریخی؛ در مسیر رسمی MVP اجرا نمی‌شوند) | Vanilla JS ES Modules |
| `packages/contracts/` | قراردادهای OpenAPI 3.1 (`storemesh.yaml` و `storemesh-cloud.yaml`) + Parity | ۸۰ تست + بررسی تطابق ۱۶۹ مسیر Site و ۸ مسیر Cloud |
| `infrastructure/local/` | Docker Compose تک‌سایت محلی (PostgreSQL 17 + `site-server`، بدون Cloud) | مالک Backend و DB در پایلوت (`DEC-MVP-001`) |
| `e2e/` | تست‌های HTTP سرتاسری چندسایتی و سلامت سرویس‌ها | Node test runner |
| `docs/` | مستندات معماری، ممیزی، کنترل تغییر (`ui-backend-change-control.md`)، قواعد دامین و وضعیت | `status.md`, `journal.md`, `desicion.md`, `roadmap.md` |
| `scripts/` + `launcher.mjs` | مدیریت چرخه DB (`dev.mjs` / `db-lifecycle.mjs`) و لانچر ۳ سرویس Frontend رسمی (`launcher.mjs`) | Node.js + Bash |

---

## ۳. لایه‌های ذخیره‌سازی و همگام‌سازی

1. **PostgreSQL 17 (`PostgresRepository`):**
   - قفل خوش‌بینانه در سطح سایت از طریق جدول `site_state_versions` (`SELECT ... FOR UPDATE`).
   - تریگر `enforce_append_only_history()` در Migration شماره `068` برای جلوگیری از `UPDATE` و `DELETE` روی `audit_events` و `event_history_archive`.
   - آرشیو خودکار رویدادهای قدیمی‌تر از ۳۰ روز (`outbox`) و ۳۶۵ روز (`audit`) در `event_history_archive`.
2. **حالت محلی بدون دیتابیس (`JsonRepository`):**
   - مناسب توسعه و تست سریع با متغیر محیطی `DATA_FILE` (ذخیره اتمیک از طریق فایل موقت + `renameSync`).
3. **الگوی `OutboxPublisher`:**
   - ارسال دسته‌های تا ۱۰۰ رویداد با Backoff نمایی (`1s` تا `300s` + ±۲۰٪ jitter).
   - پس از ۵ خطا رویداد به `DEAD_LETTER` می‌رود و با اندپوینت بازیابی قابل ارسال مجدد است.
