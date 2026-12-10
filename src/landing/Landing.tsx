import { motion, useScroll, useSpring, useTransform } from 'motion/react'
import { ArrowDown, ArrowRight, Cpu, EyeOff, Lock, ShieldCheck, Trash2, WifiOff } from 'lucide-react'
import { useMemo, useRef, type ReactNode } from 'react'
import { CountUp } from '../components/CountUp'
import { Wordmark } from '../components/Logo'
import { Particles } from '../components/Particles'
import { LineReveal, Reveal } from '../components/Reveal'
import { Importer } from '../importer/Importer'
import { analyze, defaultYear } from '../lib/analyze/analyze'
import { buildDemo } from '../lib/demo'
import { EASE } from '../lib/motion'
import type { Wrapped } from '../lib/analyze/types'
import type { NExport } from '../lib/parse/types'
import { buildSlides } from '../story/slides'
import { Guide } from './Guide'
import { SlidePreview } from './SlidePreview'

interface Props {
  onReady: (d: NExport, year?: number, remember?: boolean, avatars?: boolean) => void
  saved: { savedAt: number } | null
  onOpenSaved: () => void
  onDeleteSaved: () => void
}

const CATEGORIES = ['Dein Instagram-Ehepartner', 'Reel-Lieferant:in des Jahres', 'Der 3-Uhr-nachts-Chat', 'Immer online', 'Deine größte Instagram-Sucht', 'Chat-Marathon', 'Dein persönlicher NPC', 'Red Flags', 'Dein Detox-Monat', 'Story-Stalker:in', 'Reels gesehen', 'Kommentar-Stil']

const scrollToImport = () => document.getElementById('import')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

export function Landing({ onReady, saved, onOpenSaved, onDeleteSaved }: Props) {
  const demo = useMemo(() => {
    const d = buildDemo()
    const w = analyze(d, defaultYear(d))
    return { d, w, slides: buildSlides(w) }
  }, [])
  const pick = (id: string) => demo.slides.find((s) => s.id === id) ?? demo.slides[0]
  const year = defaultYear(demo.d)

  return (
    <div className="relative bg-ink text-paper">
      <Nav />
      <Hero year={year} previews={[pick('spouse'), pick('clock'), pick('persona')]} onDemo={() => onReady(demo.d)} saved={saved} onOpenSaved={onOpenSaved} onDeleteSaved={onDeleteSaved} />
      <Marquee />
      <HowItWorks />
      <Expect w={demo.w} />
      <StoryRail slides={['totals', 'reelcount', 'reels', 'months', 'streak', 'flags', 'card'].map(pick)} onDemo={() => onReady(demo.d)} />
      <Privacy />
      <ImportSection onReady={onReady} />
      <Help />
      <Footer />
    </div>
  )
}

/* ---------------------------------- nav ---------------------------------- */
function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div className="mx-auto flex max-w-[110rem] items-center justify-between px-gutter py-4">
        <a href="#top" aria-label="Instagram Wrapped – Start" className="inline-flex h-11 items-center rounded-full bg-ink pl-2 pr-4 ring-1 ring-white/10 shadow-[0_8px_30px_rgba(0,0,0,.5)]"><Wordmark /></a>
        <nav className="flex items-center gap-1 rounded-full bg-ink p-1 text-sm ring-1 ring-white/10 shadow-[0_8px_30px_rgba(0,0,0,.5)]">
          <a href="#how" className="hidden rounded-full px-4 py-2 text-paper/70 transition hover:text-paper tab:block">So geht&apos;s</a>
          <a href="#privacy" className="hidden rounded-full px-4 py-2 text-paper/70 transition hover:text-paper tab:block">Datenschutz</a>
          <a href="#hilfe" className="rounded-full px-4 py-2 text-paper/70 transition hover:text-paper">Hilfe</a>
          <button onClick={scrollToImport} className="rounded-full bg-paper px-4 py-2 font-semibold text-ink transition hover:bg-white">Starten</button>
        </nav>
      </div>
    </header>
  )
}

/* ---------------------------------- hero --------------------------------- */
function Hero({ year, previews, onDemo, saved, onOpenSaved, onDeleteSaved }: { year: number; previews: ReturnType<typeof buildSlides>; onDemo: () => void; saved: Props['saved']; onOpenSaved: () => void; onDeleteSaved: () => void }) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })
  const yHead = useTransform(p, [0, 1], ['0%', '-18%'])
  const yCards = useTransform(p, [0, 1], ['0%', '-40%'])
  const fade = useTransform(p, [0, 0.7], [1, 0])

  return (
    <section id="top" ref={ref} className="relative isolate overflow-hidden pb-16 pt-28 tab:pt-32 lap:min-h-[100svh] lap:pb-24">
      {/* light */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-[20%] top-[-10%] h-[70vmax] w-[70vmax] rounded-full bg-[radial-gradient(circle,rgba(122,60,255,0.28),transparent_60%)]" />
        <div className="absolute -right-[25%] top-[20%] h-[70vmax] w-[70vmax] rounded-full bg-[radial-gradient(circle,rgba(255,46,126,0.22),transparent_60%)]" />
        <div className="absolute bottom-[-30%] left-[20%] h-[60vmax] w-[60vmax] rounded-full bg-[radial-gradient(circle,rgba(255,107,26,0.14),transparent_60%)]" />
        <Particles colors={['#ffffff', '#ffc93d', '#ff2e7e', '#7a3cff']} density={0.7} />
      </div>

      <div className="mx-auto max-w-[110rem] px-gutter">
        <motion.div style={{ y: yHead, opacity: fade }}>
          <motion.div className="eyebrow flex items-center gap-3 text-paper/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            <span className="h-px w-8 bg-paper/40" /> Dein Jahresrückblick {year}
          </motion.div>
          <h1 className="display mt-5 text-[clamp(3.4rem,16.2vw,17rem)] lap:text-[12.6vw]">
            <span className="sr-only">Instagram Wrapped</span>
            <span aria-hidden>
              <HeroLine delay={0.1}>Instagram</HeroLine>
              <HeroLine delay={0.22}>Wrapped<span className="text-pink">.</span></HeroLine>
            </span>
          </h1>
        </motion.div>

        <div className="mt-10 grid items-start gap-12 lap:mt-12 lap:max-w-[46%]">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.55, ease: EASE }}>
            <p className="editorial text-[clamp(2rem,4.2vw,3.6rem)] leading-[1.02]">
              Your year. Your people.<br />Your story.
            </p>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-paper/65">
              Entdecke, was dein Instagram-Jahr wirklich ausgemacht hat: aus deinen eigenen Daten, direkt in deinem Browser.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Magnetic>
                <button onClick={scrollToImport} className="group relative inline-flex items-center gap-4 overflow-hidden rounded-full bg-paper py-4 pl-7 pr-4 text-[0.95rem] font-bold uppercase tracking-[0.06em] text-ink transition active:scale-[0.98]">
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-sun via-pink to-violet transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:translate-x-0" />
                  <span className="relative transition-colors duration-500 group-hover:text-paper">Start your Wrapped</span>
                  <span className="relative grid h-9 w-9 place-items-center rounded-full bg-ink text-paper transition-transform duration-500 group-hover:rotate-[-45deg]"><ArrowRight className="h-4 w-4" /></span>
                </button>
              </Magnetic>
              <button onClick={onDemo} className="rounded-full px-5 py-4 text-paper/70 ring-1 ring-white/15 transition hover:bg-white/5 hover:text-paper">Demo ansehen</button>
            </div>
            {saved && (
              <div className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-full bg-white/5 py-2 pl-4 pr-2 text-sm ring-1 ring-white/10">
                <span className="text-paper/70">Gespeichert vom {new Date(saved.savedAt).toLocaleDateString('de-DE')}</span>
                <button onClick={onOpenSaved} className="rounded-full bg-paper px-3 py-1.5 font-semibold text-ink">Öffnen</button>
                <button onClick={onDeleteSaved} aria-label="Gespeicherte Daten löschen" className="grid h-8 w-8 place-items-center rounded-full text-paper/60 hover:bg-white/10 hover:text-flag"><Trash2 className="h-4 w-4" /></button>
              </div>
            )}
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 font-grotesk text-xs uppercase tracking-[0.12em] text-paper/45">
              <li className="flex items-center gap-2"><Lock className="h-3.5 w-3.5" /> 100 % lokal</li>
              <li className="flex items-center gap-2"><EyeOff className="h-3.5 w-3.5" /> Kein Login</li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5" /> Kein Tracking</li>
            </ul>
          </motion.div>

          {/* product imagery: real slides rendered from demo data */}
          <motion.div style={{ y: yCards }} className="relative mx-auto h-[min(34rem,118vw)] w-full max-w-[40rem] lap:absolute lap:right-[var(--spacing-gutter)] lap:top-[calc(8rem+21vw)] lap:mx-0 lap:h-[44rem] lap:w-[44vw] lap:max-w-[46rem]">
            {previews.map((s, i) => (
              <motion.div
                key={s.id}
                className="absolute top-0 w-[44%] max-w-[17rem] animate-float"
                style={{ left: ['2%', '29%', '56%'][i], top: ['10%', '0%', '14%'][i], zIndex: i === 1 ? 2 : 1, ['--r' as string]: ['-7deg', '2deg', '8deg'][i], animationDelay: `${i * -2.5}s` }}
                initial={{ opacity: 0, y: 80, rotate: 0 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.3, delay: 0.45 + i * 0.12, ease: EASE }}
              >
                <div className="overflow-hidden rounded-[1.4rem] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.75)] ring-1 ring-white/10">
                  <SlidePreview slide={s} />
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
      <button onClick={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })} aria-label="Weiter scrollen" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-paper/55 transition hover:text-paper lap:block">
        <ArrowDown className="h-5 w-5 animate-bounce" />
      </button>
    </section>
  )
}

function HeroLine({ children, delay }: { children: ReactNode; delay: number }) {
  return (
    <span className="block overflow-hidden pb-[0.05em] uppercase">
      <motion.span className="block" initial={{ y: '102%' }} animate={{ y: '0%' }} transition={{ duration: 1.25, delay, ease: EASE }}>
        {children}
      </motion.span>
    </span>
  )
}

/** Slight pull toward the cursor on fine pointers. */
function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const x = useSpring(0, { stiffness: 200, damping: 15 })
  const y = useSpring(0, { stiffness: 200, damping: 15 })
  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const r = ref.current!.getBoundingClientRect()
        x.set((e.clientX - r.left - r.width / 2) * 0.18)
        y.set((e.clientY - r.top - r.height / 2) * 0.3)
      }}
      onPointerLeave={() => { x.set(0); y.set(0) }}
    >
      {children}
    </motion.div>
  )
}

/* -------------------------------- marquee -------------------------------- */
function Marquee() {
  const items = [...CATEGORIES, ...CATEGORIES]
  return (
    <div className="relative overflow-hidden border-y border-white/10 py-6 tab:py-8" aria-hidden>
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap">
        {items.map((c, i) => (
          <span key={i} className="flex items-center gap-10 text-3xl font-semibold tracking-tight tab:text-5xl">
            <span className={i % 3 === 1 ? 'editorial font-normal text-paper/60' : ''}>{c}</span>
            <span className={`h-3 w-3 rounded-full ${['bg-pink', 'bg-sun', 'bg-violet', 'bg-orange'][i % 4]}`} />
          </span>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------ how it works ----------------------------- */
function SectionHead({ n, kicker, title, className = '' }: { n: string; kicker: string; title: ReactNode[]; className?: string }) {
  return (
    <div className={className}>
      <Reveal className="eyebrow flex items-center gap-3 text-mute"><span className="text-paper">{n}</span><span className="h-px w-8 bg-white/20" />{kicker}</Reveal>
      <h2 className="display mt-6 text-[clamp(2.8rem,8vw,7.5rem)]"><LineReveal lines={title} /></h2>
    </div>
  )
}

function HowItWorks() {
  const steps = [
    { t: 'Export anfordern', d: 'In der Instagram-App unter Kontenübersicht → Deine Informationen → Exportieren. Format: JSON.', c: 'text-sun' },
    { t: 'ZIP ablegen', d: 'Die Datei hier hineinziehen. Wir entpacken und lesen sie lokal, Fotos und Videos werden übersprungen.', c: 'text-pink' },
    { t: 'Story ansehen', d: 'Rund 20 animierte Slides, jede mit eigener Idee. Teilbar als 1080×1920-Bild, auf Wunsch anonymisiert.', c: 'text-violet' },
  ]
  return (
    <section id="how" className="mx-auto max-w-[110rem] scroll-mt-20 px-gutter py-section">
      <SectionHead n="01" kicker="So funktioniert's" title={['Drei Schritte.', <span key="x" className="editorial font-normal text-paper/60">Null Uploads.</span>]} />
      <ol className="mt-16 grid gap-px overflow-hidden border-y border-white/10 tab:grid-cols-3 tab:border-x-0">
        {steps.map((s, i) => (
          <Reveal as="li" key={s.t} delay={i * 0.1} className="group relative border-b border-white/10 py-10 tab:border-b-0 tab:border-r tab:px-8 tab:py-14 tab:first:pl-0 tab:last:border-r-0">
            <div className={`display text-[6rem] tab:text-[8rem] ${s.c} transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:-translate-y-2`}>0{i + 1}</div>
            <h3 className="mt-6 text-2xl font-semibold tracking-tight">{s.t}</h3>
            <p className="mt-3 max-w-sm leading-relaxed text-paper/60">{s.d}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  )
}

/* --------------------------------- expect -------------------------------- */
function Expect({ w }: { w: Wrapped }) {
  // Example values are computed from the bundled demo export, never typed in by hand.
  const c = w.dms?.contacts[0]
  const stats = [
    c && { v: c.total, l: 'Nachrichten mit einer einzigen Person', s: 'Dein Instagram-Ehepartner', color: 'text-pink', cls: 'lap:col-span-7', big: true },
    w.dms && { v: Math.round(w.dms.nightShare.value * 100), suffix: ' %', l: 'deiner Nachrichten nach Mitternacht', s: 'The Night Owl', color: 'text-violet', cls: 'lap:col-span-5 lap:pt-24' },
    w.dms?.topReelSender && { v: w.dms.topReelSender.reelsReceived, l: 'Reels von einer Person bekommen', s: 'Reel-Lieferant:in', color: 'text-orange', cls: 'lap:col-span-4' },
    w.dms?.marathon && { v: w.dms.marathon.count, l: 'Nachrichten an einem Tag', s: 'Chat-Marathon', color: 'text-magenta', cls: 'lap:col-span-4 lap:-mt-10' },
    w.activity && { v: w.activity.streak.value.days, l: 'Tage am Stück aktiv', s: 'Längste Serie', color: 'text-ink', cls: 'lap:col-span-4 lap:pt-16' },
  ].filter(Boolean) as { v: number; l: string; s: string; color: string; cls: string; suffix?: string; big?: boolean }[]
  return (
    <section className="relative overflow-hidden bg-paper py-section text-ink">
      <div className="mx-auto max-w-[110rem] px-gutter">
        <SectionHead n="02" kicker="Was dich erwartet" title={['Zahlen, die', <span key="x">dich <span className="editorial font-normal">ertappen.</span></span>]} />
        <div className="mt-16 grid gap-x-10 gap-y-16 tab:grid-cols-2 lap:grid-cols-12">
          {stats.map((x) => (
            <Stat key={x.s} className={x.cls} value={x.v} suffix={x.suffix} label={x.l} sub={x.s} color={x.color} big={x.big} />
          ))}
        </div>
        <Reveal className="mt-16 max-w-xl font-grotesk text-sm text-ink/60">Beispielwerte aus den Demo-Daten mit erfundenen Personen. Jede Statistik zeigt dir später, woher sie kommt und wie genau sie ist: exakt, abgeleitet oder geschätzt.</Reveal>
      </div>
    </section>
  )
}

function Stat({ value, label, sub, color, className = '', suffix = '', big }: { value: number; label: string; sub: string; color: string; className?: string; suffix?: string; big?: boolean }) {
  return (
    <Reveal className={className}>
      <div className="editorial text-xl text-ink/60">{sub}</div>
      <div className={`display mt-2 ${big ? 'text-[clamp(5rem,17vw,15rem)]' : 'text-[clamp(4rem,10vw,8.5rem)]'} ${color}`}>
        <CountUp value={value} suffix={suffix} />
      </div>
      <div className="mt-3 max-w-xs text-lg font-medium leading-snug">{label}</div>
    </Reveal>
  )
}

/* ------------------------------- story rail ------------------------------ */
function StoryRail({ slides, onDemo }: { slides: ReturnType<typeof buildSlides>; onDemo: () => void }) {
  return (
    <section className="py-section">
      <div className="mx-auto flex max-w-[110rem] flex-wrap items-end justify-between gap-8 px-gutter">
        <SectionHead n="03" kicker="Die Story" title={['Jede Slide', <span key="x">eine <span className="editorial font-normal text-pink">eigene Idee.</span></span>]} />
        <Reveal><button onClick={onDemo} className="group inline-flex items-center gap-3 rounded-full bg-paper px-6 py-3.5 font-semibold text-ink transition hover:bg-white">Demo-Story abspielen <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></button></Reveal>
      </div>
      <div className="no-scrollbar mt-14 flex snap-x snap-mandatory gap-4 overflow-x-auto px-gutter pb-6 tab:gap-6 desk:justify-center">
        {slides.map((s, i) => (
          <Reveal key={s.id} delay={i * 0.06} className="w-[62vw] max-w-[17rem] shrink-0 snap-center tab:w-[15rem]">
            <div className="overflow-hidden rounded-[1.3rem] ring-1 ring-white/10 transition duration-700 ease-[var(--ease-out-expo)] hover:-translate-y-2 hover:rotate-[-1deg]">
              <SlidePreview slide={s} />
            </div>
            <div className="mt-3 font-grotesk text-xs uppercase tracking-[0.14em] text-paper/50">{String(i + 1).padStart(2, '0')} · {s.label}</div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

/* -------------------------------- privacy -------------------------------- */
function Privacy() {
  const points = [
    { i: Cpu, t: 'Verarbeitung im Browser', d: 'Deine Datei wird direkt auf deinem Handy oder Computer ausgewertet. Es gibt keinen Server, der deine Daten sehen könnte.' },
    { i: WifiOff, t: 'Keine Uploads, kein Tracking', d: 'Keine Werbung, keine Cookies, keine Zähler. Die Seite ist technisch so eingestellt, dass sie nichts nach außen schicken kann. Einzige Ausnahme: Profilbilder deiner Kontakte werden über unavatar.io geladen. Dafür gehen nur Benutzernamen raus, keine Nachrichten. Das kannst du vor dem Start oder in der Übersicht abschalten.' },
    { i: EyeOff, t: 'Keine Nachrichtentexte', d: 'Gelesen werden Zeitpunkte, Absender:innen und Nachrichtentypen. Was ihr euch geschrieben habt, wird weder gespeichert noch angezeigt.' },
    { i: Trash2, t: 'Volle Kontrolle', d: 'Standardmäßig wird nichts gespeichert. Speichern auf dem Gerät ist optional und mit einem Klick wieder gelöscht.' },
  ]
  return (
    <section id="privacy" className="relative scroll-mt-20 overflow-hidden border-t border-white/10 py-section">
      <div className="mx-auto grid max-w-[110rem] gap-16 px-gutter lap:grid-cols-[1.1fr_1fr]">
        <div>
          <SectionHead n="04" kicker="Datenschutz" title={['Deine Daten', 'bleiben', <span key="x" className="editorial font-normal text-mint">bei dir.</span>]} />
          <Reveal className="mt-8 max-w-md text-lg leading-relaxed text-paper/60">Instagram Wrapped ist eine statische Website. Du brauchst kein Passwort und musst dich nirgends anmelden. Die Seite funktioniert sogar offline, sobald sie geladen ist.</Reveal>
        </div>
        <ul className="grid gap-px self-end">
          {points.map((p, i) => (
            <Reveal as="li" key={p.t} delay={i * 0.08} className="flex gap-5 border-t border-white/10 py-7">
              <p.i className="mt-1 h-5 w-5 shrink-0 text-mint" />
              <div>
                <h3 className="text-lg font-semibold tracking-tight">{p.t}</h3>
                <p className="mt-1.5 leading-relaxed text-paper/60">{p.d}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* --------------------------------- import -------------------------------- */
function ImportSection({ onReady }: { onReady: Props['onReady'] }) {
  return (
    <section id="import" className="relative scroll-mt-16 overflow-hidden border-t border-white/10 py-section">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[60%] bg-[radial-gradient(60%_60%_at_70%_0%,rgba(255,46,126,0.16),transparent)]" />
      <div className="relative mx-auto grid max-w-[110rem] gap-14 px-gutter lap:grid-cols-[1fr_1.05fr] lap:gap-20">
        <div className="order-2 lap:order-1">
          <SectionHead n="05" kicker="Datenimport" title={['Los geht’s.']} className="hidden lap:block" />
          <Guide />
        </div>
        <div className="order-1 lap:sticky lap:top-28 lap:order-2 lap:self-start">
          <SectionHead n="05" kicker="Datenimport" title={['Los geht’s.']} className="mb-10 lap:hidden" />
          <Importer onReady={onReady} />
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------- help --------------------------------- */
const FAQ: { q: string; a: string }[] = [
  { q: 'Ist das sicher? Bekommt jemand meine Nachrichten zu sehen?', a: 'Nein. Deine Datei wird nur auf deinem eigenen Gerät gelesen und nirgendwohin geschickt. Nachrichtentexte werden nicht einmal gespeichert, wir zählen nur, wann und mit wem du geschrieben hast.' },
  { q: 'Woher kommen die Profilbilder meiner Freunde?', a: 'Instagram packt sie nicht in den Export. Deshalb holen wir die öffentlichen Bilder über den Dienst unavatar.io. Dafür wird nur der Benutzername geschickt. Willst du das nicht, nimm vor dem Start den Haken bei „Profilbilder deiner Kontakte laden“ raus oder schalte es in der Übersicht aus. Klappt es bei jemandem nicht, z. B. weil wir den Benutzernamen nicht sicher erkennen, zeigen wir Initialen.' },
  { q: 'Muss ich mich anmelden oder mein Instagram-Passwort eingeben?', a: 'Nein, niemals. Hier gibt es kein Login. Dein Passwort gibst du nur bei Instagram selbst ein, wenn du dort den Export herunterlädst.' },
  { q: 'Wie lange dauert es, bis ich meine Daten bekomme? Geht das schneller?', a: 'Das entscheidet Instagram, oft Minuten bis wenige Stunden, bei großen Konten auch mal ein paar Tage. Schneller geht es, wenn du weniger anforderst: Zeitraum „Letztes Jahr“, Medienqualität „Niedrig“ und bei „Informationen anpassen“ nur die Punkte aus dem Turbo-Tipp in der Anleitung. Fotos und Videos brauchen wir nicht. Du bekommst eine E-Mail, sobald alles bereit ist.' },
  { q: 'Ich finde die E-Mail von Instagram nicht.', a: 'Schau im Spam-Ordner nach. Du kannst auch einfach wieder über den Link „Export bei Instagram öffnen“ (oben bei Los geht’s) gehen. Dort steht der fertige Export mit einem „Herunterladen“-Knopf.' },
  { q: 'Wo ist die Datei auf meinem iPhone?', a: 'In der App „Dateien“ unter „Downloads“. Wenn du hier auf „Datei auswählen“ tippst, öffnet sich genau diese App. Tippe dort einfach auf die ZIP-Datei.' },
  { q: 'Es kommt eine Fehlermeldung „HTML-Format“.', a: 'Dann hast du beim Export „HTML“ statt „JSON“ gewählt. Fordere den Export einfach noch einmal an und wähle bei „Format“ JSON. Das ist der einzige Fehler, der einen neuen Export braucht.' },
  { q: 'Manche Seiten fehlen in meinem Wrapped.', a: 'Wenn eine Datenart nicht im Export ist (z. B. weil du sie nicht ausgewählt hast), lassen wir die Seite einfach weg, statt dir falsche Zahlen zu zeigen.' },
  { q: 'Woher weißt du, wie lange ich Reels geschaut habe?', a: 'Das ist eine Schätzung. Instagram speichert nicht, wie lange du schaust. Wir zählen die Reels, mit denen du etwas gemacht hast, und rechnen hoch. Wenn du deine Bildschirmzeit kennst, kannst du die Schätzung in der Übersicht genauer machen.' },
  { q: 'Ich höre keine Musik.', a: 'Tippe in der Story oben auf das Lautsprecher-Symbol. Am iPhone muss außerdem der Lautlos-Schalter an der Seite aus sein. Die Musik wird live auf deinem Gerät erzeugt, es wird nichts geladen.' },
  { q: 'Wie lösche ich alles wieder?', a: 'Wenn du nicht „Auf diesem Gerät merken“ angehakt hast, ist alles weg, sobald du die Seite schließt. Sonst tippst du in der Übersicht auf „Alle Daten löschen“.' },
]

function Help() {
  return (
    <section id="hilfe" className="relative scroll-mt-20 border-t border-white/10 py-section">
      <div className="mx-auto grid max-w-[110rem] gap-12 px-gutter lap:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHead n="06" kicker="Hilfe" title={['Fragen?', <span key="x" className="editorial font-normal text-sky">Kein Problem.</span>]} />
          <p className="mt-6 max-w-md text-lg leading-relaxed text-paper/65">Du musst kein Technik-Profi sein. Hier sind die Antworten auf die häufigsten Fragen.</p>
        </div>
        <div className="divide-y divide-white/10 border-y border-white/10">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-[1.05rem] font-semibold leading-snug [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/5 text-xl text-paper/70 transition group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="pb-5 pr-12 leading-relaxed text-paper/70">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

/* --------------------------------- footer -------------------------------- */
function Footer() {
  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto max-w-[110rem] px-gutter py-14">
        <div className="display text-[clamp(3rem,14vw,12rem)] text-white/[0.06]" aria-hidden>Wrapped.</div>
        <div className="mt-10 flex flex-col justify-between gap-6 text-sm text-paper/50 tab:flex-row">
          <Wordmark />
          <p className="max-w-xl">
            Ein unabhängiges Open-Source-Projekt. Nicht verbunden mit, unterstützt oder gesponsert von Instagram oder Meta Platforms, Inc. Instagram ist eine Marke von Meta Platforms, Inc.
          </p>
        </div>
      </div>
    </footer>
  )
}
