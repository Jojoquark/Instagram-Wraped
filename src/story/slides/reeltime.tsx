import { motion } from 'motion/react'
import { formatDay, formatDuration } from '../../lib/analyze/analyze'
import type { Wrapped } from '../../lib/analyze/types'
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
      : basis === 'rate'
        ? `Hochgerechnet aus deinem Video-Verlauf vom ${formatDay(rt.rate!.value.from)} bis ${formatDay(rt.rate!.value.to)}.`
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
