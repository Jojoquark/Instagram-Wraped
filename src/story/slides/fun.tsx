import { Avatar } from '../../components/Avatar'
import { ContactAvatar } from '../../components/ContactAvatar'
import { motion } from 'motion/react'
import { CountUp } from '../../components/CountUp'
import { Mark } from '../../components/Logo'
import { MONTHS } from '../../lib/analyze/analyze'
import type { Award, Wrapped } from '../../lib/analyze/types'
import { anonText, firstName, usePrivacy } from '../../lib/anonymize'
import { fmt } from '../../lib/motion'
import { Footnote, GeneratedCover, Grow, Kicker, Lines, Rise, Serif, SlideBody } from '../primitives'
import { useStatic } from '../staticContext'

type P = { w: Wrapped }

/* Creators marquee ---------------------------------------------------------- */
export function CreatorsSlide({ w }: P) {
  const { n } = usePrivacy()
  const s = useStatic()
  const c = w.creators!
  const list = c.shared.length >= 3 ? c.shared : c.liked
  const label = c.shared.length >= 3 ? 'in deinen Chats geteilt' : 'Beiträge von dir geliked'
  const top = list[0]
  const rows = [list.slice(0, 4), list.slice(2, 6), list.slice(1, 5)]
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(90% 55% at 100% 0%, #d40fc2 0%, transparent 60%), radial-gradient(90% 60% at 0% 100%, #3d8bff 0%, transparent 60%), linear-gradient(170deg, #1a0b2e, #09090b)' }}>
      <div className="absolute inset-x-0 top-[16cqh] -rotate-6 space-y-[2cqh] opacity-90">
        {rows.map((r, i) => (
          <div key={i} className="overflow-hidden whitespace-nowrap">
            <motion.div
              className="inline-flex gap-[5cqw]"
              animate={s ? undefined : { x: i % 2 ? ['-50%', '0%'] : ['0%', '-50%'] }}
              transition={{ duration: 22 + i * 4, ease: 'linear', repeat: Infinity }}
            >
              {[...r, ...r, ...r, ...r].map((x, j) => (
                <span key={j} className={`display text-[11cqw] ${i === 1 ? 'outline-text text-pink' : j % 2 ? 'text-paper/25' : 'text-paper/80'}`}>
                  {n('@' + x.name)}
                </span>
              ))}
            </motion.div>
          </div>
        ))}
      </div>
      <SlideBody>
        <Rise><Kicker className="text-paper/60">Deine Feed-Ikonen</Kicker></Rise>
        <div className="mt-auto rounded-none border-t border-paper/20 pt-[2cqh]">
          <Rise d={0.3} className="flex items-center gap-[3cqw] text-[4.6cqw]"><ContactAvatar name={'@' + top.name} username={top.name} className="h-[14cqw] w-[14cqw]" /><Serif>Nummer eins:</Serif></Rise>
          <Lines d={0.4} className="display mt-[1cqh] break-all text-[12cqw] text-sun" lines={[n('@' + top.name)]} />
          <Rise d={0.6} className="mt-[1.5cqh] text-[5cqw] font-semibold tracking-tight"><span className="tabular">{fmt(top.count)}</span>× {label}</Rise>
          <ol className="mt-[3cqh] space-y-[1cqh]">
            {list.slice(1, 5).map((x, i) => (
              <Rise key={x.name} d={0.75 + i * 0.08} className="flex justify-between font-grotesk text-[3.6cqw] text-paper/75">
                <span className="truncate">{i + 2}. {n('@' + x.name)}</span>
                <span className="tabular">{fmt(x.count)}</span>
              </Rise>
            ))}
          </ol>
        </div>
      </SlideBody>
    </div>
  )
}

/* Music --------------------------------------------------------------------- */
export function MusicSlide({ w }: P) {
  const s = useStatic()
  const m = w.music!
  const top = m.artists[0]
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(100% 60% at 50% 0%, #1f3d2e 0%, #0b0f0c 70%)' }}>
      <SlideBody>
        <Rise><Kicker className="text-mint">Dein Musikjahr auf Instagram</Kicker></Rise>
        <div className="relative mt-[3cqh] h-[50cqw]">
          {/* vinyl sliding out of the generated sleeve */}
          <motion.div
            className="absolute left-[14cqw] top-[2cqw] h-[46cqw] w-[46cqw] rounded-full"
            style={{ background: 'repeating-radial-gradient(circle, #111 0 0.5cqw, #1c1c1c 0.5cqw 0.9cqw)', boxShadow: '0 0 0 0.4cqw #000' }}
            initial={s ? false : { x: 0, rotate: 0 }}
            animate={{ x: '24cqw', rotate: 200 }}
            transition={{ duration: 1.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="absolute inset-[34%] rounded-full bg-gradient-to-br from-mint to-sky" />
          </motion.div>
          <Rise className="absolute left-0 top-0 h-[50cqw] w-[50cqw] shadow-2xl"><GeneratedCover name={top.name} className="h-full w-full" /></Rise>
        </div>
        <Lines d={0.4} className="display mt-[3cqh] text-[13cqw]" lines={[top.name]} />
        <Rise d={0.55} className="text-[4cqw] text-paper/70">
          {top.count > 0 ? <>{fmt(top.count)} Interaktionen · {top.genre}</> : <>Du folgst · {top.genre}</>}
        </Rise>
        <div className="mt-auto">
          <div className="space-y-[1cqh]">
            {m.artists.slice(1, 5).map((a, i) => (
              <Rise key={a.id} d={0.7 + i * 0.08} className="flex items-baseline justify-between border-b border-paper/10 pb-[0.8cqh]">
                <span className="text-[5cqw] font-semibold tracking-tight">{i + 2}. {a.name}</span>
                <span className="font-grotesk text-[2.8cqw] text-paper/60">{a.genre}{a.follows ? ' · du folgst' : ''}</span>
              </Rise>
            ))}
          </div>
          <Rise d={1.1} className="mt-[2cqh] flex flex-wrap gap-[1.5cqw]">
            {m.genres.slice(0, 4).map((g) => (
              <span key={g.name} className="rounded-full border border-mint/50 px-[2.6cqw] py-[0.8cqw] font-grotesk text-[2.8cqw] text-mint">{g.name}</span>
            ))}
          </Rise>
          <Footnote className="mt-[2cqh]">Basierend auf geteilten Reels, Likes und gefolgten Accounts: Instagram-Interaktionen, keine Hördaten.</Footnote>
        </div>
      </SlideBody>
    </div>
  )
}

/* Emoji --------------------------------------------------------------------- */
export function EmojiSlide({ w }: P) {
  const e = w.emojis!
  const s = useStatic()
  const top = e.top[0]
  return (
    <div className="slide-root text-paper" style={{ background: 'linear-gradient(165deg, #3dc8ff 0%, #3d8bff 35%, #7a3cff 75%, #2b0d6b 100%)' }}>
      <SlideBody>
        <Rise><Kicker className="text-paper/80">Dein Emoji des Jahres</Kicker></Rise>
        <div className="grid flex-1 place-items-center">
          <motion.div
            className="text-[52cqw] leading-none"
            initial={s ? false : { scale: 0.2, rotate: -25, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 120, damping: 11, delay: 0.2 }}
          >
            {top.name}
          </motion.div>
        </div>
        <Rise d={0.5} className="text-[7cqw] font-semibold leading-tight tracking-tight">
          <span className="tabular">{fmt(top.count)}</span>× benutzt. <Serif className="font-normal">Das sagt eigentlich alles.</Serif>
        </Rise>
        <Rise d={0.7} className="mt-[3cqh] flex justify-between border-t border-paper/30 pt-[2cqh]">
          {e.top.slice(1, 6).map((x) => (
            <div key={x.name} className="text-center">
              <div className="text-[10cqw] leading-none">{x.name}</div>
              <div className="tabular mt-[0.8cqh] font-grotesk text-[2.8cqw] text-paper/80">{fmt(x.count)}</div>
            </div>
          ))}
        </Rise>
        <Footnote className="mt-[1.5cqh]">Aus deinen Nachrichten und Reaktionen. Inhalte werden nicht gespeichert.</Footnote>
      </SlideBody>
    </div>
  )
}

/* Awards -------------------------------------------------------------------- */
/** Picks awards for one slide, preferring different people so the story stays varied. */
export function pickAwards(awards: Award[], skip: string[] = [], count = 4) {
  const used = new Set<string>()
  const out: Award[] = []
  for (const a of awards) {
    if (skip.includes(a.id) || used.has(a.name)) continue
    out.push(a)
    used.add(a.name)
    if (out.length === count) break
  }
  return out
}

export function AwardsSlide({ awards, title, tone }: { awards: Award[]; title: string; tone: 'paper' | 'ink' }) {
  const { n } = usePrivacy()
  const dark = tone === 'ink'
  const accents = ['text-pink', 'text-violet', 'text-orange', 'text-magenta']
  return (
    <div className={`slide-root ${dark ? 'text-paper' : 'text-ink'}`} style={{ background: dark ? 'radial-gradient(100% 60% at 100% 0%, #d40fc2 0%, transparent 55%), linear-gradient(170deg, #1a0b2e, #09090b)' : 'linear-gradient(165deg, #fff8e6 0%, #ffe0ee 55%, #e8dcff 100%)' }}>
      <SlideBody>
        <Rise><Kicker className={dark ? 'text-paper/60' : 'text-ink/60'}>Die Auszeichnungen</Kicker></Rise>
        <Lines d={0.1} className="display mt-[1.5cqh] text-[12cqw]" lines={[title]} />
        <div className="mt-auto space-y-[2.6cqh]">
          {awards.map((a, i) => (
            <Rise key={a.id} d={0.3 + i * 0.15} className={`border-t pt-[1.4cqh] ${dark ? 'border-paper/15' : 'border-ink/15'}`}>
              <div className={`text-[4cqw] ${dark ? 'text-paper/70' : 'text-ink/70'}`}><Serif>{a.title}</Serif></div>
              <div className="mt-[0.6cqh] flex items-center justify-between gap-[3cqw]">
                {a.id !== 'quiet' && <ContactAvatar name={a.name} username={a.username} className="h-[11cqw] w-[11cqw]" />}
                <span className={`min-w-0 flex-1 truncate text-[7.4cqw] font-bold tracking-tight ${accents[i % 4]}`}>{a.id === 'quiet' ? a.name : a.name.startsWith('@') ? n(a.name) : firstName(n(a.name))}</span>
                <span className="tabular shrink-0 display text-[7cqw]">{a.value}</span>
              </div>
              <div className={`font-grotesk text-[2.8cqw] ${dark ? 'text-paper/55' : 'text-ink/55'}`}>{a.detail}</div>
            </Rise>
          ))}
        </div>
      </SlideBody>
    </div>
  )
}

/* Red flags ----------------------------------------------------------------- */
export function FlagsSlide({ w }: P) {
  const s = useStatic()
  const { n } = usePrivacy()
  return (
    <div className="slide-root text-paper" style={{ background: 'linear-gradient(160deg, #ff5a3b 0%, #ff2e7e 50%, #8a0f4a 100%)' }}>
      <SlideBody>
        <Rise><Kicker className="text-paper/80">Wir müssen reden</Kicker></Rise>
        <div className="mt-[2cqh] flex items-end gap-[3cqw]">
          <Lines d={0.1} className="display text-[19cqw]" lines={['Red', 'Flags']} />
          <motion.span
            className="mb-[2cqw] text-[19cqw] leading-none"
            initial={s ? false : { rotate: -40, scale: 0 }}
            animate={{ rotate: [-40, 12, 0], scale: 1 }}
            transition={{ duration: 0.9, delay: 0.4 }}
          >
            🚩
          </motion.span>
        </div>
        <ol className="mt-auto space-y-[2cqh]">
          {w.redFlags.slice(0, 4).map((f, i) => (
            <Rise key={i} d={0.5 + i * 0.14} className="flex gap-[3cqw] border-t border-paper/30 pt-[1.4cqh]">
              <span className="font-grotesk text-[3cqw] text-paper/70">0{i + 1}</span>
              <span className="text-[4.6cqw] font-semibold leading-[1.15] tracking-tight">{anonText(f.text, f.names, n)}</span>
            </Rise>
          ))}
        </ol>
      </SlideBody>
    </div>
  )
}

/* Personality ---------------------------------------------------------------- */
export function PersonaSlide({ w }: P) {
  const s = useStatic()
  const p = w.personality
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(120% 70% at 50% 0%, #7a3cff 0%, #2b0d6b 45%, #09090b 100%)' }}>
      <motion.div
        className="absolute left-1/2 top-[30%] h-[150cqw] w-[150cqw] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-90 blur-[10cqw]"
        style={{ background: 'conic-gradient(from 0deg, #ffc93d, #ff6b1a, #ff2e7e, #d40fc2, #7a3cff, #4d7cff, #ffc93d)' }}
        animate={s ? undefined : { rotate: 360 }}
        transition={{ duration: 18, ease: 'linear', repeat: Infinity }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ink/30 to-ink" />
      <SlideBody>
        <Rise><Kicker className="text-paper/80">Deine Instagram-Persönlichkeit</Kicker></Rise>
        <div className="mt-[10cqh]">
          <Rise d={0.2} className="text-[6cqw]"><Serif>Du bist …</Serif></Rise>
          <Lines d={0.5} stagger={0.12} className="display mt-[1cqh] text-[17cqw]" lines={p.title.split(' ').reduce<string[]>((acc, _word, i, arr) => (i % 2 === 0 ? [...acc, arr.slice(i, i + 2).join(' ')] : acc), [])} />
        </div>
        <Rise d={0.9} className="mt-[2.5cqh] max-w-[80cqw] text-[6cqw] leading-[1.1]"><Serif>{p.tagline}</Serif></Rise>
        <div className="mt-auto space-y-[1.4cqh]">
          {p.scores.slice(0, 3).map((x, i) => (
            <Rise key={x.id} d={1.1 + i * 0.1}>
              <div className="flex justify-between font-grotesk text-[3cqw]">
                <span className={i === 0 ? 'font-bold' : 'text-paper/70'}>{x.title}</span>
                <span className="tabular text-paper/70">{Math.round(x.score * 100)}</span>
              </div>
              <div className="mt-[0.6cqh] h-[0.9cqw] rounded-full bg-paper/15">
                <Grow pct={x.score} d={1.2 + i * 0.1} className={`h-full rounded-full ${i === 0 ? 'bg-paper' : 'bg-paper/50'}`} />
              </div>
              <div className="mt-[0.4cqh] font-grotesk text-[2.8cqw] text-paper/65">{x.reason}</div>
            </Rise>
          ))}
        </div>
      </SlideBody>
    </div>
  )
}

/* Share card / summary --------------------------------------------------------- */
export function CardSlide({ w }: P) {
  const { n, anon } = usePrivacy()
  const top = w.dms?.contacts.slice(0, 5) ?? []
  const accounts = (w.creators?.shared.length ? w.creators.shared : w.creators?.liked ?? []).slice(0, 5)
  const stats = [
    w.totals.sent && { k: 'Nachrichten', v: w.totals.sent.value },
    w.totals.likes && { k: 'Likes', v: w.totals.likes.value },
    w.totals.stories && w.totals.stories.value > 0 && { k: 'Stories', v: w.totals.stories.value },
    w.dms && { k: 'Reels bekommen', v: w.dms.reelsReceived.value },
    w.activity && { k: 'Aktive Tage', v: w.activity.activeDays.value },
    w.totals.saved && { k: 'Gespeichert', v: w.totals.saved.value },
  ].filter(Boolean).slice(0, 4) as { k: string; v: number }[]
  return (
    <div className="slide-root text-paper" style={{ background: 'linear-gradient(170deg, #ff2e7e 0%, #d40fc2 30%, #7a3cff 62%, #09090b 100%)' }}>
      <SlideBody className="!pt-[11cqh]">
        <Rise className="flex items-center justify-between">
          <span className="flex items-center gap-[2cqw]"><Mark className="h-[6cqw] w-[6cqw]" /><span className="font-grotesk text-[3cqw] uppercase tracking-[0.16em]">Wrapped {w.year}</span></span>
          {!anon && (w.owner.username || w.owner.photo) && (
            <span className="flex items-center gap-[1.8cqw] font-grotesk text-[3cqw] text-paper/85">
              {w.owner.username && <>@{w.owner.username}</>}
              <Avatar src={w.owner.photo} className="h-[9cqw] w-[9cqw]" />
            </span>
          )}
        </Rise>
        <Rise d={0.15} className="mt-[3cqh]">
          <div className="text-[4cqw] text-paper/80"><Serif>Persönlichkeit</Serif></div>
          <div className="display text-[12.5cqw]">{w.personality.title}</div>
        </Rise>
        <div className="mt-[3cqh] grid grid-cols-2 gap-[5cqw]">
          {top.length > 0 && (
            <Rise d={0.3}>
              <div className="mb-[1cqh] font-grotesk text-[2.8cqw] uppercase tracking-[0.14em] text-paper/70">Top-Kontakte</div>
              <ol className="space-y-[0.6cqh] text-[4.2cqw] font-semibold leading-tight">
                {top.map((c, i) => <li key={c.name} className="truncate"><span className="tabular mr-[1.5cqw] text-paper/60">{i + 1}</span>{firstName(n(c.name))}</li>)}
              </ol>
            </Rise>
          )}
          {accounts.length > 0 && (
            <Rise d={0.4}>
              <div className="mb-[1cqh] font-grotesk text-[2.8cqw] uppercase tracking-[0.14em] text-paper/70">Top-Accounts</div>
              <ol className="space-y-[0.6cqh] text-[4.2cqw] font-semibold leading-tight">
                {accounts.map((c, i) => <li key={c.name} className="truncate"><span className="tabular mr-[1.5cqw] text-paper/60">{i + 1}</span>{n('@' + c.name)}</li>)}
              </ol>
            </Rise>
          )}
        </div>
        <div className="mt-auto grid grid-cols-2 gap-x-[5cqw] gap-y-[2.5cqh] border-t border-paper/25 pt-[2.5cqh]">
          {stats.map((s, i) => (
            <Rise key={s.k} d={0.5 + i * 0.08}>
              <div className="font-grotesk text-[2.8cqw] uppercase tracking-[0.14em] text-paper/70">{s.k}</div>
              <CountUp value={s.v} className="display text-[11cqw]" delay={0.5 + i * 0.08} />
            </Rise>
          ))}
        </div>
        {w.activity && (
          <Rise d={0.8} className="mt-[2cqh] text-[3.6cqw] text-paper/80">
            <Serif>Peak-Monat:</Serif> <b>{MONTHS[w.activity.peakMonth.value]}</b> · <Serif>Peak-Stunde:</Serif> <b>{w.activity.peakHour.value}:00</b>
          </Rise>
        )}
      </SlideBody>
    </div>
  )
}

/* Outro ----------------------------------------------------------------------- */
export function OutroSlide({ w }: P) {
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(90% 60% at 50% 110%, #ff2e7e 0%, transparent 65%), radial-gradient(80% 55% at 0% 0%, #7a3cff 0%, transparent 60%), radial-gradient(70% 50% at 100% 20%, #ff7a1a 0%, transparent 60%), #09090b' }}>
      <SlideBody className="justify-center">
        <Rise><Kicker className="text-paper/60">Das war&apos;s</Kicker></Rise>
        <Lines d={0.15} className="display mt-[2cqh] text-[22cqw]" lines={['Das war', <span key="y" className="bg-gradient-to-r from-sun via-pink to-violet bg-clip-text text-transparent">{w.year}.</span>]} />
        <Rise d={0.6} className="mt-[4cqh] max-w-[78cqw] text-[6.4cqw] leading-[1.12]">
          <Serif>Danke an alle, die dir Reels geschickt, Stories geliked und um 3 Uhr nachts zurückgeschrieben haben.</Serif>
        </Rise>
        <Rise d={0.9} className="mt-[5cqh] font-grotesk text-[3.2cqw] text-paper/60">
          Tippe auf „Teilen“, um deine Lieblingsslides als Bild zu speichern.
        </Rise>
      </SlideBody>
    </div>
  )
}

