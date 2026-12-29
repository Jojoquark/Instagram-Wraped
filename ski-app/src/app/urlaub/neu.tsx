import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useAction, useCircle } from '@/services/circle'
import { createTrip, joinTrip } from '@/services/cloud'
import { today } from '@/services/store'
import { RangePicker } from '@/ui/Calendar'
import { Button, Card, Field, H2, Note, Problem, Screen, Txt } from '@/ui/kit'
import { Avatar } from '@/ui/people'
import { c, f } from '@/ui/theme'

export default function NewTrip() {
  const { circle } = useCircle()
  const make = useAction()
  const join = useAction()
  const [name, setName] = useState('')
  const [place, setPlace] = useState('')
  const [range, setRange] = useState([today(), today()])
  const [picked, setPicked] = useState<string[]>([])
  const [code, setCode] = useState('')
  const [unknown, setUnknown] = useState(false)
  if (!circle) return <Screen><Txt>Lädt …</Txt></Screen>
  const friends = circle.people.filter((p) => !p.me)

  return (
    <Screen>
      <H2>Mit Code beitreten</H2>
      <Card>
        <Field label="Urlaubscode" value={code} onChangeText={(v) => setCode(v.toUpperCase().trim())} autoCapitalize="characters" autoCorrect={false} maxLength={8} />
        <Note>Alle im Urlaub sehen dann deine Werte aus dieser Zeit, und du ihre.</Note>
        {(unknown || !!join.error) && <Problem>{join.error || 'Diesen Code gibt es nicht. Prüf ihn noch mal.'}</Problem>}
        <Button
          kind="quiet"
          label="Beitreten"
          disabled={code.length !== 8}
          busy={join.busy}
          onPress={async () => {
            setUnknown(false)
            const id = await join.act(() => joinTrip(code))
            if (id) router.replace(`/urlaub/${id}`)
            else if (id === null) setUnknown(true)
          }}
        />
      </Card>
      <H2>Neuen Urlaub planen</H2>
      <Card>
        <Field label="Name" value={name} onChangeText={setName} maxLength={40} placeholder="Hüttengaudi 2027" />
        <Field label="Skigebiet (freiwillig)" value={place} onChangeText={setPlace} maxLength={40} />
        <RangePicker start={range[0]} end={range[1]} maxDays={31} onChange={(a, b) => setRange([a, b])} />
        <Note>Der Zeitraum steht danach fest, denn er bestimmt, welche Tage ihr voneinander seht.</Note>
      </Card>
      {friends.length > 0 && (
        <>
          <H2>Wer kommt mit?</H2>
          <Card style={{ gap: 4 }}>
            {friends.map((p) => {
              const on = picked.includes(p.id)
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => setPicked(on ? picked.filter((x) => x !== p.id) : [...picked, p.id])}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54 }}
                >
                  <Avatar p={p} />
                  <Txt style={{ flex: 1, fontFamily: f.mid }}>{p.name}</Txt>
                  <View style={{ width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: on ? c.ink : '#B4C1CD', backgroundColor: on ? c.ink : '#fff', alignItems: 'center', justifyContent: 'center' }}>
                    {on && <Txt style={{ color: '#fff', fontFamily: f.bold }}>✓</Txt>}
                  </View>
                </Pressable>
              )
            })}
          </Card>
        </>
      )}
      <Note>Weitere Leute holst du danach mit dem Urlaubscode dazu.</Note>
      {!!make.error && <Problem>{make.error}</Problem>}
      <Button
        label="Urlaub anlegen"
        disabled={!name.trim()}
        busy={make.busy}
        onPress={async () => {
          const id = await make.act(() => createTrip({ name, place, starts: range[0], ends: range[1], friends: picked }))
          if (id) router.replace(`/urlaub/${id}`)
        }}
      />
    </Screen>
  )
}
