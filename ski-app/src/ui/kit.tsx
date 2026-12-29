import { useState, type ReactNode } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Difficulty } from '@/engine/types'
import { c, DIFF, f } from './theme'

export function Txt({ children, style, dark, ...p }: { children: ReactNode; style?: StyleProp<TextStyle>; dark?: boolean; numberOfLines?: number }) {
  return <Text maxFontSizeMultiplier={1.4} style={[s.txt, dark && { color: '#fff' }, style]} {...p}>{children}</Text>
}
export const Title = ({ children, dark }: { children: ReactNode; dark?: boolean }) => (
  <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={[s.title, dark && { color: '#fff' }]}>{children}</Text>
)
export const H2 = ({ children }: { children: ReactNode }) => (
  <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={s.h2}>{children}</Text>
)
export const Note = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => <Txt style={[s.note, style]}>{children}</Txt>

export function Screen({ children, title, right }: { children: ReactNode; title?: string; right?: ReactNode }) {
  const inset = useSafeAreaInsets()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.snow }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[s.screen, { paddingTop: title ? inset.top + 20 : 16, paddingBottom: inset.bottom + 40 }]}
    >
      {title && (
        <View style={s.row}>
          <Title>{title}</Title>
          {right}
        </View>
      )}
      {children}
    </ScrollView>
  )
}

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.card, style]}>{children}</View>

export function Num({ value, unit, label, size = 34, dark, style }: { value: string; unit?: string; label: string; size?: number; dark?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style} accessible accessibilityLabel={`${label}: ${value} ${unit ?? ''}`}>
      <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: f.num, fontSize: size, lineHeight: size * 1.05, color: dark ? '#fff' : c.ink }}>
        {value}
        {unit && <Text style={{ fontFamily: f.numMid, fontSize: Math.max(15, size * 0.45), lineHeight: size * 0.6, color: dark ? c.muteDark : c.mute }}> {unit}</Text>}
      </Text>
      <Text maxFontSizeMultiplier={1.25} style={[s.numLabel, dark && { color: c.muteDark }]}>{label}</Text>
    </View>
  )
}
/** Zahlen in Spalten, getrennt durch Abstand statt durch Kästen */
export const Grid = ({ children, cols = 3 }: { children: ReactNode[]; cols?: number }) => (
  <View style={s.grid}>
    {children.filter(Boolean).map((x, i) => (
      <View key={i} style={{ width: `${100 / cols}%`, paddingRight: 10 }}>{x}</View>
    ))}
  </View>
)

export function Button({ label, onPress, kind = 'main', busy, disabled }: { label: string; onPress: () => unknown; kind?: 'main' | 'quiet' | 'danger'; busy?: boolean; disabled?: boolean }) {
  const off = busy || disabled
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={() => void onPress()}
      style={({ pressed }) => [s.btn, kind === 'main' ? { backgroundColor: c.orange } : s.btnQuiet, (pressed || off) && { opacity: 0.6 }]}
    >
      {busy ? <ActivityIndicator color={c.ink} /> : <Text maxFontSizeMultiplier={1.3} style={[s.btnText, kind === 'danger' && { color: c.rot }]}>{label}</Text>}
    </Pressable>
  )
}

export function Choice<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0 }}>
      {options.map(([v, label]) => (
        <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)} style={[s.chip, v === value && { backgroundColor: c.ink, borderColor: c.ink }]}>
          <Text maxFontSizeMultiplier={1.3} style={[s.chipText, v === value && { color: '#fff' }]}>{label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  )
}

export function Field({ label, hint, style, ...p }: TextInputProps & { label: string; hint?: string }) {
  const [focus, setFocus] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      <Txt style={{ fontFamily: f.mid }}>{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.mute}
        {...p}
        onFocus={() => setFocus(true)}
        onBlur={(e) => {
          setFocus(false)
          p.onBlur?.(e)
        }}
        style={[s.input, focus && { borderColor: c.blau }, style]}
      />
      {hint && <Note>{hint}</Note>}
    </View>
  )
}

/** Pistenschild: runde Scheibe mit Nummer in der Farbe der Schwierigkeit */
export const Sign = ({ n, difficulty, size = 40 }: { n: number; difficulty: Difficulty; size?: number }) => (
  <View accessibilityLabel={`Abfahrt ${n}, ${difficulty}`} style={{ width: size, height: size, borderRadius: size, backgroundColor: DIFF[difficulty], alignItems: 'center', justifyContent: 'center' }}>
    <Text allowFontScaling={false} style={{ color: '#fff', fontFamily: f.num, fontSize: size * 0.55, lineHeight: size * 0.68 }}>{n}</Text>
  </View>
)

export function Meter({ label, value, color = c.blau }: { label: string; value: number; color?: string }) {
  return (
    <View style={{ gap: 5 }} accessible accessibilityLabel={`${label}: ${value} von 100`}>
      <View style={s.row}>
        <Txt style={{ fontFamily: f.mid }}>{label}</Txt>
        <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: f.num, fontSize: 20, color: c.ink }}>{value}</Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.line }}>
        <View style={{ height: 8, borderRadius: 4, width: `${value}%`, backgroundColor: color }} />
      </View>
    </View>
  )
}

export const Problem = ({ children }: { children: ReactNode }) => (
  <View accessibilityLiveRegion="polite" style={s.problem}>
    <Txt>{children}</Txt>
  </View>
)

export const s = StyleSheet.create({
  txt: { fontFamily: f.text, fontSize: 16, lineHeight: 23, color: c.ink },
  title: { fontFamily: f.num, fontSize: 40, lineHeight: 44, color: c.ink, flexShrink: 1 },
  h2: { fontFamily: f.num, fontSize: 25, lineHeight: 29, color: c.ink },
  note: { fontSize: 14, lineHeight: 20, color: c.mute },
  screen: { paddingHorizontal: 20, gap: 20, width: '100%', maxWidth: 640, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  card: { backgroundColor: c.card, borderRadius: 14, padding: 18, gap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 18 },
  numLabel: { fontFamily: f.mid, fontSize: 14, lineHeight: 19, color: c.mute },
  btn: { minHeight: 52, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  btnQuiet: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: '#B4C1CD' },
  btnText: { fontFamily: f.bold, fontSize: 17, color: c.ink, textAlign: 'center' },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, borderWidth: 1.5, borderColor: '#B4C1CD' },
  chipText: { fontFamily: f.mid, fontSize: 15, color: c.ink },
  input: { minHeight: 50, borderRadius: 12, borderWidth: 1.5, borderColor: '#B4C1CD', backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 10, fontFamily: f.text, fontSize: 17, color: c.ink },
  problem: { backgroundColor: '#FFE9E0', borderRadius: 12, padding: 14 },
})
