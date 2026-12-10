import { useEffect, useRef, useState } from 'react'
import { PrivacyContext } from '../lib/anonymize'
import { EXPORT_H, EXPORT_W } from '../lib/share'
import type { SlideDef } from '../story/slides'
import { StaticContext } from '../story/staticContext'

/** Renders a real story slide (final state) scaled into any box — used as product imagery. */
export function SlidePreview({ slide, className = '' }: { slide: SlideDef; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / EXPORT_W))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={box} className={`relative aspect-[9/16] overflow-hidden ${className}`} aria-hidden>
      {scale > 0 && (
        <div style={{ width: EXPORT_W, height: EXPORT_H, transform: `scale(${scale})`, transformOrigin: '0 0', position: 'absolute', left: 0, top: 0 }}>
          <StaticContext.Provider value={true}>
            <PrivacyContext.Provider value={{ anon: false, n: (s) => s }}>{slide.render()}</PrivacyContext.Provider>
          </StaticContext.Provider>
        </div>
      )}
    </div>
  )
}
