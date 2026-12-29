import { router } from 'expo-router'
import { Pressable, View } from 'react-native'
import { useDays } from '@/services/store'
import { count, km, kmh, longDate, num } from '@/ui/format'
import { Card, Num, s, Screen, Txt } from '@/ui/kit'
import { f } from '@/ui/theme'

export default function Days() {
  const days = useDays()
  return (
    <Screen title="Skitage">
      {!days.length && <Txt>Hier sammeln sich deine Skitage. Den ersten startest du unter „Fahren“.</Txt>}
      {days.map((d) => (
        <Pressable key={d.id} accessibilityRole="button" onPress={() => router.push(`/tag/${d.id}`)} style={({ pressed }) => pressed && { opacity: 0.6 }}>
          <Card style={{ gap: 10 }}>
            <Txt style={{ fontFamily: f.bold }}>{longDate(d.date)}</Txt>
            <View style={s.row}>
              <Num style={{ flex: 1.3 }} value={num(d.stats.vertDown)} unit="hm" label={count(d.stats.runs, 'Abfahrt', 'Abfahrten')} />
              <Num style={{ flex: 1 }} value={kmh(d.stats.topSpeed)} unit="km/h" label="Spitze" />
              <Num style={{ flex: 1 }} value={km(d.stats.distSki)} unit="km" label="Piste" />
            </View>
          </Card>
        </Pressable>
      ))}
    </Screen>
  )
}
