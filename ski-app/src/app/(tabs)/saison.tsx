import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { seasonLabel, seasonOf, seasonStats } from '@/engine/season'
import type { DayStats } from '@/engine/types'
import { today, useDays } from '@/services/store'
import { Bars } from '@/ui/charts'
import { dur, km, kmh, num, shortDate } from '@/ui/format'
import { Button, Card, Choice, Grid, H2, Note, Num, s, Screen, Txt } from '@/ui/kit'
import { c, f } from '@/ui/theme'

const RECORD: Partial<Record<keyof DayStats, [string, (v: number) => string]>> = {
  topSpeed: ['Höchstgeschwindigkeit', (v) => `${kmh(v, 1)} km/h`],
  vertDown: ['Meiste Höhenmeter am Tag', (v) => `${num(v)} hm`],
  distSki: ['Meiste Pistenkilometer am Tag', (v) => `${km(v)} km`],
  runs: ['Meiste Abfahrten am Tag', (v) => num(v)],
  longestRun: ['Längste Abfahrt', (v) => `${km(v)} km`],
  biggestDrop: ['Größte Abfahrt am Stück', (v) => `${num(v)} hm`],
  steepest: ['Steilste Stelle', (v) => `${num(v)} %`],
  altMax: ['Höchster Punkt', (v) => `${num(v)} m`],
  technique: ['Beste Technik', (v) => `${num(v)} Punkte`],
}
const EVEREST = 8849

export default function Season() {
  const all = useDays()
  const seasons = [...new Set([seasonOf(today()), ...all.map((d) => seasonOf(d.date))])].sort((a, b) => b - a)
  const [season, setSeason] = useState(String(seasons[0]))
  const days = all.filter((d) => String(seasonOf(d.date)) === season)
  const st = seasonStats(days)
  return (
    <Screen title="Saison">
      {seasons.length > 1 && <Choice value={season} onChange={setSeason} options={seasons.map((y) => [String(y), seasonLabel(y)])} />}
      {!days.length ? (
        <Txt>In der Saison {seasonLabel(Number(season))} hast du noch keinen Skitag aufgezeichnet.</Txt>
      ) : (
        <>
          <Card>
            <Num size={64} value={num(st.vert)} unit="hm" label={`${num(st.vert / EVEREST, 1)}-mal die Höhe des Mount Everest`} />
            <Grid>
              {[
                <Num key="1" value={num(st.days)} label={st.days === 1 ? 'Skitag' : 'Skitage'} />,
                <Num key="2" value={num(st.runs)} label="Abfahrten" />,
                <Num key="3" value={num(st.lifts)} label="Liftfahrten" />,
                <Num key="4" value={km(st.dist, 0)} unit="km" label="Piste" />,
                <Num key="5" value={num(st.turns)} label="Schwünge" />,
                <Num key="6" value={dur(st.timeSki)} label="auf Ski" />,
              ]}
            </Grid>
          </Card>
          <Button label="Saison-Wrapped ansehen" onPress={() => router.push(`/wrapped/saison-${season}`)} />
          <H2>Höhenmeter pro Skitag</H2>
          <Card>
            <Bars unit="hm" data={[...days].reverse().slice(-20).map((d) => ({ label: shortDate(d.date), value: d.stats.vertDown }))} />
            {days.length > 20 && <Note>Die letzten 20 Skitage</Note>}
          </Card>
          <H2>Rekorde</H2>
          <Card style={{ gap: 0, paddingVertical: 6 }}>
            {st.records.map((r, i) => {
              const [label, format] = RECORD[r.key]!
              return (
                <Pressable key={r.key} accessibilityRole="button" onPress={() => router.push(`/tag/${r.day.id}`)} style={[s.row, { paddingVertical: 13 }, i > 0 && { borderTopWidth: 1, borderColor: c.line }]}>
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontFamily: f.mid }}>{label}</Txt>
                    <Note>am {shortDate(r.day.date)}</Note>
                  </View>
                  <Txt style={{ fontFamily: f.num, fontSize: 24, lineHeight: 28 }}>{format(r.value)}</Txt>
                </Pressable>
              )
            })}
          </Card>
        </>
      )}
    </Screen>
  )
}
