import '@/services/recorder'
import { Barlow_400Regular } from '@expo-google-fonts/barlow/400Regular'
import { Barlow_500Medium } from '@expo-google-fonts/barlow/500Medium'
import { Barlow_700Bold } from '@expo-google-fonts/barlow/700Bold'
import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold'
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { AppState } from 'react-native'
import { pushDirty } from '@/services/cloud'
import { c, f } from '@/ui/theme'

SplashScreen.preventAutoHideAsync()

export default function Layout() {
  const [loaded, error] = useFonts({ Barlow_400Regular, Barlow_500Medium, Barlow_700Bold, BarlowCondensed_600SemiBold, BarlowCondensed_700Bold })
  const ready = loaded || error
  useEffect(() => {
    if (ready) SplashScreen.hideAsync()
  }, [ready])
  useEffect(() => {
    // Holt nach, was im Funkloch liegen geblieben ist.
    const sync = () => pushDirty().catch(() => {})
    sync()
    const sub = AppState.addEventListener('change', (s) => s === 'active' && sync())
    return () => sub.remove()
  }, [])
  if (!ready) return null
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.snow },
        headerShadowVisible: false,
        headerTintColor: c.ink,
        headerTitleStyle: { fontFamily: f.bold, fontSize: 18 },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: c.snow },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="tag/[id]/index" options={{ title: '' }} />
      <Stack.Screen name="tag/[id]/lifte" options={{ title: 'Skipass-Abgleich' }} />
      <Stack.Screen name="tag/[id]/abfahrt/[n]" options={{ title: '' }} />
      <Stack.Screen name="profil-bearbeiten" options={{ title: 'Dein Profil' }} />
      <Stack.Screen name="freunde-verwalten" options={{ title: 'Freunde hinzufügen' }} />
      <Stack.Screen name="person/[id]" options={{ title: '' }} />
      <Stack.Screen name="urlaub/neu" options={{ title: 'Skiurlaub' }} />
      <Stack.Screen name="urlaub/[id]" options={{ title: '' }} />
      <Stack.Screen name="wrapped/[id]" options={{ headerShown: false, animation: 'fade' }} />
    </Stack>
  )
}
