import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { seasonLabel, seasonOf } from '@/engine/season'
import { sums } from '@/engine/wrap'
import { useCircle } from '@/services/circle'
import { today } from '@/services/store'
import { Bars } from '@/ui/charts'
import { dur, km, kmh, num, shortDate } from '@/ui/format'
import { Card, Grid, H2, Note, Num, Screen, Txt } from '@/ui/kit'
import { Avatar } from '@/ui/people'
import { f } from '@/ui/theme'

export default function PersonView() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { circle } = useCircle()
  const p = [...(circle?.people ?? []), ...(circle?.trips.flatMap((t) => t.members) ?? [])].find((x) => x.id === id)
  if (!circle || !p) return <Screen><Txt>Dieses Profil ist nicht mehr sichtbar.</Txt></Screen>
  const season = seasonOf(today())
  const days = circle.days.filter((d) => d.user_id === id && seasonOf(d.date) === season).sort((a, b) => a.date.localeCompare(b.date))
  const s = sums(days)
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Avatar p={p} size={104} />
        <Txt style={{ fontFamily: f.num, fontSize: 36, lineHeight: 42 }}>{p.name}</Txt>
        {(p.style || p.home) && <Note>{[p.style && `Fährt am liebsten: ${p.style}`, p.home].filter(Boolean).join(', ')}</Note>}
      </View>
      <H2>{`Saison ${seasonLabel(season)}`}</H2>
      {!days.length ? (
        <Txt>Noch kein Skitag in dieser Saison.</Txt>
      ) : (
        <Card>
          <Num size={56} value={num(s.vert)} unit="hm" label={`an ${num(s.days)} ${s.days === 1 ? 'Skitag' : 'Skitagen'}`} />
          <Bars unit="hm" data={days.slice(-20).map((d) => ({ label: shortDate(d.date), value: d.vert }))} />
          <Grid>
            {[
              <Num key="1" value={kmh(s.topSpeed)} unit="km/h" label="Spitze" />,
              <Num key="2" value={km(s.dist)} unit="km" label="Piste" />,
              <Num key="3" value={num(s.runs)} label="Abfahrten" />,
              <Num key="4" value={s.technique == null ? '–' : num(s.technique)} label="Technik" />,
              <Num key="5" value={s.falls == null ? '–' : num(s.falls)} label="Stürze" />,
              <Num key="6" value={dur(s.timeSki)} label="auf Ski" />,
            ]}
          </Grid>
        </Card>
      )}
    </Screen>
  )
}
