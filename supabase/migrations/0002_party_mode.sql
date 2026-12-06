-- NAUX v3 party mode: live sessions, guests, a shared queue, and votes.
-- Guests are anonymous Supabase users. Clients can only read party rows they are
-- members of (RLS). Every write goes through security-definer functions that check
-- the session is live, the queue is not locked, and the per-guest limits hold.

create table public.party_sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'),
  name text not null check (char_length(name) between 1 and 60),
  room_text text not null default '' check (char_length(room_text) <= 300),
  language_choice text not null check (language_choice in ('both', 'hindi', 'punjabi')),
  status text not null default 'live' check (status in ('live', 'ended')),
  queue_locked boolean not null default false,
  vote_ordering boolean not null default false,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

create index party_sessions_host_id_idx on public.party_sessions (host_id, created_at desc);
create index party_sessions_status_idx on public.party_sessions (status);

create table public.party_members (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.party_sessions (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 24),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (session_id, user_id)
);

create index party_members_session_id_idx on public.party_members (session_id, joined_at);

create table public.party_queue (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.party_sessions (id) on delete cascade,
  song_id text not null references public.songs (id) on delete cascade,
  added_by_member_id uuid references public.party_members (id) on delete set null,
  position integer not null check (position >= 0),
  status text not null default 'queued' check (status in ('queued', 'playing', 'played', 'removed')),
  added_at timestamptz not null default now()
);

create index party_queue_session_status_idx on public.party_queue (session_id, status, position);
create index party_queue_song_id_idx on public.party_queue (song_id);
create index party_queue_added_by_idx on public.party_queue (added_by_member_id);

create table public.party_votes (
  queue_item_id uuid not null references public.party_queue (id) on delete cascade,
  member_id uuid not null references public.party_members (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (queue_item_id, member_id)
);

create index party_votes_member_id_idx on public.party_votes (member_id);

create or replace function public.is_party_host(p_session_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.party_sessions s
    where s.id = p_session_id
      and s.host_id = (select auth.uid())
  );
$$;

create or replace function public.is_party_member(p_session_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_party_host(p_session_id) or exists (
    select 1
    from public.party_members m
    where m.session_id = p_session_id
      and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.generate_party_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  v_code text := '';
  v_index integer;
begin
  for v_index in 1..6 loop
    v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_bytes, v_index - 1) % 31), 1);
  end loop;
  return v_code;
end;
$$;

create or replace function public.party_is_live(p_session public.party_sessions)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_session.status = 'live'
    and now() < p_session.created_at + interval '12 hours';
$$;

create or replace function public.party_session_by_code(p_code text)
returns public.party_sessions
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions;
begin
  select * into v_session
  from public.party_sessions
  where code = upper(trim(p_code));

  if not found then
    raise exception 'party_not_found';
  end if;

  return v_session;
end;
$$;

create or replace function public.require_party_host(p_code text)
returns public.party_sessions
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions := public.party_session_by_code(p_code);
begin
  if v_session.host_id is distinct from (select auth.uid()) then
    raise exception 'not_host';
  end if;

  if not public.party_is_live(v_session) then
    raise exception 'party_ended';
  end if;

  return v_session;
end;
$$;

create or replace function public.create_party(p_name text, p_room_text text, p_language_choice text)
returns public.party_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := trim(p_name);
  v_room text := trim(coalesce(p_room_text, ''));
  v_code text;
  v_attempts integer := 0;
  v_row public.party_sessions;
begin
  if v_uid is null then
    raise exception 'not_signed_in';
  end if;

  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'host_must_sign_in';
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 60 then
    raise exception 'invalid_name';
  end if;

  if char_length(v_room) > 300 then
    raise exception 'invalid_room';
  end if;

  if p_language_choice not in ('both', 'hindi', 'punjabi') then
    raise exception 'invalid_language';
  end if;

  loop
    v_code := public.generate_party_code();
    exit when not exists (select 1 from public.party_sessions where code = v_code);
    v_attempts := v_attempts + 1;
    if v_attempts >= 10 then
      raise exception 'code_generation_failed';
    end if;
  end loop;

  insert into public.party_sessions (host_id, code, name, room_text, language_choice)
  values (v_uid, v_code, v_name, v_room, p_language_choice)
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.join_party(p_code text, p_display_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_session public.party_sessions;
  v_name text := trim(p_display_name);
  v_member_id uuid;
  v_member_count integer;
begin
  if v_uid is null then
    raise exception 'not_signed_in';
  end if;

  v_session := public.party_session_by_code(p_code);

  if not public.party_is_live(v_session) then
    raise exception 'party_ended';
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 24 then
    raise exception 'invalid_name';
  end if;

  select id into v_member_id
  from public.party_members
  where session_id = v_session.id
    and user_id = v_uid;

  if found then
    update public.party_members
    set display_name = v_name, last_seen_at = now()
    where id = v_member_id;
  else
    select count(*) into v_member_count
    from public.party_members
    where session_id = v_session.id;

    if v_member_count >= 50 then
      raise exception 'party_full';
    end if;

    insert into public.party_members (session_id, user_id, display_name)
    values (v_session.id, v_uid, v_name)
    returning id into v_member_id;
  end if;

  return jsonb_build_object('sessionId', v_session.id, 'memberId', v_member_id);
end;
$$;

create or replace function public.party_heartbeat(p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions := public.party_session_by_code(p_code);
begin
  update public.party_members
  set last_seen_at = now()
  where session_id = v_session.id
    and user_id = (select auth.uid());
end;
$$;

create or replace function public.get_party_state(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions := public.party_session_by_code(p_code);
  v_uid uuid := (select auth.uid());
begin
  if not public.is_party_member(v_session.id) then
    raise exception 'not_a_member';
  end if;

  return jsonb_build_object(
    'session', jsonb_build_object(
      'id', v_session.id,
      'code', v_session.code,
      'name', v_session.name,
      'roomText', v_session.room_text,
      'languageChoice', v_session.language_choice,
      'status', case when public.party_is_live(v_session) then 'live' else 'ended' end,
      'queueLocked', v_session.queue_locked,
      'voteOrdering', v_session.vote_ordering
    ),
    'isHost', v_session.host_id = v_uid,
    'members', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', m.id,
            'displayName', m.display_name,
            'online', m.last_seen_at > now() - interval '45 seconds',
            'isMe', m.user_id = v_uid
          )
          order by m.joined_at
        )
        from public.party_members m
        where m.session_id = v_session.id
      ),
      '[]'::jsonb
    ),
    'queue', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', q.id,
            'songId', s.id,
            'title', s.title,
            'artist', s.artist,
            'language', s.language,
            'mood', s.mood,
            'energy', s.energy,
            'hookStart', s.hook_start,
            'youtubeId', s.youtube_id,
            'status', q.status,
            'position', q.position,
            'addedByName', am.display_name,
            'votes', (select count(*) from public.party_votes pv where pv.queue_item_id = q.id),
            'votedByMe', exists (
              select 1
              from public.party_votes pv
              join public.party_members me on me.id = pv.member_id
              where pv.queue_item_id = q.id
                and me.user_id = v_uid
            )
          )
          order by q.position, q.added_at
        )
        from public.party_queue q
        join public.songs s on s.id = q.song_id
        left join public.party_members am on am.id = q.added_by_member_id
        where q.session_id = v_session.id
          and q.status <> 'removed'
      ),
      '[]'::jsonb
    )
  );
end;
$$;

create or replace function public.suggest_song(p_code text, p_song_id text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions := public.party_session_by_code(p_code);
  v_member_id uuid;
  v_queued_by_member integer;
  v_next_position integer;
  v_item_id uuid;
begin
  if not public.party_is_live(v_session) then
    raise exception 'party_ended';
  end if;

  if v_session.queue_locked then
    raise exception 'queue_locked';
  end if;

  select id into v_member_id
  from public.party_members
  where session_id = v_session.id
    and user_id = (select auth.uid())
  for update;

  if v_member_id is null then
    raise exception 'not_a_member';
  end if;

  if not exists (select 1 from public.songs where id = p_song_id) then
    raise exception 'song_not_found';
  end if;

  select count(*) into v_queued_by_member
  from public.party_queue
  where session_id = v_session.id
    and added_by_member_id = v_member_id
    and status = 'queued';

  if v_queued_by_member >= 3 then
    raise exception 'suggestion_limit';
  end if;

  if exists (
    select 1
    from public.party_queue
    where session_id = v_session.id
      and song_id = p_song_id
      and status in ('queued', 'playing')
  ) then
    raise exception 'already_in_queue';
  end if;

  select coalesce(max(position), 0) + 1 into v_next_position
  from public.party_queue
  where session_id = v_session.id;

  insert into public.party_queue (session_id, song_id, added_by_member_id, position)
  values (v_session.id, p_song_id, v_member_id, v_next_position)
  returning id into v_item_id;

  return v_item_id;
end;
$$;

create or replace function public.toggle_vote(p_queue_item_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.party_queue;
  v_session public.party_sessions;
  v_member_id uuid;
begin
  select * into v_item
  from public.party_queue
  where id = p_queue_item_id;

  if not found then
    raise exception 'item_not_found';
  end if;

  select * into v_session
  from public.party_sessions
  where id = v_item.session_id;

  if not public.party_is_live(v_session) then
    raise exception 'party_ended';
  end if;

  if v_item.status <> 'queued' then
    raise exception 'item_not_votable';
  end if;

  select id into v_member_id
  from public.party_members
  where session_id = v_session.id
    and user_id = (select auth.uid());

  if v_member_id is null then
    raise exception 'not_a_member';
  end if;

  if exists (
    select 1
    from public.party_votes
    where queue_item_id = p_queue_item_id
      and member_id = v_member_id
  ) then
    delete from public.party_votes
    where queue_item_id = p_queue_item_id
      and member_id = v_member_id;
    return false;
  end if;

  insert into public.party_votes (queue_item_id, member_id)
  values (p_queue_item_id, v_member_id);
  return true;
end;
$$;

create or replace function public.host_play_next(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions := public.require_party_host(p_code);
  v_next_id uuid;
begin
  update public.party_queue
  set status = 'played'
  where session_id = v_session.id
    and status = 'playing';

  select q.id into v_next_id
  from public.party_queue q
  where q.session_id = v_session.id
    and q.status = 'queued'
  order by
    case
      when v_session.vote_ordering then (
        select count(*) from public.party_votes pv where pv.queue_item_id = q.id
      )
      else 0
    end desc,
    q.position,
    q.added_at
  limit 1;

  if v_next_id is not null then
    update public.party_queue set status = 'playing' where id = v_next_id;
  end if;

  return v_next_id;
end;
$$;

create or replace function public.host_remove_item(p_code text, p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions := public.require_party_host(p_code);
begin
  update public.party_queue
  set status = 'removed'
  where id = p_item_id
    and session_id = v_session.id
    and status in ('queued', 'playing');

  if not found then
    raise exception 'item_not_found';
  end if;
end;
$$;

create or replace function public.host_reorder_queue(p_code text, p_item_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions := public.require_party_host(p_code);
  v_index integer;
begin
  for v_index in 1..coalesce(array_length(p_item_ids, 1), 0) loop
    update public.party_queue
    set position = v_index
    where id = p_item_ids[v_index]
      and session_id = v_session.id
      and status = 'queued';
  end loop;
end;
$$;

create or replace function public.host_set_queue_locked(p_code text, p_locked boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions := public.require_party_host(p_code);
begin
  update public.party_sessions set queue_locked = p_locked where id = v_session.id;
end;
$$;

create or replace function public.host_set_vote_ordering(p_code text, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions := public.require_party_host(p_code);
begin
  update public.party_sessions set vote_ordering = p_enabled where id = v_session.id;
end;
$$;

create or replace function public.host_end_party(p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.party_sessions := public.require_party_host(p_code);
begin
  update public.party_sessions
  set status = 'ended', ended_at = now()
  where id = v_session.id;
end;
$$;

alter table public.party_sessions enable row level security;
alter table public.party_members enable row level security;
alter table public.party_queue enable row level security;
alter table public.party_votes enable row level security;

revoke all on public.party_sessions, public.party_members, public.party_queue, public.party_votes from anon, authenticated;
grant select on public.party_sessions, public.party_members, public.party_queue, public.party_votes to authenticated;

create policy "party_sessions_select_members"
  on public.party_sessions for select
  to authenticated
  using (public.is_party_member(id));

create policy "party_members_select_members"
  on public.party_members for select
  to authenticated
  using (public.is_party_member(session_id));

create policy "party_queue_select_members"
  on public.party_queue for select
  to authenticated
  using (public.is_party_member(session_id));

create policy "party_votes_select_members"
  on public.party_votes for select
  to authenticated
  using (
    exists (
      select 1
      from public.party_queue q
      where q.id = party_votes.queue_item_id
        and public.is_party_member(q.session_id)
    )
  );

revoke execute on function public.generate_party_code() from public, anon, authenticated;
revoke execute on function public.party_is_live(public.party_sessions) from public, anon, authenticated;
revoke execute on function public.party_session_by_code(text) from public, anon, authenticated;
revoke execute on function public.require_party_host(text) from public, anon, authenticated;
revoke execute on function public.is_party_host(uuid) from public, anon;
revoke execute on function public.is_party_member(uuid) from public, anon;

grant execute on function public.is_party_host(uuid) to authenticated;
grant execute on function public.is_party_member(uuid) to authenticated;

grant execute on function public.create_party(text, text, text) to authenticated;
grant execute on function public.join_party(text, text) to authenticated;
grant execute on function public.party_heartbeat(text) to authenticated;
grant execute on function public.get_party_state(text) to authenticated;
grant execute on function public.suggest_song(text, text) to authenticated;
grant execute on function public.toggle_vote(uuid) to authenticated;
grant execute on function public.host_play_next(text) to authenticated;
grant execute on function public.host_remove_item(text, uuid) to authenticated;
grant execute on function public.host_reorder_queue(text, uuid[]) to authenticated;
grant execute on function public.host_set_queue_locked(text, boolean) to authenticated;
grant execute on function public.host_set_vote_ordering(text, boolean) to authenticated;
grant execute on function public.host_end_party(text) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      public.party_sessions,
      public.party_members,
      public.party_queue,
      public.party_votes;
  end if;
end;
$$;
