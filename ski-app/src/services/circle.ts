import { useFocusEffect } from 'expo-router'
import { useCallback, useState, useSyncExternalStore } from 'react'
import { cloudReady, loadCircle } from './cloud'
import { demoCircle } from './demo'
import { useDb, useDemo } from './store'
import type { Circle } from './types'

type State = { circle: Circle | null; status: 'loading' | 'ready' | 'error' }

let state: State = { circle: null, status: cloudReady ? 'loading' : 'ready' }
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
const set = (s: State) => {
  state = s
  listeners.forEach((l) => l())
}

export async function reloadCircle() {
  try {
    set({ circle: await loadCircle(), status: 'ready' })
  } catch {
    // Alte Werte bleiben sichtbar, solange welche da sind.
    set({ ...state, status: state.circle ? 'ready' : 'error' })
  }
}

/** Freunde, Urlaube und Werte. Lädt neu, sobald der Bildschirm erscheint. */
export function useCircle(): State & { demo: boolean } {
  const demo = useDemo()
  const s = useSyncExternalStore(subscribe, () => state, () => state)
  const sample = useDb(() => (demo ? demoCircle() : null), demo)
  useFocusEffect(useCallback(() => void (demo || reloadCircle()), [demo]))
  return demo ? { circle: sample, status: 'ready', demo } : { ...s, demo }
}

/** Führt eine Aktion aus, lädt danach neu und merkt sich einen Fehler. */
export function useAction() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const act = async <T>(fn: () => Promise<T>): Promise<T | undefined> => {
    setError('')
    setBusy(true)
    try {
      const r = await fn()
      await reloadCircle()
      return r
    } catch (e) {
      setError(`Das hat nicht geklappt: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }
  return { act, busy, error }
}
