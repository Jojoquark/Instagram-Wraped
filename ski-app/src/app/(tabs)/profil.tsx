import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, Switch, View } from 'react-native'
import { seasonStats } from '@/engine/season'
import { cloudReady, deleteAccount } from '@/services/cloud'
import { startDemo, stopDemo } from '@/services/demo'
import { setSettings, useDays, useDemo, useSettings } from '@/services/store'
import { kmh, num } from '@/ui/format'
import { Button, Card, Field, Grid, H2, Note, Num, s, Screen, Txt } from '@/ui/kit'
import { Avatar } from '@/ui/people'
import { c, f } from '@/ui/theme'

export default function Profile() {
  const st = useSettings()
  const demo = useDemo()
  const total = seasonStats(useDays())
  const [busy, setBusy] = useState(false)
  const [pass, setPass] = useState(st.pass)
  const [weight, setWeight] = useState(String(st.weight))
  return (
    <Screen title="Profil">
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Avatar p={{ ...st, name: st.name || '?' }} size={72} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: f.num, fontSize: 28, lineHeight: 32 }}>{st.name || 'Noch kein Profil'}</Txt>
            <Note>{[st.style, st.home].filter(Boolean).join(', ') || 'Name, Bild und Fahrstil für deine Freunde'}</Note>
          </View>
        </View>
        {total.days > 0 && (
          <Grid>
            {[
              <Num key="1" size={28} value={num(total.days)} label={total.days === 1 ? 'Skitag' : 'Skitage'} />,
              <Num key="2" size={28} value={num(total.vert)} unit="hm" label="insgesamt" />,
              <Num key="3" size={28} value={kmh(total.topSpeed)} unit="km/h" label="Rekord" />,
            ]}
          </Grid>
        )}
        <Button kind={st.name ? 'quiet' : 'main'} label={st.name ? 'Profil bearbeiten' : 'Profil erstellen'} onPress={() => router.push('/profil-bearbeiten')} />
      </Card>
      <H2>Skipass</H2>
      <Card>
        <Field
          label="Nummer auf deinem Skipass"
          value={pass}
          onChangeText={setPass}
          onBlur={() => setSettings({ pass: pass.trim() })}
          autoCorrect={false}
          autoCapitalize="characters"
          hint="Du brauchst sie bei Skiline. Die App merkt sie sich für dich, sie bleibt auf diesem Handy."
        />
      </Card>
      <H2>Über dich</H2>
      <Card>
        <Field
          label="Gewicht in kg"
          value={weight}
          onChangeText={setWeight}
          keyboardType="number-pad"
          maxLength={3}
          onBlur={() => {
            const n = parseInt(weight, 10)
            const ok = n >= 20 && n <= 250
            if (ok) setSettings({ weight: n })
            setWeight(String(ok ? n : st.weight))
          }}
          hint="Damit schätzt die App deinen Kalorienverbrauch. Bleibt auf diesem Handy."
        />
      </Card>
      {cloudReady && st.name !== '' && (
        <>
          <H2>Freunde</H2>
          <Card>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontFamily: f.mid }}>Tageswerte teilen</Txt>
                <Note>Aus heißt: Neue Skitage bleiben auf diesem Handy.</Note>
              </View>
              <Switch accessibilityLabel="Tageswerte teilen" value={st.share} onValueChange={(share) => setSettings({ share })} trackColor={{ true: c.good, false: '#B4C1CD' }} />
            </View>
            <Button
              kind="danger"
              label="Konto löschen"
              onPress={() =>
                Alert.alert('Konto löschen?', 'Profil, Freunde, deine Urlaube und alle geteilten Tageswerte werden vom Server gelöscht. Deine Skitage auf diesem Handy bleiben.', [
                  { text: 'Abbrechen', style: 'cancel' },
                  {
                    text: 'Löschen',
                    style: 'destructive',
                    onPress: () => deleteAccount().catch((e) => Alert.alert('Löschen hat nicht geklappt', e.message)),
                  },
                ])
              }
            />
          </Card>
        </>
      )}
      <H2>Beispieldaten</H2>
      <Card>
        <Txt>{demo ? 'Du siehst erfundene Skitage und Freunde. Deine eigenen Skitage sind so lange ausgeblendet.' : 'Schau dir alle Funktionen mit erfundenen Skitagen an.'}</Txt>
        <Button
          kind="quiet"
          label={demo ? 'Beispieldaten ausschalten' : 'Beispieldaten ansehen'}
          busy={busy}
          onPress={async () => {
            if (demo) return stopDemo()
            setBusy(true)
            await startDemo()
            setBusy(false)
          }}
        />
      </Card>
      <H2>So wird es genau</H2>
      <Card>
        <Txt>Steck das Handy eng am Körper ein, am besten in die Hosen- oder Innentasche. Je weniger es wackelt, desto besser erkennt die App deine Schwünge.</Txt>
        <Txt>Schalte den Energiesparmodus aus. Er kann die Aufzeichnung im Hintergrund stoppen.</Txt>
        <Note>Liftnamen: © OpenStreetMap-Mitwirkende. Die Pistenfarben schätzt die App aus dem Gefälle, sie können von der Beschilderung abweichen.</Note>
      </Card>
    </Screen>
  )
}
