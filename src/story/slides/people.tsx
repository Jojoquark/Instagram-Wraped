import { Avatar } from '../../components/Avatar'
import { ContactAvatar } from '../../components/ContactAvatar'
import { useRemoteAvatar } from '../../lib/avatars'
import { motion } from 'motion/react'
import { CountUp } from '../../components/CountUp'
import { formatDay } from '../../lib/analyze/analyze'
import type { Wrapped } from '../../lib/analyze/types'
import { firstName, usePrivacy } from '../../lib/anonymize'
import { fmt, pct } from '../../lib/motion'
import { Footnote, Grow, Kicker, Lines, Rise, Serif, SlideBody } from '../primitives'
import { useStatic } from '../staticContext'

type P = { w: Wrapped }

/* 01 — Intro ------------------------------------------------------------- */
export function IntroSlide({ w }: P) {
  const s = useStatic()
  const { anon } = usePrivacy()
  const y = String(w.year)
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(90% 60% at 15% 5%, #4a0f5f 0%, transparent 60%), radial-gradient(90% 60% at 95% 95%, #6b1030 0%, transparent 60%), #09090b' }}>
      {/* expanding rings */}
      <div className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2">
        {[0, 1, 2, 3].map((i) => (
          <motion.div
            key={i}
            className="absolute left-1/2 top-1/2 rounded-full border"
            style={{ width: `${40 + i * 28}cqw`, height: `${40 + i * 28}cqw`, x: '-50%', y: '-50%', borderColor: ['#ffc93d', '#ff2e7e', '#d40fc2', '#7a3cff'][i] + '55' }}
            initial={s ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.8, delay: 0.15 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
      </div>
      <SlideBody className="justify-between">
        <Rise><Kicker className="text-paper/70">Instagram Wrapped</Kicker></Rise>
        <div className="text-center">
          <Lines
            className="display text-[37cqw] leading-[0.78]"
            lines={[
              <span key="a" className="grad-text">{y.slice(0, 2)}</span>,
              <span key="b" className="grad-text [--g1:#ff2e7e] [--g2:#d40fc2] [--g3:#ffc93d]">{y.slice(2)}</span>,
            ]}
          />
        </div>
        <Rise d={0.7} className="text-center">
          <div className="text-[8.5cqw] leading-[1.05]"><Serif>Dein Jahr. Deine Leute.</Serif></div>
          <div className="text-[8.5cqw] leading-[1.05]"><Serif>Deine Story.</Serif></div>
          {!anon && w.owner.photo && <Avatar src={w.owner.photo} className="mx-auto mt-[3cqh] block h-[16cqw] w-[16cqw]" />}
          {w.owner.username && !anon && <div className={`${w.owner.photo ? 'mt-[1.2cqh]' : 'mt-[3cqh]'} font-grotesk text-[3.4cqw] text-paper/70`}>@{w.owner.username}</div>}
        </Rise>
      </SlideBody>
    </div>
  )
}

/* 02 — Totals ------------------------------------------------------------ */
export function TotalsSlide({ w }: P) {
  const t = w.totals
  const items = [
    t.sent && { v: t.sent.value, a: 'Nachrichten', b: 'geschrieben' },
    t.likes && { v: t.likes.value, a: 'Beiträge', b: 'geliked' },
    t.stories && t.stories.value > 0 && { v: t.stories.value, a: 'Stories', b: 'gepostet' },
    t.saved && { v: t.saved.value, a: 'Beiträge', b: 'gespeichert' },
    t.comments && { v: t.comments.value, a: 'Kommentare', b: 'hinterlassen' },
    t.storyLikes && { v: t.storyLikes.value, a: 'Stories', b: 'geliked' },
  ].filter(Boolean).slice(0, 4) as { v: number; a: string; b: string }[]
  return (
    <div className="slide-root text-ink" style={{ background: 'linear-gradient(170deg, #fff4e0 0%, #ffd6e7 55%, #e4d6ff 100%)' }}>
      <SlideBody>
        <Rise><Kicker className="text-ink/60">{w.year} in Zahlen</Kicker></Rise>
        <Rise d={0.1} className="mt-[2.5cqh] text-[10cqw] leading-[0.95]"><Serif>Dieses Jahr hast du …</Serif></Rise>
        <div className="mt-auto space-y-[2.2cqh]">
          {items.map((it, i) => (
            <Rise key={i} d={0.35 + i * 0.16} className="border-t border-ink/15 pt-[1.6cqh]">
              <div className="flex items-baseline justify-between gap-[3cqw]">
                <CountUp value={it.v} delay={0.4 + i * 0.16} className={`display text-[15cqw] ${['text-pink', 'text-violet', 'text-orange', 'text-magenta'][i]}`} />
                <div className="text-right text-[4.4cqw] leading-tight">
                  <div className="font-semibold">{it.a}</div>
                  <Serif className="text-ink/70">{it.b}</Serif>
                </div>
              </div>
            </Rise>
          ))}
        </div>
      </SlideBody>
    </div>
  )
}

/* 03 — Sent vs received -------------------------------------------------- */
export function MessagesSlide({ w }: P) {
  const sent = w.totals.sent!.value
  const rec = w.totals.received!.value
  const share = sent / Math.max(1, sent + rec)
  const verdict = share > 0.55 ? 'Du schreibst mehr, als du bekommst.' : share < 0.45 ? 'Du bekommst mehr, als du schreibst.' : 'Perfekt ausbalanciert. Fast verdächtig.'
  return (
    <div className="slide-root text-paper" style={{ background: 'linear-gradient(160deg, #a56bff 0%, #7a3cff 40%, #d40fc2 100%)' }}>
      <div className="absolute -right-[30cqw] -top-[20cqw] h-[90cqw] w-[90cqw] rounded-full bg-magenta/60 blur-[18cqw]" />
      <SlideBody>
        <Rise><Kicker className="text-paper/70">Direktnachrichten</Kicker></Rise>
        <div className="mt-[6cqh]">
          <Rise d={0.15}><div className="text-[5cqw]"><Serif>Gesendet</Serif></div></Rise>
          <CountUp value={sent} className="display block text-[22cqw]" delay={0.2} />
        </div>
        <div className="mt-[3cqh]">
          <Rise d={0.35}><div className="text-[5cqw]"><Serif>Empfangen</Serif></div></Rise>
          <CountUp value={rec} className="display block text-[22cqw] text-paper/45" delay={0.4} />
        </div>
        <div className="mt-auto">
          <div className="relative h-[2.4cqw] w-full overflow-hidden rounded-full bg-paper/20">
            <Grow pct={share} d={0.6} className="absolute inset-y-0 left-0 rounded-full bg-paper" />
          </div>
          <div className="mt-[1.4cqh] flex justify-between font-grotesk text-[3cqw] text-paper/70">
            <span>du {pct(share)}</span><span>andere {pct(1 - share)}</span>
          </div>
          <Rise d={0.9} className="mt-[3cqh] text-[6.6cqw] font-semibold leading-[1.05] tracking-tight">{verdict}</Rise>
          {w.dms && <Footnote className="mt-[1.5cqh]">in {fmt(w.dms.activeChats.value)} aktiven Chats</Footnote>}
        </div>
      </SlideBody>
    </div>
  )
}

/* 04 — #1 person --------------------------------------------------------- */
export function SpouseSlide({ w }: P) {
  const { n, anon } = usePrivacy()
  const c = w.dms!.contacts[0]
  const theirPhoto = useRemoteAvatar(anon ? undefined : c.username)
  const photos = anon ? [undefined, undefined] : [w.owner.photo, theirPhoto ?? undefined]
  const all = (w.totals.sent?.value ?? 0) + (w.totals.received?.value ?? 0)
  const name = n(c.name)
  const [first, ...rest] = name.split(' ')
  const s = useStatic()
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(120% 80% at 80% 0%, #ff6b1a 0%, transparent 55%), radial-gradient(120% 90% at 0% 100%, #7a3cff 0%, transparent 60%), #ff2e7e' }}>
      {/* two linked rings */}
      <div className="absolute right-[7cqw] top-[22cqh] flex">
        {[0, 1].map((i) => (
          <motion.div
            key={i}
            className="relative h-[26cqw] w-[26cqw] overflow-hidden rounded-full border-[2.2cqw] border-paper/90"
            style={{ marginLeft: i ? '-9cqw' : 0, zIndex: i }}
            initial={s ? false : { x: i ? 40 : -40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 1.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {photos[i] && <img src={photos[i]} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />}
          </motion.div>
        ))}
      </div>
      <SlideBody>
        <Rise><Kicker className="text-paper/80">Dein Instagram-Ehepartner</Kicker></Rise>
        <div className="mt-auto">
          <Lines
            className="display break-words text-[19cqw]"
            d={0.2}
            lines={[first, ...(rest.length ? [rest.join(' ')] : [])].map((x, i) => (
              <span key={i} className={i ? 'text-[0.55em] text-paper/80' : ''}>{x}</span>
            ))}
          />
          <Rise d={0.7} className="mt-[4cqh] flex items-end gap-[4cqw]">
            <CountUp value={c.total} delay={0.7} className="display text-[16cqw]" />
            <div className="pb-[1.5cqw] text-[4.2cqw] leading-tight">Nachrichten<br /><Serif>hin und her</Serif></div>
          </Rise>
          <Rise d={0.95} className="mt-[3cqh] grid grid-cols-2 gap-[4cqw] border-t border-paper/30 pt-[2cqh] text-[3.6cqw]">
            <div><div className="display text-[8cqw]">{pct(c.total / Math.max(1, all))}</div>aller deiner Nachrichten</div>
            {c.streak >= 3 ? (
              <div><div className="display text-[8cqw]">{c.streak}</div>Tage am Stück</div>
            ) : (
              <div><div className="display text-[8cqw]">{fmt(c.bestDay.count)}</div>am {formatDay(c.bestDay.day)}</div>
            )}
          </Rise>
        </div>
      </SlideBody>
    </div>
  )
}

/* 05 — Top 5 ------------------------------------------------------------- */
const ROW_COLORS = ['#ff2e7e', '#ff6b1a', '#ffc93d', '#2ee6a6', '#4d7cff']
export function Top5Slide({ w }: P) {
  const { n } = usePrivacy()
  const top = w.dms!.contacts.slice(0, 5)
  const max = top[0].total
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(100% 50% at 0% 100%, #ff2e7e55 0%, transparent 60%), linear-gradient(180deg, #0f1440 0%, #1a0b2e 55%, #09090b 100%)' }}>
      <SlideBody>
        <Rise><Kicker className="text-paper/60">Deine Top {top.length}</Kicker></Rise>
        <Lines d={0.1} className="display mt-[2cqh] text-[13cqw]" lines={['Die Leute,', <span key="x">die <Serif className="font-normal tracking-normal">zählen.</Serif></span>]} />
        <div className="mt-auto space-y-[2.4cqh]">
          {top.map((c, i) => (
            <Rise key={c.name} d={0.35 + i * 0.12} x={-20} y={0}>
              <div className="flex items-baseline gap-[3.5cqw]">
                <span className="display outline-text w-[10cqw] text-[12cqw]" style={{ color: ROW_COLORS[i] }}>{i + 1}</span>
                <ContactAvatar name={c.name} username={c.username} ring={false} className="h-[10cqw] w-[10cqw] self-center" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-[2cqw]">
                    <span className="truncate text-[6cqw] font-semibold tracking-tight">{n(c.name)}</span>
                    <span className="tabular font-grotesk text-[3.4cqw] text-paper/60">{fmt(c.total)}</span>
                  </div>
                  <div className="mt-[0.8cqh] h-[1cqw] w-full rounded-full bg-paper/10">
                    <Grow pct={c.total / max} d={0.5 + i * 0.12} className="h-full rounded-full" style={{ background: ROW_COLORS[i] }} />
                  </div>
                </div>
              </div>
            </Rise>
          ))}
        </div>
      </SlideBody>
    </div>
  )
}

/* 06 — Reels ------------------------------------------------------------- */
export function ReelsSlide({ w }: P) {
  const { n } = usePrivacy()
  const d = w.dms!
  const s = useStatic()
  const dealer = d.topReelSender
  const target = d.topReelReceiver
  return (
    <div className="slide-root text-ink" style={{ background: 'linear-gradient(155deg, #ffd23d 0%, #ff8a1a 45%, #ff3d7e 100%)' }}>
      {/* fanned reel cards */}
      <div className="absolute right-[-8cqw] top-[19cqh] h-[56cqw] w-[36cqw]">
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.div
            key={i}
            className="absolute inset-0 rounded-[4cqw] border-[0.6cqw] border-ink/80"
            style={{ background: ['#ffc93d', '#ff2e7e', '#7a3cff', '#09090b', '#f4f1ea'][i], transformOrigin: '50% 120%' }}
            initial={s ? false : { rotate: 0, opacity: 0 }}
            animate={{ rotate: -24 + i * 9, opacity: 1 }}
            transition={{ duration: 1.3, delay: 0.1 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
          >
            {i === 4 && (
              <div className="absolute inset-0 grid place-items-center">
                <div className="h-0 w-0 border-y-[5cqw] border-l-[8cqw] border-y-transparent border-l-ink" />
              </div>
            )}
          </motion.div>
        ))}
      </div>
      <SlideBody>
        <Rise><Kicker className="text-ink/70">Reels in deinen Chats</Kicker></Rise>
        <div className="mt-auto">
          <Rise d={0.2}><div className="text-[6cqw]"><Serif>Du hast</Serif></div></Rise>
          <CountUp value={d.reelsReceived.value} className="display block text-[25cqw]" delay={0.25} />
          <Rise d={0.4} className="text-[6cqw] font-semibold leading-tight tracking-tight">Reels bekommen und <span className="tabular">{fmt(d.reelsSent.value)}</span> verschickt.</Rise>
          <div className="mt-[4cqh] grid gap-[1.6cqh] border-t border-ink/25 pt-[2cqh]">
            {dealer && (
              <Rise d={0.65} className="flex items-baseline justify-between gap-[3cqw]">
                <span className="text-[3.6cqw]"><Serif>Reel-Lieferant:in des Jahres</Serif></span>
                <span className="truncate text-right text-[5.4cqw] font-bold tracking-tight">{firstName(n(dealer.name))} · {fmt(dealer.reelsReceived)}</span>
              </Rise>
            )}
            {target && (
              <Rise d={0.8} className="flex items-baseline justify-between gap-[3cqw]">
                <span className="text-[3.6cqw]"><Serif>Bekommt die meisten von dir</Serif></span>
                <span className="truncate text-right text-[5.4cqw] font-bold tracking-tight">{firstName(n(target.name))} · {fmt(target.reelsSent)}</span>
              </Rise>
            )}
          </div>
          <Footnote className="mt-[2cqh]">Gezählt werden geteilte Reel-Links. Angesehene Reels exportiert Instagram nicht.</Footnote>
        </div>
      </SlideBody>
    </div>
  )
}
