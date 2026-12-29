-- Falllinie: Profile, Freunde, Urlaube und Ranglisten.
-- Im Supabase-Projekt unter "SQL Editor" einfügen und ausführen.
-- Außerdem unter Authentication → Sign In / Providers "Anonymous sign-ins" einschalten.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 24),
  color text not null default '#1264D6' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  emoji text not null default '⛷️' check (char_length(emoji) between 1 and 12),
  style text check (char_length(style) <= 24),
  home text check (char_length(home) <= 40),
  created_at timestamptz not null default now()
);

-- Eigene Tabelle, damit Freunde den Code nicht lesen und weitergeben können.
create table public.friend_codes (
  user_id uuid primary key references public.profiles on delete cascade,
  code text not null unique
);

create table public.friendships (
  a uuid not null references public.profiles on delete cascade,
  b uuid not null references public.profiles on delete cascade,
  requested_by uuid not null,
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b),
  check (requested_by in (a, b))
);
create index friendships_b on public.friendships (b);

create table public.day_stats (
  user_id uuid not null references public.profiles on delete cascade,
  date date not null,
  vert integer not null check (vert between 0 and 30000),
  dist integer not null check (dist between 0 and 400000),
  top_speed real not null check (top_speed between 0 and 60),
  runs smallint not null check (runs between 0 and 200),
  lifts smallint not null check (lifts between 0 and 200),
  technique smallint check (technique between 0 and 100),
  falls smallint check (falls between 0 and 200),
  jumps smallint check (jumps between 0 and 2000),
  turns integer check (turns between 0 and 50000),
  max_g real check (max_g between 0 and 50),
  alt_max integer check (alt_max between -500 and 9000),
  longest_run integer check (longest_run between 0 and 100000),
  time_ski integer check (time_ski between 0 and 86400),
  time_lift integer check (time_lift between 0 and 86400),
  first_run smallint check (first_run between 0 and 1439),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  place text check (char_length(place) <= 40),
  starts date not null,
  ends date not null,
  created_by uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  -- Der Zeitraum bestimmt, was Mitreisende voneinander sehen. Deshalb begrenzt und nicht änderbar.
  check (ends >= starts and ends - starts <= 31)
);

create table public.trip_codes (
  trip_id uuid primary key references public.trips on delete cascade,
  code text not null unique
);

create table public.trip_members (
  trip_id uuid not null references public.trips on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  -- false = eingeladen, sieht und zeigt noch keine Werte
  accepted boolean not null default false,
  primary key (trip_id, user_id)
);
create index trip_members_user on public.trip_members (user_id);

create function public.is_friend(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.accepted and f.a = least(other, auth.uid()) and f.b = greatest(other, auth.uid())
  );
$$;

create function public.has_link(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.a = least(other, auth.uid()) and f.b = greatest(other, auth.uid())
  );
$$;

-- Eingeladen oder dabei
create function public.in_trip(trip uuid, joined boolean default false) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.trip_members m
    where m.trip_id = trip and m.user_id = auth.uid() and (m.accepted or not joined)
  );
$$;

-- Beide sind bei einem Urlaub dabei, der diesen Tag einschließt
create function public.is_trip_mate(other uuid, day date) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.trip_members a
    join public.trip_members b on b.trip_id = a.trip_id
    join public.trips t on t.id = a.trip_id
    where a.user_id = auth.uid() and a.accepted and b.user_id = other and b.accepted
      and day between t.starts and t.ends
  );
$$;

create function public.shares_trip(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.trip_members a
    join public.trip_members b on b.trip_id = a.trip_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

-- Codes: 8 Zeichen ohne verwechselbare Buchstaben, kryptografisch zufällig
create function public.random_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(uuid_send(gen_random_uuid()), 0) % 31, 1), '')
  from generate_series(1, 8);
$$;

create function public.new_code() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  loop
    begin
      if tg_table_name = 'trips' then
        insert into public.trip_codes values (new.id, public.random_code());
      else
        insert into public.friend_codes values (new.id, public.random_code());
      end if;
      return new;
    exception when unique_violation then
      null; -- Code schon vergeben: neuer Versuch
    end;
  end loop;
end $$;
create trigger profiles_code after insert on public.profiles
  for each row execute function public.new_code();
create trigger trips_code after insert on public.trips
  for each row execute function public.new_code();

-- Anfrage per Code. Haben beide angefragt, ist die Freundschaft bestätigt.
create function public.request_friend(friend_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  other uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  select user_id into other from public.friend_codes where code = upper(btrim(friend_code));
  if other is null then return 'unknown'; end if;
  if other = me then return 'self'; end if;
  insert into public.friendships (a, b, requested_by) values (least(me, other), greatest(me, other), me)
  on conflict (a, b) do update set accepted = true
    where public.friendships.requested_by <> me;
  return case when public.is_friend(other) then 'friends' else 'requested' end;
end $$;

-- Annehmen kann nur, wer die Anfrage bekommen hat.
create function public.accept_friend(other uuid) returns void
language sql security definer set search_path = '' as $$
  update public.friendships set accepted = true
  where a = least(other, auth.uid()) and b = greatest(other, auth.uid()) and requested_by = other;
$$;

create function public.create_trip(name text, place text, starts date, ends date, friends uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  trip uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.trips (name, place, starts, ends, created_by)
    values (btrim(create_trip.name), nullif(btrim(create_trip.place), ''), create_trip.starts, create_trip.ends, auth.uid())
    returning id into trip;
  insert into public.trip_members values (trip, auth.uid(), true);
  insert into public.trip_members
    select trip, f, false from unnest(friends) f where public.is_friend(f)
    on conflict do nothing;
  return trip;
end $$;

-- Wer dabei ist, darf eigene Freunde einladen.
create function public.invite_to_trip(trip uuid, friend uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.trip_members
    select trip, friend, false where public.in_trip(trip, true) and public.is_friend(friend)
    on conflict do nothing;
$$;

create function public.join_trip(trip_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  trip uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select c.trip_id into trip from public.trip_codes c where c.code = upper(btrim(trip_code));
  if trip is null then return null; end if;
  insert into public.trip_members values (trip, auth.uid(), true)
    on conflict (trip_id, user_id) do update set accepted = true;
  return trip;
end $$;

create function public.accept_trip(trip uuid) returns void
language sql security definer set search_path = '' as $$
  update public.trip_members set accepted = true where trip_id = trip and user_id = auth.uid();
$$;

create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;

alter table public.profiles enable row level security;
alter table public.friend_codes enable row level security;
alter table public.friendships enable row level security;
alter table public.day_stats enable row level security;
alter table public.trips enable row level security;
alter table public.trip_codes enable row level security;
alter table public.trip_members enable row level security;

create policy "Profil lesen" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.has_link(id) or public.shares_trip(id));
create policy "Eigenes Profil anlegen" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy "Eigenes Profil ändern" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Eigenen Code lesen" on public.friend_codes for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Eigene Freundschaften lesen" on public.friendships for select to authenticated
  using ((select auth.uid()) in (a, b));
create policy "Freundschaft beenden" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (a, b));

create policy "Urlaube lesen" on public.trips for select to authenticated
  using (public.in_trip(id));
create policy "Eigenen Urlaub löschen" on public.trips for delete to authenticated
  using (created_by = (select auth.uid()));
create policy "Urlaubscode lesen" on public.trip_codes for select to authenticated
  using (public.in_trip(trip_id, true));
create policy "Mitreisende lesen" on public.trip_members for select to authenticated
  using (public.in_trip(trip_id));
create policy "Urlaub verlassen oder ablehnen" on public.trip_members for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Tage von mir und Freunden lesen" on public.day_stats for select to authenticated
  using (user_id = (select auth.uid()) or public.is_friend(user_id) or public.is_trip_mate(user_id, date));
create policy "Eigene Tage anlegen" on public.day_stats for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Eigene Tage ändern" on public.day_stats for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Eigene Tage löschen" on public.day_stats for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.profiles, public.friend_codes, public.friendships, public.day_stats,
  public.trips, public.trip_codes, public.trip_members from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.friend_codes to authenticated;
grant select, delete on public.friendships to authenticated;
grant select, insert, update, delete on public.day_stats to authenticated;
grant select, delete on public.trips, public.trip_members to authenticated;
grant select on public.trip_codes to authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_friend, public.has_link, public.request_friend,
  public.accept_friend, public.delete_account, public.in_trip, public.is_trip_mate, public.shares_trip,
  public.create_trip, public.invite_to_trip, public.join_trip, public.accept_trip to authenticated;
