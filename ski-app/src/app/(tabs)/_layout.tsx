import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { Tabs } from 'expo-router'
import type { ComponentProps } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { c, f } from '@/ui/theme'

const tab = (title: string, icon: ComponentProps<typeof MaterialCommunityIcons>['name']) => ({
  title,
  tabBarIcon: ({ color }: { color: unknown }) => <MaterialCommunityIcons name={icon} size={25} color={color as string} />,
})

export default function TabLayout() {
  const { bottom } = useSafeAreaInsets()
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.ink,
        tabBarInactiveTintColor: '#687B8D',
        tabBarLabelStyle: { fontFamily: f.mid, fontSize: 12 },
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: c.line, height: 62 + bottom, paddingTop: 4 },
      }}
    >
      <Tabs.Screen name="index" options={tab('Fahren', 'ski')} />
      <Tabs.Screen name="tage" options={tab('Skitage', 'image-filter-hdr')} />
      <Tabs.Screen name="freunde" options={tab('Freunde', 'account-group-outline')} />
      <Tabs.Screen name="saison" options={tab('Saison', 'chart-bar')} />
      <Tabs.Screen name="profil" options={tab('Profil', 'account-outline')} />
    </Tabs>
  )
}
