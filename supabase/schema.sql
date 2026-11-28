-- TikFlow V1 — OPTIONAL Supabase schema.
-- V1 works WITHOUT Supabase (board + saved live in localStorage on the visitor's device).
-- Only run this if you want the Follow board shared across devices.
-- It creates new tables only. It never overwrites anything.

create table if not exists public.follow_board (
  id bigint generated always as identity primary key,
  username text not null,
  nickname text,
  followers_at_join bigint not null default 0,
  board_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (username, board_date)
);

create table if not exists public.follow_actions (
  id bigint generated always as identity primary key,
  follower_username text not null,
  followed_username text not null,
  board_date date not null default current_date,
  follow_back boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_accounts (
  id bigint generated always as identity primary key,
  device_id text not null,
  username text not null,
  followers bigint,
  score int,
  created_at timestamptz not null default now(),
  unique (device_id, username)
);

create table if not exists public.profile_snapshots (
  id bigint generated always as identity primary key,
  username text not null,
  followers bigint not null,
  following bigint not null,
  likes bigint not null,
  videos bigint not null,
  score int,
  checked_at timestamptz not null default now()
);

-- Public read is fine: these are public TikTok numbers only. No passwords, no private data.
alter table public.follow_board enable row level security;
alter table public.follow_actions enable row level security;
alter table public.saved_accounts enable row level security;
alter table public.profile_snapshots enable row level security;

create policy "public read follow_board" on public.follow_board for select using (true);
create policy "public insert follow_board" on public.follow_board for insert with check (true);
create policy "public read follow_actions" on public.follow_actions for select using (true);
create policy "public insert follow_actions" on public.follow_actions for insert with check (true);
create policy "public read saved_accounts" on public.saved_accounts for select using (true);
create policy "public insert saved_accounts" on public.saved_accounts for insert with check (true);
create policy "public read profile_snapshots" on public.profile_snapshots for select using (true);
create policy "public insert profile_snapshots" on public.profile_snapshots for insert with check (true);
