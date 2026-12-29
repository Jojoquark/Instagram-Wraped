import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, Pressable, Share, View } from 'react-native'
import { nameLift } from '@/engine/lifts'
import { isDismissed } from '@/engine/falls'
import { matchPass } from '@/engine/skiline'
import type { Segment } from '@/engine/types'
import { markDirty, pushDirty } from '@/services/cloud'
import * as db from '@/services/db'
import type { DayDetail } from '@/services/db'
import { fetchLifts } from '@/services/osm'
import { changed, setFallFix, setLiftNames, useDay, useSettings } from '@/services/store'
import { DayProfile, TrackMap } from '@/ui/charts'
import { clock, count, dur, km, kmh, longDate, num } from '@/ui/format'
import { Button, Card, Grid, H2, Note, Num, Problem, s, Screen, Sign, Title, Txt } from '@/ui/kit'
import { c, f, KIND } from '@/ui/theme'

/** Energieverbrauch beim Skifahren: rund 6 kcal pro kg und Stunde */
const MET = 6

export default function Day() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const day = useDay(id)
  const { weight } = useSettings()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!day) return <Screen><Txt>Diesen Skitag gibt es nicht mehr.</Txt></Screen>
  const { analysis: a } = day
  const st = a.stats
  const rides = matchPass(day.pass, a.segments)
  const onlyPass = rides.filter((r) => r.status === 'nur Skipass').length
  const unnamed = a.segments.some((x) => x.kind === 'lift' && !x.name)

  const loadNames = async () => {
    setBusy(true)
    setError('')
    try {
      const lines = await fetchLifts(a.track)
      const names = a.segments.map((x) => (x.kind === 'lift' || x.kind === 'liftDown' ? nameLift(x, lines) : undefined))
      if (names.some(Boolean)) setLiftNames(id, names)
      else setError('OpenStreetMap kennt an deiner Strecke keine passenden Lifte.')
    } catch (e) {
      setError(`Die Liftnamen laden gerade nicht. ${(e as Error).message}`)
    }
    setBusy(false)
  }

  const share = () =>
    Share.share({
      message: `Mein Skitag am ${longDate(day.date)}: ${num(st.vertDown)} Höhenmeter, ${count(st.runs, 'Abfahrt', 'Abfahrten')}, ${km(st.distSki)} km Piste, Spitze ${kmh(st.topSpeed)} km/h.`,
    }).catch(() => {})

  const remove = () =>
    Alert.alert('Skitag löschen?', 'Spur und Statistik dieses Tages werden gelöscht. Das lässt sich nicht rückgängig machen.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: () => {
          db.deleteDay(id)
          if (!day.demo) {
            markDirty(day.date)
            pushDirty().catch(() => {})
          }
          changed()
          router.back()
        },
      },
    ])

  let n = 0
  return (
    <Screen>
      <Stack.Screen options={{ title: day.demo ? 'Beispieltag' : '' }} />
      <Title>{longDate(day.date)}</Title>
      <Card>
        <Num size={64} value={num(st.vertDown)} unit="hm" label={`Abfahrt, von ${clock(a.start)} bis ${clock(a.end)} Uhr`} />
        <DayProfile a={a} />
        <Grid>
          {[
            <Num key="1" value={kmh(st.topSpeed, 1)} unit="km/h" label="Spitze" />,
            <Num key="2" value={kmh(st.avgSpeed, 1)} unit="km/h" label="im Schnitt" />,
            <Num key="3" value={km(st.distSki)} unit="km" label="Piste" />,
            <Num key="4" value={num(st.runs)} label={st.runs === 1 ? 'Abfahrt' : 'Abfahrten'} />,
            <Num key="5" value={num(st.lifts + onlyPass)} label="Liftfahrten" />,
            <Num key="6" value={st.technique == null ? '–' : num(st.technique)} label="Technik" />,
          ]}
        </Grid>
      </Card>

      <TrackMap a={a} />

      <H2>Zeit</H2>
      <TimeSplit ski={st.timeSki} lift={st.timeLift} pause={st.timePause} />

      <H2>Mehr Zahlen</H2>
      <Card>
        <Grid>
          {[
            <Num key="1" size={28} value={km(st.longestRun)} unit="km" label="längste Abfahrt" />,
            <Num key="2" size={28} value={num(st.steepest)} unit="%" label="steilste Stelle" />,
            <Num key="3" size={28} value={num(st.altMax)} unit="m" label="höchster Punkt" />,
            <Num key="4" size={28} value={num(st.vertUp)} unit="hm" label="mit dem Lift" />,
            <Num key="5" size={28} value={num(st.turns)} label="Schwünge" />,
            <Num key="6" size={28} value={num((MET * weight * st.timeSki) / 3600)} unit="kcal" label="geschätzt" />,
            st.maxG != null && <Num key="7" size={28} value={num(st.maxG, 1)} unit="g" label="Belastung" />,
            st.maxG != null && <Num key="8" size={28} value={num(st.jumps)} label={st.jumps === 1 ? 'Sprung' : 'Sprünge'} />,
          ]}
        </Grid>
      </Card>

      <H2>Stürze</H2>
      <Falls day={day} />

      <H2>Skipass</H2>
      <Card>
        {day.pass.length ? (
          <Txt>
            {count(rides.filter((r) => r.status === 'bestätigt').length, 'Liftfahrt stimmt', 'Liftfahrten stimmen')} mit deinem Skipass überein.
            {onlyPass > 0 && ` ${count(onlyPass, 'Fahrt kennt', 'Fahrten kennt')} nur der Skipass.`}
          </Txt>
        ) : (
          <Txt>Gleiche deine Lifte mit Skiline ab. So siehst du, ob jede Fahrt gezählt wurde und wie lange du angestanden hast.</Txt>
        )}
        <Button kind="quiet" label={day.pass.length ? 'Abgleich ansehen' : 'Mit Skipass abgleichen'} onPress={() => router.push(`/tag/${id}/lifte`)} />
      </Card>

      <H2>Verlauf</H2>
      {!!error && <Problem>{error}</Problem>}
      {unnamed && !day.demo && (
        <View style={{ gap: 8 }}>
          <Button kind="quiet" label="Liftnamen laden" onPress={loadNames} busy={busy} />
          <Note>Fragt OpenStreetMap nach den Liften im Skigebiet. Deine Spur wird nicht übertragen.</Note>
        </View>
      )}
      <Card style={{ gap: 0, paddingVertical: 6 }}>
        {a.segments.map((x, i) => (x.kind === 'run' ? <RunRow key={i} x={x} n={++n} first={!i} onPress={() => router.push(`/tag/${id}/abfahrt/${i}`)} /> : <OtherRow key={i} x={x} first={!i} />))}
      </Card>

      <Button label="Teilen" onPress={share} />
      <Button kind="danger" label="Skitag löschen" onPress={remove} />
    </Screen>
  )
}

function Falls({ day }: { day: DayDetail }) {
  const { falls = [], stats } = day.analysis
  const fix = day.fallFix ?? { no: [], extra: 0 }
  const save = (next: typeof fix) => {
    setFallFix(day.id, next)
    if (!day.demo) {
      markDirty(day.date)
      pushDirty().catch(() => {})
    }
  }
  const auto = falls.filter((x) => !isDismissed(x, fix.no))
  return (
    <Card>
      {stats.falls == null && <Txt>Für diesen Tag gibt es keine Sensordaten. Du kannst Stürze aber selbst eintragen.</Txt>}
      {stats.falls === 0 && <Txt>Kein Sturz erkannt. Sauber!</Txt>}
      {auto.map((x) => (
        <View key={x.t} style={s.row}>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: f.bold }}>{clock(x.t)} Uhr</Txt>
            <Note>bei {kmh(x.speed)} km/h, Aufprall {num(x.g, 1)} g</Note>
          </View>
          <Button kind="quiet" label="Kein Sturz" onPress={() => save({ ...fix, no: [...fix.no, x.t] })} />
        </View>
      ))}
      {fix.extra > 0 && (
        <View style={s.row}>
          <Txt style={{ flex: 1 }}>{count(fix.extra, 'Sturz', 'Stürze')} selbst eingetragen</Txt>
          <Button kind="quiet" label="Einen weniger" onPress={() => save({ ...fix, extra: fix.extra - 1 })} />
        </View>
      )}
      <Button kind="quiet" label="Sturz eintragen" onPress={() => save({ ...fix, extra: fix.extra + 1 })} />
      <Note>Die App holt bei einem Sturz keine Hilfe. Notruf in Europa: 112, Bergrettung in Österreich: 140.</Note>
    </Card>
  )
}

const line = (first: boolean) => ({ flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderColor: c.line })

function RunRow({ x, n, first, onPress }: { x: Segment; n: number; first: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Abfahrt ${n}, ${x.difficulty}, ${num(x.vert)} Höhenmeter, Spitze ${kmh(x.maxSpeed)} km/h`} onPress={onPress} style={({ pressed }) => [line(first), pressed && { opacity: 0.6 }]}>
      <Sign n={n} difficulty={x.difficulty!} />
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: f.bold }}>{num(x.vert)} hm auf {km(x.dist)} km</Txt>
        <Note>{clock(x.t0)}, {dur((x.t1 - x.t0) / 1000)}{x.tech ? `, Technik ${x.tech.score}` : ''}</Note>
      </View>
      <Txt style={{ fontFamily: f.num, fontSize: 24, lineHeight: 28 }}>{kmh(x.maxSpeed)}<Txt style={{ fontFamily: f.numMid, color: c.mute }}> km/h</Txt></Txt>
    </Pressable>
  )
}

function OtherRow({ x, first }: { x: Segment; first: boolean }) {
  return (
    <View style={line(first)}>
      <View style={{ width: 40, alignItems: 'center' }}>
        <View style={{ width: 3, height: 26, borderRadius: 2, backgroundColor: c.lift }} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt style={{ color: c.mute }}>{x.name ?? KIND[x.kind]}</Txt>
        <Note>{clock(x.t0)}, {dur((x.t1 - x.t0) / 1000)}, {num(x.vert)} hm</Note>
      </View>
    </View>
  )
}

function TimeSplit({ ski, lift, pause }: { ski: number; lift: number; pause: number }) {
  const parts = [
    { label: 'auf Ski', v: ski, color: c.blau },
    { label: 'im Lift', v: lift, color: c.lift },
    { label: 'Pause und Anstehen', v: pause, color: '#D3DCE4' },
  ]
  return (
    <Card>
      <View style={{ flexDirection: 'row', height: 14, gap: 2, borderRadius: 7, overflow: 'hidden' }}>
        {parts.map((p) => <View key={p.label} style={{ flex: Math.max(p.v, 1), backgroundColor: p.color }} />)}
      </View>
      <View style={{ gap: 6 }}>
        {parts.map((p) => (
          <View key={p.label} style={s.row}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: p.color }} />
              <Txt>{p.label}</Txt>
            </View>
            <Txt style={{ fontFamily: f.num, fontSize: 20 }}>{dur(p.v)}</Txt>
          </View>
        ))}
      </View>
    </Card>
  )
}
