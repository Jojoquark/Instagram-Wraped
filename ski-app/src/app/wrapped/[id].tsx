import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { useKeepAwake } from 'expo-keep-awake'
import { router, useLocalSearchParams } from 'expo-router'
import * as Sharing from 'expo-sharing'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useMemo, useRef, useState, type ComponentProps, type ComponentRef } from 'react'
import { AccessibilityInfo, Alert, Platform, Pressable, View } from 'react-native'
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { captureRef } from 'react-native-view-shot'
import type { Person } from '@/engine/board'
import { seasonLabel, seasonOf } from '@/engine/season'
import { wrap } from '@/engine/wrap'
import { useCircle } from '@/services/circle'
import { toFriendDay } from '@/services/demo'
import { useDays, useSettings } from '@/services/store'
import { tripDates } from '@/ui/format'
import { Button, Screen, Txt } from '@/ui/kit'
import { buildSlides, type Slide } from '@/ui/wrapped'

const SLIDE_MS = 8000

export default function Wrapped() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { circle, status } = useCircle()
  const own = useDays()
  const st = useSettings()

  const slides = useMemo(() => {
    if (id.startsWith('saison-')) {
      const y = Number(id.slice(7))
      const me: Person = { id: 'me', name: st.name || 'Du', color: st.color, emoji: st.emoji, me: true }
      const days = own.filter((d) => seasonOf(d.date) === y).map((d) => toFriendDay('me', d.date, d.stats))
      return days.length ? buildSlides({ title: 'Dein Wrapped', subtitle: `Saison ${seasonLabel(y)}`, solo: true, w: wrap([me], days, `${y}-07-01`, `${y + 1}-06-30`) }) : []
    }
    const t = circle?.trips.find((x) => x.id === id && x.joined)
    if (!t || !circle) return []
    const w = wrap(t.members, circle.days, t.starts, t.ends)
    return w.people.length ? buildSlides({ title: t.name, subtitle: [t.place, tripDates(t.starts, t.ends)].filter(Boolean).join(', '), solo: false, w }) : []
  }, [id, circle, own, st])

  if (!slides.length)
    return (
      <Screen title="Wrapped">
        <Txt>{status === 'loading' ? 'Lädt …' : 'Hier fehlen noch Skitage für einen Rückblick.'}</Txt>
        <Button kind="quiet" label="Zurück" onPress={() => router.back()} />
      </Screen>
    )
  return <Player slides={slides} />
}

function Player({ slides }: { slides: Slide[] }) {
  useKeepAwake()
  const inset = useSafeAreaInsets()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reader, setReader] = useState(false)
  const [sharing, setSharing] = useState(false)
  const shot = useRef<ComponentRef<typeof View>>(null)
  const progress = useSharedValue(0)
  const clock = useRef({ slide: 0, spent: 0 })
  const n = Math.min(i, slides.length - 1)
  const slide = slides[n]
  const last = n === slides.length - 1
  // Mit Screenreader läuft nichts von allein weiter.
  const stop = paused || reader || sharing || last

  useEffect(() => {
    // Im Browser meldet diese Abfrage immer einen aktiven Screenreader.
    if (Platform.OS === 'web') return
    AccessibilityInfo.isScreenReaderEnabled().then(setReader)
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setReader)
    return () => sub.remove()
  }, [])
  // Die Zeit zählt hier und nicht der Balken: Auf dem Handy liefert progress.value direkt
  // nach dem Setzen noch den alten Wert, dann würden alle Bilder sofort durchlaufen.
  useEffect(() => {
    if (clock.current.slide !== n) clock.current = { slide: n, spent: 0 }
    const spent = clock.current.spent
    progress.value = last ? 1 : spent / SLIDE_MS
    if (stop) return
    const left = SLIDE_MS - spent
    const start = Date.now()
    // Der Balken zeigt nur Zeit an und läuft auch bei reduzierter Bewegung.
    progress.value = withTiming(1, { duration: left, easing: Easing.linear, reduceMotion: ReduceMotion.Never })
    const timer = setTimeout(() => setI(n + 1), left)
    return () => {
      clearTimeout(timer)
      cancelAnimation(progress)
      clock.current.spent = Math.min(SLIDE_MS, spent + Date.now() - start)
    }
  }, [n, stop, last, progress])
  const fill = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }))

  const tap = (by: number) => () => setI(Math.max(0, Math.min(slides.length - 1, n + by)))
  // Nach langem Drücken löst onPress nicht aus, Loslassen blättert also nicht weiter.
  const hold = { onLongPress: () => setPaused(true), onPressOut: () => setPaused(false), delayLongPress: 220 }

  const share = async () => {
    setSharing(true)
    try {
      const uri = await captureRef(shot, { format: 'png', quality: 1 })
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Bild teilen' })
    } catch (e) {
      Alert.alert('Teilen hat nicht geklappt', (e as Error).message)
    }
    setSharing(false)
  }

  return (
    <View style={{ flex: 1, backgroundColor: slide.bg }}>
      <StatusBar style={slide.fg === '#fff' ? 'light' : 'dark'} />
      <View ref={shot} collapsable={false} style={{ flex: 1, backgroundColor: slide.bg, paddingTop: inset.top + 84 }}>
        <View key={slide.key} style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}>{slide.body}</View>
      </View>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Zurück" onPress={tap(-1)} {...hold} style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Weiter" onPress={tap(1)} {...hold} style={{ flex: 2 }} />
      </View>
      <View style={{ position: 'absolute', top: inset.top + 10, left: 14, right: 14, gap: 4 }} pointerEvents="box-none">
        <View accessible accessibilityLabel={`Bild ${n + 1} von ${slides.length}`} style={{ flexDirection: 'row', gap: 4 }}>
          {slides.map((x, k) => (
            <View key={x.key} style={{ flex: 1, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: slide.fg === '#fff' ? 'rgba(255,255,255,0.3)' : 'rgba(14,27,44,0.22)' }}>
              {k < n && <View style={{ flex: 1, backgroundColor: slide.fg }} />}
              {k === n && <Animated.View style={[{ height: 4, backgroundColor: slide.fg }, fill]} />}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }} pointerEvents="box-none">
          {Platform.OS !== 'web' && <Icon name="share-variant" label="Bild teilen" color={slide.fg} onPress={share} />}
          <Icon name="close" label="Schließen" color={slide.fg} onPress={() => router.back()} />
        </View>
      </View>
      {last && (
        <View style={{ position: 'absolute', bottom: inset.bottom + 20, left: 24, right: 24 }} pointerEvents="box-none">
          <Button label={Platform.OS === 'web' ? 'Fertig' : 'Bild teilen'} busy={sharing} onPress={Platform.OS === 'web' ? () => router.back() : share} />
        </View>
      )}
    </View>
  )
}

const Icon = ({ name, label, color, onPress }: { name: ComponentProps<typeof MaterialCommunityIcons>['name']; label: string; color: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
    <MaterialCommunityIcons name={name} size={26} color={color} />
  </Pressable>
)
