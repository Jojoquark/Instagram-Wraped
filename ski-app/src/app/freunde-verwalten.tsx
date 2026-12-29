import * as Clipboard from 'expo-clipboard'
import { useState } from 'react'
import { Alert, Share, View } from 'react-native'
import type { Person } from '@/engine/board'
import { useAction, useCircle } from '@/services/circle'
import { acceptFriend, removeFriend, requestFriend } from '@/services/cloud'
import { Button, Card, Field, H2, Note, Problem, s, Screen, Txt } from '@/ui/kit'
import { Avatar } from '@/ui/people'
import { f } from '@/ui/theme'

const ANSWER = {
  unknown: 'Diesen Code gibt es nicht. Prüf ihn noch mal.',
  self: 'Das ist dein eigener Code.',
  requested: 'Anfrage gesendet.',
  friends: 'Ihr seid jetzt verbunden.',
}

export default function ManageFriends() {
  const { circle } = useCircle()
  const { act, busy, error } = useAction()
  const [code, setCode] = useState('')
  const [answer, setAnswer] = useState('')
  if (!circle) return <Screen><Txt>Lädt …</Txt></Screen>
  const friends = circle.people.filter((p) => !p.me)

  const confirmRemove = (p: Person) =>
    Alert.alert(`${p.name} entfernen?`, 'Ihr seht eure Werte dann nur noch in gemeinsamen Urlauben.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Entfernen', style: 'destructive', onPress: () => act(() => removeFriend(p.id)) },
    ])

  return (
    <Screen>
      {!!error && <Problem>{error}</Problem>}
      {circle.incoming.map((p) => (
        <Card key={p.id}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Avatar p={p} />
            <Txt style={{ flex: 1 }}>{p.name} möchte sich mit dir vergleichen.</Txt>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Button label="Annehmen" onPress={() => act(() => acceptFriend(p.id))} /></View>
            <View style={{ flex: 1 }}><Button kind="quiet" label="Ablehnen" onPress={() => act(() => removeFriend(p.id))} /></View>
          </View>
        </Card>
      ))}
      <Card>
        <View>
          <Note>Dein Code</Note>
          <Txt style={{ fontFamily: f.num, fontSize: 36, lineHeight: 42, letterSpacing: 3 }}>{circle.code}</Txt>
        </View>
        <Button
          kind="quiet"
          label="Code verschicken"
          onPress={() => Share.share({ message: `Vergleich dich mit mir in Falllinie. Mein Code: ${circle.code}` }).catch(() => Clipboard.setStringAsync(circle.code))}
        />
      </Card>
      <Card>
        <Field label="Code eingeben" value={code} onChangeText={(v) => setCode(v.toUpperCase().trim())} autoCapitalize="characters" autoCorrect={false} maxLength={8} />
        <Button
          label="Anfrage senden"
          disabled={code.length !== 8}
          busy={busy}
          onPress={async () => {
            const r = await act(() => requestFriend(code))
            if (!r) return
            setAnswer(ANSWER[r])
            if (r === 'requested' || r === 'friends') setCode('')
          }}
        />
        {!!answer && <Txt>{answer}</Txt>}
        {circle.outgoing.length > 0 && <Note>Offene Anfragen: {circle.outgoing.map((p) => p.name).join(', ')}</Note>}
      </Card>
      {friends.length > 0 && (
        <>
          <H2>Deine Freunde</H2>
          <Card style={{ gap: 12 }}>
            {friends.map((p) => (
              <View key={p.id} style={s.row}>
                <Avatar p={p} />
                <Txt style={{ flex: 1 }}>{p.name}</Txt>
                <Button kind="quiet" label="Entfernen" onPress={() => confirmRemove(p)} />
              </View>
            ))}
          </Card>
        </>
      )}
    </Screen>
  )
}
