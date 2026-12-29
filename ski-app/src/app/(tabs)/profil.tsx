import { useState } from 'react'
import { Alert, Switch, View } from 'react-native'
import { cloudReady, deleteAccount } from '@/services/cloud'
import { startDemo, stopDemo } from '@/services/demo'
import { setSettings, useDemo, useSettings } from '@/services/store'
import { Button, Card, Field, H2, Note, s, Screen, Txt } from '@/ui/kit'
import { c, f } from '@/ui/theme'

export default function Profile() {
  const st = useSettings()
  const demo = useDemo()
  const [busy, setBusy] = useState(false)
  const [pass, setPass] = useState(st.pass)
  const [weight, setWeight] = useState(String(st.weight))
  return (
    <Screen title="Profil">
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
                Alert.alert('Konto löschen?', 'Name, Freunde und alle geteilten Tageswerte werden vom Server gelöscht. Deine Skitage auf diesem Handy bleiben.', [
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
