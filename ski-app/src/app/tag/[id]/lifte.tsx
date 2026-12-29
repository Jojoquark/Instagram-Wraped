import * as Clipboard from 'expo-clipboard'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { parseDate } from '@/engine/season'
import { matchPass, parsePassText, type MatchedRide } from '@/engine/skiline'
import { demoPassText } from '@/services/demo'
import { setPass, useDay, useSettings } from '@/services/store'
import { clock, count, dur, num } from '@/ui/format'
import { Button, Card, Field, H2, Note, Num, Grid, Problem, Screen, Txt } from '@/ui/kit'
import { c, f } from '@/ui/theme'

const COLOR: Record<MatchedRide['status'], string> = { bestätigt: c.good, 'nur Skipass': c.orange, 'nur GPS': c.lift }

export default function Lifts() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const day = useDay(id)
  const { pass } = useSettings()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [edit, setEdit] = useState(false)
  if (!day) return <Screen><Txt>Diesen Skitag gibt es nicht mehr.</Txt></Screen>

  const date = parseDate(day.date)
  const found = parsePassText(text, date)
  const rides = matchPass(day.pass, day.analysis.segments)
  const n = (st: MatchedRide['status']) => rides.filter((r) => r.status === st).length
  const waits = rides.flatMap((r) => (r.wait == null ? [] : [r.wait]))
  const form = edit || !day.pass.length

  const open = async () => {
    setError('')
    try {
      if (pass) await Clipboard.setStringAsync(pass)
      await Linking.openURL('https://app.skiline.cc')
    } catch {
      setError('Skiline lässt sich nicht öffnen. Geh im Browser auf skiline.cc.')
    }
  }

  return (
    <Screen>
      {!form && (
        <>
          <Card>
            <Grid>
              {[
                <Num key="1" value={num(n('bestätigt'))} label="bestätigt" />,
                <Num key="2" value={num(n('nur Skipass'))} label="nur Skipass" />,
                <Num key="3" value={num(n('nur GPS'))} label="nur GPS" />,
              ]}
            </Grid>
            {waits.length > 0 && <Txt>Vom Drehkreuz bis zur Abfahrt hast du insgesamt {dur(waits.reduce((a, b) => a + b, 0))} gewartet, am längsten {dur(Math.max(...waits))}.</Txt>}
          </Card>
          <Card style={{ gap: 0, paddingVertical: 6 }}>
            {rides.map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: COLOR[r.status] }} />
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontFamily: f.bold }}>{r.name}</Txt>
                  <Note>{clock(r.t)}{r.wait != null ? `, ${dur(r.wait)} gewartet` : ''}, {r.status}</Note>
                </View>
                {r.vert != null && <Txt style={{ fontFamily: f.num, fontSize: 20 }}>{num(r.vert)} hm</Txt>}
              </View>
            ))}
          </Card>
          <Button kind="quiet" label="Liftliste ersetzen" onPress={() => setEdit(true)} />
          <Button kind="danger" label="Liftliste entfernen" onPress={() => setPass(id, [])} />
        </>
      )}
      {form && (
        <>
          <Txt>Skiline bietet keine öffentliche Schnittstelle für Apps. Deshalb holst du deine Liftliste mit Kopieren und Einfügen herüber.</Txt>
          <H2>1. Bei Skiline kopieren</H2>
          <Card>
            <Txt>Öffne deinen Skitag bei Skiline und kopiere die Liste mit Uhrzeiten und Liften.{pass ? ' Deine Skipass-Nummer liegt dann schon in der Zwischenablage.' : ' Tipp: Trag deine Skipass-Nummer im Profil ein, dann kopiert die App sie hier für dich.'}</Txt>
            <Button kind="quiet" label="Skiline öffnen" onPress={open} />
            {!!error && <Problem>{error}</Problem>}
          </Card>
          <H2>2. Hier einfügen</H2>
          <Card>
            <Field
              label="Deine Liftliste"
              value={text}
              onChangeText={setText}
              multiline
              autoCorrect={false}
              placeholder={'09:02 Talbahn 660 Hm\n09:31 Sonnenlift 470 Hm'}
              style={{ minHeight: 150, textAlignVertical: 'top' }}
              hint="Du kannst die Liste auch von Hand tippen: pro Zeile Uhrzeit und Lift."
            />
            {day.demo && !text && <Button kind="quiet" label="Beispielliste einfügen" onPress={() => setText(demoPassText())} />}
            {!!text.trim() && (
              <Txt>{found.length ? `Erkannt: ${count(found.length, 'Liftfahrt', 'Liftfahrten')}, von ${clock(found[0].t)} bis ${clock(found[found.length - 1].t)} Uhr.` : 'Darin steht keine Uhrzeit. Kopiere die Liste mit den Uhrzeiten.'}</Txt>
            )}
            <Button
              label="Abgleichen"
              disabled={!found.length}
              onPress={() => {
                setPass(id, found)
                setText('')
                setEdit(false)
              }}
            />
            {edit && <Button kind="quiet" label="Abbrechen" onPress={() => setEdit(false)} />}
          </Card>
        </>
      )}
    </Screen>
  )
}
