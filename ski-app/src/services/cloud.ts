import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { FriendDay, Person } from '@/engine/board'
import { localDate, seasonOf } from '@/engine/season'
import type { DayStats } from '@/engine/types'
import * as db from './db'
import { toFriendDay } from './demo'
import { getSettings, setSettings } from './store'

const url = process.env.EXPO_PUBLIC_SUPABASE_URL
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY

export const cloudReady = Boolean(url && key)

let client: SupabaseClient | null = null
function sb(): SupabaseClient {
  if (!url || !key) throw new Error('Freunde sind in diesem Build nicht eingerichtet.')
  client ??= createClient(url, key, {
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

/** Legt beim ersten Mal ein anonymes Konto an und speichert Name und Farbe. */
export async function joinFriends(name: string, color: string) {
  let id = await userId()
  if (!id) {
    const { data, error } = await sb().auth.signInAnonymously()
    if (error || !data.user) throw new Error(error?.message ?? 'Anmeldung fehlgeschlagen')
    id = data.user.id
  }
  must(await sb().from('profiles').upsert({ id, name: name.trim(), color }))
  setSettings({ name: name.trim(), color, share: true })
  for (const d of db.listDays(false)) markDirty(d.date)
  await pushDirty()
}

export interface Circle {
  me: Person
  code: string
  people: Person[]
  incoming: Person[]
  outgoing: Person[]
  days: FriendDay[]
}

export async function loadCircle(): Promise<Circle | null> {
  if (!cloudReady) return null
  const id = await userId()
  if (!id) return null
  const from = `${seasonOf(localDate())}-07-01`
  const [profiles, code, links, days] = await Promise.all([
    sb().from('profiles').select('id, name, color'),
    sb().from('friend_codes').select('code').maybeSingle(),
    sb().from('friendships').select('a, b, requested_by, accepted'),
    sb().from('day_stats').select('user_id, date, vert, dist, top_speed, runs, lifts, technique').gte('date', from).order('date', { ascending: false }).limit(1000),
  ])
  const all = must(profiles)!.map((p) => ({ ...p, me: p.id === id }) as Person)
  const me = all.find((p) => p.me)
  if (!me) return null
  const l = must(links)!
  const pick = (f: (x: (typeof l)[number]) => boolean) =>
    l.filter(f).flatMap((x) => all.filter((p) => p.id === (x.a === id ? x.b : x.a)))
  return {
    me,
    code: must(code)?.code ?? '',
    people: [me, ...pick((x) => x.accepted)],
    incoming: pick((x) => !x.accepted && x.requested_by !== id),
    outgoing: pick((x) => !x.accepted && x.requested_by === id),
    days: must(days) as FriendDay[],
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

