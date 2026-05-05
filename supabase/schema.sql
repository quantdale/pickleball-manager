-- PaddleSession Supabase Schema
-- Run this in the Supabase SQL editor to set up all tables.

create extension if not exists "pgcrypto";

-- Players
create table if not exists players (
  id            uuid primary key default gen_random_uuid(),
  display_name  text not null,
  avatar_label  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Sessions
create table if not exists sessions (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  court_rate_per_hour   numeric not null,
  hours_rented          numeric not null,
  status                text not null default 'active',
  started_at            timestamptz not null default now(),
  ended_at              timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- Session players (roster for a session)
create table if not exists session_players (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references sessions(id) on delete cascade,
  player_id   uuid not null references players(id) on delete cascade,
  queue_status text not null default 'waiting',
  joined_at   timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique(session_id, player_id)
);

-- Games
create table if not exists games (
  id              uuid primary key default gen_random_uuid(),
  session_id      uuid not null references sessions(id) on delete cascade,
  game_type       text not null,
  scoring_mode    text not null default 'manual',
  target_score    int,
  win_by_two      boolean default true,
  team_a_score    int,
  team_b_score    int,
  starting_team   text,
  serving_team    text,
  server_number   int,
  winner_team     text,
  final_score     text,
  final_call      text,
  status          text not null default 'active',
  started_at      timestamptz not null default now(),
  ended_at        timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Game players (which player in which slot with which result)
create table if not exists game_players (
  id          uuid primary key default gen_random_uuid(),
  game_id     uuid not null references games(id) on delete cascade,
  player_id   uuid not null references players(id) on delete cascade,
  team        text not null,
  slot        text not null,
  result      text,
  created_at  timestamptz not null default now(),
  unique(game_id, slot)
);

-- Score events (for traditional side-out undo history)
create table if not exists score_events (
  id                    uuid primary key default gen_random_uuid(),
  game_id               uuid not null references games(id) on delete cascade,
  event_number          int not null,
  rally_winner          text not null,
  team_a_score_before   int not null,
  team_b_score_before   int not null,
  serving_team_before   text not null,
  server_number_before  int not null,
  team_a_score_after    int not null,
  team_b_score_after    int not null,
  serving_team_after    text not null,
  server_number_after   int not null,
  created_at            timestamptz not null default now()
);

-- Indexes for common query patterns
create index if not exists games_session_id_idx         on games(session_id);
create index if not exists game_players_game_id_idx     on game_players(game_id);
create index if not exists game_players_player_id_idx   on game_players(player_id);
create index if not exists session_players_session_idx  on session_players(session_id);
create index if not exists session_players_player_idx   on session_players(player_id);
create index if not exists score_events_game_id_idx     on score_events(game_id);

-- Row-level security (open for community local use — restrict later as needed)
alter table players        enable row level security;
alter table sessions       enable row level security;
alter table session_players enable row level security;
alter table games          enable row level security;
alter table game_players   enable row level security;
alter table score_events   enable row level security;

-- Allow anon read/write for all tables (community-only, no auth in Wave 4)
create policy "anon_all_players"         on players         for all using (true) with check (true);
create policy "anon_all_sessions"        on sessions        for all using (true) with check (true);
create policy "anon_all_session_players" on session_players for all using (true) with check (true);
create policy "anon_all_games"           on games           for all using (true) with check (true);
create policy "anon_all_game_players"    on game_players    for all using (true) with check (true);
create policy "anon_all_score_events"    on score_events    for all using (true) with check (true);
