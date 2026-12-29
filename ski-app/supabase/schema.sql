-- Falllinie: Freunde und Ranglisten.
-- Im Supabase-Projekt unter "SQL Editor" einfügen und ausführen.
-- Außerdem unter Authentication → Sign In / Providers "Anonymous sign-ins" einschalten.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 24),
  color text not null default '#1264D6' check (color ~ '^#[0-9A-Fa-f]{6}$'),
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
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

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

-- Freundescode: 8 Zeichen ohne verwechselbare Buchstaben, kryptografisch zufällig
create function public.new_code() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  chars constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  c text;
begin
  loop
    select string_agg(substr(chars, 1 + get_byte(uuid_send(gen_random_uuid()), 0) % 31, 1), '')
      into c from generate_series(1, 8);
    begin
      insert into public.friend_codes values (new.id, c);
      return new;
    exception when unique_violation then
      null; -- Code schon vergeben: neuer Versuch
    end;
  end loop;
end $$;
create trigger profiles_code after insert on public.profiles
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

create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;

alter table public.profiles enable row level security;
alter table public.friend_codes enable row level security;
alter table public.friendships enable row level security;
alter table public.day_stats enable row level security;

create policy "Profil lesen" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.has_link(id));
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

create policy "Tage von mir und Freunden lesen" on public.day_stats for select to authenticated
  using (user_id = (select auth.uid()) or public.is_friend(user_id));
create policy "Eigene Tage anlegen" on public.day_stats for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Eigene Tage ändern" on public.day_stats for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Eigene Tage löschen" on public.day_stats for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.profiles, public.friend_codes, public.friendships, public.day_stats from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.friend_codes to authenticated;
grant select, delete on public.friendships to authenticated;
grant select, insert, update, delete on public.day_stats to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.is_friend, public.has_link, public.request_friend,
  public.accept_friend, public.delete_account to authenticated;
