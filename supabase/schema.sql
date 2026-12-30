-- ============================================================================
-- Event Registration Hub - Supabase Database Schema & Seed
-- Paste this entire file into the Supabase SQL Editor and run it.
-- ============================================================================

-- Enable pgcrypto / uuid generation if not already enabled
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  rules_markdown text not null default '',
  event_date timestamptz not null,
  registration_deadline timestamptz not null,
  max_seats integer not null check (max_seats > 0),
  is_open boolean not null default true,
  form_fields jsonb not null default '[]'::jsonb,
  confirmation_message text not null default 'Your registration is confirmed! Please join the WhatsApp group below for further updates.',
  whatsapp_group_link text,
  external_link text,
  created_at timestamptz not null default now()
);

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  email text not null,
  roll_no text not null,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Case-insensitive uniqueness per event for email and roll_no
create unique index if not exists idx_registrations_event_email
  on public.registrations (event_id, lower(email));

create unique index if not exists idx_registrations_event_roll_no
  on public.registrations (event_id, lower(roll_no));

create index if not exists idx_registrations_event_created
  on public.registrations (event_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. Row Level Security (RLS) & Permissions
-- ----------------------------------------------------------------------------

alter table public.events enable row level security;
alter table public.registrations enable row level security;

-- Revoke direct anonymous access to base tables so gated links and PII are never exposed
revoke all on public.events from anon;
revoke all on public.registrations from anon;

-- Authenticated admin policies (full CRUD for signed-in admins)
drop policy if exists "Admins have full access to events" on public.events;
create policy "Admins have full access to events"
  on public.events
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admins have full access to registrations" on public.registrations;
create policy "Admins have full access to registrations"
  on public.registrations
  for all
  to authenticated
  using (true)
  with check (true);

grant all on public.events to authenticated;
grant all on public.registrations to authenticated;

-- ----------------------------------------------------------------------------
-- 3. Public Safe View (excludes whatsapp_group_link & external_link)
-- ----------------------------------------------------------------------------

create or replace view public.public_events as
select
  e.id,
  e.slug,
  e.title,
  e.description,
  e.rules_markdown,
  e.event_date,
  e.registration_deadline,
  e.max_seats,
  e.is_open,
  e.form_fields,
  e.created_at,
  coalesce((
    select count(*)::integer
    from public.registrations r
    where r.event_id = e.id
  ), 0) as registered_count,
  greatest(0, e.max_seats - coalesce((
    select count(*)::integer
    from public.registrations r
    where r.event_id = e.id
  ), 0)) as seats_remaining
from public.events e;

grant select on public.public_events to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Atomic Registration RPC
-- ----------------------------------------------------------------------------

create or replace function public.submit_registration(
  p_slug text,
  p_email text,
  p_roll_no text,
  p_answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events%rowtype;
  v_current_count integer;
  v_clean_email text;
  v_clean_roll_no text;
  v_registration_id uuid;
begin
  v_clean_email := trim(coalesce(p_email, ''));
  v_clean_roll_no := trim(coalesce(p_roll_no, ''));

  if v_clean_email = '' then
    raise exception 'VALIDATION_ERROR: Email address is required.' using errcode = 'P0001';
  end if;

  if v_clean_roll_no = '' then
    raise exception 'VALIDATION_ERROR: Roll No / PRN is required.' using errcode = 'P0001';
  end if;

  -- Lock the event row to prevent race conditions on the seat cap
  select *
  into v_event
  from public.events
  where slug = trim(p_slug)
  for update;

  if not found then
    raise exception 'EVENT_NOT_FOUND: Event not found.' using errcode = 'P0002';
  end if;

  if not v_event.is_open then
    raise exception 'REGISTRATION_CLOSED: Registrations are currently closed for this event.' using errcode = 'P0001';
  end if;

  if now() >= v_event.registration_deadline then
    raise exception 'DEADLINE_PASSED: The registration deadline for this event has passed.' using errcode = 'P0001';
  end if;

  select count(*)::integer
  into v_current_count
  from public.registrations
  where event_id = v_event.id;

  if v_current_count >= v_event.max_seats then
    raise exception 'EVENT_FULL: All % seats for this event have been filled.', v_event.max_seats using errcode = 'P0001';
  end if;

  begin
    insert into public.registrations (event_id, email, roll_no, answers)
    values (v_event.id, v_clean_email, v_clean_roll_no, coalesce(p_answers, '{}'::jsonb))
    returning id into v_registration_id;
  exception
    when unique_violation then
      if sqlerrm ilike '%idx_registrations_event_email%' or sqlerrm ilike '%email%' then
        raise exception 'DUPLICATE_EMAIL: This email address is already registered for this event.' using errcode = '23505';
      else
        raise exception 'DUPLICATE_ROLL_NO: This Roll No / PRN is already registered for this event.' using errcode = '23505';
      end if;
  end;

  return jsonb_build_object(
    'registration_id', v_registration_id,
    'confirmation_message', v_event.confirmation_message,
    'whatsapp_group_link', v_event.whatsapp_group_link,
    'external_link', v_event.external_link
  );
end;
$$;

grant execute on function public.submit_registration(text, text, text, jsonb) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. Seed Data: ZERO HOUR
-- ----------------------------------------------------------------------------

insert into public.events (
  slug,
  title,
  description,
  rules_markdown,
  event_date,
  registration_deadline,
  max_seats,
  is_open,
  form_fields,
  confirmation_message,
  whatsapp_group_link,
  external_link
)
values (
  'zero-hour',
  'ZERO HOUR',
  'Individual competitive programming contest featuring 3 difficulty tiers (Easy, Medium, Hard) across a 2h 30m coding window.',
  E'### Contest Format\n- **Duration:** 2 hours 30 minutes\n- **Participation:** Individual only\n- **Difficulty Tiers:** Easy, Medium, and Hard problems\n\n### Rules & Guidelines\n1. Carry your valid college ID card to the venue.\n2. Plagiarism or sharing solutions during the 2h 30m window will lead to immediate disqualification.\n3. Allowed languages: Python, C, C++, and Java.\n4. Join the official WhatsApp group after submitting this form for room allocation and contest credentials.',
  now() + interval '14 days',
  now() + interval '12 days',
  100,
  true,
  '[
    {
      "id": "field_full_name",
      "label": "Full Name",
      "type": "text",
      "placeholder": "e.g., Aarav Sharma",
      "helper_text": "Enter your full name as it should appear on certificates.",
      "required": true
    },
    {
      "id": "field_email",
      "label": "Email Address",
      "type": "email",
      "placeholder": "you@student.mes.ac.in",
      "helper_text": "Used for contest updates and duplicate prevention.",
      "required": true
    },
    {
      "id": "field_roll_no",
      "label": "Roll No / PRN",
      "type": "text",
      "placeholder": "e.g., 2024PE0123",
      "helper_text": "Enter your unique college Roll Number or PRN.",
      "required": true
    },
    {
      "id": "field_branch",
      "label": "Branch",
      "type": "select",
      "placeholder": "Select your branch",
      "required": true,
      "options": [
        "Computer Engineering",
        "Information Technology",
        "CSE (AI & ML)",
        "CSE (Data Science)",
        "Electronics & Telecommunication",
        "Electronics & Computer Science",
        "Mechanical Engineering",
        "Automobile Engineering",
        "Other"
      ]
    },
    {
      "id": "field_year",
      "label": "Year of Study",
      "type": "radio",
      "required": true,
      "options": [
        "FE (First Year)",
        "SE (Second Year)",
        "TE (Third Year)",
        "BE (Final Year)"
      ]
    },
    {
      "id": "field_language",
      "label": "Preferred Programming Language",
      "type": "select",
      "placeholder": "Choose a language",
      "required": true,
      "options": [
        "Python",
        "C",
        "C++",
        "Java"
      ]
    }
  ]'::jsonb,
  'You are officially registered for ZERO HOUR! Join the WhatsApp group for venue details and open the contest link below to verify your HackerRank setup.',
  'https://chat.whatsapp.com/placeholder-zero-hour-invite',
  'https://www.hackerrank.com/contests/zero-hour-placeholder'
)
on conflict (slug) do nothing;
