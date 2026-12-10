import { AnimatePresence, motion } from 'motion/react'
import { AvatarContext, clearAvatarCache } from './lib/avatars'
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { analyze, availableYears, defaultYear } from './lib/analyze/analyze'
import { DEFAULT_REEL_PREFS, type ReelPrefs } from './lib/analyze/types'
import type { NExport } from './lib/parse/types'
import { deleteLocal, loadLocal, saveLocal } from './lib/storage'
import { Landing } from './landing/Landing'

const Story = lazy(() => import('./story/Story'))
const Summary = lazy(() => import('./summary/Summary'))

type View = 'landing' | 'story' | 'summary'

export default function App() {
  const [data, setData] = useState<NExport | null>(null)
  const [year, setYear] = useState<number>(new Date().getFullYear())
  const [view, setView] = useState<View>('landing')
  const [saved, setSaved] = useState<{ savedAt: number } | null>(null)
  // only three numbers (assumptions / own screen time) – kept in localStorage, deleted with all data
  const [reelPrefs, setReelPrefs] = useState<ReelPrefs>(() => {
    try {
      const p = { ...DEFAULT_REEL_PREFS, ...JSON.parse(localStorage.getItem('iw-reel-prefs') ?? '{}') }
      // 20 was the old built-in default, not a choice: let the measured value win
      if (p.likeEvery === 20) delete p.likeEvery
      return p
    } catch { return DEFAULT_REEL_PREFS }
  })
  const updateReelPrefs = useCallback((p: ReelPrefs) => {
    setReelPrefs(p)
    try { localStorage.setItem('iw-reel-prefs', JSON.stringify(p)) } catch { /* private mode */ }
  }, [])

  // Opt-out: load all accounts' profile pictures via unavatar.io (never for the demo)
  const [remoteAvatars, setRemoteAvatarsState] = useState(() => { try { return localStorage.getItem('iw-remote-avatars') !== '0' } catch { return true } })
  const setRemoteAvatars = useCallback((on: boolean) => {
    setRemoteAvatarsState(on)
    if (!on) clearAvatarCache()
    try { localStorage.setItem('iw-remote-avatars', on ? '1' : '0') } catch { /* private mode */ }
  }, [])
  const avatarCtx = useMemo(() => ({ enabled: remoteAvatars && !!data && data.source !== 'demo' }), [remoteAvatars, data])

  useEffect(() => {
    loadLocal().then((s) => s && setSaved({ savedAt: s.savedAt }))
  }, [])

  const wrapped = useMemo(() => (data ? analyze(data, year, reelPrefs) : null), [data, year, reelPrefs])
  const years = useMemo(() => (data ? availableYears(data) : []), [data])

  const start = useCallback(async (d: NExport, y?: number, remember = false, avatars?: boolean) => {
    if (avatars !== undefined) setRemoteAvatars(avatars)
    setData(d)
    setYear(y ?? defaultYear(d))
    setView('story')
    window.scrollTo({ top: 0 })
    if (remember && d.source !== 'demo') {
      await saveLocal(d).catch(() => {})
      setSaved({ savedAt: Date.now() })
    }
  }, [setRemoteAvatars])

  const openSaved = useCallback(async () => {
    const s = await loadLocal()
    if (s) start(s.data)
  }, [start])

  const wipe = useCallback(async () => {
    await deleteLocal()
    try { localStorage.removeItem('iw-reel-prefs'); localStorage.removeItem('iw-coach') } catch { /* ignore */ }
    setRemoteAvatarsState(true)
    clearAvatarCache()
    try { localStorage.removeItem('iw-remote-avatars') } catch { /* ignore */ }
    setReelPrefs(DEFAULT_REEL_PREFS)
    setSaved(null)
    setData(null)
    setView('landing')
  }, [setRemoteAvatars])

  return (
    <AvatarContext.Provider value={avatarCtx}>
    <AnimatePresence mode="wait">
      {view === 'landing' || !wrapped ? (
        <motion.div key="landing" exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
          <Landing onReady={start} saved={saved} onOpenSaved={openSaved} onDeleteSaved={wipe} />
        </motion.div>
      ) : (
        <Suspense fallback={<div className="grid h-dvh place-items-center bg-ink text-mute">Lade …</div>}>
          {view === 'story' ? (
            <motion.div key="story" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Story w={wrapped} isDemo={data?.source === 'demo'} onClose={() => setView('summary')} />
            </motion.div>
          ) : (
            <motion.div key="summary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Summary
                w={wrapped}
                data={data!}
                years={years}
                year={year}
                onYear={setYear}
                onReplay={() => setView('story')}
                onHome={() => setView('landing')}
                onDelete={wipe}
                saved={!!saved}
                onSave={async () => { await saveLocal(data!); setSaved({ savedAt: Date.now() }) }}
                reelPrefs={reelPrefs}
                onReelPrefs={updateReelPrefs}
                remoteAvatars={remoteAvatars}
                onRemoteAvatars={setRemoteAvatars}
              />
            </motion.div>
          )}
        </Suspense>
      )}
    </AnimatePresence>
    </AvatarContext.Provider>
  )
}
