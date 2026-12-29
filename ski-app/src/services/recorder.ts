import * as Location from 'expo-location'
import * as TaskManager from 'expo-task-manager'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { AppState, PermissionsAndroid, Platform } from 'react-native'
import SkiMotion from '../../modules/ski-motion'
import { analyzeDay } from '@/engine/day'
import { localDate } from '@/engine/season'
import type { DayAnalysis, Point } from '@/engine/types'
import { markDirty, pushDirty } from './cloud'
import * as db from './db'
import { changed, withFallFix } from './store'

const TASK = 'falllinie-aufzeichnung'
const SYNC_EVERY = 5 * 60_000

interface Rec {
  day: string
  since: number
}

let rec: Rec | null = db.kvGet<Rec>('rec')
let points: Point[] | null = null
let motionBuffer: db.MotionRow[] = []
let lastSync = Date.now()

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}

// Muss beim Laden des Moduls passieren: Android und iOS starten die App
// im Hintergrund auch ohne Oberfläche und suchen dann nach dieser Aufgabe.
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length || !rec) return
  onLocations(data.locations)
})

SkiMotion?.addListener('motion', (e) => {
  if (!rec) return
  const r = (v: number) => Math.round(v * 100) / 100
  motionBuffer.push({ t0: e.t0, yaw: e.yaw.map(r), g: e.g.map(r), up: e.up ? [r(e.up[0]), r(e.up[1]), r(e.up[2])] : null, p: e.p })
  if (motionBuffer.length >= 15) flushMotion()
})
if (rec) SkiMotion?.start()

function flushMotion() {
  if (rec && motionBuffer.length) db.addMotion(rec.day, motionBuffer)
  motionBuffer = []
}

function onLocations(locations: Location.LocationObject[]) {
  if (!rec) return
  const fresh: Point[] = locations.map(({ timestamp, coords: c }) => ({
    t: timestamp,
    lat: c.latitude,
    lon: c.longitude,
    alt: c.altitude,
    speed: c.speed,
    acc: c.accuracy,
  }))
  points ??= db.getPoints(rec.day)
  db.addPoints(rec.day, fresh)
  points.push(...fresh)
  emit()
  if (Date.now() - lastSync > SYNC_EVERY) {
    lastSync = Date.now()
    const { stats } = analyze(rec.day)
    // Funkloch: beim nächsten Mal erneut
    pushDirty({ date: rec.day, stats }).catch(() => {})
  }
}

/** Ergänzt den Luftdruck aus den Bewegungspaketen, beide Reihen zeitlich sortiert. */
function analyze(day: string): DayAnalysis {
  flushMotion()
  const motion = db.getMotion(day)
  const pts = [...(points ?? db.getPoints(day))].sort((a, b) => a.t - b.t)
  const pressure = motion.filter((m) => m.p)
  let k = 0
  if (pressure.length) {
    for (const p of pts) {
      while (k < pressure.length - 1 && pressure[k + 1].t0 <= p.t) k++
      p.p = Math.abs(pressure[k].t0 - p.t) < 10_000 ? pressure[k].p : null
    }
  }
  return analyzeDay(pts, motion.filter((m) => m.yaw.length))
}

export class RecorderError extends Error {}

export async function startRecording() {
  if (Platform.OS === 'web') throw new RecorderError('Aufzeichnen geht nur in der App auf dem Handy.')
  if (!(await Location.hasServicesEnabledAsync())) throw new RecorderError('Schalte den Standort in den Einstellungen deines Handys ein.')
  const perm = await Location.requestForegroundPermissionsAsync()
  if (!perm.granted) throw new RecorderError('Ohne Standort kann die App nichts aufzeichnen. Erlaube ihn in den Einstellungen deines Handys.')
  if (perm.android?.accuracy === 'coarse') throw new RecorderError('Bitte erlaube den genauen Standort. Mit dem ungefähren lässt sich kein Tempo messen.')
  if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
    // Nur für die sichtbare Benachrichtigung. Aufgezeichnet wird auch ohne.
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
  }

  const now = Date.now()
  rec = { day: localDate(now), since: now }
  points = db.getPoints(rec.day)
  lastSync = now
  db.kvSet('rec', rec)
  try {
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 1000,
      distanceInterval: 0,
      deferredUpdatesInterval: 10_000,
      activityType: Location.ActivityType.OtherNavigation,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'Falllinie zeichnet auf',
        notificationBody: 'Tippe, um deinen Skitag zu sehen.',
        notificationColor: '#FF5A1F',
        killServiceOnDestroy: false,
      },
    })
  } catch (e) {
    rec = null
    db.kvSet('rec', null)
    emit()
    throw e
  }
  SkiMotion?.start()
  emit()
}

/** Beendet die Aufzeichnung. Ergebnis ist die Tages-ID oder `null`, wenn nichts Brauchbares dabei war. */
export async function stopRecording(): Promise<string | null> {
  if (!rec) return null
  const { day } = rec
  if (await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK)
  SkiMotion?.stop()
  const analysis = analyze(day)
  rec = null
  points = null
  db.kvSet('rec', null)
  const old = db.getDay(day)
  const useful = analysis.segments.length > 0
  if (useful) {
    db.saveDay(withFallFix({ id: day, date: day, demo: false, analysis, pass: old?.pass ?? [], fallFix: old?.fallFix }))
    markDirty(day)
    pushDirty().catch(() => {})
  }
  emit()
  changed()
  return useful ? day : null
}

export const useRecording = (): Rec | null => useSyncExternalStore(subscribe, () => rec, () => rec)

export interface Live {
  speed: number
  alt: number | null
  acc: number | null
  lastFix: number | null
  analysis: DayAnalysis | null
}

/** Aktuelles Tempo sofort, Tageswerte alle 10 Sekunden und nur bei sichtbarer App. */
export function useLive(): Live {
  const [live, setLive] = useState<Live>({ speed: 0, alt: null, acc: null, lastFix: null, analysis: null })
  const active = useRecording()
  useEffect(() => {
    if (!active) return
    const onPoint = () => {
      const p = points?.[points.length - 1]
      if (p) setLive((l) => ({ ...l, speed: Math.max(0, p.speed ?? 0), alt: p.alt, acc: p.acc, lastFix: p.t }))
    }
    const recompute = () => {
      if (AppState.currentState === 'active' && rec) setLive((l) => ({ ...l, analysis: analyze(rec!.day) }))
    }
    onPoint()
    recompute()
    const off = subscribe(onPoint)
    const timer = setInterval(recompute, 10_000)
    const app = AppState.addEventListener('change', (s) => s === 'active' && recompute())
    return () => {
      off()
      clearInterval(timer)
      app.remove()
    }
  }, [active])
  return live
}
