import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import type { Technique } from '@/engine/types'
import { useDay } from '@/services/store'
import { RunChart, TrackMap, TurnBand } from '@/ui/charts'
import { clock, dur, km, kmh, num } from '@/ui/format'
import { Card, Grid, H2, Meter, Note, Num, Screen, Sign, Title, Txt } from '@/ui/kit'
import { c, f } from '@/ui/theme'

export default function Run() {
  const { id, n } = useLocalSearchParams<{ id: string; n: string }>()
  const day = useDay(id)
  const index = Number(n)
  const seg = day?.analysis.segments[index]
  if (!day || seg?.kind !== 'run') return <Screen><Txt>Diese Abfahrt gibt es nicht mehr.</Txt></Screen>
  const number = day.analysis.segments.slice(0, index + 1).filter((x) => x.kind === 'run').length
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Sign n={number} difficulty={seg.difficulty!} size={52} />
        <View style={{ flex: 1 }}>
          <Title>Abfahrt {number}</Title>
          <Note>{clock(seg.t0)} Uhr, {dur((seg.t1 - seg.t0) / 1000)}</Note>
        </View>
      </View>
      <Card>
        <Num size={64} value={kmh(seg.maxSpeed, 1)} unit="km/h" label="Spitze" />
        <RunChart seg={seg} />
        <Grid>
          {[
            <Num key="1" value={kmh(seg.avgSpeed, 1)} unit="km/h" label="im Schnitt" />,
            <Num key="2" value={num(seg.vert)} unit="hm" label="Höhe" />,
            <Num key="3" value={km(seg.dist, 2)} unit="km" label="Strecke" />,
            <Num key="4" value={num(seg.slope)} unit="%" label="Gefälle" />,
            <Num key="5" value={num(seg.maxSlope)} unit="%" label="steilste Stelle" />,
            seg.maxG != null && <Num key="6" value={num(seg.maxG, 1)} unit="g" label="Belastung" />,
          ]}
        </Grid>
      </Card>
      <TrackMap a={day.analysis} only={index} height={280} />
      <H2>Technik</H2>
      {seg.tech ? <TechniqueCard t={seg.tech} /> : <Txt>Für eine Technikanalyse waren auf dieser Abfahrt zu wenige Schwünge erkennbar.</Txt>}
    </Screen>
  )
}

function TechniqueCard({ t }: { t: Technique }) {
  return (
    <>
      <Card>
        <Num size={64} value={String(t.score)} unit="von 100" label={t.source === 'sensor' ? 'Aus den Bewegungssensoren deines Handys' : 'Grobe Schätzung, nur aus GPS'} />
        <Meter label="Kanteneinsatz" value={t.edging} />
        <Meter label="Rhythmus" value={t.rhythm} />
        <Meter label="Links und rechts gleich" value={t.symmetry} />
        <Meter label="Fluss" value={t.flow} />
      </Card>
      <Card style={{ backgroundColor: c.ink }}>
        <Txt dark style={{ fontFamily: f.num, fontSize: 22 }}>Daran kannst du arbeiten</Txt>
        {t.tips.map((x) => <Txt key={x} dark>{x}</Txt>)}
      </Card>
      <Card>
        <TurnBand turns={t.turnList} />
        <Note>{t.turnList.length > 40 ? 'Deine ersten 40 Schwünge' : 'Deine Schwünge'}: blau nach links, orange nach rechts. Je höher der Bogen, desto stärker lagst du in der Kurve.</Note>
        <Grid>
          {[
            <Num key="1" size={28} value={num(t.turns)} label="Schwünge" />,
            <Num key="2" size={28} value={num(t.turnsPerMin)} label="pro Minute" />,
            <Num key="3" size={28} value={num(t.avgRadius)} unit="m" label="Radius" />,
            <Num key="4" size={28} value={num(t.edgeAngle)} unit="°" label="Schräglage" />,
            <Num key="5" size={28} value={num(t.left)} label="nach links" />,
            <Num key="6" size={28} value={num(t.right)} label="nach rechts" />,
          ]}
        </Grid>
      </Card>
      <Note>Die Werte sind eine Rechnung aus Tempo und Drehung, keine Messung am Ski. Vergleiche sie vor allem mit deinen eigenen Abfahrten.</Note>
    </>
  )
}
