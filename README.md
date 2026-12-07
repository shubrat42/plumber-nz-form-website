# NZ Plumber — Plumbing Enquiry Form

A production-ready, single-page plumbing enquiry form for a New Zealand plumbing
business. Customers can describe the job, choose services, set urgency and a
preferred date, and attach multiple photos or PDFs in one submission.

The interface is intentionally **form-only**: there is no marketing site,
navigation or extra pages. On desktop the whole form is designed to fit on one
screen; on mobile it stacks and scrolls naturally.

**Stack:** Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Supabase
(Postgres + Storage) · Vercel.

---

## Features

- Single-screen, responsive enquiry form with navy/cyan styling.
- NZ-specific phone validation (`+64`), `en-GB`-style dates (`DD/MM/YYYY`) and
  `Pacific/Auckland` time handling (NZST/NZDT).
- All requested fields:
  - Full name, email, NZ phone, property address, suburb/city, preferred contact
    method.
  - 12 selectable plumbing services, property type, description, urgency and
    preferred service date.
- Multiple file upload with:
  - Drag-and-drop and repeated file picking.
  - Image thumbnails, PDF icons, file names and sizes.
  - Individual removal, per-file and overall upload states.
  - Client **and** server validation of MIME type, extension, size and count.
  - Configurable limits (defaults: 8 files, 10 MB each, 32 MB total).
- Direct-to-Supabase signed uploads, so large photos don't hit Vercel's request
  body limit and the service-role key never reaches the browser.
- Server-side Zod validation, honeypot spam protection, basic rate limiting and
  same-origin checks.
- Private Storage bucket and RLS policies — no anonymous database or bucket
  reads.
- Success screen with an enquiry reference and NZ-local submission time.
- Clear-form confirmation, loading states, inline errors and accessible labels.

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
  │  3. POST /api/enquiries (fields + signed upload token)
  ▼
Next.js route handler  ── re-validates + checks files exist ──► Supabase Postgres
                                                                 (service role)
```

- The browser never receives `SUPABASE_SERVICE_ROLE_KEY`.
- Upload URLs and the submission token expire after **1 hour**.
- The signed token binds the exact storage paths to one submission; the enquiry
  endpoint does not accept arbitrary paths from the client.
- If the database insert fails, uploaded objects are removed to avoid orphans.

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

| Command             | Purpose                          |
| ------------------- | -------------------------------- |
| `npm run dev`       | Start the local dev server       |
| `npm run build`     | Production build                 |
| `npm run start`     | Run the production build         |
| `npm run lint`      | ESLint                           |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |

---

## 2. Supabase setup

1. Create a project at [supabase.com](https://supabase.com). For New Zealand
   customers, choose the **Sydney** region for the lowest latency.
2. Open **SQL Editor** and run
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
   This creates:
   - The `public.enquiries` table, indexes and `updated_at` trigger.
   - The `enquiry_status` enum.
   - RLS policies for staff access.
   - The private `enquiry-attachments` bucket with MIME/size limits.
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

### Staff access (optional)

The API writes enquiries with the service role, bypassing RLS. To read enquiries
in the Supabase dashboard or from an authenticated staff UI, give the staff user
an `app_metadata.role` of `admin`:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || '{"role":"admin"}'::jsonb
where email = 'staff@example.co.nz';
```

Then sign in as that user. The included RLS policies allow `select` and `update`
on `enquiries`, and `select`/`delete` on storage objects in the bucket, only for
`role = "admin"`. There are deliberately **no anonymous INSERT policies** — the
public form goes through the server API.

If you do not need dashboard access, leave everything as-is; the service role
still works.

---

## 3. Environment variables

| Variable                        | Required | Exposure | Purpose                                            |
| ------------------------------- | -------- | -------- | -------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Yes      | Browser  | Supabase project URL                               |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes      | Browser  | Anon key used for signed uploads                   |
| `SUPABASE_SERVICE_ROLE_KEY`     | Yes      | Server   | Sign uploads, insert enquiries, verify storage      |
| `UPLOAD_SIGNING_SECRET`         | No*      | Server   | HMAC secret for submission tokens                  |
| `NEXT_PUBLIC_MAX_FILES`         | No       | Browser  | Max attachments (default `8`)                      |
| `NEXT_PUBLIC_MAX_FILE_MB`       | No       | Browser  | Max size per file (default `10`)                   |
| `NEXT_PUBLIC_MAX_TOTAL_MB`      | No       | Browser  | Max total upload size (default `32`)               |

\* Falls back to `SUPABASE_SERVICE_ROLE_KEY`, but a dedicated secret is
recommended.

If you change limits, keep the Supabase bucket `file_size_limit` in
`0001_init.sql` in sync (or update the bucket in the dashboard). Total size and
file count are enforced by the API.

---

## 4. Database schema

`public.enquiries`:

| Column                     | Type               | Notes                                        |
| -------------------------- | ------------------ | -------------------------------------------- |
| `id`                       | `uuid`             | Primary key                                  |
| `reference`                | `text`             | Generated, e.g. `ENQ-4F2A9C31`               |
| `full_name`                | `text`             | Required, 2–100 characters                   |
| `email`                    | `text`             | Required, lowercased                         |
| `phone`                    | `text`             | Required, E.164 (`+64…`)                     |
| `property_address`         | `text`             | Required                                     |
| `suburb_city`              | `text`             | Optional                                     |
| `preferred_contact_method` | `text`             | `Phone` or `Email`                           |
| `services`                 | `text[]`           | One or more of the 12 services               |
| `property_type`            | `text`             | Residential / Commercial / Industrial / Other |
| `description`              | `text`             | 10–2,000 characters                          |
| `urgency`                  | `text`             | Emergency / Urgent / Within a Few Days / Flexible |
| `preferred_date`           | `date`             | Optional, NZ local date                      |
| `attachments`              | `jsonb`            | `[{ path, name, type, size }]`               |
| `status`                   | `enquiry_status`   | Defaults to `new`                            |
| `submitted_at`             | `timestamptz`      | Defaults to `now()`                          |
| `updated_at`               | `timestamptz`      | Trigger-maintained                           |

Suggested status workflow: `new → reviewing → scheduled → completed`, with
`archived` for old records.

### Attachment URLs

The bucket is private, so files are stored as **paths**, not permanent public
URLs. Staff can generate a short-lived signed URL when needed:

```ts
const { data } = await supabase.storage
  .from("enquiry-attachments")
  .createSignedUrl(attachment.path, 60 * 60); // 1 hour
```

`attachment.path` looks like `2026/12/<uuid>.jpg`; the original customer filename
is preserved separately in the database.

---

## 5. New Zealand specifics

- **Phone:** accepts `021 123 4567`, `03 123 4567`, `+64 21 123 4567` and
  `64 21 123 4567`, validates with `libphonenumber-js`, and stores E.164.
- **Dates:** the date picker stores ISO `YYYY-MM-DD`; the interface labels it
  `DD/MM/YYYY`; the server rejects dates before today in New Zealand.
- **Time zone:** success timestamps use `Pacific/Auckland` and display `NZST` or
  `NZDT` automatically.
- **Locale:** `lang="en-NZ"`, `en_NZ` Open Graph locale, NZD-style copy.
- **Country code:** the phone field has a fixed `+64` prefix.

---

## 6. Deployment on Vercel

1. Push this repository to GitHub.
2. In Vercel, **Add New → Project** and import the repo. The framework is
   detected as Next.js; no build overrides are needed.
3. Add the environment variables from `.env.example` for **Production**,
   **Preview** and **Development**. Use the Supabase service key only as a
   server-side variable.
4. Deploy. Vercel will run `next build`.
5. Submit a test enquiry and confirm:
   - A row appears in `public.enquiries`.
   - Files appear under `enquiry-attachments/YYYY/MM/`.
   - The success screen shows a reference.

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
- No customer IP addresses are stored. User agents are not stored by default.
- If a database insert fails after upload, files are removed automatically.
- For customer data retention, schedule a Supabase cron job or manual cleanup of
  old enquiries and their storage objects.

---

## 8. Customising

- **Brand:** the placeholder name “NZ Plumber”, copy and licensing claims live in
  `src/app/page.tsx`, `src/app/layout.tsx` and `src/components/success-panel.tsx`.
  Replace them with the client's real trading name and credentials.
- **Colours:** design tokens are in `src/app/globals.css` under `@theme`.
- **Services/urgency/property types:** update the arrays in
  `src/lib/validation.ts`, the service chips follow automatically, and update the
  database `CHECK` constraints in the migration.
- **Limits:** environment variables plus the bucket limit in the migration.
- **Email notifications:** the stack optionally supports Resend, but no
  notification provider is configured. Add a Supabase Database Webhook or an
  Edge Function if the team wants email alerts.

---

## 9. Troubleshooting

| Symptom                                        | Likely cause                                                      |
| ---------------------------------------------- | ----------------------------------------------------------------- |
| “Online enquiries are temporarily unavailable” | Missing/invalid Supabase env vars                                 |
| Upload fails with 403/404                      | Bucket missing/private policy changed; rerun the migration        |
| `new row violates row-level security policy`   | Request is not using the service role key                         |
| Attachments upload but enquiry insert fails    | `enquiries` table/schema missing; check server logs               |
| Date rejected                                  | Chosen date is before today in `Pacific/Auckland`                 |
| Files silently skipped                         | Wrong type/extension, over limits, or duplicate of an attached file |

Server-side errors are logged with the prefixes `[uploads]` and `[enquiries]` in
the Vercel function logs.

---

## Project structure

```
src/
  app/
    api/enquiries/route.ts   # validate fields/token, insert enquiry
    api/uploads/route.ts     # validate files, issue signed upload URLs
    globals.css              # Tailwind theme + shared field styles
    layout.tsx               # fonts, metadata, en-NZ
    page.tsx                 # page shell + form-only layout
  components/
    enquiry-form.tsx         # form state, validation, submit orchestration
    file-uploader.tsx        # drag/drop, thumbnails, removal
    form-controls.tsx        # reusable fields and selectors
    success-panel.tsx        # confirmation screen
  lib/
    api.ts                   # rate limit, origin check, JSON helper
    files.ts                 # file validation and storage paths
    form-config.ts           # limits/constants
    nz.ts                    # NZ phone/date/time helpers
    supabase/                # server admin + browser upload clients
    upload-token.ts          # signed submission tokens
    validation.ts            # Zod schemas and option lists
supabase/migrations/0001_init.sql
```
