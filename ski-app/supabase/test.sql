-- Prüft Schema und Zugriffsregeln gegen ein leeres Postgres (ohne Supabase):
--   createdb falllinie_test && psql -v ON_ERROR_STOP=1 -d falllinie_test -f supabase/test.sql
\set QUIET on
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
\ir schema.sql

create function pg_temp.ok(cond boolean, what text) returns void language plpgsql as
  $$ begin if cond is not true then raise exception 'FEHLER: %', what; end if; raise notice 'ok: %', what; end $$;
create function pg_temp.fails(cmd text, what text) returns void language plpgsql as $$
declare failed boolean := false;
begin
  begin execute cmd; exception when others then failed := true; end;
  perform pg_temp.ok(failed, what);
end $$;

insert into auth.users select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 3) n;
\set u1 '''00000000-0000-0000-0000-000000000001'''
\set u2 '''00000000-0000-0000-0000-000000000002'''
\set u3 '''00000000-0000-0000-0000-000000000003'''

set role authenticated;
set test.uid = :u1; insert into profiles (id, name) values (:u1, 'Anna');
insert into day_stats (user_id, date, vert, dist, top_speed, runs, lifts, technique) values (:u1, '2026-12-29', 5000, 30000, 20, 9, 9, 70);
set test.uid = :u2; insert into profiles (id, name) values (:u2, 'Ben');
insert into day_stats (user_id, date, vert, dist, top_speed, runs, lifts, technique) values (:u2, '2026-12-29', 4000, 20000, 25, 7, 7, null);
set test.uid = :u3; insert into profiles (id, name) values (:u3, 'Cem');

select pg_temp.fails($$insert into day_stats (user_id, date, vert, dist, top_speed, runs, lifts) values ('00000000-0000-0000-0000-000000000001', '2026-12-28', 1, 1, 1, 1, 1)$$, 'fremde Tage lassen sich nicht anlegen');
select pg_temp.fails($$insert into friendships values ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001', true)$$, 'Freundschaft lässt sich nicht direkt eintragen');
select pg_temp.ok((select count(*) from profiles) = 1, 'fremde Profile sind unsichtbar');
select pg_temp.ok((select count(*) from friend_codes) = 1, 'fremde Codes sind unsichtbar');
select pg_temp.ok((select count(*) from day_stats) = 0, 'fremde Tage sind unsichtbar');

reset role; select code as c2 from friend_codes where user_id = :u2 \gset
set role authenticated; set test.uid = :u1;
select pg_temp.ok(length(:'c2') = 8, 'Code hat 8 Zeichen');
select pg_temp.ok(request_friend(lower(:'c2')) = 'requested', 'Anfrage per Code');
select pg_temp.ok(request_friend(:'c2') = 'requested', 'zweimal anfragen bestätigt nichts');
select accept_friend(:u2);
select pg_temp.ok((select count(*) from day_stats) = 1, 'eigene Anfrage lässt sich nicht selbst annehmen');
select pg_temp.ok(request_friend('XXXXXXXX') = 'unknown', 'unbekannter Code');
set test.uid = :u2;
select pg_temp.ok((select count(*) from profiles) = 2, 'Name der anfragenden Person ist sichtbar');
select accept_friend(:u1);
select pg_temp.ok((select count(*) from day_stats) = 2, 'Freunde sehen die Tage');
with x as (update day_stats set vert = 1 where user_id = :u1 returning 1) select pg_temp.ok((select count(*) from x) = 0, 'Tage von Freunden sind schreibgeschützt');
set test.uid = :u3;
select pg_temp.ok((select count(*) from day_stats) = 0, 'Dritte sehen nichts');

-- Urlaub: Anna lädt Ben ein (Freund), Cem kommt per Code dazu
set test.uid = :u3;
insert into day_stats (user_id, date, vert, dist, top_speed, runs, lifts) values (:u3, '2026-12-29', 1, 1, 1, 1, 1), (:u3, '2026-11-01', 1, 1, 1, 1, 1);
set test.uid = :u1;
select create_trip(' Zillertal ', '', '2026-12-27', '2027-01-03', array[:u2, :u3]::uuid[]) as trip \gset
select pg_temp.ok((select name = 'Zillertal' and place is null from trips), 'Urlaub angelegt');
select pg_temp.ok((select count(*) from trip_members) = 2, 'nur Freunde lassen sich einladen');
select pg_temp.fails($$select create_trip('x', '', '2026-01-01', '2026-12-31', '{}')$$, 'Urlaub ist höchstens 31 Tage lang');
select pg_temp.fails('update trips set starts = ''2020-01-01''', 'Zeitraum lässt sich nicht ändern');
select code as tc from trip_codes \gset
set test.uid = :u3;
select pg_temp.ok((select count(*) from trips) = 0 and (select count(*) from trip_codes) = 0, 'fremde Urlaube sind unsichtbar');
select invite_to_trip(:'trip', :u3); select accept_trip(:'trip');
select pg_temp.ok((select count(*) from trips) = 0, 'Fremde können sich nicht selbst einladen');
select pg_temp.ok(join_trip('XXXXXXXX') is null, 'unbekannter Urlaubscode');
select pg_temp.ok(join_trip(lower(:'tc')) = :'trip', 'Beitritt per Code');
select pg_temp.ok((select count(*) from profiles) = 3, 'Mitreisende sehen Profile');
select pg_temp.ok((select count(*) from day_stats) = 3, 'Mitreisende sehen Annas Tag, nicht den eingeladenen Ben');
set test.uid = :u2;
select pg_temp.ok((select count(*) from trips) = 1 and (select count(*) from trip_codes) = 0, 'Eingeladene sehen den Urlaub, nicht den Code');
select pg_temp.ok((select count(*) from day_stats where user_id = :u3) = 0, 'Eingeladene sehen noch keine Werte');
select accept_trip(:'trip');
select pg_temp.ok((select count(*) from day_stats where user_id = :u3) = 1, 'nach der Zusage nur Tage im Urlaubszeitraum');
with x as (delete from trips returning 1) select pg_temp.ok((select count(*) from x) = 0, 'nur wer ihn angelegt hat, kann ihn löschen');
with x as (delete from trip_members where user_id = :u1 returning 1) select pg_temp.ok((select count(*) from x) = 0, 'niemand kann andere entfernen');
delete from trip_members where user_id = :u2;
select pg_temp.ok((select count(*) from trips) = 0 and (select count(*) from day_stats where user_id = :u3) = 0, 'nach dem Verlassen ist Schluss');
set test.uid = :u1;
select pg_temp.fails('select random_code()', 'interne Funktionen sind gesperrt');
delete from friendships;
select pg_temp.ok((select count(*) from day_stats where user_id = :u2) = 0, 'nach dem Entfernen ist Schluss');
select delete_account();
reset role;
select pg_temp.ok((select count(*) from profiles) = 2 and (select count(*) from day_stats where user_id = :u1) = 0 and (select count(*) from trips) = 0, 'Konto löschen entfernt alle Daten');
set role anon; set test.uid = '';
select pg_temp.fails('select * from profiles', 'ohne Anmeldung kein Zugriff');
select pg_temp.fails('select request_friend(''x'')', 'ohne Anmeldung keine Funktionen');
