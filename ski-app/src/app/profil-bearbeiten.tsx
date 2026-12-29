import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useAction } from '@/services/circle'
import { syncProfile } from '@/services/cloud'
import { getSettings, setSettings } from '@/services/store'
import { Button, Card, Choice, Field, Problem, Screen, Txt } from '@/ui/kit'
import { Avatar } from '@/ui/people'
import { c, f } from '@/ui/theme'

const COLORS: [string, string][] = [['#1264D6', 'Blau'], ['#D6249F', 'Pink'], ['#0B8F6A', 'Grün'], ['#7A3FF2', 'Lila'], ['#C2570C', 'Orange'], ['#C21F2E', 'Rot'], ['#0E1B2C', 'Dunkelblau']]
const EMOJIS = ['⛷️', '🏂', '🦊', '🐻', '🦅', '🐺', '🦄', '🐧', '🚀', '🔥', '⚡', '❄️', '👑', '😎', '🤠', '🍺']
const STYLES = ['Genuss', 'Tempo', 'Carving', 'Park', 'Tiefschnee', 'Anfänger']

export default function EditProfile() {
  const [p, setP] = useState(getSettings)
  const { act, busy, error } = useAction()
  const set = (patch: Partial<typeof p>) => setP((x) => ({ ...x, ...patch }))
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <Avatar p={{ ...p, name: p.name || '?' }} size={112} />
        <Txt style={{ fontFamily: f.num, fontSize: 32, lineHeight: 38 }}>{p.name || 'Dein Name'}</Txt>
      </View>
      {!!error && <Problem>{error}</Problem>}
      <Card>
        <Field label="Name" value={p.name} onChangeText={(name) => set({ name })} maxLength={24} autoComplete="given-name" />
        <Txt style={{ fontFamily: f.mid }}>Bild</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {EMOJIS.map((e) => (
            <Pressable
              key={e}
              accessibilityRole="button"
              accessibilityLabel={`Bild ${e}`}
              accessibilityState={{ selected: e === p.emoji }}
              onPress={() => set({ emoji: e })}
              style={{ width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: e === p.emoji ? c.ink : 'transparent', backgroundColor: c.snow }}
            >
              <Txt style={{ fontFamily: undefined, fontSize: 25, lineHeight: 34 }}>{e}</Txt>
            </Pressable>
          ))}
        </View>
        <Txt style={{ fontFamily: f.mid }}>Farbe</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {COLORS.map(([x, label]) => (
            <Pressable
              key={x}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: x === p.color }}
              onPress={() => set({ color: x })}
              style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 3, borderColor: x === p.color ? c.ink : 'transparent', padding: 3 }}
            >
              <View style={{ flex: 1, borderRadius: 20, backgroundColor: x }} />
            </Pressable>
          ))}
        </View>
      </Card>
      <Card>
        <Txt style={{ fontFamily: f.mid }}>So fahre ich am liebsten</Txt>
        <Choice value={p.style} onChange={(style) => set({ style: style === p.style ? '' : style })} options={STYLES.map((x) => [x, x])} />
        <Field label="Lieblingsskigebiet (freiwillig)" value={p.home} onChangeText={(home) => set({ home })} maxLength={40} />
      </Card>
      <Button
        label="Profil speichern"
        busy={busy}
        disabled={!p.name.trim()}
        onPress={async () => {
          setSettings({ name: p.name.trim(), color: p.color, emoji: p.emoji, style: p.style, home: p.home.trim() })
          if (await act(async () => (await syncProfile(), true))) router.back()
        }}
      />
    </Screen>
  )
}
