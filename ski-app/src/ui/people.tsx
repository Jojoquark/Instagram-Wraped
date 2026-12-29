import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { rank, type FriendDay, type Metric, type Person, type Rank } from '@/engine/board'
import { count, km, kmh, num } from './format'
import { Card, Choice, Note, s, Txt } from './kit'
import { c, f } from './theme'

export const METRICS: [Metric, string][] = [
  ['vert', 'Höhenmeter'],
  ['falls', 'Stürze'],
  ['dist', 'Pistenkilometer'],
  ['runs', 'Abfahrten'],
  ['technique', 'Technik'],
  ['top_speed', 'Spitze'],
]
export const showMetric: Record<Metric, (v: number) => string> = {
  vert: (v) => `${num(v)} hm`,
  dist: (v) => `${km(v)} km`,
  runs: (v) => num(v),
  technique: (v) => num(v),
  top_speed: (v) => `${kmh(v)} km/h`,
  falls: (v) => num(v),
}

export const Avatar = ({ p, size = 42 }: { p: Pick<Person, 'name' | 'color' | 'emoji'>; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: p.color, alignItems: 'center', justifyContent: 'center' }}>
    <Txt style={{ color: '#fff', fontFamily: p.emoji ? undefined : f.num, fontSize: size * 0.52, lineHeight: size * 0.7 }}>{p.emoji || p.name.slice(0, 1).toUpperCase()}</Txt>
  </View>
)

/** Überlappende Profilbilder */
export const Faces = ({ people, size = 34, ring = '#fff' }: { people: Person[]; size?: number; ring?: string }) => (
  <View style={{ flexDirection: 'row' }} accessible accessibilityLabel={people.map((p) => p.name).join(', ')}>
    {people.slice(0, 7).map((p, i) => (
      <View key={p.id} style={{ marginLeft: i ? -size * 0.25 : 0, borderRadius: size, borderWidth: 2, borderColor: ring }}>
        <Avatar p={p} size={size} />
      </View>
    ))}
  </View>
)

export function Board({ people, days, from, to, empty, onPerson }: { people: Person[]; days: FriendDay[]; from: string; to: string; empty: string; onPerson?: (p: Person) => void }) {
  const [metric, setMetric] = useState<Metric>('vert')
  const rows = rank(people, days, metric, from, to)
  const best = rows[0]?.value ?? 1
  const any = days.some((d) => d.date >= from && d.date <= to && people.some((p) => p.id === d.user_id))
  return (
    <>
      <Choice value={metric} onChange={setMetric} options={METRICS} />
      <Card style={{ gap: 18 }}>
        {!rows.length && <Txt>{any && metric === 'falls' ? 'Noch kein Sturz. Respekt!' : any ? 'Dafür gibt es noch keine Werte.' : empty}</Txt>}
        {rows.map((r) => (
          <Row key={r.person.id} r={r} value={showMetric[metric](r.value)} share={r.value / best} days={from !== to} onPress={onPerson && (() => onPerson(r.person))} />
        ))}
      </Card>
      {metric === 'top_speed' && <Note>Fahr so, dass du jederzeit anhalten kannst. Diese Wertung ist kein Grund für Rennen auf offener Piste.</Note>}
      {metric === 'falls' && <Note>Stürze erkennt die App am Handysensor. Falsche kannst du im Skitag streichen.</Note>}
    </>
  )
}

function Row({ r, value, share, days, onPress }: { r: Rank; value: string; share: number; days: boolean; onPress?: () => void }) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`Platz ${r.rank}, ${r.person.name}, ${value}`}
      style={({ pressed }) => [{ flexDirection: 'row', gap: 12, alignItems: 'center' }, pressed && { opacity: 0.6 }]}
    >
      <Txt style={{ fontFamily: f.num, fontSize: 30, lineHeight: 34, width: 26, color: r.rank === 1 ? c.orange : c.ink }}>{r.rank}</Txt>
      <Avatar p={r.person} />
      <View style={{ flex: 1, gap: 5 }}>
        <View style={s.row}>
          <Txt numberOfLines={1} style={{ fontFamily: r.person.me ? f.bold : f.mid, flexShrink: 1 }}>{r.person.name}{r.person.me && r.person.name !== 'Du' ? ' (du)' : ''}</Txt>
          <Txt style={{ fontFamily: f.num, fontSize: 22, lineHeight: 26 }}>{value}</Txt>
        </View>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: c.line }}>
          <View style={{ height: 6, borderRadius: 3, width: `${share * 100}%`, backgroundColor: r.person.color }} />
        </View>
        {days && <Note>{count(r.days, 'Skitag', 'Skitage')}</Note>}
      </View>
    </Pressable>
  )
}
