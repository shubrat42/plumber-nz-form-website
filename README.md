# NZ Plumber — Plumber Registration Form

A production-ready, single-page **plumber business registration form** for a New
Zealand–based plumbing business. The link is shared with multiple plumbers; each
one opens it and submits their own business information, services, contact
details, website preferences and supporting files.

It is **not** a customer enquiry form.

The interface is intentionally **form-only**: there is no navbar, marketing page
or extra route. Every question has its own labelled input directly underneath it,
and sections are separated by clear headings. On desktop the layout pairs short
fields to stay compact; on mobile it stacks and scrolls naturally.

**Stack:** Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Supabase
(Postgres + Storage) · Vercel.

---

## Features

- Single-page registration form with the existing navy/cyan design system.
- Fields, each with its own labelled input:
  - Full name, business/company name, email, NZ contact number (`+64`),
    business address, city/suburb.
  - Services offered — 14 multi-select cards, including **Other**, which reveals
    a separate text input for additional services.
  - Business description, years of experience (number) and areas/regions served.
  - Website requirements — “Do you currently have a website?” (Yes/No) with a
    conditional existing-URL input, plus a preferred domain name field with the
    note that availability and registration must be checked.
  - Optional “anything else you would like us to know?” textarea.
- Multiple file upload with:
  - Drag-and-drop and repeated file picking in one submission.
  - Image thumbnails, PDF icons, file names and sizes.
  - Individual remove buttons, per-file and overall upload states.
  - Client **and** server validation of MIME type, extension, size and count.
  - Configurable limits (defaults: 8 files, 10 MB each, 32 MB total).
- Direct-to-Supabase signed uploads, so large photos don’t hit Vercel’s request
  body limit and the service-role key never reaches the browser.
- Server-side Zod validation, honeypot spam protection, basic rate limiting,
  same-origin checks and duplicate-submit prevention.
- Private Storage bucket and RLS policies — no anonymous database or bucket
  reads.
- Loading feedback with a progress bar, inline field errors, and a success screen
  showing the registration reference and the submission time in NZ time.
- Clear-form confirmation dialog and accessible labels / keyboard navigation.

Success message shown after a submission:

> Thank you! Your business information has been submitted successfully. We will
> review your details and get back to you shortly.

---

## Architecture

```
Browser
  │  1. POST /api/uploads  (file metadata + honeypot)
  ▼
Next.js route handler  ── validates + signs ──►  Supabase Storage
  │                                               (private bucket)
  │  2. PUT files to short-lived signed URLs (browser → Supabase)
  │
  │  3. POST /api/registrations (fields + signed upload token)
  ▼
Next.js route handler  ── re-validates + checks files exist ──► Supabase Postgres
                                                                 (service role)
```

- The browser never receives `SUPABASE_SERVICE_ROLE_KEY`.
- Upload URLs and the submission token expire after **1 hour**.
- The signed token binds the exact storage paths to one submission; the
  registration endpoint does not accept arbitrary paths from the client.
- If the database insert fails, uploaded objects are removed to avoid orphans.
- The submit button is disabled while a submission is in flight, and the
  endpoint rate-limits repeat submissions from the same IP.

---

## 1. Local setup

Requirements: Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local
# fill in the Supabase values described below
npm run dev
```

Open <http://localhost:3000>.

Without Supabase environment variables the page still renders, but submitting
returns a friendly “temporarily unavailable” message.

### Scripts

| Command             | Purpose                           |
| ------------------- | --------------------------------- |
| `npm run dev`       | Start the local dev server        |
| `npm run build`     | Production build                  |
| `npm run start`     | Run the production build          |
| `npm run lint`      | ESLint                            |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |

---

## 2. Supabase setup

1. Create a project at [supabase.com](https://supabase.com). For New Zealand
   users, choose the **Sydney** region for the lowest latency.
2. Open **SQL Editor** and run
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
   This creates:
   - The `public.plumber_registrations` table, indexes and `updated_at` trigger.
   - The `registration_status` enum.
   - RLS policies for staff access.
   - The private `plumber-attachments` bucket with MIME/size limits.
3. In **Project Settings → API**, copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` / publishable key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` / secret key → `SUPABASE_SERVICE_ROLE_KEY`
4. Add a long random value for `UPLOAD_SIGNING_SECRET`
   (`openssl rand -base64 32`).
5. Verify the bucket exists under **Storage** and is **private**. The migration
   creates it with a 10 MB object limit and allows only JPG, PNG, WEBP and PDF.

> Never expose the service-role key in client code, screenshots or `NEXT_PUBLIC_*`
> variables. It is only imported by `src/lib/supabase/admin.ts` (server-only).

> **Coming from the earlier enquiry version?** The original schema used an
> `enquiries` table and `enquiry-attachments` bucket. This migration creates the
> new objects and leaves the old ones untouched; uncomment the cleanup block at
> the end of the file to drop them if you no longer need that data.

### Staff access (optional)

The API writes registrations with the service role, bypassing RLS. To read
registrations in the Supabase dashboard or from an authenticated staff UI, give
the staff user an `app_metadata.role` of `admin`:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || '{"role":"admin"}'::jsonb
where email = 'staff@example.co.nz';
```

Then sign in as that user. The included RLS policies allow `select` and `update`
on `plumber_registrations`, and `select`/`delete` on storage objects in the
bucket, only for `role = "admin"`. There are deliberately **no anonymous INSERT
policies** — the public form goes through the server API.

---

## 3. Environment variables

| Variable                        | Required | Exposure | Purpose                                       |
| ------------------------------- | -------- | -------- | --------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Yes      | Browser  | Supabase project URL                          |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes      | Browser  | Anon key used for signed uploads              |
| `SUPABASE_SERVICE_ROLE_KEY`     | Yes      | Server   | Sign uploads, insert rows, verify storage     |
| `UPLOAD_SIGNING_SECRET`         | No*      | Server   | HMAC secret for submission tokens             |
| `NEXT_PUBLIC_MAX_FILES`         | No       | Browser  | Max attachments (default `8`)                 |
| `NEXT_PUBLIC_MAX_FILE_MB`       | No       | Browser  | Max size per file (default `10`)              |
| `NEXT_PUBLIC_MAX_TOTAL_MB`      | No       | Browser  | Max total upload size (default `32`)          |

\* Falls back to `SUPABASE_SERVICE_ROLE_KEY`, but a dedicated secret is
recommended.

If you change limits, keep the Supabase bucket `file_size_limit` in
`0001_init.sql` in sync (or update the bucket in the dashboard). Total size and
file count are enforced by the API.

---

## 4. Database schema

`public.plumber_registrations`:

| Column                 | Type                  | Notes                                                  |
| ---------------------- | --------------------- | ------------------------------------------------------ |
| `id`                   | `uuid`                | Primary key                                            |
| `reference`            | `text`                | Generated, e.g. `REG-4F2A9C31`                         |
| `full_name`            | `text`                | Required, 2–100 characters                             |
| `business_name`        | `text`                | Required, 2–120 characters                             |
| `email`                | `text`                | Required, lowercased                                   |
| `phone`                | `text`                | Required, E.164 (`+64…`)                               |
| `business_address`     | `text`                | Required, 5–200 characters                             |
| `city_suburb`          | `text`                | Required                                               |
| `services`             | `text[]`              | One or more of the 14 services                         |
| `other_services`       | `text`                | Required only when `services` contains `Other`         |
| `business_description` | `text`                | Required, 20–2,000 characters                          |
| `years_experience`     | `smallint`            | Required, 0–70                                         |
| `service_areas`        | `text`                | Required, areas/regions served                         |
| `has_website`          | `boolean`             | Yes/No answer                                          |
| `website_url`          | `text`                | Present only when `has_website` is true                |
| `preferred_domain`     | `text`                | Requested domain, e.g. `xyzplumber.nz`                 |
| `additional_info`      | `text`                | Optional, up to 2,000 characters                       |
| `attachments`          | `jsonb`               | `[{ path, name, type, size }]`                         |
| `status`               | `registration_status` | Defaults to `new`                                      |
| `submitted_at`         | `timestamptz`         | Defaults to `now()`                                    |
| `updated_at`           | `timestamptz`         | Trigger-maintained                                     |

The table enforces the conditionals in the database as well as in the app:

- `other_services_requires_other` — free text is only allowed when `Other` is in
  `services`.
- `website_url_matches_flag` — a URL is required when `has_website` is true and
  forbidden when it is false.

Suggested status workflow: `new → reviewing → contacted → approved`, with
`archived` for old records.

**Domains are never purchased or registered** by this application. The preferred
domain is stored as a request and must be checked manually.

### Attachment URLs

The bucket is private, so files are stored as **paths**, not permanent public
URLs. Staff can generate a short-lived signed URL when needed:

```ts
const { data } = await supabase.storage
  .from("plumber-attachments")
  .createSignedUrl(attachment.path, 60 * 60); // 1 hour
```

`attachment.path` looks like `2026/12/<uuid>.jpg`; the original filename is
preserved separately in the database.

---

## 5. New Zealand specifics

- **Phone:** accepts `021 123 4567`, `03 123 4567`, `+64 21 123 4567` and
  `64 21 123 4567`, validates with `libphonenumber-js`, and stores E.164.
- **Time zone:** submission timestamps use `Pacific/Auckland` and display `NZST`
  or `NZDT` automatically.
- **Domain placeholder:** `xyzplumber.nz`, matching NZ’s `.nz` namespace.
- **Locale:** `lang="en-NZ"`, `en_NZ` Open Graph locale, NZD-style copy.
- **Country code:** the contact number field has a fixed `+64` prefix.

---

## 6. Deployment on Vercel

1. Push this repository to GitHub.
2. In Vercel, **Add New → Project** and import the repo. The framework is
   detected as Next.js; no build overrides are needed.
3. Add the environment variables from `.env.example` for **Production**,
   **Preview** and **Development**. Use the Supabase service key only as a
   server-side variable.
4. Deploy. Vercel will run `next build`.
5. Submit a test registration and confirm:
   - A row appears in `public.plumber_registrations`.
   - Files appear under `plumber-attachments/YYYY/MM/`.
   - The success screen shows a `REG-…` reference.

### CLI deployment

```bash
npm i -g vercel
vercel link
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add UPLOAD_SIGNING_SECRET production
vercel --prod
```

Repeat `vercel env add` for `preview`/`development` if required.

### Supabase free-tier pausing

Free-plan Supabase projects are paused after about a week of low database
activity: submissions would then fail until the project is resumed from the
dashboard. Projects on a **paid plan are never paused**, so upgrade the
organisation if this form will be shared with real plumbers. Data survives a
pause, and a paused project can be resumed for up to a year.

---

## 7. Security notes

- Service-role key is used only in server route handlers (`src/app/api/*` via
  `src/lib/supabase/admin.ts`, guarded with `server-only`).
- Uploads use short-lived signed URLs; the bucket is private.
- Server re-validates file metadata, field values, MIME types and the signed
  submission token. Uploaded objects are checked for existence before insert.
- Honeypot field (`companyWebsite`) plus server-side rejection.
- Same-origin checks on both API endpoints.
- In-memory rate limiting (12 upload sessions and 6 submissions per IP per 10
  minutes) is a first line of defence. On serverless it is per instance; combine
  it with Vercel WAF/Firewall or a durable limiter for high-traffic production.
- No submitter IP addresses are stored. User agents are not stored by default.
- If a database insert fails after upload, files are removed automatically.
- For data retention, schedule a Supabase cron job or manual cleanup of old
  registrations and their storage objects.

---

## 8. Customising

- **Brand:** the placeholder name “NZ Plumber” and the copy live in
  `src/app/page.tsx`, `src/app/layout.tsx` and
  `src/components/success-panel.tsx`. Replace them with the client’s real
  trading name and wording.
- **Colours:** design tokens are in `src/app/globals.css` under `@theme`.
- **Services:** update `SERVICES` in `src/lib/validation.ts`, the selector follows
  automatically, and update the `services` CHECK constraint in the migration.
- **Limits:** environment variables plus the bucket limit in the migration.
- **Email notifications:** no notification provider is configured. Add a Supabase
  Database Webhook or an Edge Function if the team wants an alert per
  registration.

---

## 9. Troubleshooting

| Symptom                                            | Likely cause                                                          |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| “Online registrations are temporarily unavailable”  | Missing/invalid Supabase env vars                                     |
| Upload fails with 403/404                          | Bucket missing/private policy changed; rerun the migration            |
| `new row violates row-level security policy`       | Request is not using the service role key                             |
| Attachments upload but the insert fails            | `plumber_registrations` table/schema missing; check server logs       |
| “Enter a domain like xyzplumber.nz”                | Domain is missing a dot or contains invalid characters                |
| Files silently skipped                             | Wrong type/extension, over limits, or duplicate of an attached file   |

Server-side errors are logged with the prefixes `[uploads]` and
`[registrations]` in the Vercel function logs.

---

## Project structure

```
src/
  app/
    api/registrations/route.ts  # validate fields/token, insert registration
    api/uploads/route.ts        # validate files, issue signed upload URLs
    globals.css                 # Tailwind theme + shared field styles
    layout.tsx                  # fonts, metadata, en-NZ
    page.tsx                    # page shell + form-only layout
  components/
    registration-form.tsx       # form state, validation, submit orchestration
    file-uploader.tsx           # drag/drop, thumbnails, removal
    form-controls.tsx           # reusable fields and selectors
    success-panel.tsx           # confirmation screen
  lib/
    api.ts                      # rate limit, origin check, JSON helper
    files.ts                    # file validation and storage paths
    form-config.ts              # limits/constants
    nz.ts                       # NZ phone/date/time helpers
    supabase/                   # server admin + browser upload clients
    upload-token.ts             # signed submission tokens
    validation.ts               # Zod schemas and option lists
supabase/migrations/0001_init.sql
```
