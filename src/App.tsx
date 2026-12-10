import { AnimatePresence, motion } from 'motion/react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { analyze, availableYears, defaultYear } from './lib/analyze/analyze'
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

  useEffect(() => {
    loadLocal().then((s) => s && setSaved({ savedAt: s.savedAt }))
  }, [])

  const wrapped = useMemo(() => (data ? analyze(data, year) : null), [data, year])
  const years = useMemo(() => (data ? availableYears(data) : []), [data])

  const start = useCallback(async (d: NExport, y?: number, remember = false) => {
    setData(d)
    setYear(y ?? defaultYear(d))
    setView('story')
    window.scrollTo({ top: 0 })
    if (remember && d.source !== 'demo') {
      await saveLocal(d).catch(() => {})
      setSaved({ savedAt: Date.now() })
    }
  }, [])

  const openSaved = useCallback(async () => {
    const s = await loadLocal()
    if (s) start(s.data)
  }, [start])

  const wipe = useCallback(async () => {
    await deleteLocal()
    setSaved(null)
    setData(null)
    setView('landing')
  }, [])

  return (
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
              />
            </motion.div>
          )}
        </Suspense>
      )}
    </AnimatePresence>
  )
}
