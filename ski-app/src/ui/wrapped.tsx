import { useEffect, useState, type ReactNode } from 'react'
import { Text, View, type TextStyle } from 'react-native'
import Animated, { Easing, FadeInDown, FadeInUp, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming, ZoomIn } from 'react-native-reanimated'
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg'
import type { Rank } from '@/engine/board'
import type { Wrap } from '@/engine/wrap'
import { count, dur, km, kmh, longDate, num } from './format'
import { Mountain } from './Mountain'
import { Avatar, Faces } from './people'
import { c, f } from './theme'

export interface Slide {
  key: string
  bg: string
  fg: string
  body: ReactNode
}
interface Info {
  title: string
  subtitle: string
  w: Wrap
  /** Nur eigene Werte, ohne Gruppe */
  solo: boolean
}

const EVEREST = 8849
const inn = (i: number) => FadeInDown.delay(150 + i * 180).duration(500)

const T = ({ children, color, size = 20, style }: { children: ReactNode; color: string; size?: number; style?: TextStyle }) => (
  <Text allowFontScaling={false} style={[{ fontFamily: f.mid, fontSize: size, lineHeight: size * 1.35, color }, style]}>{children}</Text>
)
const Big = ({ children, color, size = 54 }: { children: ReactNode; color: string; size?: number }) => (
  <Text allowFontScaling={false} accessibilityRole="header" adjustsFontSizeToFit numberOfLines={4} style={{ fontFamily: f.num, fontSize: size, lineHeight: size * 1.16, color }}>{children}</Text>
)

/** Zählt von 0 hoch. Ohne Animation, wenn das Handy Bewegung reduziert. */
function CountUp({ to, format, color, size = 120 }: { to: number; format: (v: number) => string; color: string; size?: number }) {
  const still = useReducedMotion()
  const [v, setV] = useState(still ? to : 0)
  useEffect(() => {
    if (still) return
    const start = Date.now()
    const timer = setInterval(() => {
      const p = Math.min(1, (Date.now() - start - 250) / 1300)
      if (p >= 0) setV(to * (1 - (1 - p) ** 4))
      if (p >= 1) clearInterval(timer)
    }, 33)
    return () => clearInterval(timer)
  }, [to, still])
  return (
    <Text allowFontScaling={false} adjustsFontSizeToFit numberOfLines={1} accessibilityLabel={format(to)} style={{ fontFamily: f.num, fontSize: size, lineHeight: size * 1.02, color }}>
      {format(v)}
    </Text>
  )
}

const Page = ({ children, art }: { children: ReactNode; art?: ReactNode }) => (
  <View style={{ flex: 1 }}>
    <View style={{ paddingHorizontal: 28, gap: 14 }}>{children}</View>
    <View style={{ flex: 1, justifyContent: 'flex-end', overflow: 'hidden' }}>{art}</View>
  </View>
)

/** So viele Gipfel, wie du Mount Everests geschafft hast */
function Peaks({ n }: { n: number }) {
  const shown = Math.max(1, Math.min(9, Math.ceil(n)))
  return (
    <Svg width="100%" height={270} viewBox="0 0 400 270" preserveAspectRatio="xMidYMax meet">
      {Array.from({ length: shown }, (_, i) => {
        const part = Math.min(1, n - i)
        const x = shown === 1 ? 200 : 60 + (i * 280) / (shown - 1)
        const h = 200 * Math.max(0.12, part)
        const y = 270
        return (
          <G key={i}>
            <Path d={`M${x - 95} ${y}L${x} ${y - h - (i % 2) * 24}L${x + 95} ${y}Z`} fill={i % 2 ? '#0D4FAE' : '#0A3F8C'} />
            <Path d={`M${x} ${y - h - (i % 2) * 24}l-22 46 14-7 9 14 10-15 13 9z`} fill="#fff" />
          </G>
        )
      })}
    </Svg>
  )
}

function SpeedLines() {
  const x = useSharedValue(0)
  const still = useReducedMotion()
  useEffect(() => {
    if (!still) x.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.linear }), -1)
  }, [still, x])
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: -x.value * 200 }] }))
  return (
    <View style={{ height: 200, overflow: 'hidden' }}>
      <Animated.View style={[{ width: 1400, height: 200 }, style]}>
        <Svg width={1400} height={200}>
          {Array.from({ length: 28 }, (_, i) => {
            const y = 14 + ((i * 53) % 176)
            const at = (i % 7) * 200 + ((i * 37) % 90)
            return <Line key={i} x1={at} x2={at + 60 + ((i * 29) % 70)} y1={y} y2={y - 14} stroke={c.ink} strokeWidth={3 + (i % 4) * 2} strokeLinecap="round" />
          })}
        </Svg>
      </Animated.View>
    </View>
  )
}

function Chair() {
  const a = useSharedValue(-1)
  const still = useReducedMotion()
  useEffect(() => {
    if (!still) a.value = withRepeat(withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.sin) }), -1, true)
  }, [still, a])
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${a.value * 5}deg` }], transformOrigin: 'top' }))
  return (
    <View style={{ height: 300, alignItems: 'center' }}>
      <Svg width="100%" height={40} viewBox="0 0 400 40" preserveAspectRatio="none" style={{ position: 'absolute' }}>
        <Line x1={0} y1={34} x2={400} y2={6} stroke={c.ink} strokeWidth={4} />
      </Svg>
      <Animated.View style={[{ marginTop: 18 }, style]}>
        <Svg width={230} height={260} viewBox="0 0 230 260">
          <Path d="M115 0v110M45 110h140M45 110v90M185 110v90" stroke={c.ink} strokeWidth={7} fill="none" strokeLinecap="round" />
          <Rect x={38} y={186} width={154} height={16} rx={8} fill={c.orange} />
          <Rect x={52} y={122} width={126} height={56} rx={10} fill={c.blau} />
          <Circle cx={92} cy={140} r={19} fill={c.ink} />
          <Path d="M76 160h32v32H76zM76 192h52v38" fill={c.ink} stroke={c.ink} strokeWidth={8} strokeLinejoin="round" />
          <Path d="M104 240h64" stroke={c.rot} strokeWidth={8} strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  )
}

/** Schwungspur, die im Schnee endet */
const Crash = () => (
  <Svg width="100%" height={240} viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice">
    <Path d="M-20 150Q200 110 420 190V260H-20z" fill="#fff" />
    <Path d="M20 20c70 0 40 60 100 62s50-50 96-34 6 74-26 58 6-56 44-34 26 60 40 78" fill="none" stroke={c.ink} strokeWidth={7} strokeLinecap="round" />
    <Path d="M262 158l24-52M300 150l36-46" stroke={c.orange} strokeWidth={10} strokeLinecap="round" />
    <Path d="M225 178c-6-24 22-34 36-18 10-20 40-16 42 4 22-6 36 14 22 28-20 12-90 10-100-14z" fill="#DCE6EE" />
  </Svg>
)

const List = ({ rows, format, fg }: { rows: Rank[]; format: (v: number) => string; fg: string }) => (
  <View style={{ gap: 12, marginTop: 8 }}>
    {rows.slice(0, 5).map((r, i) => (
      <Animated.View key={r.person.id} entering={inn(3 + i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <T color={fg} size={26} style={{ fontFamily: f.num, width: 22 }}>{r.rank}</T>
        <View style={{ borderRadius: 40, borderWidth: 2, borderColor: '#fff' }}><Avatar p={r.person} size={38} /></View>
        <T color={fg} style={{ flex: 1, fontFamily: f.bold }}>{r.person.name}</T>
        <T color={fg} size={24} style={{ fontFamily: f.num }}>{format(r.value)}</T>
      </Animated.View>
    ))}
  </View>
)

function Column({ r, h, i }: { r: Rank; h: number; i: number }) {
  const v = useSharedValue(0)
  useEffect(() => {
    v.value = withDelay(400 + i * 350, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }))
  }, [v, i])
  const style = useAnimatedStyle(() => ({ height: h * v.value }))
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Animated.View entering={ZoomIn.delay(900 + i * 350)} style={{ alignItems: 'center', gap: 4, marginBottom: 10 }}>
        <Avatar p={r.person} size={r.rank === 1 ? 78 : 60} />
        <T color="#fff" size={18} style={{ fontFamily: f.bold }}>{r.person.name}</T>
        <T color="#fff" size={18} style={{ fontFamily: f.numMid }}>{num(r.value)} hm</T>
      </Animated.View>
      <Animated.View style={[{ width: '100%', backgroundColor: r.rank === 1 ? c.orange : c.ink2, borderTopLeftRadius: 10, borderTopRightRadius: 10, alignItems: 'center', paddingTop: 10, overflow: 'hidden' }, style]}>
        <T color={r.rank === 1 ? c.ink : '#fff'} size={52} style={{ fontFamily: f.num }}>{r.rank}</T>
      </Animated.View>
    </View>
  )
}

const Podium = ({ rows }: { rows: Rank[] }) => {
  // Silber, Gold, Bronze. Erscheint von hinten nach vorn.
  const order = [rows[1], rows[0], rows[2]]
  const height = [170, 240, 120]
  return (
    <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 24, alignItems: 'flex-end' }}>
      {order.map((r, k) => (r ? <Column key={r.person.id} r={r} h={height[k]} i={[1, 2, 0][k]} /> : <View key={k} style={{ flex: 1 }} />))}
    </View>
  )
}

export function buildSlides({ title, subtitle, w, solo }: Info): Slide[] {
  const { mine: m, group: g } = w
  const s = m ?? g
  const everest = s.vert / EVEREST
  const slides: (Slide | false | null)[] = [
    {
      key: 'start',
      bg: c.ink,
      fg: '#fff',
      body: (
        <Page art={<Mountain height={330} />}>
          <Animated.View entering={inn(0)}><T color={c.muteDark}>{subtitle}</T></Animated.View>
          <Animated.View entering={inn(1)}><Big color="#fff" size={68}>{title}</Big></Animated.View>
          <Animated.View entering={inn(2)}><T color="#fff" size={22}>{solo ? 'Deine Saison in ein paar Bildern.' : 'Das war euer Urlaub.'}</T></Animated.View>
          {!solo && <Animated.View entering={inn(3)}><Faces people={w.people} size={46} ring={c.ink} /></Animated.View>}
        </Page>
      ),
    },
    !solo && {
      key: 'zusammen',
      bg: '#BCD5EA',
      fg: c.ink,
      body: (
        <Page art={<Mountain height={300} />}>
          <T color={c.ink} size={24}>Zusammen seid ihr</T>
          <CountUp to={g.dist / 1000} format={(v) => `${num(v)} km`} color={c.ink} />
          <T color={c.ink} size={24}>Piste gefahren, in {count(g.runs, 'Abfahrt', 'Abfahrten')}.</T>
          <Animated.View entering={inn(6)}><T color={c.ink}>Das waren {num(g.vert)} Höhenmeter bergab.</T></Animated.View>
        </Page>
      ),
    },
    m && {
      key: 'hoehe',
      bg: c.blau,
      fg: '#fff',
      body: (
        <Page art={<Peaks n={everest} />}>
          <T color="#fff" size={24}>Du allein hast</T>
          <CountUp to={m.vert} format={(v) => num(v)} color="#fff" />
          <T color="#fff" size={24}>Höhenmeter geschafft, an {m.days === 1 ? 'einem Tag' : `${m.days} Tagen`}.</T>
          <Animated.View entering={inn(6)}><T color="#fff">Das ist {num(everest, 1)}-mal der Mount Everest.</T></Animated.View>
        </Page>
      ),
    },
    s.topSpeed > 0 && {
      key: 'tempo',
      bg: c.orange,
      fg: c.ink,
      body: (
        <Page art={<SpeedLines />}>
          <T color={c.ink} size={24}>{m ? 'Deine Spitze:' : 'Eure Spitze:'}</T>
          <CountUp to={s.topSpeed * 3.6} format={(v) => num(v)} color={c.ink} size={170} />
          <T color={c.ink} size={30} style={{ fontFamily: f.numMid }}>km/h</T>
          {!solo && w.speed.length > 1 && <List rows={w.speed} format={(v) => `${kmh(v)} km/h`} fg={c.ink} />}
        </Page>
      ),
    },
    m && m.timeLift > 0 && {
      key: 'lift',
      bg: '#DCE8F2',
      fg: c.ink,
      body: (
        <Page art={<Chair />}>
          <T color={c.ink} size={24}>Im Lift gesessen hast du</T>
          <CountUp to={m.timeLift} format={(v) => dur(v)} color={c.ink} size={100} />
          <Animated.View entering={inn(5)}>
            <T color={c.ink} size={22}>Auf Ski warst du {dur(m.timeSki)}. {m.timeLift > m.timeSki ? 'Du bist also vor allem Sessellift gefahren.' : 'Mehr Piste als Sessel, stark.'}</T>
          </Animated.View>
        </Page>
      ),
    },
    s.falls != null && {
      key: 'stuerze',
      bg: c.rot,
      fg: '#fff',
      body: (
        <Page art={<Crash />}>
          <T color="#fff" size={24}>{m?.falls != null ? 'Du lagst im Schnee:' : 'Ihr lagt im Schnee:'}</T>
          <CountUp to={(m?.falls ?? g.falls)!} format={(v) => `${Math.round(v)}×`} color="#fff" size={150} />
          <T color="#fff" size={22}>{(m?.falls ?? g.falls) === 0 ? 'Kein einziger Sturz. Oder hat es nur keiner gesehen?' : 'Aber immer wieder aufgestanden.'}</T>
          {!solo && w.falls.length > 0 && <List rows={w.falls} format={(v) => `${v}×`} fg="#fff" />}
        </Page>
      ),
    },
    w.bestDay && m && m.days > 1 && {
      key: 'bester-tag',
      bg: '#BCD5EA',
      fg: c.ink,
      body: (
        <Page art={<Mountain height={300} />}>
          <T color={c.ink} size={24}>Dein stärkster Tag war</T>
          <Animated.View entering={inn(1)}><Big color={c.blau} size={64}>{longDate(w.bestDay.date)}</Big></Animated.View>
          <Animated.View entering={inn(3)}><T color={c.ink} size={24}>{num(w.bestDay.vert)} Höhenmeter, {count(w.bestDay.runs, 'Abfahrt', 'Abfahrten')}, {km(w.bestDay.dist)} km.</T></Animated.View>
        </Page>
      ),
    },
    !solo && w.podium.length > 1 && {
      key: 'podium',
      bg: c.ink,
      fg: '#fff',
      body: (
        <Page art={<Podium rows={w.podium} />}>
          <T color={c.muteDark} size={22}>Die meisten Höhenmeter</T>
          <Big color="#fff">Und auf dem Podium stehen</Big>
        </Page>
      ),
    },
    w.awards.length > 0 && {
      key: 'preise',
      bg: c.blau,
      fg: '#fff',
      body: (
        <Page>
          <Big color="#fff">Die Preise</Big>
          <View style={{ gap: 16, marginTop: 10 }}>
            {w.awards.slice(0, 8).map((a, i) => (
              <Animated.View key={a.title} entering={inn(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ borderRadius: 40, borderWidth: 2, borderColor: '#fff' }}><Avatar p={a.person} size={44} /></View>
                <View style={{ flex: 1 }}>
                  <T color="#fff" size={24} style={{ fontFamily: f.num, lineHeight: 27 }}>{a.title}</T>
                  <T color="#fff" size={16}>{a.person.name}, {a.text}</T>
                </View>
              </Animated.View>
            ))}
          </View>
        </Page>
      ),
    },
    w.type && {
      key: 'typ',
      bg: c.orange,
      fg: c.ink,
      body: (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 26, paddingHorizontal: 28 }}>
          <T color={c.ink} size={24}>Du bist ein echter Fall von</T>
          <Animated.View entering={ZoomIn.delay(500).duration(500)} style={{ width: 310, height: 310, borderRadius: 155, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', padding: 26 }}>
            <Text allowFontScaling={false} adjustsFontSizeToFit numberOfLines={1} style={{ fontFamily: f.num, fontSize: 42, lineHeight: 52, color: '#fff', textAlign: 'center' }}>{w.type.name}</Text>
          </Animated.View>
          <Animated.View entering={FadeInUp.delay(1100)}><T color={c.ink} size={24} style={{ textAlign: 'center' }}>{w.type.text}</T></Animated.View>
        </View>
      ),
    },
    {
      key: 'ende',
      bg: c.ink,
      fg: '#fff',
      body: (
        <Page art={<Mountain height={300} />}>
          <T color={c.muteDark}>{subtitle}</T>
          <Big color="#fff" size={50}>{title}</Big>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, marginTop: 6 }}>
            {(
              [
                [num(s.vert), 'Höhenmeter'],
                [`${km(s.dist, 0)} km`, 'Piste'],
                [`${kmh(s.topSpeed)} km/h`, 'Spitze'],
                [num(s.runs), 'Abfahrten'],
                s.falls != null && [num(s.falls), s.falls === 1 ? 'Sturz' : 'Stürze'],
                s.technique != null && [num(s.technique), 'Technik'],
              ].filter(Boolean) as [string, string][]
            ).map(([v, l]) => (
              <View key={l} style={{ width: '50%' }}>
                <T color="#fff" size={38} style={{ fontFamily: f.num, lineHeight: 42 }}>{v}</T>
                <T color={c.muteDark} size={16}>{l}</T>
              </View>
            ))}
          </View>
          {!solo && <Faces people={w.people} size={40} ring={c.ink} />}
        </Page>
      ),
    },
  ]
  return slides.filter((x): x is Slide => Boolean(x))
}
