import { motion } from 'motion/react'
import { CountUp } from '../../components/CountUp'
import { formatDay, MONTHS, MONTHS_SHORT, WEEKDAYS } from '../../lib/analyze/analyze'
import type { Wrapped } from '../../lib/analyze/types'
import { firstName, usePrivacy } from '../../lib/anonymize'
import { fmt, pct } from '../../lib/motion'
import { Footnote, Grow, Kicker, Lines, Rise, Serif, SlideBody } from '../primitives'
import { useStatic } from '../staticContext'

type P = { w: Wrapped }

/* Clock: radial 24h chart ------------------------------------------------- */
export function ClockSlide({ w }: P) {
  const { n } = usePrivacy()
  const s = useStatic()
  const a = w.activity!
  const hours = a.byHour
  const max = Math.max(...hours, 1)
  const peak = a.peakHour.value
  const nightShare = w.dms?.nightShare.value
  const night = w.dms?.nightPerson
  const R0 = 24, R1 = 46
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(90% 60% at 50% 38%, #1d2a7a 0%, #0b1030 60%, #05060f 100%)' }}>
      <SlideBody>
        <Rise><Kicker className="text-paper/60">Deine Uhrzeit</Kicker></Rise>
        <div className="relative mx-auto mt-[3cqh] aspect-square w-[84cqw]">
          <svg viewBox="-50 -50 100 100" className="h-full w-full -rotate-90 overflow-visible">
            <circle r={R0 - 1.5} fill="none" stroke="#ffffff18" strokeWidth="0.3" />
            {hours.map((v, h) => {
              const ang = (h / 24) * Math.PI * 2
              const len = (R1 - R0) * (v / max)
              const x1 = Math.cos(ang) * R0, y1 = Math.sin(ang) * R0
              const x2 = Math.cos(ang) * (R0 + Math.max(0.6, len)), y2 = Math.sin(ang) * (R0 + Math.max(0.6, len))
              const isNight = h < 5
              return (
                <motion.line
                  key={h}
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke={h === peak ? '#ffc93d' : isNight ? '#7a3cff' : '#4d7cff'}
                  strokeWidth={3.2}
                  strokeLinecap="round"
                  initial={s ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.9, delay: 0.2 + h * 0.035, ease: [0.16, 1, 0.3, 1] }}
                />
              )
            })}
            {[0, 6, 12, 18].map((h) => {
              const ang = (h / 24) * Math.PI * 2
              return (
                <text key={h} x={Math.cos(ang) * 17} y={Math.sin(ang) * 17} fill="#ffffff80" fontSize="3.6" textAnchor="middle" dominantBaseline="central" transform={`rotate(90 ${Math.cos(ang) * 17} ${Math.sin(ang) * 17})`} fontFamily="Space Grotesk Variable">
                  {h}
                </text>
              )
            })}
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <div className="display text-[15cqw]">{peak}<span className="text-[0.45em]">:00</span></div>
              <div className="font-grotesk text-[2.8cqw] uppercase tracking-[0.16em] text-paper/60">Peak-Stunde</div>
            </div>
          </div>
        </div>
        <div className="mt-auto">
          {nightShare != null && nightShare > 0.02 ? (
            <Rise d={0.9}>
              <div className="text-[7.5cqw] font-semibold leading-[1.02] tracking-tight">
                <span className="text-sun">{pct(nightShare)}</span> deiner Nachrichten entstanden <Serif className="font-normal">nach Mitternacht.</Serif>
              </div>
            </Rise>
          ) : (
            <Rise d={0.9}><div className="text-[7.5cqw] font-semibold leading-[1.02] tracking-tight">Dein Lieblingstag: <Serif className="font-normal text-sun">{WEEKDAYS[a.peakWeekday.value]}.</Serif></div></Rise>
          )}
          {night && (
            <Rise d={1.1} className="mt-[2.5cqh] flex items-baseline justify-between border-t border-paper/20 pt-[1.6cqh]">
              <span className="text-[3.8cqw]"><Serif>Dein 3-Uhr-nachts-Chat</Serif></span>
              <span className="text-[5.5cqw] font-bold tracking-tight">{firstName(n(night.name))}</span>
            </Rise>
          )}
          <Footnote className="mt-[1.5cqh]">Zeitzone dieses Geräts · eigene Aktionen</Footnote>
        </div>
      </SlideBody>
    </div>
  )
}

/* Months ------------------------------------------------------------------ */
export function MonthsSlide({ w }: P) {
  const a = w.activity!
  const max = Math.max(...a.byMonth, 1)
  const pm = a.peakMonth.value
  return (
    <div className="slide-root text-ink" style={{ background: 'linear-gradient(165deg, #fff3a8 0%, #ffc93d 45%, #ff9a3d 100%)' }}>
      <SlideBody>
        <Rise><Kicker className="text-ink/60">Dein aktivster Monat</Kicker></Rise>
        <Lines d={0.15} className="display mt-[2cqh] text-[21cqw]" lines={[MONTHS[pm]]} />
        <Rise d={0.4} className="mt-[1.5cqh] text-[5.4cqw] leading-tight">
          <span className="tabular font-bold">{fmt(a.byMonth[pm])}</span> <Serif>Aktionen. Was war da los?</Serif>
        </Rise>
        <div className="mt-auto flex h-[34cqh] items-end gap-[1.3cqw]">
          {a.byMonth.map((v, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-[1cqh]">
              <Grow vertical pct={v / max} d={0.3 + i * 0.05} className={`w-full rounded-t-[1.2cqw] ${i === pm ? 'bg-ink' : 'bg-ink/20'}`} />
              <span className={`font-grotesk text-[2.8cqw] ${i === pm ? 'font-bold' : 'text-ink/60'}`}>{MONTHS_SHORT[i].slice(0, 1)}</span>
            </div>
          ))}
        </div>
        <Rise d={1} className="mt-[2.5cqh] flex justify-between border-t border-ink/20 pt-[1.5cqh] text-[3.8cqw]">
          <span><Serif>Lieblingstag</Serif> <b>{WEEKDAYS[a.peakWeekday.value]}</b></span>
          <span><Serif>Aktive Tage</Serif> <b className="tabular">{fmt(a.activeDays.value)}</b></span>
        </Rise>
      </SlideBody>
    </div>
  )
}

/* Streak heatmap ----------------------------------------------------------- */
export function StreakSlide({ w }: P) {
  const a = w.activity!
  const st = a.streak.value
  const max = Math.max(...a.daily, 1)
  const first = new Date(w.year, 0, 1)
  const offset = (first.getDay() + 6) % 7
  const cells = [...new Array(offset).fill(-1), ...a.daily]
  const weeks = Math.ceil(cells.length / 7)
  const fromIdx = st.from ? Math.round((new Date(st.from + 'T12:00').getTime() - first.getTime()) / 86400000) : -1
  const toIdx = st.to ? Math.round((new Date(st.to + 'T12:00').getTime() - first.getTime()) / 86400000) : -1
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(110% 60% at 50% 0%, #0f4a7a 0%, #0b1030 55%, #09090b 100%)' }}>
      <SlideBody>
        <Rise><Kicker className="text-mint">Längste Serie</Kicker></Rise>
        <div className="mt-[2cqh] flex items-end gap-[3cqw]">
          <CountUp value={st.days} className="display text-[34cqw] text-mint" />
          <div className="pb-[3cqw] text-[6cqw] font-semibold leading-none">Tage<br /><Serif className="font-normal text-paper/70">am Stück</Serif></div>
        </div>
        {st.from && (
          <Rise d={0.3} className="text-[4.2cqw] text-paper/70">
            {formatDay(st.from)} – {formatDay(st.to)}
          </Rise>
        )}
        <div className="mt-auto">
          <div className="grid gap-[0.55cqw]" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)`, gridAutoFlow: 'column', gridTemplateRows: 'repeat(7, 1fr)' }}>
            {cells.map((v, i) => {
              const di = i - offset
              const inStreak = di >= fromIdx && di <= toIdx
              return (
                <div
                  key={i}
                  className="aspect-square rounded-[0.35cqw]"
                  style={{
                    background: v < 0 ? 'transparent' : v === 0 ? '#ffffff10' : inStreak ? `rgba(46,230,166,${0.35 + 0.65 * Math.min(1, v / (max * 0.6))})` : `rgba(244,241,234,${0.15 + 0.6 * Math.min(1, v / (max * 0.6))})`,
                  }}
                />
              )
            })}
          </div>
          <div className="mt-[1.4cqh] flex justify-between font-grotesk text-[2.8cqw] text-paper/65">
            {['Jan', 'Apr', 'Jul', 'Okt', 'Dez'].map((m) => <span key={m}>{m}</span>)}
          </div>
          <Rise d={0.8} className="mt-[3cqh] text-[6cqw] font-semibold leading-tight tracking-tight">
            An <span className="tabular text-mint">{fmt(a.activeDays.value)}</span> Tagen warst du nachweislich aktiv.
          </Rise>
          <Footnote className="mt-[1.5cqh]">Nur dokumentierte Aktionen: Scrollen und Schauen zählt Instagram nicht.</Footnote>
        </div>
      </SlideBody>
    </div>
  )
}

/* Marathon ----------------------------------------------------------------- */
export function MarathonSlide({ w }: P) {
  const { n } = usePrivacy()
  const s = useStatic()
  const m = w.dms!.marathon!
  return (
    <div className="slide-root text-paper" style={{ background: 'radial-gradient(100% 60% at 100% 0%, #7a1f5f 0%, transparent 60%), linear-gradient(170deg, #241030 0%, #09090b 100%)' }}>
      {/* abstract chat bubbles flowing upward (no content) */}
      <div className="absolute inset-y-0 right-[5cqw] w-[38cqw] overflow-hidden opacity-80 [mask-image:linear-gradient(transparent,black_20%,black_80%,transparent)]">
        <motion.div
          className="flex flex-col gap-[1.6cqw]"
          initial={{ y: 0 }}
          animate={s ? { y: 0 } : { y: '-50%' }}
          transition={{ duration: 16, ease: 'linear', repeat: Infinity }}
        >
          {Array.from({ length: 36 }, (_, i) => (
            <div
              key={i}
              className={`h-[6cqw] rounded-[3cqw] ${i % 3 === 0 ? 'self-start bg-paper/15' : 'self-end bg-pink'}`}
              style={{ width: `${18 + ((i * 37) % 20)}cqw` }}
            />
          ))}
        </motion.div>
      </div>
      <SlideBody>
        <Rise><Kicker className="text-pink">Chat-Marathon</Kicker></Rise>
        <Rise d={0.15} className="mt-[3cqh] text-[8cqw] leading-tight"><Serif>Am {formatDay(m.day)} …</Serif></Rise>
        <div className="mt-auto">
          <CountUp value={m.count} className="display block text-[36cqw] text-pink" delay={0.3} />
          <Rise d={0.6} className="max-w-[70cqw] text-[7cqw] font-semibold leading-[1.02] tracking-tight">
            Nachrichten mit {firstName(n(m.name))}. <Serif className="font-normal text-paper/70">An einem einzigen Tag.</Serif>
          </Rise>
          <Footnote className="mt-[2cqh]">Meiste Nachrichten in einem Chat an einem Kalendertag</Footnote>
        </div>
      </SlideBody>
    </div>
  )
}

/* Stories ----------------------------------------------------------------- */
export function StoriesSlide({ w }: P) {
  const { n } = usePrivacy()
  const s = useStatic()
  const st = w.stories!
  const published = st.published?.value ?? 0
  const topLiked = st.topLiked[0]
  return (
    <div className="slide-root text-paper" style={{ background: 'linear-gradient(160deg, #d40fc2 0%, #7a3cff 55%, #2b0d6b 100%)' }}>
      <div className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute left-1/2 top-1/2 rounded-full"
            style={{
              width: `${44 + i * 22}cqw`, height: `${44 + i * 22}cqw`, x: '-50%', y: '-50%',
              background: 'conic-gradient(from 200deg, #ffc93d, #ff6b1a, #ff2e7e, #d40fc2, #7a3cff, #ffc93d)',
              WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 1.4cqw), #000 calc(100% - 1.3cqw))',
              mask: 'radial-gradient(farthest-side, transparent calc(100% - 1.4cqw), #000 calc(100% - 1.3cqw))',
              opacity: 1 - i * 0.3,
            }}
            initial={s ? false : { scale: 0.6, rotate: -60, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 - i * 0.3 }}
            transition={{ duration: 1.6, delay: 0.1 + i * 0.15, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
          {published > 0 ? (
            <CountUp value={published} className="display block text-[20cqw]" />
          ) : (
            <CountUp value={st.likesGiven?.value ?? 0} className="display block text-[20cqw]" />
          )}
        </div>
      </div>
      <SlideBody>
        <Rise><Kicker className="text-paper/80">Deine Story-Ära</Kicker></Rise>
        <div className="mt-auto">
          <Rise d={0.5} className="text-[8cqw] font-semibold leading-[1.02] tracking-tight">
            {published > 0 ? <>Stories gepostet.{st.peakMonth && <> <Serif className="font-normal">Peak im {MONTHS[st.peakMonth.value]}.</Serif></>}</> : <>Stories geliked. <Serif className="font-normal">Zuschauer:in aus Leidenschaft.</Serif></>}
          </Rise>
          <div className="mt-[3cqh] grid grid-cols-2 gap-[4cqw] border-t border-paper/30 pt-[2cqh]">
            {published > 0 && st.likesGiven && (
              <Rise d={0.7}><div className="display text-[9cqw]"><CountUp value={st.likesGiven.value} /></div><div className="text-[3.4cqw] text-paper/80">Story-Likes vergeben</div></Rise>
            )}
            {topLiked && (
              <Rise d={0.85}><div className="truncate text-[6cqw] font-bold tracking-tight">{n('@' + topLiked.name)}</div><div className="text-[3.4cqw] text-paper/80">bekam {fmt(topLiked.count)} Story-Likes von dir</div></Rise>
            )}
            {st.replies && (
              <Rise d={1}><div className="display text-[9cqw]"><CountUp value={st.replies.value} /></div><div className="text-[3.4cqw] text-paper/80">Story-Antworten im Chat</div></Rise>
            )}
          </div>
        </div>
      </SlideBody>
    </div>
  )
}

/* Followers: Venn ---------------------------------------------------------- */
export function FollowersSlide({ w }: P) {
  const f = w.followers!
  const s = useStatic()
  const hasVenn = f.mutual && f.fans && f.notFollowingBack
  return (
    <div className="slide-root text-ink" style={{ background: 'linear-gradient(170deg, #e3fff2 0%, #d6efff 55%, #ece0ff 100%)' }}>
      <SlideBody>
        <Rise><Kicker className="text-ink/60">Follower</Kicker></Rise>
        {f.newInYear && (
          <div className="mt-[2cqh]">
            <div className="flex items-start">
              <span className="display text-[13cqw] text-violet">+</span>
              <CountUp value={f.newInYear.value} className="display text-[26cqw] text-violet" />
            </div>
            <Rise d={0.3} className="text-[5.2cqw] leading-tight">neue Follower <Serif>in {w.year}{f.total ? `, jetzt ${fmt(f.total.value)}` : ''}.</Serif></Rise>
          </div>
        )}
        {hasVenn && (
          <div className="relative mx-auto mt-auto h-[46cqw] w-[86cqw]">
            <motion.div
              className="absolute left-0 top-0 grid h-[46cqw] w-[46cqw] place-items-center rounded-full bg-pink/85 mix-blend-multiply"
              initial={s ? false : { x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 1.2, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.div
              className="absolute right-0 top-0 grid h-[46cqw] w-[46cqw] place-items-center rounded-full bg-sky/85 mix-blend-multiply"
              initial={s ? false : { x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 1.2, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
            />
            <div className="absolute inset-0 grid grid-cols-[1fr_0.75fr_1fr] items-center text-center text-paper">
              <div><div className="display text-[7cqw]">{fmt(f.fans!.value)}</div><div className="text-[2.9cqw] leading-tight">folgen nur dir</div></div>
              <div><div className="display text-[7.5cqw]">{fmt(f.mutual!.value)}</div><div className="text-[2.9cqw] leading-tight">gegenseitig</div></div>
              <div><div className="display text-[7cqw]">{fmt(f.notFollowingBack!.value)}</div><div className="text-[2.9cqw] leading-tight">folgen nicht zurück</div></div>
            </div>
          </div>
        )}
        <Rise d={0.9} className={`${hasVenn ? 'mt-[3cqh]' : 'mt-auto'} grid grid-cols-2 gap-[4cqw] border-t border-ink/15 pt-[1.8cqh] text-[3.6cqw]`}>
          {f.ratio && <div><div className="display text-[8cqw]">{f.ratio.value.toFixed(2).replace('.', ',')}</div>Follower pro Follow</div>}
          {f.newFollowing && <div><div className="display text-[8cqw]">+{fmt(f.newFollowing.value)}</div>neue Accounts, denen du folgst</div>}
        </Rise>
        <Footnote className="mt-[1.5cqh]">Ehemalige Follower sind im Export nicht enthalten, daher sind die Zahlen Untergrenzen.</Footnote>
      </SlideBody>
    </div>
  )
}
