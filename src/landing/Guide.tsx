import { ExternalLink, Laptop, Smartphone } from 'lucide-react'
import { useState } from 'react'

/**
 * Export instructions in plain language (Dezember 2026). Meta moved the export into the
 * Accounts Center ("Kontenübersicht"); some accounts already see "Meta-Konto". Older app versions
 * call the entry "Informationen herunterladen". English labels are shown small as a fallback.
 */
type Step = { t: string; en?: string; d?: string }

/** Official Meta page "Deine Informationen herunterladen" in the Accounts Center. */
export const EXPORT_URL = 'https://accountscenter.instagram.com/info_and_permissions/dyi/?show_frameless=1'

const COMMON: Step[] = [
  { t: 'Wähle „Deine Informationen und Berechtigungen“', en: 'Your information and permissions' },
  { t: 'Wähle „Deine Informationen exportieren“ und dann „Export erstellen“', en: 'Export your information → Create export', d: 'In älteren Versionen heißt es „Informationen herunterladen“.' },
  { t: 'Wähle dein Instagram-Profil und dann „Auf Gerät exportieren“', en: 'Export to device' },
  { t: 'Stell drei Dinge ein', d: 'Zeitraum: „Letztes Jahr“ (oder „Gesamter Zeitraum“ für frühere Jahre) · Format: „JSON“ · Medienqualität: „Niedrig“. Was JSON ist, musst du nicht wissen. Wichtig ist nur, dass dort JSON steht und nicht HTML. Willst du es schneller? Siehe „Turbo-Tipp“ unten.' },
  { t: 'Wähle „Export starten“', en: 'Start export', d: 'Jetzt heißt es warten. Instagram schickt dir eine E-Mail, wenn alles fertig ist. Meist dauert das Minuten bis Stunden, manchmal ein paar Tage.' },
  { t: 'Datei herunterladen', d: 'Öffne wieder „Deine Informationen exportieren“ und wähle beim fertigen Export „Herunterladen“. Instagram fragt dabei evtl. nach deinem Passwort. Das passiert bei Instagram, nicht hier.' },
]

/** Categories the analysis actually reads (names as in Meta's export dialog, 2026). */
const FAST = [
  'Nachrichten',
  'Follower und gefolgte Personen',
  'Likes',
  'Kommentare',
  'Gespeicherte Inhalte',
  'Story-Interaktionen',
  'Inhalte (für deine Story- und Beitragszahlen)',
  'Werbeinformationen (für die Reel-Schätzung)',
  'Persönliche Informationen (für dein Profilbild)',
]

const DEVICES = {
  phone: {
    label: 'Am Handy',
    icon: Smartphone,
    steps: [
      { t: 'Öffne die Instagram-App und geh auf dein Profil', d: 'Das ist dein kleines Profilbild unten rechts.' },
      { t: 'Tippe oben rechts auf die drei Striche ☰', en: 'Menu' },
      { t: 'Tippe auf „Kontenübersicht“', en: 'Accounts Center', d: 'Steht ganz oben. Bei manchen heißt es „Meta-Konto“.' },
      ...COMMON,
    ],
    find: 'Die Datei landet in deinen Downloads. Auf dem iPhone findest du sie in der App „Dateien“ unter „Downloads“. Tippe hier einfach auf „Datei auswählen“ und dann auf „Durchsuchen“ bzw. „Dateien“.',
  },
  computer: {
    label: 'Am Computer',
    icon: Laptop,
    steps: [
      { t: 'Öffne instagram.com im Browser und melde dich an' },
      { t: 'Klicke unten links auf „Mehr“ ☰ und dann auf „Einstellungen“', en: 'More → Settings' },
      { t: 'Klicke auf „Kontenübersicht“', en: 'Accounts Center' },
      ...COMMON,
    ],
    find: 'Die Datei liegt danach in deinem Ordner „Downloads“. Zieh sie einfach in das Feld hier oder klicke auf „Datei auswählen“.',
  },
} satisfies Record<string, { label: string; icon: typeof Smartphone; steps: Step[]; find: string }>

export function Guide() {
  const [device, setDevice] = useState<keyof typeof DEVICES>(() =>
    typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 'phone' : 'computer',
  )
  const d = DEVICES[device]
  return (
    <div className="mt-10">
      <h3 className="text-2xl font-semibold tracking-tight">So bekommst du deine Instagram-Daten</h3>
      <p className="mt-2 leading-relaxed text-paper/70">Instagram gibt dir auf Wunsch eine Kopie deiner Daten. Das ist dein gutes Recht und kostenlos.</p>

      <div className="mt-6 rounded-2xl bg-gradient-to-br from-pink/20 via-magenta/10 to-violet/20 p-5 ring-1 ring-pink/30">
        <div className="font-semibold">Der schnellste Weg</div>
        <p className="mt-1 text-sm leading-relaxed text-paper/75">Dieser Link führt dich direkt zur richtigen Seite bei Instagram. Melde dich dort an, falls nötig, und mach dann ab Schritt „Export erstellen“ weiter.</p>
        <a href={EXPORT_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full bg-paper px-6 py-3.5 font-semibold text-ink transition hover:bg-white active:scale-[0.98]">
          Export bei Instagram öffnen <ExternalLink className="h-4 w-4" />
        </a>
        <p className="mt-3 text-xs text-paper/60">Offizielle Seite von Instagram/Meta. Wir sehen nicht, was du dort machst.</p>
      </div>

      <p className="mt-8 leading-relaxed text-paper/70">Oder Schritt für Schritt von Hand:</p>

      <div className="mt-4 inline-flex rounded-full bg-white/5 p-1 ring-1 ring-white/10" role="tablist" aria-label="Gerät wählen">
        {(Object.keys(DEVICES) as (keyof typeof DEVICES)[]).map((k) => {
          const D = DEVICES[k]
          return (
            <button key={k} role="tab" aria-selected={device === k} onClick={() => setDevice(k)} className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-base font-semibold transition ${device === k ? 'bg-paper text-ink' : 'text-paper/75 hover:text-paper'}`}>
              <D.icon className="h-4 w-4" /> {D.label}
            </button>
          )
        })}
      </div>

      <ol className="mt-6" role="tabpanel">
        {d.steps.map((s, i) => (
          <li key={device + i} className="grid grid-cols-[2.75rem_1fr] gap-x-3 border-b border-white/10 py-4">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-pink/15 font-grotesk text-sm font-semibold text-pink">{i + 1}</span>
            <div>
              <div className="text-[1.05rem] font-semibold leading-snug">{s.t}</div>
              {s.en && <div className="font-grotesk text-xs text-paper/55">Auf Englisch: {s.en}</div>}
              {s.d && <p className="mt-1.5 leading-relaxed text-paper/70">{s.d}</p>}
            </div>
          </li>
        ))}
        <li className="grid grid-cols-[2.75rem_1fr] gap-x-3 py-4">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-mint/20 font-grotesk text-sm font-semibold text-mint">✓</span>
          <div>
            <div className="text-[1.05rem] font-semibold">Datei hier hochladen</div>
            <p className="mt-1.5 leading-relaxed text-paper/70">{d.find}</p>
          </div>
        </li>
      </ol>

      <div className="mt-6 grid gap-3 tab:grid-cols-2">
        <Explain title="Was ist eine ZIP-Datei?">Ein „Paket“, in dem alle deine Daten stecken. Du musst es nicht öffnen oder entpacken. Lade es einfach so hoch, wie es ist.</Explain>
        <Explain title="Mehrere Dateien bekommen?">Bei vielen Daten teilt Instagram den Export in mehrere Teile. Wähle einfach alle gleichzeitig aus.</Explain>
      </div>
      <div className="mt-6 rounded-2xl bg-sun/10 p-5 ring-1 ring-sun/30">
        <div className="font-semibold">⚡ Turbo-Tipp: so geht der Export schneller</div>
        <p className="mt-1 text-sm leading-relaxed text-paper/75">
          Wie lange Instagram braucht, hängt vor allem von der Menge ab. Fotos und Videos machen den Export riesig und langsam, für dein Wrapped brauchen wir sie aber nicht.
          Statt „Alle Informationen“ wählst du bei „Informationen anpassen“ nur diese Punkte aus:
        </p>
        <ul className="mt-3 grid gap-x-6 gap-y-1 text-sm text-paper/85 tab:grid-cols-2">
          {FAST.map((x) => <li key={x} className="flex gap-2"><span className="text-sun">✓</span>{x}</li>)}
        </ul>
        <p className="mt-3 text-sm leading-relaxed text-paper/75">
          Dazu Zeitraum <b className="text-paper">„Letztes Jahr“</b> und Medienqualität <b className="text-paper">„Niedrig“</b>. So ist der Export oft schon nach Minuten statt Stunden fertig und viel kleiner.
          Lass einen Punkt weg, fehlt nur die passende Seite, sonst nichts.
        </p>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-paper/65">
        Wichtig: Der Download-Link gilt nur wenige Tage. Lade die Datei am besten gleich herunter, wenn die E-Mail kommt.
      </p>
    </div>
  )
}

function Explain({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
      <div className="font-semibold">{title}</div>
      <p className="mt-1 text-sm leading-relaxed text-paper/70">{children}</p>
    </div>
  )
}
