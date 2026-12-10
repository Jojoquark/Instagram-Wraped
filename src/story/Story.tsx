import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Eye, EyeOff, Loader2, Maximize, Minimize, Pause, Play, Share2, SkipForward, Volume2, VolumeX, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Particles } from '../components/Particles'
import { QualityBadge } from '../components/QualityBadge'
import type { Wrapped } from '../lib/analyze/types'
import { buildAliaser, PrivacyContext } from '../lib/anonymize'
import { EASE, usePrefersReducedMotion } from '../lib/motion'
import { shareOrDownload } from '../lib/share'
import { moodFor, sound } from '../lib/audio'
import { Aurora } from './Aurora'
import { useExporter } from './Exporter'
import { buildSlides, type SlideDef } from './slides'

interface Props {
  w: Wrapped
  isDemo: boolean
  onClose: () => void
}

export default function Story({ w, isDemo, onClose }: Props) {
  const slides = useMemo(() => buildSlides(w), [w])
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false)
  const [anon, setAnon] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [fs, setFs] = useState(false)
  const [coach, setCoach] = useState(() => { try { return !localStorage.getItem('iw-coach') } catch { return false } })
  const dismissCoach = () => { setCoach(false); try { localStorage.setItem('iw-coach', '1') } catch { /* private mode */ } }
  const reduced = usePrefersReducedMotion()
  const slide = slides[idx]
  const privacy = useMemo(() => ({ anon, n: anon ? buildAliaser(w) : (s: string) => s }), [anon, w])
  const exporter = useExporter(w)
  const stopped = paused || held || shareOpen || coach
  const [muted, setMutedState] = useState(sound.muted)
  useEffect(() => sound.subscribe(() => setMutedState(sound.muted)), [])
  const toggleMute = useCallback(() => sound.setMuted(!sound.muted), [])

  // soundtrack: starts with the story (the click that opened it counts as the user gesture)
  useEffect(() => {
    sound.start(moodFor(slides[0].id, slides[0].tone))
    const unlock = () => sound.unlock()
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => { sound.stop(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock) }
  }, [slides])
  const prevIdx = useRef(0)
  useEffect(() => {
    sound.setMood(moodFor(slide.id, slide.tone))
    if (idx === prevIdx.current) return
    sound.whoosh(idx > prevIdx.current ? 1 : -1)
    prevIdx.current = idx
    if (idx === slides.length - 1) { const t = window.setTimeout(() => sound.finale(), 500); return () => clearTimeout(t) }
    const t = window.setTimeout(() => sound.reveal(), 750)
    return () => clearTimeout(t)
  }, [idx, slide.id, slide.tone, slides.length])
  useEffect(() => { sound.duck(paused || shareOpen || coach) }, [paused, shareOpen, coach])

  const next = useCallback(() => setIdx((i) => (i < slides.length - 1 ? i + 1 : i)), [slides.length])
  const prev = useCallback(() => setIdx((i) => Math.max(0, i - 1)), [])
  const isLast = idx === slides.length - 1

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (shareOpen) { if (e.key === 'Escape') setShareOpen(false); return }
      if (coach) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); dismissCoach() } return }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev() }
      else if (e.key === ' ' || e.key === 'k') { e.preventDefault(); setPaused((p) => !p) }
      else if (e.key === 'Escape') onClose()
      else if (e.key === 'f') toggleFs()
      else if (e.key === 'a') setAnon((a) => !a)
      else if (e.key === 'm') sound.setMuted(!sound.muted)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, onClose, shareOpen, coach])

  useEffect(() => {
    const fn = () => setFs(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', fn)
    return () => document.removeEventListener('fullscreenchange', fn)
  }, [])

  // pointer: tap left/right, hold to pause, swipe
  const ptr = useRef<{ x: number; y: number; t: number; timer: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button,a,[role=note]')) return
    const timer = window.setTimeout(() => setHeld(true), 220)
    ptr.current = { x: e.clientX, y: e.clientY, t: Date.now(), timer }
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const p = ptr.current
    ptr.current = null
    if (!p) return
    clearTimeout(p.timer)
    const wasHeld = Date.now() - p.t > 220
    setHeld(false)
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); return }
    if (dy > 90 && Math.abs(dy) > Math.abs(dx)) { onClose(); return }
    if (wasHeld) return
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    if (e.clientX - rect.left < rect.width * 0.3) prev()
    else next()
  }
  const onPointerCancel = () => {
    if (ptr.current) clearTimeout(ptr.current.timer)
    ptr.current = null
    setHeld(false)
  }

  const toggleFs = () => {
    if (!document.fullscreenEnabled) return
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(() => {})
  }

  const lightChrome = slide.tone === 'light'
  const chrome = lightChrome ? 'text-paper' : 'text-ink'

  return (
    <PrivacyContext.Provider value={privacy}>
      <div className="fixed inset-0 overflow-hidden bg-ink text-paper">
        {/* ambient backdrop for large screens */}
        <div className="pointer-events-none absolute inset-0 hidden sm:block">
          <Particles colors={['#ffffff', '#ff2e7e', '#7a3cff']} density={0.35} interactive={false} />
        </div>

        <div className="relative flex h-full items-center justify-center gap-10 sm:p-6 lap:gap-16">
          {/* desktop side: previous */}
          <button onClick={prev} disabled={idx === 0} aria-label="Vorherige Slide" className="hidden h-12 w-12 shrink-0 place-items-center rounded-full bg-white/8 text-paper transition hover:bg-white/15 disabled:opacity-20 sm:grid">
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* stage */}
          <div
            className="@container relative h-full w-full overflow-hidden bg-ink select-none sm:h-[min(100%,calc((100vw-12rem)*16/9))] sm:w-auto sm:aspect-[9/16] sm:rounded-[28px] sm:shadow-[0_40px_120px_-20px_rgba(0,0,0,.8)] sm:ring-1 sm:ring-white/10"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onPointerLeave={onPointerCancel}
            onContextMenu={(e) => e.preventDefault()}
            role="region"
            aria-roledescription="Story"
            aria-label={`Slide ${idx + 1} von ${slides.length}: ${slide.label}`}
          >
            <AnimatePresence initial={false}>
              <motion.div
                key={slide.id}
                className="absolute inset-0"
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduced ? 1 : 0.98 }}
                transition={{ duration: 0.55, ease: EASE }}
              >
                <motion.div className="absolute inset-0" initial={{ scale: 1 }} animate={{ scale: reduced ? 1 : 1.035 }} transition={{ duration: slide.duration / 1000 + 2, ease: 'linear' }}>
                  {slide.render()}
                </motion.div>
                <Aurora colors={slide.glow ?? slide.particles} tone={slide.tone} paused={stopped} />
                {slide.particles.length > 0 && <Particles colors={slide.particles} density={0.4} interactive={false} speed={0.8} />}
              </motion.div>
            </AnimatePresence>
            {coach && <Coach onDone={dismissCoach} />}

            {/* chrome */}
            <div className={`safe-pt absolute inset-x-0 top-0 z-20 px-3 pt-3 transition-colors duration-500 ${chrome}`}>
              <div className="flex gap-1" aria-hidden>
                {slides.map((s, i) => (
                  <div key={s.id} className={`h-[3px] flex-1 overflow-hidden rounded-full ${lightChrome ? 'bg-white/25' : 'bg-black/20'}`}>
                    {i < idx && <div className={`h-full w-full ${lightChrome ? 'bg-white' : 'bg-ink'}`} />}
                    {i === idx && (
                      <div
                        key={`${idx}`}
                        className={`h-full origin-left ${lightChrome ? 'bg-white' : 'bg-ink'}`}
                        style={{
                          animation: `story-progress ${s.duration}ms linear forwards`,
                          animationPlayState: stopped ? 'paused' : 'running',
                        }}
                        onAnimationEnd={() => { if (!isLast) next() }}
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <div className="flex min-w-0 items-center gap-2 whitespace-nowrap font-grotesk text-[11px] uppercase tracking-[0.16em] opacity-80 @max-[22rem]:hidden">
                  <span>Wrapped {w.year}</span>
                  {isDemo && <span className="rounded-full bg-current/15 px-2 py-0.5 ring-1 ring-current/30">Demo</span>}
                </div>
                <div className="ml-auto flex items-center gap-0.5">
                  <IconBtn label={muted ? 'Ton an (M)' : 'Ton aus (M)'} onClick={toggleMute} active={muted}>{muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}</IconBtn>
                  <IconBtn label={paused ? 'Fortsetzen (Leertaste)' : 'Pausieren (Leertaste)'} onClick={() => { sound.click(); setPaused((p) => !p) }}>{paused ? <Play className="h-[18px] w-[18px]" /> : <Pause className="h-[18px] w-[18px]" />}</IconBtn>
                  <IconBtn label={anon ? 'Namen anzeigen (A)' : 'Namen anonymisieren (A)'} onClick={() => setAnon((a) => !a)} active={anon} className="@max-[15rem]:hidden">{anon ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}</IconBtn>
                  <IconBtn label="Teilen" onClick={() => setShareOpen(true)}><Share2 className="h-[18px] w-[18px]" /></IconBtn>
                  {document.fullscreenEnabled && <IconBtn label="Vollbild (F)" onClick={toggleFs} className="hidden sm:grid @max-[18rem]:hidden">{fs ? <Minimize className="h-[18px] w-[18px]" /> : <Maximize className="h-[18px] w-[18px]" />}</IconBtn>}
                  <IconBtn label="Story schließen (Esc)" onClick={onClose}><X className="h-5 w-5" /></IconBtn>
                </div>
              </div>
            </div>

            {/* paused indicator */}
            <AnimatePresence>
              {(paused || held) && !shareOpen && !isLast && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center pb-6 safe-pb ${chrome}`}>
                  <span className="rounded-full bg-black/35 px-3 py-1 font-grotesk text-[11px] uppercase tracking-[0.16em] text-white backdrop-blur">Pausiert</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* end-of-story actions */}
            {isLast && (
              <div className="safe-pb absolute inset-x-0 bottom-0 z-20 flex gap-2 p-4 pb-6">
                <button onClick={() => setShareOpen(true)} className="flex-1 rounded-full bg-paper py-3.5 text-sm font-semibold text-ink transition hover:bg-white">Ergebnisse teilen</button>
                <button onClick={onClose} className="flex-1 rounded-full bg-white/10 py-3.5 text-sm font-semibold text-paper ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20">Alle Details</button>
              </div>
            )}
          </div>

          {/* desktop side panel */}
          <aside className="hidden w-72 shrink-0 flex-col gap-6 lap:flex">
            <div>
              <div className="eyebrow text-mute">{String(idx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</div>
              <div className="mt-2 text-3xl font-semibold tracking-tight">{slide.label}</div>
            </div>
            {slide.meta && slide.meta.length > 0 && (
              <div className="space-y-3">
                <div className="eyebrow text-mute">Wie berechnet?</div>
                {slide.meta.slice(0, 4).map((m, i) => (
                  <div key={i} className="text-sm leading-snug text-paper/70">
                    <QualityBadge meta={m} />
                    <p className="mt-1">{m.method}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-auto space-y-1.5 font-grotesk text-xs text-mute">
              <div><Kbd>←</Kbd> <Kbd>→</Kbd> navigieren</div>
              <div><Kbd>Leertaste</Kbd> pausieren</div>
              <div><Kbd>A</Kbd> anonymisieren · <Kbd>F</Kbd> Vollbild · <Kbd>M</Kbd> Ton</div>
              <div><Kbd>Esc</Kbd> zur Übersicht</div>
            </div>
            <button onClick={onClose} className="inline-flex items-center gap-2 self-start text-sm text-paper/70 transition hover:text-paper">
              <SkipForward className="h-4 w-4" /> Story überspringen
            </button>
          </aside>

          <button onClick={next} disabled={isLast} aria-label="Nächste Slide" className="hidden h-12 w-12 shrink-0 place-items-center rounded-full bg-white/8 text-paper transition hover:bg-white/15 disabled:opacity-20 sm:grid">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <ShareSheet
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          slides={slides}
          current={slide}
          anon={anon}
          setAnon={setAnon}
          exporter={exporter}
        />
        {exporter.node}
      </div>
      <style>{`@keyframes story-progress { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>
    </PrivacyContext.Provider>
  )
}

function IconBtn({ children, label, onClick, active, className = '' }: { children: React.ReactNode; label: string; onClick: () => void; active?: boolean; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={(e) => { e.stopPropagation(); onClick() }}
      className={`grid h-10 w-10 place-items-center rounded-full transition hover:bg-current/10 active:scale-90 ${active ? 'bg-current/15' : ''} ${className}`}
    >
      {children}
    </button>
  )
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded-md bg-white/8 px-1.5 py-0.5 text-[11px] text-paper/80 ring-1 ring-white/10">{children}</kbd>
}

/* --------------------------------- share --------------------------------- */

export function ShareSheet({ open, onClose, slides, current, anon, setAnon, exporter }: {
  open: boolean
  onClose: () => void
  slides: SlideDef[]
  current?: SlideDef
  anon: boolean
  setAnon: (a: boolean) => void
  exporter: ReturnType<typeof useExporter>
}) {
  const [status, setStatus] = useState<string | null>(null)
  const card = slides.find((s) => s.id === 'card')
  const shareable = slides.filter((s) => s.id !== 'outro')

  const go = async (list: SlideDef[], label: string) => {
    setStatus(`Erstelle ${list.length > 1 ? `${list.length} Bilder` : 'Bild'} …`)
    try {
      const blobs = await exporter.run(list, anon)
      const res = await shareOrDownload(blobs.map((b, i) => ({ blob: b, name: `wrapped-${String(i + 1).padStart(2, '0')}-${list[i].id}.png` })), label)
      setStatus(res === 'shared' ? 'Geteilt ✓' : 'Gespeichert ✓')
      sound.finale()
      setTimeout(() => setStatus(null), 2200)
    } catch (e) {
      setStatus(`Fehler: ${(e as Error).message}`)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Teilen"
            className="safe-pb w-full max-w-md rounded-t-[28px] bg-ink-2 p-6 text-paper ring-1 ring-white/10 sm:rounded-[28px]"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="eyebrow text-mute">Teilen</div>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">Als Story-Bild speichern</h2>
              </div>
              <button onClick={onClose} aria-label="Schließen" className="grid h-9 w-9 place-items-center rounded-full bg-white/8 hover:bg-white/15"><X className="h-4 w-4" /></button>
            </div>
            <p className="mt-2 text-sm text-paper/60">1080 × 1920 px, perfekt für Instagram-Stories. Die Bilder entstehen auf deinem Gerät.</p>

            <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
              <span>
                <span className="block text-sm font-semibold">Namen anonymisieren</span>
                <span className="block text-xs text-paper/60">Kontakte werden zu „Person A“, Accounts zu „@account_1“.</span>
              </span>
              <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="peer sr-only" />
              <span className="relative h-7 w-12 shrink-0 rounded-full bg-white/15 transition peer-checked:bg-pink peer-focus-visible:ring-2 peer-focus-visible:ring-pink after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
            </label>

            <div className="mt-4 grid gap-2">
              {current && current.id !== 'outro' && (
                <ShareBtn disabled={exporter.busy} onClick={() => go([current], 'Instagram Wrapped')} title="Diese Slide" sub={current.label} />
              )}
              {card && <ShareBtn disabled={exporter.busy} onClick={() => go([card], 'Mein Instagram Wrapped')} title="Zusammenfassung" sub="Die Share-Karte mit allem Wichtigen" primary />}
              <ShareBtn disabled={exporter.busy} onClick={() => go(shareable, 'Instagram Wrapped')} title={`Alle ${shareable.length} Slides`} sub="Als ZIP mit PNG-Dateien" />
            </div>
            <div className="mt-4 flex min-h-5 items-center gap-2 text-xs text-paper/60" aria-live="polite">
              {exporter.busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {status ?? 'Nachrichteninhalte erscheinen nie auf Share-Bildern.'}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function ShareBtn({ title, sub, onClick, primary, disabled }: { title: string; sub: string; onClick: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`group flex items-center justify-between rounded-2xl px-5 py-4 text-left transition disabled:opacity-50 ${primary ? 'bg-paper text-ink hover:bg-white' : 'bg-white/5 ring-1 ring-white/10 hover:bg-white/10'}`}
    >
      <span>
        <span className="block font-semibold">{title}</span>
        <span className={`block text-xs ${primary ? 'text-ink/60' : 'text-paper/60'}`}>{sub}</span>
      </span>
      <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
    </button>
  )
}

/** One-time explanation of the story controls for people who don't know Instagram-style stories. */
function Coach({ onDone }: { onDone: () => void }) {
  const stop = (e: React.PointerEvent) => e.stopPropagation()
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-30 flex flex-col bg-ink/85 text-paper backdrop-blur-sm"
      onPointerDown={stop}
      onPointerUp={stop}
      role="dialog"
      aria-modal="true"
      aria-label="So funktioniert die Story"
    >
      <div className="grid flex-1 grid-cols-2">
        <div className="flex flex-col items-center justify-center gap-3 border-r border-dashed border-white/25 px-4 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-white/10"><ChevronLeft className="h-6 w-6" /></span>
          <b className="text-lg">Links tippen</b>
          <span className="text-sm text-paper/75">eine Seite zurück</span>
        </div>
        <div className="flex flex-col items-center justify-center gap-3 px-4 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-white/10"><ChevronRight className="h-6 w-6" /></span>
          <b className="text-lg">Rechts tippen</b>
          <span className="text-sm text-paper/75">nächste Seite</span>
        </div>
      </div>
      <div className="px-6 pb-10 pt-4 text-center">
        <p className="text-base text-paper/85"><Pause className="mr-1 inline h-4 w-4 align-[-2px]" /> <b>Gedrückt halten</b> zum Anhalten. Die Seiten wechseln sonst von allein.</p>
        <p className="mt-1 hidden text-sm text-paper/60 sm:block">Am Computer: Pfeiltasten ← → und Leertaste.</p>
        <button autoFocus onClick={onDone} className="mt-6 rounded-full bg-paper px-8 py-4 text-base font-semibold text-ink transition hover:bg-white">Verstanden, los geht&apos;s</button>
      </div>
    </motion.div>
  )
}
