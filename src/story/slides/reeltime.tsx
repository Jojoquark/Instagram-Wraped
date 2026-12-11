import { motion } from 'motion/react'
import { actVerbs, fmtEvery, formatDay, formatDuration } from '../../lib/analyze/analyze'
import type { Wrapped } from '../../lib/analyze/types'
import { ContactAvatar } from '../../components/ContactAvatar'
import { CountUp } from '../../components/CountUp'
import { fmt } from '../../lib/motion'
import { usePrivacy } from '../../lib/anonymize'
import { Footnote, Kicker, Lines, Rise, Serif, SlideBody } from '../primitives'
import { useStatic } from '../staticContext'

const fmt1 = (x: number) => (x < 10 ? Math.round(x * 10) / 10 : Math.round(x)).toLocaleString('de-DE')

/** Reel watch time: always presented as an estimate, with its basis spelled out. */
export function ReelTimeSlide({ w }: { w: Wrapped }) {
  const s = useStatic()
  const rt = w.reelTime!
  const { minutes, basis } = rt.best
  const d = formatDuration(minutes)
  const numText = (basis === 'lower' ? '' : '≈') + d.value
  const numSize = numText.length <= 4 ? 'text-[34cqw]' : numText.length <= 6 ? 'text-[26cqw]' : 'text-[20cqw]'
  const perDay = minutes / rt.days
  const basisText =
    basis === 'manual'
      ? 'Berechnet aus deiner Bildschirmzeit-Angabe.'
      : basis === 'activity'
        ? `Hochgerechnet aus ${rt.fromActivity!.value.acted.toLocaleString('de-DE')} Reels, die du ${actVerbs(rt.fromActivity!.value)} hast. ${rt.fromActivity!.value.source === 'measured' ? 'Gemessen an deinem Reel-Verlauf' : rt.fromActivity!.value.source === 'user' ? 'Laut deiner Angabe' : 'Annahme'}: Das passiert bei etwa jedem ${fmtEvery(rt.fromActivity!.value.actEvery)}. Reel.`
      : basis === 'rate'
        ? `Hochgerechnet aus deinem Verlauf vom ${formatDay(rt.rate!.value.from)} bis ${formatDay(rt.rate!.value.to)}.`
        : 'Mindestens: nur Reels, die du verschickt, geliked oder gespeichert hast.'
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(90% 60% at 85% 20%, #5b1a8f 0%, #1a0b2e 55%, #0b0614 100%)' }}>
      {/* doomscroll phone */}
      <div className="absolute right-[7cqw] top-[13cqh] h-[40cqw] w-[23cqw] overflow-hidden rounded-[4cqw] border-[0.6cqw] border-paper/30">
        <motion.div
          className="flex flex-col gap-[1.4cqw] p-[1.4cqw]"
          animate={s ? undefined : { y: ['0%', '-50%'] }}
          transition={{ duration: 6, ease: 'linear', repeat: Infinity }}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="aspect-[9/16] w-full shrink-0 rounded-[2cqw]" style={{ background: ['#ff2e7e', '#ffc93d', '#7a3cff', '#ff6b1a', '#2ee6a6', '#4d7cff'][i % 6], opacity: 0.85 }} />
          ))}
        </motion.div>
      </div>
      <SlideBody>
        <Rise><Kicker className="text-paper/80">Deine Reel-Zeit · geschätzt</Kicker></Rise>
        <div className="mt-auto">
          <Rise d={0.1} className="text-[6cqw]"><Serif>Du hast {basis === 'lower' ? 'mindestens' : 'ungefähr'}</Serif></Rise>
          <Lines d={0.2} className={`display text-sun ${numSize}`} lines={[<span key="v">{numText}</span>]} />
          <Rise d={0.45} className="text-[7cqw] font-semibold leading-tight tracking-tight">{d.unit} Reels geschaut.</Rise>
          <Rise d={0.7} className="mt-[3.5cqh] grid grid-cols-2 gap-[4cqw] border-t border-paper/25 pt-[2cqh]">
            <div><div className="display text-[9cqw]">{fmt1(perDay)}</div><div className="text-[3.6cqw] text-paper/80">Minuten pro Tag</div></div>
            {minutes >= 1440 ? (
              <div><div className="display text-[9cqw]">{fmt1(minutes / 1440)}</div><div className="text-[3.6cqw] text-paper/80">Tage am Stück</div></div>
            ) : (
              <div><div className="display text-[9cqw]">{fmt1(minutes / 120)}</div><div className="text-[3.6cqw] text-paper/80">Spielfilme lang</div></div>
            )}
          </Rise>
          <Rise d={0.85} className="mt-[2cqh] text-[3.8cqw] leading-snug text-paper/85">{basisText}</Rise>
          <Footnote className="mt-[1.5cqh]">Instagram speichert nicht, wie lange du schaust. Diese Zahl ist eine Schätzung mit Ø {rt.prefs.secPerReel} Sek. pro Reel. In der Übersicht kannst du sie genauer machen.</Footnote>
        </div>
      </SlideBody>
    </div>
  )
}

/* Reel count: how many reels, and what you did with them -------------------------- */
const CARD_COLORS = ['#ffc93d', '#ff7a1a', '#ffffff', '#d40fc2', '#7a3cff', '#3dc8ff']
export function ReelCountSlide({ w }: { w: Wrapped }) {
  const s = useStatic()
  const { n } = usePrivacy()
  const rt = w.reelTime!
  const count = rt.best.count
  const lower = rt.best.basis === 'lower'
  const perDay = count / rt.days
  // a swipe moves the thumb roughly 8 cm
  const km = (count * 0.08) / 1000
  const f = rt.funnel
  const rows = [
    { k: 'geliked', v: f.liked, c: '#ffe14d' },
    { k: 'gespeichert', v: f.saved, c: '#ffffff' },
    { k: 'verschickt', v: f.sent, c: '#9ff0ff' },
  ].filter((r) => r.v > 0)
  const top = rt.topWatched[0]
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(80% 50% at 100% 0%, #ffc93d 0%, transparent 55%), linear-gradient(160deg, #ff7a1a 0%, #ff2e7e 40%, #7a1fd4 85%, #2b0d6b 100%)' }}>
      {/* endless stream of reel cards drifting upwards */}
      <div aria-hidden className="absolute inset-y-0 right-[-6cqw] flex w-[46cqw] rotate-[8deg] gap-[2.5cqw] opacity-60">
        {[0, 1].map((col) => (
          <motion.div
            key={col}
            className="flex flex-1 flex-col gap-[2.5cqw]"
            style={{ marginTop: col ? '-20cqw' : 0 }}
            animate={s ? undefined : { y: ['0%', '-50%'] }}
            transition={{ duration: col ? 9 : 12, ease: 'linear', repeat: Infinity }}
          >
            {Array.from({ length: 16 }, (_, i) => (
              <div key={i} className="aspect-[9/16] w-full shrink-0 rounded-[2.5cqw]" style={{ background: `linear-gradient(160deg, ${CARD_COLORS[(i + col * 2) % 6]}, ${CARD_COLORS[(i + col * 2 + 3) % 6]})`, opacity: 0.55 }} />
            ))}
          </motion.div>
        ))}
      </div>
      <SlideBody>
        <Rise><Kicker className="text-paper/85">Reels · {lower ? 'mindestens' : 'geschätzt'}</Kicker></Rise>
        <div className="mt-auto">
          <Rise d={0.1} className="text-[6cqw]"><Serif>Du hast {lower ? 'mindestens' : 'ungefähr'}</Serif></Rise>
          <div className="display mt-[1cqh] text-[22cqw] leading-[0.9] drop-shadow-[0_1cqw_4cqw_rgba(0,0,0,.25)]">
            {!lower && <span className="text-[0.6em]">≈</span>}<CountUp value={count} delay={0.3} duration={2.2} />
          </div>
          <Rise d={0.5} className="text-[7cqw] font-semibold leading-tight tracking-tight">Reels gesehen.</Rise>
          <Rise d={0.8} className="mt-[3cqh] grid grid-cols-2 gap-[4cqw] border-t border-paper/30 pt-[2cqh]">
            <div><div className="display text-[9cqw]">{fmt1(perDay)}</div><div className="text-[3.6cqw] text-paper/85">pro Tag</div></div>
            <div><div className="display text-[9cqw]">{fmt1(km)} km</div><div className="text-[3.6cqw] text-paper/85">mit dem Daumen gewischt</div></div>
          </Rise>
          {rows.length > 0 && (
            <Rise d={1.05} className="mt-[2.5cqh] rounded-[4cqw] bg-black/20 p-[4cqw] backdrop-blur-sm">
              <div className="text-[3.8cqw] font-semibold">Und davon hast du …</div>
              <div className="mt-[1.2cqh] grid grid-cols-3 gap-[3cqw]">
                {rows.map((r) => (
                  <div key={r.k}>
                    <div className="display text-[8cqw]" style={{ color: r.c }}>{fmt(r.v)}</div>
                    <div className="text-[3.3cqw] text-paper/90">{r.k}</div>
                  </div>
                ))}
              </div>
            </Rise>
          )}
          {top && <Rise d={1.3} className="mt-[1.6cqh] flex items-center gap-[2.5cqw] text-[3.6cqw] text-paper/90"><ContactAvatar name={'@' + top.name} username={top.name} className="h-[9cqw] w-[9cqw]" /><span>Zuletzt am meisten geschaut: <b>{n('@' + top.name)}</b></span></Rise>}
          <Footnote className="mt-[1.2cqh]">{lower ? 'Gezählt: verschiedene Reels, die du verschickt, geliked oder gespeichert hast. Nur angesehene fehlen.' : `${rt.fromActivity?.value.source === 'measured' && rt.best.basis === 'activity' ? `Hochrechnung: Instagram speichert nur einen Monat Reel-Verlauf. Darin hast du etwa jedes ${fmtEvery(rt.fromActivity.value.actEvery)}. Reel ${actVerbs(rt.fromActivity.value, 'oder')}. Das gilt hier fürs ganze Jahr.` : 'Schätzung, Instagram speichert nicht, was du schaust.'} In der Übersicht kannst du sie genauer machen. Daumen-Strecke: ca. 8 cm pro Wisch.`}</Footnote>
        </div>
      </SlideBody>
    </div>
  )
}
