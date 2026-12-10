import { motion } from 'motion/react'
import { ContactAvatar } from '../../components/ContactAvatar'
import { CountUp } from '../../components/CountUp'
import { MONTHS } from '../../lib/analyze/analyze'
import type { Wrapped } from '../../lib/analyze/types'
import { usePrivacy } from '../../lib/anonymize'
import { fmt, pct } from '../../lib/motion'
import { Footnote, Kicker, Rise, Serif, SlideBody } from '../primitives'
import { useStatic } from '../staticContext'

/** Your comments: how many, where, and in which style. Never the texts themselves. */
export function CommentsSlide({ w }: { w: Wrapped }) {
  const s = useStatic()
  const { n } = usePrivacy()
  const c = w.comments!
  const top = c.topAccounts[0]
  const emojis = c.topEmojis.length ? c.topEmojis.map((e) => e.name) : ['💬']
  const bubbles = Array.from({ length: 9 }, (_, i) => ({
    x: (i * 37) % 86,
    size: 9 + ((i * 13) % 7),
    delay: i * 0.9,
    dur: 7 + (i % 4),
    text: i % 3 === 2 ? '…' : emojis[i % emojis.length],
  }))
  const style =
    c.emojiOnlyShare >= 0.4 ? 'Emoji-Sprecher:in' : c.avgLength >= 60 ? 'Romanautor:in' : c.avgLength <= 15 ? 'Kurz und knapp' : 'Gute Mischung'
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(90% 55% at 0% 0%, #3dc8ff 0%, transparent 55%), linear-gradient(165deg, #7a3cff 0%, #d40fc2 55%, #ff2e7e 100%)' }}>
      {/* speech bubbles floating up */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[45%] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_20%,#000_70%,transparent)]">
        {bubbles.map((b, i) => (
          <motion.div
            key={i}
            className="absolute grid place-items-center rounded-[40%] rounded-bl-[8%] bg-paper/90 text-ink shadow-[0_1cqw_3cqw_rgba(0,0,0,.15)]"
            style={{ left: `${b.x}%`, width: `${b.size}cqw`, height: `${b.size * 0.8}cqw`, fontSize: `${b.size * 0.42}cqw`, top: s ? `${15 + ((i * 23) % 50)}%` : 0 }}
            initial={s ? false : { y: '40cqh', opacity: 0 }}
            animate={s ? undefined : { y: '-15cqh', opacity: [0, 1, 1, 0] }}
            transition={{ duration: b.dur, delay: b.delay, repeat: Infinity, ease: 'linear' }}
          >
            {b.text}
          </motion.div>
        ))}
      </div>
      <SlideBody>
        <Rise><Kicker className="text-paper/85">Deine Kommentare</Kicker></Rise>
        <div className="mt-auto">
          <Rise d={0.1} className="text-[6cqw]"><Serif>Du hast</Serif></Rise>
          <div className="display text-[26cqw] leading-[0.9] drop-shadow-[0_1cqw_4cqw_rgba(0,0,0,.2)]"><CountUp value={c.total.value} delay={0.2} /></div>
          <Rise d={0.4} className="text-[7cqw] font-semibold leading-tight tracking-tight">Kommentare geschrieben.</Rise>
          {c.onReels > 0 && <Rise d={0.55} className="mt-[0.6cqh] text-[4.2cqw] text-paper/90">{fmt(c.onReels)} davon unter Reels.</Rise>}

          {top && (
            <Rise d={0.75} className="mt-[3cqh] flex items-center gap-[3cqw] rounded-[4cqw] bg-black/20 p-[3.5cqw] backdrop-blur-sm">
              <ContactAvatar name={'@' + top.name} username={top.name} className="h-[13cqw] w-[13cqw]" />
              <div className="min-w-0">
                <div className="text-[3.4cqw] text-paper/80">Hier hast du am meisten kommentiert</div>
                <div className="truncate text-[5.4cqw] font-semibold">{n('@' + top.name)}</div>
              </div>
              <div className="ml-auto text-right"><div className="display text-[8cqw]">{fmt(top.count)}</div><div className="text-[3cqw] text-paper/80">mal</div></div>
            </Rise>
          )}

          <Rise d={0.95} className="mt-[2.5cqh] grid grid-cols-3 gap-[3cqw] border-t border-paper/30 pt-[2cqh]">
            <div><div className="display text-[8cqw]">{Math.round(c.avgLength)}</div><div className="text-[3.2cqw] leading-tight text-paper/85">Zeichen im Schnitt</div></div>
            <div><div className="display text-[8cqw]">{pct(c.emojiOnlyShare)}</div><div className="text-[3.2cqw] leading-tight text-paper/85">nur Emojis</div></div>
            <div><div className="text-[8cqw] leading-[1.15]">{c.topEmojis[0]?.name ?? '–'}</div><div className="text-[3.2cqw] leading-tight text-paper/85">Lieblings-Emoji</div></div>
          </Rise>
          <Rise d={1.15} className="mt-[2cqh] text-[4cqw]">Dein Stil: <b>{style}</b> · Hochphase im {MONTHS[c.peakMonth]}</Rise>
          <Footnote className="mt-[1.2cqh]">Gezählt aus deinem Export. Die Texte selbst werden nicht gespeichert.</Footnote>
        </div>
      </SlideBody>
    </div>
  )
}
