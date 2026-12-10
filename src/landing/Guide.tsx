import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Reveal } from '../components/Reveal'

/**
 * Export instructions as of late 2026. Meta moved the export into the Accounts Center
 * ("Kontenübersicht"); some accounts already see it labelled "Meta-Konto". Older app versions
 * call the entry "Informationen herunterladen". English labels are given as a fallback.
 */
const STEPS: { t: string; en: string; d?: string }[] = [
  { t: 'Instagram öffnen → Profil → Menü ☰', en: 'Profile → Menu', d: 'Oder im Browser auf instagram.com unter „Mehr“.' },
  { t: 'Kontenübersicht', en: 'Accounts Center', d: 'Je nach Version auch „Meta-Konto“.' },
  { t: 'Deine Informationen und Berechtigungen', en: 'Your information and permissions' },
  { t: 'Deine Informationen exportieren → Export erstellen', en: 'Export your information → Create export', d: 'In älteren Versionen: „Informationen herunterladen“.' },
  { t: 'Instagram-Profil wählen → Auf Gerät exportieren', en: 'Export to device' },
  { t: 'Zeitraum: Gesamter Zeitraum · Format: JSON', en: 'Date range: All time · Format: JSON', d: 'Wichtig: JSON, nicht HTML. Medienqualität „Niedrig“ macht die Datei kleiner.' },
  { t: 'Export starten und auf die E-Mail warten', en: 'Start export', d: 'Das dauert meist Minuten bis wenige Stunden, selten bis zu einigen Tagen. Der Download ist danach einige Tage verfügbar.' },
  { t: 'ZIP herunterladen und hier ablegen', en: 'Download', d: 'Große Exporte kommen in mehreren Teilen. Wähle einfach alle gleichzeitig aus.' },
]

export function Guide() {
  const [open, setOpen] = useState(true)
  return (
    <div className="mt-10">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between border-y border-white/10 py-5 text-left">
        <span className="text-xl font-semibold tracking-tight">So bekommst du deine Instagram-Daten</span>
        <ChevronDown className={`h-5 w-5 transition-transform duration-500 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ol className="mt-2">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={i} delay={i * 0.04} y={12} className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-b border-white/5 py-4">
              <span className="tabular font-grotesk text-sm text-pink">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <div className="font-semibold">{s.t}</div>
                <div className="font-grotesk text-xs text-paper/40">{s.en}</div>
                {s.d && <p className="mt-1.5 text-sm leading-relaxed text-paper/60">{s.d}</p>}
              </div>
            </Reveal>
          ))}
        </ol>
      )}
      <p className="mt-6 text-sm leading-relaxed text-paper/50">
        Tipp: Für das volle Erlebnis mindestens <b className="text-paper/80">Nachrichten, Follower und gefolgte Accounts, Likes, Kommentare, Stories, Beiträge</b> und <b className="text-paper/80">Gespeichert</b> auswählen. Fehlt etwas, lassen wir die passenden Slides einfach weg.
      </p>
    </div>
  )
}
