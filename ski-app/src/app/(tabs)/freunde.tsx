import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { seasonOf, weekStart } from '@/engine/season'
import { useAction, useCircle } from '@/services/circle'
import { acceptTrip, cloudReady, joinFriends, leaveTrip } from '@/services/cloud'
import { today, useSettings } from '@/services/store'
import type { Trip } from '@/services/types'
import { tripDates } from '@/ui/format'
import { Button, Card, Choice, H2, Note, Problem, s, Screen, Txt } from '@/ui/kit'
import { Board, Faces } from '@/ui/people'
import { c, f } from '@/ui/theme'

type Range = 'heute' | 'woche' | 'saison'

export default function Friends() {
  const { circle, status, demo } = useCircle()
  const { act, busy, error } = useAction()
  const { name } = useSettings()
  const [range, setRange] = useState<Range>('heute')
  const now = today()
  const from = { heute: now, woche: weekStart(), saison: `${seasonOf(now)}-07-01` }[range]

  if (!circle)
    return (
      <Screen title="Freunde">
        {!!error && <Problem>{error}</Problem>}
        {!cloudReady ? (
          <Txt>Freunde und Urlaube gibt es, sobald der Server der App eingerichtet ist. Bis dahin kannst du sie dir im Profil mit Beispieldaten ansehen.</Txt>
        ) : status === 'loading' ? (
          <Txt>Lädt …</Txt>
        ) : status === 'error' ? (
          <>
            <Txt>Deine Freunde laden gerade nicht. Prüfe deine Internetverbindung.</Txt>
            <Button label="Noch mal versuchen" busy={busy} onPress={() => act(async () => {})} />
          </>
        ) : (
          <Card>
            <Txt>Vergleiche dich mit Freunden und plant gemeinsame Skiurlaube. Du brauchst nur ein Profil, keine E-Mail und kein Passwort.</Txt>
            <Note>Freunde und Mitreisende sehen dein Profil und deine Tageswerte, auch Stürze. Wo du gefahren bist, bleibt auf deinem Handy.</Note>
            {name ? <Button label="Mitmachen" busy={busy} onPress={() => act(joinFriends)} /> : <Button label="Profil erstellen" onPress={() => router.push('/profil-bearbeiten')} />}
          </Card>
        )}
      </Screen>
    )

  const invites = circle.trips.filter((t) => !t.joined)
  const trips = circle.trips.filter((t) => t.joined)
  return (
    <Screen
      title="Freunde"
      right={!demo && <Button kind="quiet" label={circle.incoming.length ? `Anfragen (${circle.incoming.length})` : 'Hinzufügen'} onPress={() => router.push('/freunde-verwalten')} />}
    >
      {!!error && <Problem>{error}</Problem>}
      {invites.map((t) => (
        <Card key={t.id}>
          <Txt>
            Du bist zum Urlaub <Txt style={{ fontFamily: f.bold }}>{t.name}</Txt> eingeladen, {tripDates(t.starts, t.ends)}. Sagst du zu, sehen alle Mitreisenden deine Werte aus dieser Zeit.
          </Txt>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Button label="Zusagen" busy={busy} onPress={() => act(() => acceptTrip(t.id))} /></View>
            <View style={{ flex: 1 }}><Button kind="quiet" label="Absagen" onPress={() => act(() => leaveTrip(t.id))} /></View>
          </View>
        </Card>
      ))}
      <H2>Urlaube</H2>
      {trips.map((t) => <TripCard key={t.id} t={t} now={now} />)}
      {!demo && <Button kind={trips.length ? 'quiet' : 'main'} label="Urlaub planen oder beitreten" onPress={() => router.push('/urlaub/neu')} />}
      <H2>Rangliste</H2>
      <Choice value={range} onChange={setRange} options={[['heute', 'Heute'], ['woche', 'Diese Woche'], ['saison', 'Saison']]} />
      <Board
        people={circle.people}
        days={circle.days}
        from={from}
        to={now}
        empty={range === 'heute' ? 'Heute war noch niemand auf der Piste.' : 'In diesem Zeitraum gibt es noch keine Skitage.'}
        onPerson={(p) => router.push(`/person/${p.id}`)}
      />
      {demo && <Note>Beispieldaten mit erfundenen Personen</Note>}
    </Screen>
  )
}

function TripCard({ t, now }: { t: Trip; now: string }) {
  const state = now < t.starts ? 'Bald' : now > t.ends ? 'Vorbei' : 'Läuft gerade'
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Urlaub ${t.name}, ${state}`} onPress={() => router.push(`/urlaub/${t.id}`)} style={({ pressed }) => pressed && { opacity: 0.7 }}>
      <Card style={{ backgroundColor: c.ink, gap: 12 }}>
        <View style={s.row}>
          <Txt dark style={{ fontFamily: f.num, fontSize: 28, lineHeight: 32, flexShrink: 1 }}>{t.name}</Txt>
          <Txt style={{ fontFamily: f.bold, color: state === 'Läuft gerade' ? '#FF8A5E' : c.muteDark }}>{state}</Txt>
        </View>
        <View style={s.row}>
          <Txt style={{ color: c.muteDark, flexShrink: 1 }}>{[t.place, tripDates(t.starts, t.ends)].filter(Boolean).join(', ')}</Txt>
          <Faces people={t.members} ring={c.ink} />
        </View>
      </Card>
    </Pressable>
  )
}
