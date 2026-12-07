-- ============================================================================
-- Plumber NZ — enquiry form schema
-- Run this in the Supabase SQL editor (or with the Supabase CLI).
-- ============================================================================

create extension if not exists pgcrypto;

do $$
begin
  create type public.enquiry_status as enum (
    'new',
    'reviewing',
    'scheduled',
    'completed',
    'archived'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),

  -- Human-friendly reference, e.g. ENQ-4F2A9C31
  reference text generated always as (
    'ENQ-' || upper(left(replace(id::text, '-', ''), 8))
  ) stored unique,

  full_name text not null
    check (char_length(full_name) between 2 and 100),
  email text not null
    check (
      char_length(email) <= 254
      and email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]{2,}$'
    ),
  phone text not null
    check (phone ~ '^\+64[0-9]{8,10}$'),
  property_address text not null
    check (char_length(property_address) between 5 and 200),
  suburb_city text
    check (suburb_city is null or char_length(suburb_city) <= 100),

  preferred_contact_method text not null
    check (preferred_contact_method in ('Phone', 'Email')),

  services text[] not null
    check (
      cardinality(services) between 1 and 12
      and services <@ array[
        'General Plumbing',
        'Water Leak',
        'Blocked Drain',
        'Hot Water System',
        'Tap / Faucet Repair',
        'Toilet Repair',
        'Pipe Installation',
        'Bathroom Plumbing',
        'Kitchen Plumbing',
        'Emergency Plumbing',
        'New Installation',
        'Other'
      ]::text[]
    ),
  property_type text not null
    check (property_type in ('Residential', 'Commercial', 'Industrial', 'Other')),
  description text not null
    check (char_length(description) between 10 and 2000),
  urgency text not null
    check (urgency in ('Emergency', 'Urgent', 'Within a Few Days', 'Flexible / No Rush')),
  preferred_date date,

  -- [{ path, name, type, size }] — paths are relative to the private bucket.
  attachments jsonb not null default '[]'::jsonb
    check (jsonb_typeof(attachments) = 'array'),

  status public.enquiry_status not null default 'new',
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.enquiries is
  'Plumbing enquiries submitted through the public single-page form.';
comment on column public.enquiries.attachments is
  'Array of objects: { path, name, type, size }. Files live in the private enquiry-attachments bucket.';

create index if not exists enquiries_submitted_at_idx
  on public.enquiries (submitted_at desc);

create index if not exists enquiries_status_idx
  on public.enquiries (status);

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

drop trigger if exists enquiries_set_updated_at on public.enquiries;
create trigger enquiries_set_updated_at
  before update on public.enquiries
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Row Level Security
-- The public form writes through the server-side API using the service role,
-- so there are intentionally no anonymous insert/select policies.
-- ============================================================================

alter table public.enquiries enable row level security;

-- Staff must be authenticated and have app_metadata.role = "admin".
-- Set this on a staff user in Supabase Auth (see README).
drop policy if exists "Admins can view enquiries" on public.enquiries;
create policy "Admins can view enquiries"
  on public.enquiries
  for select
  to authenticated
  using (coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false));

drop policy if exists "Admins can update enquiries" on public.enquiries;
create policy "Admins can update enquiries"
  on public.enquiries
  for update
  to authenticated
  using (coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
  with check (coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false));

-- ============================================================================
-- Private storage bucket for customer photos and PDFs
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'enquiry-attachments',
  'enquiry-attachments',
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
drop policy if exists "Admins can view enquiry attachments" on storage.objects;
create policy "Admins can view enquiry attachments"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'enquiry-attachments'
    and coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
  );

drop policy if exists "Admins can delete enquiry attachments" on storage.objects;
create policy "Admins can delete enquiry attachments"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'enquiry-attachments'
    and coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
  );
