import * as Clipboard from 'expo-clipboard'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, Share, View } from 'react-native'
import { localDate, parseDate } from '@/engine/season'
import { sums } from '@/engine/wrap'
import { useAction, useCircle } from '@/services/circle'
import { deleteTrip, inviteToTrip, leaveTrip } from '@/services/cloud'
import { today } from '@/services/store'
import { count, km, num, shortDate, tripDates } from '@/ui/format'
import { Button, Card, Choice, Grid, H2, Note, Num, Problem, s, Screen, Title, Txt } from '@/ui/kit'
import { Avatar, Board, Faces } from '@/ui/people'
import { c, f } from '@/ui/theme'
import { wrappedOpen } from '@/ui/wrappedOpen'

export default function TripView() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { circle, status, demo } = useCircle()
  const { act, busy, error } = useAction()
  const [day, setDay] = useState('alle')
  const t = circle?.trips.find((x) => x.id === id)
  if (!circle || !t) return <Screen><Txt>{status === 'loading' ? 'Lädt …' : 'Diesen Urlaub gibt es nicht mehr.'}</Txt></Screen>

  const now = today()
  const dates: string[] = []
  for (let d = parseDate(t.starts); localDate(d) <= t.ends && localDate(d) <= now; d.setDate(d.getDate() + 1)) dates.push(localDate(d))
  const ids = new Set(t.members.map((p) => p.id))
  const days = circle.days.filter((d) => ids.has(d.user_id) && d.date >= t.starts && d.date <= t.ends)
  const g = sums(days)
  const open = demo || wrappedOpen(t.ends)
  const missing = circle.people.filter((p) => !p.me && !ids.has(p.id) && !t.invited.some((x) => x.id === p.id))

  const confirm = (title: string, text: string, label: string, fn: () => Promise<unknown>) =>
    Alert.alert(title, text, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: label, style: 'destructive', onPress: async () => (await act(async () => (await fn(), true))) && router.back() },
    ])

  return (
    <Screen>
      <View style={{ gap: 10 }}>
        <Title>{t.name}</Title>
        <View style={s.row}>
          <Txt style={{ color: c.mute, flexShrink: 1 }}>{[t.place, tripDates(t.starts, t.ends)].filter(Boolean).join(', ')}</Txt>
          <Faces people={t.members} ring={c.snow} />
        </View>
      </View>
      {!!error && <Problem>{error}</Problem>}

      {open && days.length > 0 ? (
        <Card style={{ backgroundColor: c.ink }}>
          <Txt dark style={{ fontFamily: f.num, fontSize: 28, lineHeight: 32 }}>Euer Urlaub im Rückblick</Txt>
          <Txt dark>Wer war am schnellsten, wer lag am öftesten im Schnee? Euer Wrapped ist da.</Txt>
          <Button label="Wrapped ansehen" onPress={() => router.push(`/wrapped/${t.id}`)} />
        </Card>
      ) : (
        !open && <Note>Euer Wrapped wartet am {shortDate(t.ends)} ab 15 Uhr auf euch.</Note>
      )}

      {now < t.starts ? (
        <Txt>Es geht am {shortDate(t.starts)} los. Ab dann vergleicht ihr euch hier jeden Tag.</Txt>
      ) : (
        <>
          <Card>
            <Grid>
              {[
                <Num key="1" size={27} value={num(g.vert)} unit="hm" label="zusammen" />,
                <Num key="2" size={27} value={km(g.dist, 0)} unit="km" label="Piste" />,
                <Num key="3" size={27} value={g.falls == null ? '–' : num(g.falls)} label={g.falls === 1 ? 'Sturz' : 'Stürze'} />,
              ]}
            </Grid>
          </Card>
          <H2>Rangliste</H2>
          <Choice value={day} onChange={setDay} options={[['alle', 'Gesamt'], ...dates.map((d, i): [string, string] => [d, d === now ? 'Heute' : `Tag ${i + 1}, ${shortDate(d)}`])]} />
          <Board
            people={t.members}
            days={days}
            from={day === 'alle' ? t.starts : day}
            to={day === 'alle' ? t.ends : day}
            empty={day === 'alle' ? 'Noch war niemand auf der Piste.' : 'An diesem Tag war niemand auf der Piste.'}
            onPerson={(p) => router.push(`/person/${p.id}`)}
          />
        </>
      )}

      {!demo && (
        <>
          <H2>Mitreisende</H2>
          <Card>
            <Txt>{count(t.members.length, 'Person ist', 'Personen sind')} dabei.{t.invited.length > 0 && ` Noch offen: ${t.invited.map((p) => p.name).join(', ')}.`}</Txt>
            <View>
              <Note>Urlaubscode</Note>
              <Txt style={{ fontFamily: f.num, fontSize: 32, lineHeight: 38, letterSpacing: 3 }}>{t.code}</Txt>
            </View>
            <Button
              kind="quiet"
              label="Code verschicken"
              onPress={() => Share.share({ message: `Komm in unseren Skiurlaub „${t.name}“ in Falllinie. Urlaubscode: ${t.code}` }).catch(() => Clipboard.setStringAsync(t.code))}
            />
            {missing.map((p) => (
              <View key={p.id} style={s.row}>
                <Avatar p={p} />
                <Txt style={{ flex: 1 }}>{p.name}</Txt>
                <Button kind="quiet" label="Einladen" busy={busy} onPress={() => act(() => inviteToTrip(t.id, p.id))} />
              </View>
            ))}
          </Card>
          {t.mine ? (
            <Button kind="danger" label="Urlaub löschen" onPress={() => confirm('Urlaub löschen?', 'Er verschwindet für alle Mitreisenden. Die Skitage selbst bleiben erhalten.', 'Löschen', () => deleteTrip(t.id))} />
          ) : (
            <Button kind="danger" label="Urlaub verlassen" onPress={() => confirm('Urlaub verlassen?', 'Du siehst die Werte der anderen dann nicht mehr und sie deine nicht.', 'Verlassen', () => leaveTrip(t.id))} />
          )}
        </>
      )}
    </Screen>
  )
}
