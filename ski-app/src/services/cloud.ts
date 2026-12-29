import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { FriendDay, Person } from '@/engine/board'
import { localDate, seasonOf } from '@/engine/season'
import type { DayStats } from '@/engine/types'
import { SUPABASE_KEY, SUPABASE_URL } from './config'
import * as db from './db'
import { toFriendDay } from './demo'
import { getSettings, setSettings } from './store'
import type { Circle, Trip } from './types'

export const cloudReady = Boolean(SUPABASE_URL && SUPABASE_KEY)

let client: SupabaseClient | null = null
function sb(): SupabaseClient {
  if (!cloudReady) throw new Error('Freunde sind in diesem Build nicht eingerichtet.')
  client ??= createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storage: {
        getItem: (k) => db.kvGet<string>(k),
        setItem: (k, v) => db.kvSet(k, v),
        removeItem: (k) => db.kvSet(k, null),
      },
    },
  })
  return client
}

function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message)
  return r.data
}

async function userId(): Promise<string | null> {
  const { data } = await sb().auth.getSession()
  return data.session?.user.id ?? null
}

async function saveProfile(id: string) {
  const { name, color, emoji, style, home } = getSettings()
  must(await sb().from('profiles').upsert({ id, name, color, emoji, style: style || null, home: home || null }))
}

/** Legt beim ersten Mal ein anonymes Konto an und lädt Profil und bisherige Skitage hoch. */
export async function joinFriends() {
  let id = await userId()
  if (!id) {
    const { data, error } = await sb().auth.signInAnonymously()
    if (error?.code === 'anonymous_provider_disabled') throw new Error('Im Supabase-Projekt sind „Anonymous sign-ins“ noch ausgeschaltet.')
    if (error || !data.user) throw new Error(error?.message ?? 'Anmeldung fehlgeschlagen')
    id = data.user.id
  }
  await saveProfile(id)
  setSettings({ share: true })
  for (const d of db.listDays(false)) markDirty(d.date)
  await pushDirty()
}

/** Überträgt ein geändertes Profil, falls du bei Freunden mitmachst. */
export async function syncProfile() {
  if (!cloudReady) return
  const id = await userId()
  if (id && getSettings().name) await saveProfile(id)
}

const DAY_COLUMNS =
  'user_id, date, vert, dist, top_speed, runs, lifts, technique, falls, jumps, turns, max_g, alt_max, longest_run, time_ski, time_lift, first_run'

/** Der Server liefert höchstens 1000 Zeilen auf einmal. */
async function loadDays(from: string): Promise<FriendDay[]> {
  const out: FriendDay[] = []
  for (let page = 0; page < 10; page++) {
    const rows = must(
      await sb().from('day_stats').select(DAY_COLUMNS).gte('date', from).order('date', { ascending: false }).order('user_id').range(page * 1000, page * 1000 + 999),
    ) as unknown as FriendDay[]
    out.push(...rows)
    if (rows.length < 1000) break
  }
  return out
}

export async function loadCircle(): Promise<Circle | null> {
  if (!cloudReady) return null
  const id = await userId()
  if (!id) return null
  const [profiles, code, links, trips, codes, members] = await Promise.all([
    sb().from('profiles').select('id, name, color, emoji, style, home'),
    sb().from('friend_codes').select('code').maybeSingle(),
    sb().from('friendships').select('a, b, requested_by, accepted'),
    sb().from('trips').select('id, name, place, starts, ends, created_by').order('starts', { ascending: false }),
    sb().from('trip_codes').select('trip_id, code'),
    sb().from('trip_members').select('trip_id, user_id, accepted'),
  ])
  const all = must(profiles)!.map((p) => ({ ...p, me: p.id === id }) as Person)
  const me = all.find((p) => p.me)
  if (!me) return null
  const l = must(links)!
  const pick = (f: (x: (typeof l)[number]) => boolean) => l.filter(f).flatMap((x) => all.filter((p) => p.id === (x.a === id ? x.b : x.a)))
  const m = must(members)!
  const c = must(codes)!
  const list: Trip[] = must(trips)!.map((t) => {
    const of = (accepted: boolean) => m.filter((x) => x.trip_id === t.id && x.accepted === accepted).flatMap((x) => all.filter((p) => p.id === x.user_id))
    return {
      id: t.id,
      name: t.name,
      place: t.place,
      starts: t.starts,
      ends: t.ends,
      mine: t.created_by === id,
      joined: m.some((x) => x.trip_id === t.id && x.user_id === id && x.accepted),
      code: c.find((x) => x.trip_id === t.id)?.code ?? '',
      members: of(true),
      invited: of(false),
    }
  })
  const from = [`${seasonOf(localDate())}-07-01`, ...list.map((t) => t.starts)].reduce((a, b) => (b < a ? b : a))
  return {
    me,
    code: must(code)?.code ?? '',
    people: [me, ...pick((x) => x.accepted)],
    incoming: pick((x) => !x.accepted && x.requested_by !== id),
    outgoing: pick((x) => !x.accepted && x.requested_by === id),
    days: await loadDays(from),
    trips: list,
  }
}

export async function requestFriend(code: string): Promise<'unknown' | 'self' | 'requested' | 'friends'> {
  return must(await sb().rpc('request_friend', { friend_code: code }))
}
export async function acceptFriend(id: string) {
  must(await sb().rpc('accept_friend', { other: id }))
}
export async function removeFriend(id: string) {
  const me = await userId()
  if (!me) return
  const [a, b] = me < id ? [me, id] : [id, me]
  must(await sb().from('friendships').delete().eq('a', a).eq('b', b))
}

export async function createTrip(t: { name: string; place: string; starts: string; ends: string; friends: string[] }): Promise<string> {
  return must(await sb().rpc('create_trip', t))
}
/** Ergebnis ist die Urlaubs-ID oder `null` bei unbekanntem Code. */
export async function joinTrip(code: string): Promise<string | null> {
  return must(await sb().rpc('join_trip', { trip_code: code }))
}
export async function acceptTrip(trip: string) {
  must(await sb().rpc('accept_trip', { trip }))
}
export async function inviteToTrip(trip: string, friend: string) {
  must(await sb().rpc('invite_to_trip', { trip, friend }))
}
export async function leaveTrip(trip: string) {
  must(await sb().from('trip_members').delete().eq('trip_id', trip).eq('user_id', (await userId())!))
}
export async function deleteTrip(trip: string) {
  must(await sb().from('trips').delete().eq('id', trip))
}

export async function deleteAccount() {
  must(await sb().rpc('delete_account'))
  await sb().auth.signOut({ scope: 'local' })
  db.kvSet('dirty', null)
  setSettings({ share: false })
}

// --- Tageswerte hochladen, mit Wiederholung bei Funkloch

export function markDirty(date: string) {
  db.kvSet('dirty', [...new Set([...(db.kvGet<string[]>('dirty') ?? []), date])])
}

/** `live`: Zwischenstand eines laufenden Tages, der noch nicht gespeichert ist */
export async function pushDirty(live?: { date: string; stats: DayStats }) {
  if (!cloudReady || !getSettings().share) return
  const id = await userId()
  if (!id) return
  const dirty = new Set(db.kvGet<string[]>('dirty') ?? [])
  const saved = new Map(db.listDays(false).map((d) => [d.date, d.stats]))
  if (live) {
    saved.set(live.date, live.stats)
    dirty.add(live.date)
  }
  for (const date of dirty) {
    const stats = saved.get(date)
    const table = sb().from('day_stats')
    must(stats ? await table.upsert(toFriendDay(id, date, stats)) : await table.delete().eq('user_id', id).eq('date', date))
    db.kvSet('dirty', (db.kvGet<string[]>('dirty') ?? []).filter((d) => d !== date))
  }
}
