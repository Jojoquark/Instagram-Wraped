import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { startDemo, stopDemo } from '@/services/demo'
import { RecorderError, startRecording, stopRecording, useLive, useRecording } from '@/services/recorder'
import { today, useDays, useDemo } from '@/services/store'
import { clock, count, dur, km, kmh, num } from '@/ui/format'
import { Button, Grid, Num, Problem, Txt } from '@/ui/kit'
import { Mountain } from '@/ui/Mountain'
import { c, f } from '@/ui/theme'

export default function Ride() {
  const rec = useRecording()
  return (
    <View style={{ flex: 1, backgroundColor: c.ink }}>
      <StatusBar style="light" />
      {rec ? <LiveView since={rec.since} /> : <Idle />}
    </View>
  )
}

function Idle() {
  const inset = useSafeAreaInsets()
  const day = useDays().find((d) => d.date === today())
  const demo = useDemo()
  const [busy, setBusy] = useState<'rec' | 'demo' | null>(null)
  const [error, setError] = useState('')

  const start = async () => {
    setError('')
    setBusy('rec')
    try {
      await startRecording()
      if (demo) stopDemo()
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
    } catch (e) {
      setError(e instanceof RecorderError ? e.message : `Die Aufzeichnung startet nicht: ${(e as Error).message}`)
    }
    setBusy(null)
  }

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: inset.top + 24 }}>
      <View style={st.pad}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.1} style={st.brand}>{day ? 'Heute' : 'Falllinie'}</Text>
        {day ? (
          <Pressable accessibilityRole="button" accessibilityHint="Öffnet den Skitag" onPress={() => router.push(`/tag/${day.id}`)} style={{ gap: 18 }}>
            <Num dark size={88} value={num(day.stats.vertDown)} unit="hm" label={`in ${count(day.stats.runs, 'Abfahrt', 'Abfahrten')}`} />
            <Grid>
              {[
                <Num key="t" dark value={kmh(day.stats.topSpeed)} unit="km/h" label="Spitze" />,
                <Num key="d" dark value={km(day.stats.distSki)} unit="km" label="Piste" />,
                <Num key="q" dark value={day.stats.technique == null ? '–' : String(day.stats.technique)} label="Technik" />,
              ]}
            </Grid>
            <Text style={st.link}>Skitag ansehen</Text>
          </Pressable>
        ) : (
          <Txt dark style={{ fontSize: 18, lineHeight: 26, maxWidth: 330 }}>
            Tippe auf Start, steck das Handy ein und fahr los. Abfahrten und Lifte erkennt die App von allein.
          </Txt>
        )}
      </View>
      <View style={{ flex: 1, minHeight: 210, justifyContent: 'flex-end' }}>
        <Mountain height={270} />
      </View>
      <View style={[st.pad, { backgroundColor: '#E6EDF3', paddingVertical: 20 }]}>
        {!!error && <Problem>{error}</Problem>}
        <Button label={day && !demo ? 'Weiter aufzeichnen' : 'Start'} onPress={start} busy={busy === 'rec'} />
        {!demo && !day && (
          <Button
            kind="quiet"
            label="Mit Beispieldaten ausprobieren"
            busy={busy === 'demo'}
            onPress={async () => {
              setBusy('demo')
              await startDemo()
              setBusy(null)
            }}
          />
        )}
        {demo && <Txt style={{ textAlign: 'center', color: c.mute }}>Du siehst Beispieldaten. Im Profil schaltest du sie aus.</Txt>}
      </View>
    </ScrollView>
  )
}

function LiveView({ since }: { since: number }) {
  const inset = useSafeAreaInsets()
  const live = useLive()
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const s = live.analysis?.stats
  const waiting = !live.lastFix || now - live.lastFix > 30_000

  const finish = () =>
    Alert.alert('Skitag beenden?', 'Die App wertet deinen Tag dann aus. Weiterfahren kannst du danach trotzdem.', [
      { text: 'Weiter aufzeichnen', style: 'cancel' },
      {
        text: 'Beenden',
        onPress: async () => {
          setBusy(true)
          try {
            const id = await stopRecording()
            if (id) router.push(`/tag/${id}`)
            else Alert.alert('Noch keine Abfahrt dabei', 'Deine Aufzeichnung bleibt erhalten und zählt mit, wenn du heute weiterfährst.')
          } catch (e) {
            Alert.alert('Beenden hat nicht geklappt', (e as Error).message)
          }
          setBusy(false)
        },
      },
    ])

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: inset.top + 20, paddingHorizontal: 24, paddingBottom: 24, gap: 28, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: waiting ? c.muteDark : c.orange }} />
        <Txt dark style={{ fontFamily: f.mid }}>{waiting ? 'Suche GPS. Geh kurz ins Freie.' : `Zeichnet auf seit ${clock(since)}`}</Txt>
      </View>
      <View accessible accessibilityLabel={`${kmh(live.speed)} Kilometer pro Stunde`}>
        <Text allowFontScaling={false} adjustsFontSizeToFit numberOfLines={1} style={st.speed}>{kmh(live.speed)}</Text>
        <Text allowFontScaling={false} style={st.speedUnit}>km/h</Text>
      </View>
      <Grid cols={2}>
        {[
          <Num key="a" dark size={44} value={kmh(s?.topSpeed ?? 0)} unit="km/h" label="Spitze heute" />,
          <Num key="b" dark size={44} value={num(s?.vertDown ?? 0)} unit="hm" label="Abfahrt" />,
          <Num key="c" dark size={44} value={num(s?.runs ?? 0)} label="Abfahrten" />,
          <Num key="d" dark size={44} value={num(s?.lifts ?? 0)} label="Liftfahrten" />,
          <Num key="e" dark size={44} value={km(s?.distSki ?? 0)} unit="km" label="Piste" />,
          <Num key="f" dark size={44} value={live.alt == null ? '–' : num(live.alt)} unit="m" label="Höhe" />,
        ]}
      </Grid>
      <View style={{ gap: 12 }}>
        <Txt dark style={{ color: c.muteDark, textAlign: 'center' }}>
          {s && s.timeSki > 0 ? `${dur(s.timeSki)} auf Ski, ${dur(s.timeLift)} im Lift` : 'Läuft auch bei ausgeschaltetem Bildschirm weiter.'}
        </Txt>
        <Button label="Skitag beenden" onPress={finish} busy={busy} />
      </View>
    </ScrollView>
  )
}

const st = StyleSheet.create({
  pad: { paddingHorizontal: 24, gap: 14, width: '100%', maxWidth: 640, alignSelf: 'center' },
  brand: { fontFamily: f.num, fontSize: 54, lineHeight: 58, color: '#fff' },
  link: { fontFamily: f.bold, fontSize: 17, color: '#FF8A5E' },
  speed: { fontFamily: f.num, fontSize: 210, lineHeight: 200, color: '#fff', textAlign: 'center' },
  speedUnit: { fontFamily: f.numMid, fontSize: 30, color: c.muteDark, textAlign: 'center' },
})
