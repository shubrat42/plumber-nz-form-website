-- ============================================================================
-- Plumber NZ — plumber registration schema
-- Run this in the Supabase SQL editor (or with the Supabase CLI).
-- ============================================================================

create extension if not exists pgcrypto;

do $$
begin
  create type public.registration_status as enum (
    'new',
    'reviewing',
    'contacted',
    'approved',
    'archived'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.plumber_registrations (
  id uuid primary key default gen_random_uuid(),

  -- Human-friendly reference, e.g. REG-4F2A9C31
  reference text generated always as (
    'REG-' || upper(left(replace(id::text, '-', ''), 8))
  ) stored unique,

  -- Plumber details
  full_name text not null
    check (char_length(full_name) between 2 and 100),
  business_name text not null
    check (char_length(business_name) between 2 and 120),
  email text not null
    check (
      char_length(email) <= 254
      and email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]{2,}$'
    ),
  phone text not null
    check (phone ~ '^\+64[0-9]{8,10}$'),
  business_address text not null
    check (char_length(business_address) between 5 and 200),
  city_suburb text not null
    check (char_length(city_suburb) between 2 and 100),

  -- Services offered (multiple selections)
  services text[] not null
    check (
      cardinality(services) between 1 and 14
      and services <@ array[
        'General Plumbing',
        'Residential Plumbing',
        'Commercial Plumbing',
        'Emergency Plumbing',
        'Drain Unblocking',
        'Water Leak Repairs',
        'Hot Water Systems',
        'Gas Fitting',
        'Bathroom Plumbing',
        'Kitchen Plumbing',
        'Pipe Installation',
        'Maintenance & Repairs',
        'Roofing & Guttering',
        'Other'
      ]::text[]
    ),
  other_services text
    check (other_services is null or char_length(other_services) between 3 and 500),
  -- Free text describing "Other" only makes sense when it was selected.
  constraint other_services_requires_other check (
    other_services is null or 'Other' = any (services)
  ),

  -- Business profile
  business_description text not null
    check (char_length(business_description) between 20 and 2000),
  years_experience smallint not null
    check (years_experience between 0 and 70),
  service_areas text not null
    check (char_length(service_areas) between 2 and 300),

  -- Website requirements
  has_website boolean not null,
  website_url text
    check (website_url is null or char_length(website_url) between 4 and 255),
  preferred_domain text not null
    check (char_length(preferred_domain) between 4 and 120),
  -- The URL must be present exactly when the plumber already has a site.
  constraint website_url_matches_flag check (
    (has_website and website_url is not null)
    or (not has_website and website_url is null)
  ),

  -- Additional information (optional)
  additional_info text
    check (additional_info is null or char_length(additional_info) <= 2000),

  -- [{ path, name, type, size }] — paths are relative to the private bucket.
  attachments jsonb not null default '[]'::jsonb
    check (jsonb_typeof(attachments) = 'array'),

  status public.registration_status not null default 'new',
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.plumber_registrations is
  'Plumber business registrations submitted through the public single-page form.';
comment on column public.plumber_registrations.attachments is
  'Array of objects: { path, name, type, size }. Files live in the private plumber-attachments bucket.';
comment on column public.plumber_registrations.preferred_domain is
  'Requested domain only. Nothing is purchased or registered by this application.';

create index if not exists plumber_registrations_submitted_at_idx
  on public.plumber_registrations (submitted_at desc);

create index if not exists plumber_registrations_status_idx
  on public.plumber_registrations (status);

create index if not exists plumber_registrations_services_idx
  on public.plumber_registrations using gin (services);

-- Keep updated_at accurate for staff workflow changes.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists plumber_registrations_set_updated_at
  on public.plumber_registrations;
create trigger plumber_registrations_set_updated_at
  before update on public.plumber_registrations
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Row Level Security
-- The public form writes through the server-side API using the service role,
-- so there are intentionally no anonymous insert/select policies.
-- ============================================================================

alter table public.plumber_registrations enable row level security;

-- Staff must be authenticated and have app_metadata.role = "admin".
-- Set this on a staff user in Supabase Auth (see README).
drop policy if exists "Admins can view registrations" on public.plumber_registrations;
create policy "Admins can view registrations"
  on public.plumber_registrations
  for select
  to authenticated
  using (coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false));

drop policy if exists "Admins can update registrations" on public.plumber_registrations;
create policy "Admins can update registrations"
  on public.plumber_registrations
  for update
  to authenticated
  using (coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
  with check (coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false));

-- ============================================================================
-- Private storage bucket for business documents, photos and PDFs
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'plumber-attachments',
  'plumber-attachments',
  false,
  10485760, -- 10 MB per object; keep in sync with NEXT_PUBLIC_MAX_FILE_MB
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Uploads use short-lived signed URLs created by the server with the service
-- role key, so no anonymous INSERT policy is needed on storage.objects.
drop policy if exists "Admins can view registration attachments" on storage.objects;
create policy "Admins can view registration attachments"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'plumber-attachments'
    and coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
  );

drop policy if exists "Admins can delete registration attachments" on storage.objects;
create policy "Admins can delete registration attachments"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'plumber-attachments'
    and coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
  );

-- ============================================================================
-- Upgrading from an earlier version of this project?
-- The first release collected customer enquiries. If you ran that migration in
-- the same project, uncomment the statements below to remove the old objects.
-- ============================================================================

-- drop table if exists public.enquiries cascade;
-- drop type if exists public.enquiry_status;
-- delete from storage.buckets where id = 'enquiry-attachments';
