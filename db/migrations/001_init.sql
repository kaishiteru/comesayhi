-- Come Say Hi: first schema.
-- Seniors never sign in; they phone the line and a coordinator logs the request.

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text not null default '',
  contact_phone text not null default '',
  created_at timestamptz not null default now()
);

create table people (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('coordinator', 'volunteer')),
  full_name text not null,
  phone text not null default '',
  email text not null default '',
  organization_id uuid references organizations (id),
  neighborhood text not null default '',
  -- The date the partner organization confirmed it screened this volunteer.
  -- Volunteers without it can never be offered a visit.
  vetting_confirmed_on date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table visit_requests (
  id uuid primary key default gen_random_uuid(),
  senior_name text not null,
  senior_phone text not null,
  kind text not null check (kind in ('company', 'walk', 'groceries', 'phone_call')),
  -- Shown to volunteers before they accept. Must not identify the senior.
  summary text not null default '',
  -- Coordinators only.
  private_notes text not null default '',
  neighborhood text not null,
  -- Collected by a person on the callback, never by the answering machine.
  address text not null default '',
  preferred_time text not null default '',
  source text not null default 'phone' check (source in ('phone', 'family', 'partner')),
  status text not null default 'new' check (
    status in ('new', 'confirmed', 'offered', 'matched', 'in_progress', 'completed', 'cancelled')
  ),
  confirmed_at timestamptz,
  created_by uuid references people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index visit_requests_status_idx on visit_requests (status);

create table offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references visit_requests (id) on delete cascade,
  volunteer_id uuid not null references people (id),
  status text not null default 'pending' check (
    status in ('pending', 'accepted', 'declined', 'withdrawn')
  ),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (request_id, volunteer_id)
);

create index offers_volunteer_idx on offers (volunteer_id, status);

create table visits (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references visit_requests (id) on delete cascade,
  volunteer_id uuid not null references people (id),
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  -- Asked of the senior by the coordinator after the visit.
  come_again boolean,
  follow_up_note text not null default '',
  followed_up_at timestamptz,
  created_at timestamptz not null default now()
);

create index visits_volunteer_idx on visits (volunteer_id);

-- One entry per completed visit. Recognition only: never redeemable.
create table goodwill_entries (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references people (id),
  visit_id uuid not null unique references visits (id) on delete cascade,
  points integer not null default 1 check (points > 0),
  created_at timestamptz not null default now()
);

create table request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references visit_requests (id) on delete cascade,
  actor_id uuid references people (id),
  kind text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index request_events_request_idx on request_events (request_id, created_at);

create table concerns (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references visit_requests (id) on delete cascade,
  raised_by uuid not null references people (id),
  message text not null,
  resolved_at timestamptz,
  resolved_by uuid references people (id),
  resolution_note text not null default '',
  created_at timestamptz not null default now()
);
