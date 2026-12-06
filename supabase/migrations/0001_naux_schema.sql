-- NAUX v2 schema: profiles, songs, saved sets, favourites, listening history.
-- Every table has RLS enabled. Songs are read-only for clients; user tables are
-- scoped to auth.uid(). Shared sets are reachable only through get_shared_set().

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

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.songs (
  id text primary key check (char_length(id) between 1 and 80),
  title text not null check (char_length(title) between 1 and 200),
  artist text not null check (char_length(artist) between 1 and 300),
  language text not null check (language in ('Hindi', 'Punjabi')),
  mood text not null check (mood in ('party', 'road-trip', 'wedding', 'chill')),
  energy smallint not null check (energy between 1 and 10),
  hook_start integer not null check (hook_start >= 0),
  youtube_id text not null check (char_length(youtube_id) between 1 and 32),
  created_at timestamptz not null default now()
);

create table public.saved_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  room_text text not null default '' check (char_length(room_text) <= 300),
  language_choice text not null check (language_choice in ('both', 'hindi', 'punjabi')),
  share_slug text unique check (share_slug ~ '^[a-z0-9]{12,32}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index saved_sets_user_id_idx on public.saved_sets (user_id, created_at desc);

create table public.saved_set_songs (
  set_id uuid not null references public.saved_sets (id) on delete cascade,
  song_id text not null references public.songs (id) on delete cascade,
  position smallint not null check (position >= 0),
  primary key (set_id, position)
);

create index saved_set_songs_song_id_idx on public.saved_set_songs (song_id);

create table public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  song_id text not null references public.songs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, song_id)
);

create index favorites_song_id_idx on public.favorites (song_id);

create table public.listening_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  song_id text not null references public.songs (id) on delete cascade,
  played_at timestamptz not null default now()
);

create index listening_history_user_id_played_at_idx on public.listening_history (user_id, played_at desc);
create index listening_history_song_id_idx on public.listening_history (song_id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger saved_sets_set_updated_at
  before update on public.saved_sets
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  fallback_name text := coalesce(nullif(split_part(new.email, '@', 1), ''), 'Listener');
  chosen_name text := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    fallback_name
  );
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(chosen_name, 40))
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.get_shared_set(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'name', s.name,
    'roomText', s.room_text,
    'languageChoice', s.language_choice,
    'songs', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', so.id,
            'title', so.title,
            'artist', so.artist,
            'language', so.language,
            'mood', so.mood,
            'energy', so.energy,
            'hookStart', so.hook_start,
            'youtubeId', so.youtube_id
          )
          order by ss.position
        )
        from public.saved_set_songs ss
        join public.songs so on so.id = ss.song_id
        where ss.set_id = s.id
      ),
      '[]'::jsonb
    )
  )
  from public.saved_sets s
  where s.share_slug = p_slug
    and p_slug ~ '^[a-z0-9]{12,32}$';
$$;

revoke all on function public.get_shared_set(text) from public;
grant execute on function public.get_shared_set(text) to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.songs enable row level security;
alter table public.saved_sets enable row level security;
alter table public.saved_set_songs enable row level security;
alter table public.favorites enable row level security;
alter table public.listening_history enable row level security;

revoke all on public.profiles, public.songs, public.saved_sets, public.saved_set_songs, public.favorites, public.listening_history from anon, authenticated;

grant select on public.songs to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.saved_sets to authenticated;
grant select, insert, delete on public.saved_set_songs to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert on public.listening_history to authenticated;

create policy "songs_readable_by_everyone"
  on public.songs for select
  to anon, authenticated
  using (true);

create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "profiles_delete_own"
  on public.profiles for delete
  to authenticated
  using ((select auth.uid()) = id);

create policy "saved_sets_select_own"
  on public.saved_sets for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "saved_sets_insert_own"
  on public.saved_sets for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "saved_sets_update_own"
  on public.saved_sets for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "saved_sets_delete_own"
  on public.saved_sets for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "saved_set_songs_select_own"
  on public.saved_set_songs for select
  to authenticated
  using (
    exists (
      select 1 from public.saved_sets s
      where s.id = saved_set_songs.set_id
        and s.user_id = (select auth.uid())
    )
  );

create policy "saved_set_songs_insert_own"
  on public.saved_set_songs for insert
  to authenticated
  with check (
    exists (
      select 1 from public.saved_sets s
      where s.id = saved_set_songs.set_id
        and s.user_id = (select auth.uid())
    )
  );

create policy "saved_set_songs_delete_own"
  on public.saved_set_songs for delete
  to authenticated
  using (
    exists (
      select 1 from public.saved_sets s
      where s.id = saved_set_songs.set_id
        and s.user_id = (select auth.uid())
    )
  );

create policy "favorites_select_own"
  on public.favorites for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "favorites_insert_own"
  on public.favorites for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "favorites_delete_own"
  on public.favorites for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "listening_history_select_own"
  on public.listening_history for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "listening_history_insert_own"
  on public.listening_history for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
