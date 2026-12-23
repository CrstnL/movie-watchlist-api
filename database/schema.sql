-- database/schema.sql
-- Creates the movies table for the Movie Watchlist API.
-- Run this in the Supabase SQL Editor.

-- 1. Create the table.
create table if not exists public.movies (
  -- The database creates a unique ID for every movie.
  id uuid primary key default gen_random_uuid(),

  -- Required details. The checks reject text that is only spaces.
  title varchar(255) not null check (trim(title) <> ''),
  genre varchar(100) not null check (trim(genre) <> ''),

  -- 1888 is the year of the oldest known film.
  -- The API also checks that the year is not in the future.
  release_year integer not null check (release_year >= 1888),

  -- Optional details.
  director varchar(255),
  description text,
  poster_url text,

  -- Only these three values are allowed.
  status varchar(20) not null default 'Plan to Watch'
    check (status in ('Plan to Watch', 'Watching', 'Completed')),

  -- Optional. One decimal place is allowed, for example 4.5.
  rating numeric(2, 1) check (rating between 1 and 5),

  -- The database fills in both dates.
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Change updated_at automatically every time a movie is updated.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger movies_set_updated_at
before update on public.movies
for each row
execute function public.set_updated_at();

-- 3. Protect the table.
-- Row Level Security blocks public access because we add no public policies.
alter table public.movies enable row level security;
revoke all on table public.movies from anon, authenticated;

-- Our Express server uses the secret key, which has the service_role role.
-- Give that role permission to do the CRUD operations.
grant select, insert, update, delete on table public.movies to service_role;
