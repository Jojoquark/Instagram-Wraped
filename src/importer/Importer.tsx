import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, ArrowRight, Check, FileArchive, FolderOpen, Loader2, RotateCcw, Upload } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { availableYears, defaultYear } from '../lib/analyze/analyze'
import { buildDemo } from '../lib/demo'
import { AVATAR_HOST } from '../lib/avatars'
import { EASE } from '../lib/motion'
import { importExport } from '../lib/parse/client'
import { PROFILE_PHOTO_RE, type InputFile, type Progress } from '../lib/parse/ingest'
import { SECTION_LABELS, type NExport, type SectionKey } from '../lib/parse/types'

type State =
  | { s: 'idle' }
  | { s: 'busy'; p: Progress; names: string[] }
  | { s: 'done'; data: NExport }
  | { s: 'error'; message: string; hint?: string }

const MAX_TOTAL = 20 * 1024 ** 3

export function Importer({ onReady }: { onReady: (d: NExport, year?: number, remember?: boolean, avatars?: boolean) => void }) {
  const [state, setState] = useState<State>({ s: 'idle' })
  const [drag, setDrag] = useState(false)
  const [year, setYear] = useState<number | null>(null)
  const [remember, setRemember] = useState(false)
  const [avatars, setAvatars] = useState(() => { try { return localStorage.getItem('iw-remote-avatars') === '1' } catch { return false } })
  const fileRef = useRef<HTMLInputElement>(null)
  const dirRef = useRef<HTMLInputElement>(null)
  const cancelRef = useRef<() => void>(() => {})

  const run = useCallback(async (inputs: InputFile[]) => {
    const zips = inputs.filter((i) => /\.zip$/i.test(i.file.name))
    const jsons = inputs.filter((i) => /\.(json|html)$/i.test(i.file.name) || PROFILE_PHOTO_RE.test(i.path))
    if (!zips.length && !jsons.length) {
      setState({ s: 'error', message: 'Das sieht nicht nach einem Instagram-Export aus.', hint: 'Bitte lade die ZIP-Datei hoch, die du von Instagram bekommen hast (z. B. „instagram-deinname-2026-….zip“).' })
      return
    }
    const total = [...zips, ...jsons].reduce((s, i) => s + i.file.size, 0)
    if (total > MAX_TOTAL) {
      setState({ s: 'error', message: 'Die Dateien sind zu groß.', hint: 'Fordere den Export mit niedriger Medienqualität an oder wähle nur die benötigten Kategorien aus.' })
      return
    }
    const names = inputs.length > 3 ? [`${inputs.length} Dateien`] : inputs.map((i) => i.file.name)
    setState({ s: 'busy', p: { phase: 'reading', pct: 0, detail: 'Starte …' }, names })
    const job = importExport([...zips, ...jsons], (p) => setState((st) => (st.s === 'busy' ? { ...st, p } : st)))
    cancelRef.current = job.cancel
    try {
      const data = await job.promise
      if (data.htmlOnly) {
        setState({ s: 'error', message: 'Dein Export ist im HTML-Format.', hint: 'Für die Auswertung brauchen wir das JSON-Format. Fordere den Export bitte erneut an und wähle bei „Format“ JSON aus.' })
        return
      }
      if (data.fileCount === 0) {
        setState({ s: 'error', message: 'Im Archiv wurden keine auswertbaren Instagram-Daten gefunden.', hint: 'Prüfe, ob es der Instagram-Export ist (nicht Facebook) und ob du Kategorien wie Nachrichten, Follower oder Likes ausgewählt hast.' })
        return
      }
      setYear(defaultYear(data))
      setState({ s: 'done', data })
    } catch (e) {
      const msg = (e as Error).message
      if (msg === 'cancelled') { setState({ s: 'idle' }); return }
      setState({ s: 'error', message: 'Beim Lesen ist etwas schiefgelaufen.', hint: msg })
    }
  }, [])

  const fromList = (files: FileList | File[] | null) => {
    if (!files || !files.length) return
    run(Array.from(files).map((f) => ({ file: f, path: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name })))
  }

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setDrag(false)
    const items = Array.from(e.dataTransfer.items ?? [])
    const entries = items.map((i) => i.webkitGetAsEntry?.()).filter(Boolean) as FileSystemEntry[]
    if (entries.some((en) => en.isDirectory)) {
      const out: InputFile[] = []
      await Promise.all(entries.map((en) => walk(en, out)))
      run(out)
    } else fromList(e.dataTransfer.files)
  }

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {state.s === 'idle' && (
          <motion.div key="idle" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45, ease: EASE }}>
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              className={`group relative flex min-h-[19rem] flex-col items-center justify-center overflow-hidden rounded-[var(--radius-panel)] px-6 py-12 text-center transition duration-500 ${drag ? 'bg-pink/15 ring-2 ring-pink' : 'bg-ink-2 ring-1 ring-white/10 hover:ring-white/25'}`}
            >
              <div className="pointer-events-none absolute -bottom-24 left-1/2 h-56 w-[120%] -translate-x-1/2 rounded-[50%] bg-gradient-to-r from-sun/0 via-pink/25 to-violet/0 blur-3xl transition-opacity duration-700 group-hover:opacity-100 opacity-60" />
              <div className={`relative grid h-16 w-16 place-items-center rounded-full bg-paper text-ink transition duration-500 ${drag ? 'scale-110' : 'group-hover:-translate-y-1'}`}>
                <Upload className="h-6 w-6" />
              </div>
              <h3 className="relative mt-6 text-2xl font-semibold tracking-tight tab:text-3xl">Instagram-Datei hier ablegen</h3>
              <p className="relative mt-2 max-w-sm text-paper/60">Die ZIP-Datei von Instagram, so wie sie ist. Du musst nichts entpacken. Mehrere Teile? Einfach alle gleichzeitig auswählen.</p>
              <div className="relative mt-7 flex flex-wrap justify-center gap-3">
                <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-full bg-paper px-6 py-3.5 font-semibold text-ink transition hover:bg-white active:scale-[0.98]">
                  <FileArchive className="h-4 w-4" /> Datei auswählen
                </button>
                
              </div>
              <input ref={fileRef} type="file" accept=".zip,application/zip,application/x-zip-compressed,.json" multiple hidden onChange={(e) => { fromList(e.target.files); e.target.value = '' }} />
              <input ref={dirRef} type="file" hidden multiple {...({ webkitdirectory: '' } as object)} onChange={(e) => { fromList(e.target.files); e.target.value = '' }} />
              <p className="relative mt-6 max-w-sm text-sm text-paper/60">Deine Datei bleibt auf deinem Gerät. Nichts wird hochgeladen.</p>
              <button onClick={() => dirRef.current?.click()} className="relative mt-3 inline-flex items-center gap-1.5 text-xs text-paper/55 underline-offset-4 hover:text-paper hover:underline">
                <FolderOpen className="h-3.5 w-3.5" /> Schon entpackt? Ordner wählen
              </button>
            </div>
            <button onClick={() => onReady(buildDemo())} className="mt-4 w-full rounded-full py-3 text-sm text-paper/60 transition hover:text-paper">
              Noch keinen Export? <span className="underline decoration-pink decoration-2 underline-offset-4">Mit Demo-Daten ausprobieren →</span>
            </button>
          </motion.div>
        )}

        {state.s === 'busy' && (
          <motion.div key="busy" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="flex min-h-[19rem] flex-col justify-between rounded-[var(--radius-panel)] bg-ink-2 p-7 ring-1 ring-white/10 tab:p-10">
            <div className="flex items-center gap-3 text-paper/70">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="truncate font-grotesk text-sm">{state.names.join(', ')}</span>
            </div>
            <div>
              <div className="display tabular text-7xl tab:text-8xl" aria-live="polite">{Math.round(state.p.pct * 100)}<span className="text-paper/55">%</span></div>
              <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div className="h-full rounded-full bg-gradient-to-r from-sun via-pink to-violet" animate={{ width: `${Math.max(2, state.p.pct * 100)}%` }} transition={{ ease: 'easeOut', duration: 0.3 }} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-4 text-sm text-paper/65">
                <span className="truncate">{state.p.phase === 'finishing' ? 'Fast fertig: werte deine Daten aus …' : state.p.detail}</span>
                <button onClick={() => cancelRef.current()} className="shrink-0 underline-offset-4 hover:text-paper hover:underline">Abbrechen</button>
              </div>
              <p className="mt-4 text-sm text-paper/55">Bei großen Exporten kann das ein bis zwei Minuten dauern. Lass diese Seite bitte so lange offen.</p>
            </div>
          </motion.div>
        )}

        {state.s === 'done' && (
          <motion.div key="done" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[var(--radius-panel)] bg-ink-2 p-7 ring-1 ring-white/10 tab:p-10">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-mint text-ink"><Check className="h-5 w-5" /></span>
              <h3 className="text-2xl font-semibold tracking-tight">Export gelesen.</h3>
            </div>
            <Found data={state.data} />
            <YearPicker data={state.data} year={year} setYear={setYear} />
            <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm text-paper/70">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="mt-0.5 h-4 w-4 accent-pink" />
              <span>Auf diesem Gerät merken <span className="text-paper/55">(lokal im Browser gespeichert, ohne Nachrichtentexte und Medien, jederzeit löschbar)</span></span>
            </label>
            <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-paper/70">
              <input type="checkbox" checked={avatars} onChange={(e) => setAvatars(e.target.checked)} className="mt-0.5 h-4 w-4 accent-pink" />
              <span>Profilbilder deiner Kontakte von Instagram laden <span className="text-paper/55">(Instagram packt sie nicht in den Export. Dafür werden nur die Benutzernamen an den Dienst {AVATAR_HOST} geschickt, keine Nachrichten.)</span></span>
            </label>
            <div className="mt-7 flex flex-wrap gap-3">
              <button onClick={() => onReady(state.data, year ?? undefined, remember, avatars)} className="group inline-flex items-center gap-3 rounded-full bg-paper px-7 py-4 font-semibold text-ink transition hover:bg-white active:scale-[0.98]">
                Wrapped {year} starten <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </button>
              <button onClick={() => setState({ s: 'idle' })} className="inline-flex items-center gap-2 rounded-full px-5 py-4 text-paper/60 ring-1 ring-white/10 transition hover:text-paper">
                <RotateCcw className="h-4 w-4" /> Andere Datei
              </button>
            </div>
          </motion.div>
        )}

        {state.s === 'error' && (
          <motion.div key="err" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[var(--radius-panel)] bg-ink-2 p-7 ring-1 ring-flag/40 tab:p-10" role="alert">
            <AlertTriangle className="h-7 w-7 text-flag" />
            <h3 className="mt-4 text-2xl font-semibold tracking-tight">{state.message}</h3>
            {state.hint && <p className="mt-2 max-w-lg text-paper/60">{state.hint}</p>}
            <button onClick={() => setState({ s: 'idle' })} className="mt-6 inline-flex items-center gap-2 rounded-full bg-paper px-6 py-3.5 font-semibold text-ink transition hover:bg-white">
              <RotateCcw className="h-4 w-4" /> Nochmal versuchen
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Found({ data }: { data: NExport }) {
  const keys = Object.keys(SECTION_LABELS) as SectionKey[]
  const found = keys.filter((k) => data.sections[k]?.length && k !== 'personal')
  const missing = (['messages', 'likes', 'followers', 'stories', 'comments', 'saved'] as SectionKey[]).filter((k) => !data.sections[k]?.length)
  const msgs = data.threads.reduce((s, t) => s + t.messages.length, 0)
  return (
    <div className="mt-6">
      {data.owner.photo && <img src={data.owner.photo} alt="Dein Profilbild" className="mb-4 h-16 w-16 rounded-full object-cover ring-2 ring-pink ring-offset-2 ring-offset-ink-2" />}
      <p className="text-paper/60">
        {data.owner.username ? <>Hallo <b className="text-paper">@{data.owner.username}</b>! </> : null}
        {data.threads.length > 0 && <>{data.threads.length.toLocaleString('de-DE')} Chats mit {msgs.toLocaleString('de-DE')} Nachrichten gefunden.</>}
      </p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {found.map((k) => (
          <li key={k} className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-xs text-paper/80 ring-1 ring-white/10">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" /> {SECTION_LABELS[k]}
          </li>
        ))}
        {missing.map((k) => (
          <li key={k} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-paper/55 ring-1 ring-white/10" title="Nicht im Export enthalten – die zugehörigen Slides werden ausgelassen.">
            <span className="h-1.5 w-1.5 rounded-full bg-mute" /> {SECTION_LABELS[k]} fehlt
          </li>
        ))}
      </ul>
      {data.warnings.length > 0 && <p className="mt-3 text-xs text-sun/80">{data.warnings.length} Datei(en) konnten nicht gelesen werden und wurden übersprungen.</p>}
    </div>
  )
}

function YearPicker({ data, year, setYear }: { data: NExport; year: number | null; setYear: (y: number) => void }) {
  const years = availableYears(data).slice(0, 8)
  if (years.length <= 1) return null
  return (
    <div className="mt-6">
      <div className="eyebrow text-mute">Welches Jahr?</div>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup">
        {years.map((y) => (
          <button key={y} role="radio" aria-checked={y === year} onClick={() => setYear(y)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${y === year ? 'bg-paper text-ink' : 'bg-white/5 text-paper/70 ring-1 ring-white/10 hover:text-paper'}`}>
            {y}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Recursively collects files from a dropped folder. */
async function walk(entry: FileSystemEntry, out: InputFile[], prefix = ''): Promise<void> {
  if (entry.isFile) {
    if (!/\.(json|zip|html)$/i.test(entry.name)) return
    const file = await new Promise<File>((res, rej) => (entry as FileSystemFileEntry).file(res, rej))
    out.push({ file, path: prefix + entry.name })
    return
  }
  if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader()
    for (;;) {
      const batch = await new Promise<FileSystemEntry[]>((res, rej) => reader.readEntries(res, rej))
      if (!batch.length) break
      await Promise.all(batch.map((b) => walk(b, out, prefix + entry.name + '/')))
    }
  }
}
