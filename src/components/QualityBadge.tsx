import { Info } from 'lucide-react'
import { useId, useState } from 'react'
import type { Meta, Quality } from '../lib/analyze/types'

export const QUALITY_LABEL: Record<Quality, string> = {
  exact: 'Exakt',
  derived: 'Abgeleitet',
  estimated: 'Geschätzt',
  unavailable: 'Nicht verfügbar',
}
export const QUALITY_HINT: Record<Quality, string> = {
  exact: 'Direkt aus deinen Exportdaten gezählt.',
  derived: 'Aus mehreren Datenpunkten berechnet.',
  estimated: 'Mit nachvollziehbarer Methode geschätzt.',
  unavailable: 'Nicht ausreichend dokumentiert.',
}
const DOT: Record<Quality, string> = {
  exact: 'bg-mint',
  derived: 'bg-sky',
  estimated: 'bg-sun',
  unavailable: 'bg-mute',
}

export function QualityDot({ q }: { q: Quality }) {
  return <span className={`inline-block h-1.5 w-1.5 rounded-full ${DOT[q]}`} aria-hidden />
}

/** Small, honest label + expandable "how was this calculated?" panel. */
export function QualityBadge({ meta, tone = 'dark' }: { meta: Meta; tone?: 'dark' | 'light' }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const base = tone === 'dark' ? 'text-paper/70 hover:text-paper' : 'text-ink/60 hover:text-ink'
  return (
    <span className="relative inline-block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o) }}
        className={`eyebrow inline-flex items-center gap-1.5 !text-[0.65rem] transition-colors ${base}`}
      >
        <QualityDot q={meta.quality} />
        {QUALITY_LABEL[meta.quality]}
        <Info className="h-3 w-3 opacity-60" />
      </button>
      {open && (
        <span
          id={id}
          role="note"
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-full left-0 z-30 mb-2 block w-72 rounded-2xl bg-ink-2/95 p-4 text-left text-[0.8rem] leading-snug text-paper shadow-2xl ring-1 ring-white/10 backdrop-blur"
        >
          <span className="mb-2 block font-semibold">{QUALITY_HINT[meta.quality]}</span>
          <span className="block text-paper/70"><b className="text-paper/90">Berechnung:</b> {meta.method}</span>
          <span className="mt-1 block text-paper/70"><b className="text-paper/90">Quelle:</b> {meta.source}</span>
          <span className="mt-1 block text-paper/70"><b className="text-paper/90">Zeitraum:</b> {meta.period}</span>
          {meta.limits && <span className="mt-1 block text-paper/70"><b className="text-paper/90">Einschränkung:</b> {meta.limits}</span>}
        </span>
      )}
    </span>
  )
}
