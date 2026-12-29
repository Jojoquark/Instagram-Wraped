import * as Clipboard from 'expo-clipboard'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Share, View } from 'react-native'
import { rank, type Metric, type Person, type Rank } from '@/engine/board'
import { seasonOf, weekStart } from '@/engine/season'
import { acceptFriend, cloudReady, joinFriends, loadCircle, removeFriend, requestFriend, type Circle } from '@/services/cloud'
import { demoBoard } from '@/services/demo'
import { getSettings, today, useDays, useDemo } from '@/services/store'
import { count, km, kmh, num } from '@/ui/format'
import { Button, Card, Choice, Field, H2, Note, Problem, s, Screen, Txt } from '@/ui/kit'
import { c, f } from '@/ui/theme'

type Range = 'heute' | 'woche' | 'saison'
const METRICS: [Metric, string][] = [
  ['vert', 'Höhenmeter'],
  ['dist', 'Pistenkilometer'],
  ['runs', 'Abfahrten'],
  ['technique', 'Technik'],
  ['top_speed', 'Spitze'],
]
const show: Record<Metric, (v: number) => string> = {
  vert: (v) => `${num(v)} hm`,
  dist: (v) => `${km(v)} km`,
  runs: (v) => num(v),
  technique: (v) => num(v),
  top_speed: (v) => `${kmh(v)} km/h`,
}
const COLORS = ['#1264D6', '#D6249F', '#0B8F6A', '#7A3FF2', '#C2570C', '#15181C']

export default function Friends() {
  const demo = useDemo()
  const [circle, setCircle] = useState<Circle | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setCircle(await loadCircle())
      setState('ready')
    } catch {
      setState('error')
    }
  }, [])
  useFocusEffect(useCallback(() => void (demo || load()), [demo, load]))

  /** Führt eine Aktion aus und lädt danach neu. */
  const act = async (fn: () => Promise<unknown>) => {
    setError('')
    try {
      await fn()
      await load()
    } catch (e) {
      setError(`Das hat nicht geklappt: ${(e as Error).message}`)
    }
  }

  if (demo) return <DemoBoard />
  return (
    <Screen title="Rangliste">
      {!!error && <Problem>{error}</Problem>}
      {!cloudReady ? (
        <Txt>Für Ranglisten mit Freunden braucht die App einen eigenen kleinen Server. Wie du ihn kostenlos einrichtest, steht in der Anleitung (README) unter „Freunde einrichten“.</Txt>
      ) : state === 'loading' ? (
        <Txt>Lädt …</Txt>
      ) : state === 'error' ? (
        <>
          <Txt>Die Rangliste lädt gerade nicht. Prüfe deine Internetverbindung.</Txt>
          <Button label="Noch mal versuchen" onPress={load} />
        </>
      ) : !circle ? (
        <Join onJoin={(name, color) => act(() => joinFriends(name, color))} />
      ) : (
        <>
          <Board people={circle.people} days={circle.days} />
          <Manage circle={circle} act={act} />
        </>
      )}
    </Screen>
  )
}

function DemoBoard() {
  useDays()
  const [board] = useState(demoBoard)
  return (
    <Screen title="Rangliste">
      <Board {...board} />
      <Note>Beispieldaten mit erfundenen Personen</Note>
    </Screen>
  )
}

function Board({ people, days }: Pick<Circle, 'people' | 'days'>) {
  const [metric, setMetric] = useState<Metric>('vert')
  const [range, setRange] = useState<Range>('heute')
  const now = today()
  const from = { heute: now, woche: weekStart(), saison: `${seasonOf(now)}-07-01` }[range]
  const rows = rank(people, days, metric, from, now)
  const best = rows[0]?.value ?? 1
  return (
    <>
      <Choice value={range} onChange={setRange} options={[['heute', 'Heute'], ['woche', 'Diese Woche'], ['saison', 'Saison']]} />
      <Choice value={metric} onChange={setMetric} options={METRICS} />
      <Card style={{ gap: 18 }}>
        {!rows.length && <Txt>{range === 'heute' ? 'Heute war noch niemand auf der Piste.' : 'In diesem Zeitraum gibt es noch keine Skitage.'}</Txt>}
        {rows.map((r) => <Row key={r.person.id} r={r} value={show[metric](r.value)} share={r.value / best} days={range !== 'heute'} />)}
      </Card>
      {metric === 'top_speed' && <Note>Fahr so, dass du jederzeit anhalten kannst. Diese Wertung ist kein Grund für Rennen auf offener Piste.</Note>}
    </>
  )
}

function Row({ r, value, share, days }: { r: Rank; value: string; share: number; days: boolean }) {
  return (
    <View accessible accessibilityLabel={`Platz ${r.rank}, ${r.person.name}, ${value}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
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
    </View>
  )
}

const Avatar = ({ p }: { p: Person }) => (
  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: p.color, alignItems: 'center', justifyContent: 'center' }}>
    <Txt style={{ color: '#fff', fontFamily: f.num, fontSize: 20 }}>{p.name.slice(0, 1).toUpperCase()}</Txt>
  </View>
)

function Join({ onJoin }: { onJoin: (name: string, color: string) => Promise<void> }) {
  const [name, setName] = useState(getSettings().name)
  const [busy, setBusy] = useState(false)
  return (
    <Card>
      <Txt>Vergleiche dich mit Freunden, jeden Tag aufs Neue. Du brauchst nur einen Namen, keine E-Mail und kein Passwort.</Txt>
      <Field label="Dein Name" value={name} onChangeText={setName} maxLength={24} autoComplete="given-name" />
      <Note>Freunde sehen Name, Höhenmeter, Pistenkilometer, Abfahrten, Lifte, Spitze und Technik pro Tag. Wo du gefahren bist, bleibt auf deinem Handy.</Note>
      <Button
        label="Mitmachen"
        disabled={!name.trim()}
        busy={busy}
        onPress={async () => {
          setBusy(true)
          await onJoin(name, COLORS[Math.floor(Math.random() * COLORS.length)])
          setBusy(false)
        }}
      />
    </Card>
  )
}

const ANSWER = {
  unknown: 'Diesen Code gibt es nicht. Prüf ihn noch mal.',
  self: 'Das ist dein eigener Code.',
  requested: 'Anfrage gesendet.',
  friends: 'Ihr seid jetzt verbunden.',
}

function Manage({ circle, act }: { circle: Circle; act: (fn: () => Promise<unknown>) => Promise<void> }) {
  const [code, setCode] = useState('')
  const [answer, setAnswer] = useState('')
  const confirmRemove = (p: Person) =>
    Alert.alert(`${p.name} entfernen?`, 'Ihr seht eure Werte dann gegenseitig nicht mehr.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Entfernen', style: 'destructive', onPress: () => act(() => removeFriend(p.id)) },
    ])
  return (
    <>
      {circle.incoming.length > 0 && <H2>Anfragen</H2>}
      {circle.incoming.map((p) => (
        <Card key={p.id}>
          <Txt>{p.name} möchte sich mit dir vergleichen.</Txt>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Button label="Annehmen" onPress={() => act(() => acceptFriend(p.id))} /></View>
            <View style={{ flex: 1 }}><Button kind="quiet" label="Ablehnen" onPress={() => act(() => removeFriend(p.id))} /></View>
          </View>
        </Card>
      ))}
      <H2>Freunde hinzufügen</H2>
      <Card>
        <View>
          <Note>Dein Code</Note>
          <Txt style={{ fontFamily: f.num, fontSize: 36, lineHeight: 42, letterSpacing: 3 }}>{circle.code}</Txt>
        </View>
        <Button
          kind="quiet"
          label="Code verschicken"
          onPress={() => Share.share({ message: `Fahr mit mir in der Falllinie-Rangliste. Mein Code: ${circle.code}` }).catch(() => Clipboard.setStringAsync(circle.code))}
        />
        <Field label="Code eingeben" value={code} onChangeText={(v) => setCode(v.toUpperCase())} autoCapitalize="characters" autoCorrect={false} maxLength={8} />
        <Button
          label="Anfrage senden"
          disabled={code.length !== 8}
          onPress={() =>
            act(async () => {
              const r = await requestFriend(code)
              setAnswer(ANSWER[r])
              if (r === 'requested' || r === 'friends') setCode('')
            })
          }
        />
        {!!answer && <Txt>{answer}</Txt>}
        {circle.outgoing.length > 0 && <Note>Offene Anfragen: {circle.outgoing.map((p) => p.name).join(', ')}</Note>}
      </Card>
      {circle.people.length > 1 && (
        <Card style={{ gap: 12 }}>
          {circle.people.filter((p) => !p.me).map((p) => (
            <View key={p.id} style={s.row}>
              <Txt style={{ flex: 1 }}>{p.name}</Txt>
              <Button kind="quiet" label="Entfernen" onPress={() => confirmRemove(p)} />
            </View>
          ))}
        </Card>
      )}
    </>
  )
}
