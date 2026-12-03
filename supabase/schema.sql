-- Call Your Shot prototype schema.
-- Run this in the Supabase SQL Editor for the project you created.

create extension if not exists pgcrypto;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.rounds (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  round_number integer not null check (round_number > 0),
  prompt text not null check (char_length(prompt) between 1 and 140),
  option_a text not null check (char_length(option_a) between 1 and 40),
  option_b text not null check (char_length(option_b) between 1 and 40),
  desk_pick text not null check (desk_pick in ('a', 'b')),
  status text not null check (status in ('open', 'locked', 'revealed')),
  votes_a integer,
  votes_b integer,
  result text check (result in ('a', 'b')),
  opened_at timestamptz not null default now(),
  locked_at timestamptz,
  revealed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (event_id, round_number),
  check ((status = 'open' and votes_a is null and votes_b is null and locked_at is null)
      or (status in ('locked', 'revealed') and votes_a is not null and votes_b is not null and locked_at is not null)),
  check ((status = 'revealed' and result is not null and revealed_at is not null)
      or (status <> 'revealed' and result is null and revealed_at is null))
);

create unique index if not exists rounds_one_open_per_event
  on public.rounds(event_id) where status = 'open';
create index if not exists rounds_event_round_idx
  on public.rounds(event_id, round_number desc);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  guest_id uuid not null,
  choice text not null check (choice in ('a', 'b')),
  created_at timestamptz not null default now(),
  unique (round_id, guest_id)
);

alter table public.events enable row level security;
alter table public.rounds enable row level security;
alter table public.votes enable row level security;

drop policy if exists "Public can read events" on public.events;
create policy "Public can read events" on public.events
  for select to anon, authenticated using (true);

drop policy if exists "Public can read rounds" on public.rounds;
create policy "Public can read rounds" on public.rounds
  for select to anon, authenticated using (true);

-- No public policy or grant is created for votes. Guests submit through the
-- server API, which calls the restricted function below with the service role.
revoke all on public.votes from anon, authenticated;
revoke insert, update, delete on public.events, public.rounds from anon, authenticated;
grant select on public.events, public.rounds to anon, authenticated;

create or replace function public.submit_prediction_vote(
  p_round_id uuid,
  p_guest_id uuid,
  p_choice text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_round public.rounds%rowtype;
  v_inserted integer;
begin
  if p_choice not in ('a', 'b') then
    return jsonb_build_object('accepted', false, 'reason', 'invalid_choice');
  end if;
  if p_guest_id is null then
    return jsonb_build_object('accepted', false, 'reason', 'missing_guest');
  end if;

  select * into v_round from public.rounds where id = p_round_id for update;
  if not found then
    return jsonb_build_object('accepted', false, 'reason', 'round_not_found');
  end if;
  if v_round.status <> 'open' then
    return jsonb_build_object('accepted', false, 'reason', 'round_locked');
  end if;

  insert into public.votes(round_id, guest_id, choice)
  values (p_round_id, p_guest_id, p_choice)
  on conflict (round_id, guest_id) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    return jsonb_build_object('accepted', false, 'reason', 'already_voted');
  end if;
  return jsonb_build_object('accepted', true);
end;
$$;

create or replace function public.lock_prediction_round(p_round_id uuid)
returns public.rounds
language plpgsql
security definer
set search_path = public
as $$
declare
  v_round public.rounds%rowtype;
begin
  select * into v_round from public.rounds where id = p_round_id for update;
  if not found then
    raise exception 'Round not found';
  end if;
  if v_round.status <> 'open' then
    raise exception 'Only an open round can be locked';
  end if;

  update public.rounds r set
    status = 'locked',
    votes_a = (select count(*)::integer from public.votes v where v.round_id = p_round_id and v.choice = 'a'),
    votes_b = (select count(*)::integer from public.votes v where v.round_id = p_round_id and v.choice = 'b'),
    locked_at = now()
  where r.id = p_round_id
  returning * into v_round;
  return v_round;
end;
$$;

revoke all on function public.submit_prediction_vote(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.lock_prediction_round(uuid) from public, anon, authenticated;
grant execute on function public.submit_prediction_vote(uuid, uuid, text) to service_role;
grant execute on function public.lock_prediction_round(uuid) to service_role;

-- Realtime subscriptions expose only event and round records. Votes remain private.
do $$
begin
  alter publication supabase_realtime add table public.events;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.rounds;
exception when duplicate_object then null;
end $$;

insert into public.events(slug, title)
values ('night-shift-demo', 'NIGHT SHIFT DEMO')
on conflict (slug) do nothing;
