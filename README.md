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

**Stack:** Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Resend (email
delivery) · Vercel. There is no database and no storage service — every
submission is emailed to the business owner with the attached files.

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
  - Optional “anything else you would like to know?” textarea.
- Multiple file upload with:
  - Drag-and-drop and repeated file picking in one submission.
  - Image thumbnails, PDF icons, file names and sizes.
  - Individual remove buttons, per-file and overall upload states.
  - Client **and** server validation of MIME type, extension, size and count.
  - Configurable limits (defaults: 8 files, 4 MB each, 4 MB total).
- The whole registration — fields and files — is sent in one request and
  delivered by email, so there is no database, bucket or signed-URL dance.
- Server-side Zod validation, honeypot spam protection, basic rate limiting,
  same-origin checks and duplicate-submit prevention.
- Loading feedback with a real upload progress bar, inline field errors, and a
  success screen showing the registration reference and the submission time in
  NZ time.
- Clear-form confirmation dialog and accessible labels / keyboard navigation.

Success message shown after a submission:

> Thank you! Your business information has been submitted successfully. We will
> review your details and get back to you shortly.

---

## Architecture

```
Browser
  │  POST /api/registrations   (multipart: fields JSON + files + honeypot)
  ▼
Next.js route handler
  │  Zod validation → file validation → HTML email with attachments
  ▼
Resend API  ──►  owner's inbox (Reply-To = the plumber's email address)
```

- No database and no object storage: the email inbox **is** the record.
- The API key stays server-side; the browser never sees it.
- The submit button is disabled while a submission is in flight, and the
  endpoint rate-limits repeat submissions from the same IP.
- If email delivery fails, the user gets a clear error and can retry; nothing is
  silently lost except the attempt itself.

### Why the 4 MB attachment limit

The combined request body (form fields plus files) is capped at **4 MB** so it
stays under the 4.5 MB request-body limit of Vercel Functions. Raising it above
that requires moving files to object storage (the previous Supabase setup) or
uploading them directly from the browser to a third-party service.

---

## 1. Local setup

Requirements: Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local
# fill in RESEND_API_KEY (see below)
npm run dev
```

Open <http://localhost:3000>.

Without `RESEND_API_KEY` the page still renders, but submitting returns the
friendly “temporarily unavailable” message.

### Scripts

| Command             | Purpose                           |
| ------------------- | --------------------------------- |
| `npm run dev`       | Start the local dev server        |
| `npm run build`     | Production build                  |
| `npm run start`     | Run the production build          |
| `npm run lint`      | ESLint                            |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |

---

## 2. Email setup (Resend)

1. Create a free account at [resend.com](https://resend.com) **using the address
   that should receive registrations** — it defaults to
   `shubratphatkure25@gmail.com` in `src/lib/email.ts`.
2. In **API Keys**, create a key with *Sending access* and copy it into
   `RESEND_API_KEY`.
3. That is enough to go live with the shared `onboarding@resend.dev` sender.
   Resend only delivers that sender to the address that owns the Resend account,
   which is exactly the owner here.
4. **Later, when the owner has a domain** (e.g. `plumbernz.co.nz`): verify it in
   Resend → **Domains**, then set `MAIL_FROM` to something like
   `NZ Plumber <registrations@plumbernz.co.nz>`. Only then can registrations be
   sent to a different address (e.g. a Gmail the owner does not sign up with).

Free plan limits: 3,000 emails/month, 100/day — far beyond what this form needs.

Changing the recipient: set `REGISTRATION_NOTIFICATION_EMAIL` (or edit
`DEFAULT_NOTIFICATION_EMAIL` in `src/lib/email.ts`).

---

## 3. Environment variables

| Variable                          | Required | Exposure | Purpose                                              |
| --------------------------------- | -------- | -------- | ---------------------------------------------------- |
| `RESEND_API_KEY`                  | Yes      | Server   | Sends the registration email                          |
| `REGISTRATION_NOTIFICATION_EMAIL` | No       | Server   | Owner inbox (default `shubratphatkure25@gmail.com`)   |
| `MAIL_FROM`                       | No       | Server   | From address (default `onboarding@resend.dev` sender) |
| `NEXT_PUBLIC_MAX_FILES`           | No       | Browser  | Max attachments (default `8`)                         |
| `NEXT_PUBLIC_MAX_FILE_MB`         | No       | Browser  | Max size per file (default `4`)                       |
| `NEXT_PUBLIC_MAX_TOTAL_MB`        | No       | Browser  | Max total attachment size (default `4`)               |

Keep the total at or below **4** unless you move uploads off the request body;
see “Why the 4 MB attachment limit” above.

---

## 4. What the owner receives

An email per registration containing:

- Subject: `New plumber registration — <business name> (REG-XXXXXXXX)`
- Every answered field, in a readable two-column table.
- The submission time in New Zealand time (NZST/NZDT).
- All uploaded files as real attachments.
- `Reply-To` set to the plumber’s email address, so the owner can answer
  directly from their mail client.

The reference (`REG-XXXXXXXX`) is generated when the email is accepted by
Resend and shown on the success screen, so the owner can match a plumber’s
reference against the email subject.

**Domains are never purchased or registered** by this application. The preferred
domain is only recorded as a request and must be checked manually.

Registration data lives in the owner’s mailbox. Keep an eye on the inbox quota,
and don’t delete registrations until the enquiry is closed.

---

## 5. New Zealand specifics

- **Phone:** accepts `021 123 4567`, `03 123 4567`, `+64 21 123 4567` and
  `64 21 123 4567`, validates with `libphonenumber-js`, and sends E.164.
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
3. Add `RESEND_API_KEY` for **Production**, **Preview** and **Development**
   (`REGISTRATION_NOTIFICATION_EMAIL` and `MAIL_FROM` are optional).
4. Deploy. Vercel will run `next build`.
5. Submit a test registration and confirm the email arrives at the owner inbox
   with the attachments and a `REG-…` reference.

### CLI deployment

```bash
npm i -g vercel
vercel link
vercel env add RESEND_API_KEY
vercel --prod
```

Repeat `vercel env add` for each environment you use.

---

## 7. Security notes

- The API key is used only in the server route handler (`src/lib/email.ts`,
  guarded with `server-only`).
- The server re-validates every field, file MIME type, extension, size and count;
  the honeypot (`companyWebsite`) and same-origin check block common spam paths.
- In-memory rate limiting (6 submissions per IP per 10 minutes) is a first line of
  defence. On serverless it is per instance; combine it with Vercel WAF/Firewall
  for high-traffic production.
- No submitter IP addresses are stored; nothing is written to a database.
- Attachments are emailed rather than stored publicly, but email is not a private
  vault: treat the owner inbox and its backups as the record of truth.

---

## 8. Customising

- **Brand:** the placeholder name “NZ Plumber” and the copy live in
  `src/app/page.tsx`, `src/app/layout.tsx` and
  `src/components/success-panel.tsx`.
- **Colours:** design tokens are in `src/app/globals.css` under `@theme`.
- **Services:** update `SERVICES` in `src/lib/validation.ts`; the selector follows
  automatically.
- **Recipient:** `REGISTRATION_NOTIFICATION_EMAIL` or
  `DEFAULT_NOTIFICATION_EMAIL` in `src/lib/email.ts`.
- **Limits:** the `NEXT_PUBLIC_MAX_*` variables.

---

## 9. Troubleshooting

| Symptom                                            | Likely cause                                                        |
| -------------------------------------------------- | ------------------------------------------------------------------- |
| “Online registrations are temporarily unavailable”  | `RESEND_API_KEY` missing for that environment                      |
| “We couldn't send your registration just now”      | Resend rejected the send — check the function log for its response   |
| `403 validation_error` in the logs                 | Domain not verified in Resend, or `MAIL_FROM` sender is not allowed  |
| Email arrives, files missing                       | Attachments over the 4 MB total; the request is rejected beforehand |
| “Enter a domain like xyzplumber.nz”                | Domain is missing a dot or contains invalid characters              |
| Files silently skipped                             | Wrong type/extension, over limits, or duplicate of an attached file |

Server-side errors are logged with the prefix `[registrations]` in the Vercel
function logs.

---

## Project structure

```
src/
  app/
    api/registrations/route.ts  # validate fields + files, send the email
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
    email.ts                    # Resend delivery + email template
    files.ts                    # file validation helpers
    form-config.ts              # limits/constants
    nz.ts                       # NZ phone/date/time helpers
    validation.ts               # Zod schemas and option lists
```
