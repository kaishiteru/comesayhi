-- Seniors can text the line instead of phoning. Each text is kept as it arrived;
-- the first one from a number opens a request for the coordinator to call back.

alter table visit_requests drop constraint visit_requests_source_check;
alter table visit_requests
  add constraint visit_requests_source_check check (source in ('phone', 'text', 'family', 'partner'));

create table inbound_texts (
  id uuid primary key default gen_random_uuid(),
  -- The text provider's id for the message, so a retried delivery is stored once.
  provider_message_id text not null unique,
  from_phone text not null,
  body text not null,
  request_id uuid not null references visit_requests (id) on delete cascade,
  received_at timestamptz not null default now()
);

create index inbound_texts_request_idx on inbound_texts (request_id, received_at);
