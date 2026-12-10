import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Wrapped } from '../lib/analyze/types'
import { buildAliaser, PrivacyContext } from '../lib/anonymize'
import { EXPORT_H, EXPORT_W, nodeToPng } from '../lib/share'
import type { SlideDef } from './slides'
import { StaticContext } from './staticContext'

interface Job {
  slides: SlideDef[]
  anon: boolean
  resolve: (b: Blob[]) => void
  reject: (e: Error) => void
}

/**
 * Renders slides off-screen in their final (non-animated) state at 405×720 CSS px
 * and rasterises them to 1080×1920 PNGs. Everything happens locally.
 */
export function useExporter(w: Wrapped) {
  const [job, setJob] = useState<Job | null>(null)
  const refs = useRef<(HTMLDivElement | null)[]>([])

  const run = useCallback(
    (slides: SlideDef[], anon: boolean) => new Promise<Blob[]>((resolve, reject) => setJob({ slides, anon, resolve, reject })),
    [],
  )

  useEffect(() => {
    if (!job) return
    let cancelled = false
    ;(async () => {
      try {
        await document.fonts.ready
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        // profile pictures resolve from an in-memory cache; give them a moment to mount and decode
        await new Promise((r) => setTimeout(r, 250))
        await Promise.all(refs.current.flatMap((el) => [...(el?.querySelectorAll('img') ?? [])].map((img) => img.decode().catch(() => {}))))
        const out: Blob[] = []
        for (let i = 0; i < job.slides.length; i++) {
          const node = refs.current[i]
          if (!node) continue
          out.push(await nodeToPng(node))
          if (cancelled) return
        }
        job.resolve(out)
      } catch (e) {
        job.reject(e as Error)
      } finally {
        if (!cancelled) setJob(null)
      }
    })()
    return () => { cancelled = true }
  }, [job])

  const n = job?.anon ? buildAliaser(w) : (s: string) => s
  const node: ReactNode = job
    ? createPortal(
        <div aria-hidden style={{ position: 'fixed', left: -20000, top: 0, pointerEvents: 'none' }}>
          <StaticContext.Provider value={true}>
            <PrivacyContext.Provider value={{ anon: job.anon, n }}>
              {job.slides.map((s, i) => (
                <div key={s.id} ref={(el) => { refs.current[i] = el }} style={{ width: EXPORT_W, height: EXPORT_H, position: 'relative', overflow: 'hidden' }}>
                  {s.render()}
                </div>
              ))}
            </PrivacyContext.Provider>
          </StaticContext.Provider>
        </div>,
        document.body,
      )
    : null

  return { node, run, busy: !!job }
}
