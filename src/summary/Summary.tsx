import { ContactAvatar } from '../components/ContactAvatar'
import { AVATAR_HOST } from '../lib/avatars'
import { Avatar } from '../components/Avatar'
import { motion } from 'motion/react'
import { Eye, EyeOff, Home, Play, Save, Share2, Trash2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { CountUp } from '../components/CountUp'
import { Wordmark } from '../components/Logo'
import { QUALITY_HINT, QUALITY_LABEL, QualityBadge, QualityDot } from '../components/QualityBadge'
import { Reveal } from '../components/Reveal'
import { formatDay, MONTHS, MONTHS_SHORT, WEEKDAYS } from '../lib/analyze/analyze'
import type { Meta, Quality, ReelPrefs, Stat, Wrapped } from '../lib/analyze/types'
import { ReelTimeCalc } from './ReelTimeCalc'
import { anonText, buildAliaser, firstName, PrivacyContext } from '../lib/anonymize'
import { EASE, fmt, pct } from '../lib/motion'
import type { NExport } from '../lib/parse/types'
import { useExporter } from '../story/Exporter'
import { buildSlides } from '../story/slides'
import { ShareSheet } from '../story/Story'

interface Props {
  w: Wrapped
  data: NExport
  years: number[]
  year: number
  onYear: (y: number) => void
  onReplay: () => void
  onHome: () => void
  onDelete: () => void
  saved: boolean
  onSave: () => Promise<void>
  reelPrefs: ReelPrefs
  onReelPrefs: (p: ReelPrefs) => void
  remoteAvatars: boolean
  onRemoteAvatars: (on: boolean) => void
}

export default function Summary({ w, data, years, year, onYear, onReplay, onHome, onDelete, saved, onSave, reelPrefs, onReelPrefs, remoteAvatars, onRemoteAvatars }: Props) {
  const [anon, setAnon] = useState(false)
  const [share, setShare] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const n = useMemo(() => (anon ? buildAliaser(w) : (s: string) => s), [anon, w])
  const slides = useMemo(() => buildSlides(w), [w])
  const exporter = useExporter(w)
  const t = w.totals
  const isDemo = data.source === 'demo'

  const totals: [string, Stat | undefined][] = [
    ['Nachrichten gesendet', t.sent],
    ['Nachrichten empfangen', t.received],
    ['Beiträge geliked', t.likes],
    ['Kommentare', t.comments],
    ['Gespeichert', t.saved],
    ['Story-Likes', t.storyLikes],
    ['Story-Interaktionen', t.storyInteractions],
    ['Eigene Stories', t.stories],
    ['Eigene Beiträge', t.posts],
    ['Eigene Reels', t.reels],
    ['Reels bekommen', w.dms?.reelsReceived],
    ['Reels verschickt', w.dms?.reelsSent],
    ['Aktive Chats', w.dms?.activeChats],
    ['Gelikte Kommentare', t.likedComments],
  ]

  return (
    <PrivacyContext.Provider value={{ anon, n }}>
      <div className="min-h-dvh bg-ink text-paper">
        {/* top bar */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[96rem] items-center justify-between gap-3 px-gutter py-3">
            <button onClick={onHome} aria-label="Zur Startseite" className="flex shrink-0 items-center"><Wordmark className="[&>span:last-child]:hidden tab:[&>span:last-child]:inline" /></button>
            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
              <TopBtn onClick={onReplay} icon={<Play className="h-4 w-4" />}>Story</TopBtn>
              <TopBtn onClick={() => setShare(true)} icon={<Share2 className="h-4 w-4" />}>Teilen</TopBtn>
              <TopBtn onClick={() => setAnon((a) => !a)} icon={anon ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />} active={anon}>{anon ? 'Anonym' : 'Namen'}</TopBtn>
              <TopBtn onClick={onHome} icon={<Home className="h-4 w-4" />} className="hidden tab:inline-flex">Start</TopBtn>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[96rem] px-gutter pb-24">
          {/* hero */}
          <section className="grid gap-10 pb-16 pt-14 lap:grid-cols-[1.3fr_1fr] lap:items-end lap:pt-20">
            <div>
              <div className="flex items-center gap-4">
                {!anon && <Avatar src={w.owner.photo} className="h-14 w-14" />}
                <div>
                  {!anon && w.owner.username && <div className="font-semibold">@{w.owner.username}</div>}
                  <div className="eyebrow text-mute">{isDemo ? 'Demo · ' : ''}{w.periodLabel}</div>
                </div>
              </div>
              <h1 className="display mt-4 text-[clamp(3.6rem,13vw,11rem)]">
                Dein <span className="bg-gradient-to-r from-sun via-pink to-violet bg-clip-text text-transparent">{w.year}</span>
              </h1>
              {years.length > 1 && (
                <div className="mt-6 flex flex-wrap gap-2" role="radiogroup" aria-label="Jahr">
                  {years.slice(0, 8).map((y) => (
                    <button key={y} role="radio" aria-checked={y === year} onClick={() => onYear(y)} className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${y === year ? 'bg-paper text-ink' : 'bg-white/5 text-paper/60 ring-1 ring-white/10 hover:text-paper'}`}>{y}</button>
                  ))}
                </div>
              )}
            </div>
            <Reveal className="lap:pb-4">
              <div className="editorial text-2xl text-paper/60">Deine Instagram-Persönlichkeit</div>
              <div className="display mt-2 text-5xl tab:text-6xl">{w.personality.title}</div>
              <p className="mt-4 max-w-md leading-relaxed text-paper/60">{w.personality.description}</p>
            </Reveal>
          </section>

          {/* totals */}
          <Block n="01" title="In Zahlen">
            <div className="grid gap-x-10 tab:grid-cols-2 lap:grid-cols-3">
              {totals.filter(([, s]) => s).map(([label, s], i) => (
                <Reveal key={label} delay={(i % 3) * 0.05} className="flex items-end justify-between gap-4 border-t border-white/10 py-5">
                  <div>
                    <div className="text-paper/70">{label}</div>
                    <div className="mt-1.5"><QualityBadge meta={s!} /></div>
                  </div>
                  <CountUp value={s!.value} className="display text-5xl" />
                </Reveal>
              ))}
            </div>
          </Block>

          {/* people */}
          {w.dms && w.dms.contacts.length > 0 && (
            <Block n="02" title="Menschen" aside={<QualityBadge meta={w.dms.meta} />}>
              {!isDemo && (
                <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 tab:flex-row tab:items-center tab:justify-between">
                  <p className="text-sm leading-relaxed text-paper/70">
                    <b className="text-paper">Profilbilder {remoteAvatars ? 'werden geladen.' : 'sind aus.'}</b> Instagram packt sie nicht in den Export. Wir holen die öffentlichen Bilder über {AVATAR_HOST}. Dafür gehen nur Benutzernamen raus, keine Nachrichten. Ohne erkannten Benutzernamen zeigen wir Initialen.
                  </p>
                  <button onClick={() => onRemoteAvatars(!remoteAvatars)} className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition ${remoteAvatars ? 'text-paper/80 ring-1 ring-white/20 hover:text-paper' : 'bg-paper text-ink hover:bg-white'}`}>
                    {remoteAvatars ? 'Profilbilder ausschalten' : 'Profilbilder laden'}
                  </button>
                </div>
              )}
              <People w={w} />
              {w.awards.length > 0 && (
                <div className="mt-16 grid gap-x-10 tab:grid-cols-2">
                  {w.awards.map((a, i) => (
                    <Reveal key={a.id} delay={(i % 2) * 0.06} className="border-t border-white/10 py-6">
                      <div className="flex items-center justify-between gap-3">
                        <span className="editorial text-xl text-paper/70">{a.title}</span>
                        <QualityBadge meta={a.meta} />
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-4">
                        {a.id !== 'quiet' && <ContactAvatar name={a.name} username={a.username} className="h-12 w-12" />}
                        <span className="min-w-0 flex-1 truncate text-3xl font-semibold tracking-tight">{a.id === 'quiet' ? a.name : n(a.name)}</span>
                        <span className="display shrink-0 text-4xl text-pink">{a.value}</span>
                      </div>
                      <div className="mt-1 text-sm text-paper/50">{a.detail}</div>
                    </Reveal>
                  ))}
                </div>
              )}
            </Block>
          )}

          {/* reel time */}
          <div id="reelzeit" className="scroll-mt-20">
            <Block n="03" title="Reel-Zeit">
              {w.reelTime && (
                <div className="mb-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10 tab:flex [&>*]:flex-1">
                  {[
                    { k: w.reelTime.best.basis === 'lower' ? 'Reels gesehen (mind.)' : 'Reels gesehen (ca.)', v: w.reelTime.best.count, hi: true },
                    { k: 'davon geliked', v: w.reelTime.funnel.liked },
                    { k: 'gespeichert', v: w.reelTime.funnel.saved },
                    { k: 'verschickt', v: w.reelTime.funnel.sent },
                    { k: 'bekommen', v: w.reelTime.funnel.received },
                  ].filter((x) => x.hi || x.v > 0).map((x) => (
                    <div key={x.k} className={`bg-ink p-5 ${x.hi ? 'col-span-2 tab:col-span-1' : ''}`}>
                      <div className={`display tabular text-4xl ${x.hi ? 'bg-gradient-to-r from-sun via-pink to-violet bg-clip-text text-transparent' : ''}`}>{x.hi && w.reelTime!.best.basis !== 'lower' ? '≈' : ''}{fmt(x.v)}</div>
                      <div className="mt-1 text-sm text-paper/65">{x.k}</div>
                    </div>
                  ))}
                </div>
              )}
              <ReelTimeCalc w={w} prefs={reelPrefs} onPrefs={onReelPrefs} />
            </Block>
          </div>

          {/* comments */}
          {w.comments && (
            <Block n="04" title="Kommentare" aside={<QualityBadge meta={w.comments.total} />}>
              <div className="grid gap-14 lap:grid-cols-[1fr_1fr_1fr]">
                <Reveal>
                  <div className="display tabular text-7xl">{fmt(w.comments.total.value)}</div>
                  <p className="mt-2 text-paper/70">Kommentare geschrieben{w.comments.onReels ? `, ${fmt(w.comments.onReels)} davon unter Reels` : ''}.</p>
                  <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
                    <div><dt className="text-paper/55">Ø Länge</dt><dd className="text-xl font-semibold">{Math.round(w.comments.avgLength)} Zeichen</dd></div>
                    <div><dt className="text-paper/55">Längster</dt><dd className="text-xl font-semibold">{fmt(w.comments.longest)} Zeichen</dd></div>
                    <div><dt className="text-paper/55">Nur Emojis</dt><dd className="text-xl font-semibold">{Math.round(w.comments.emojiOnlyShare * 100)} %</dd></div>
                    <div><dt className="text-paper/55">@-Erwähnungen</dt><dd className="text-xl font-semibold">{fmt(w.comments.mentions)}</dd></div>
                    <div><dt className="text-paper/55">Aktivster Monat</dt><dd className="text-xl font-semibold">{MONTHS[w.comments.peakMonth]}</dd></div>
                    <div><dt className="text-paper/55">Lieblingsuhrzeit</dt><dd className="text-xl font-semibold">{w.comments.peakHour}:00</dd></div>
                  </dl>
                </Reveal>
                {w.comments.topAccounts.length > 0 && <RankList title="Am meisten kommentiert bei" meta={w.comments.meta} items={w.comments.topAccounts.map((x) => ({ name: n('@' + x.name), count: x.count, avatar: { name: '@' + x.name, username: x.name } }))} />}
                {w.comments.topEmojis.length > 0 && <RankList title="Emojis in Kommentaren" meta={w.comments.meta} items={w.comments.topEmojis} big />}
              </div>
            </Block>
          )}

          {/* rhythm */}
          {w.activity && (
            <Block n="05" title="Rhythmus" aside={<QualityBadge meta={w.activity.total} />}>
              <div className="grid gap-14 lap:grid-cols-2">
                <Chart title={`Aktivster Monat: ${MONTHS[w.activity.peakMonth.value]}`} values={w.activity.byMonth} labels={MONTHS_SHORT} highlight={w.activity.peakMonth.value} color="bg-sun" />
                <Chart title={`Peak-Stunde: ${w.activity.peakHour.value}:00 Uhr`} values={w.activity.byHour} labels={w.activity.byHour.map((_, h) => (h % 6 === 0 ? `${h}h` : ''))} highlight={w.activity.peakHour.value} color="bg-sky" />
              </div>
              <div className="mt-14 grid gap-x-10 tab:grid-cols-2 lap:grid-cols-4">
                <Fact label="Lieblingstag" value={WEEKDAYS[w.activity.peakWeekday.value]} meta={w.activity.peakWeekday} />
                <Fact label="Aktive Tage" value={fmt(w.activity.activeDays.value)} meta={w.activity.activeDays} />
                <Fact label="Längste Serie" value={`${w.activity.streak.value.days} Tage`} meta={w.activity.streak} />
                <Fact label="Aktivster Tag" value={`${formatDay(w.activity.busiestDay.value.day)}`} sub={`${fmt(w.activity.busiestDay.value.count)} Aktionen`} meta={w.activity.busiestDay} />
                {w.dms && <Fact label="Nach Mitternacht" value={pct(w.dms.nightShare.value)} sub="deiner Nachrichten" meta={w.dms.nightShare} />}
                {w.dms?.peakWeek && <Fact label="Aktivste Chat-Woche" value={`ab ${formatDay(w.dms.peakWeek.start)}`} sub={`${fmt(w.dms.peakWeek.count)} Nachrichten`} meta={w.dms.meta} />}
                {w.dms && <Fact label="Aktivster Chat-Monat" value={MONTHS[w.dms.byMonth.indexOf(Math.max(...w.dms.byMonth))]} meta={w.dms.meta} />}
              </div>
            </Block>
          )}

          {/* followers */}
          {w.followers && (
            <Block n="06" title="Follower">
              <div className="grid gap-x-10 tab:grid-cols-2 lap:grid-cols-4">
                {([
                  ['Follower heute', w.followers.total],
                  ['Neu in ' + w.year, w.followers.newInYear],
                  ['Zum Jahresbeginn (min.)', w.followers.atStart],
                  ['Du folgst', w.followers.following],
                  ['Neu gefolgt', w.followers.newFollowing],
                  ['Gegenseitig', w.followers.mutual],
                  ['Folgen nicht zurück', w.followers.notFollowingBack],
                  ['Folgen nur dir', w.followers.fans],
                  ['Kürzlich entfolgt', w.followers.unfollowed],
                ] as [string, Stat | undefined][]).filter(([, s]) => s).map(([l, s]) => (
                  <Fact key={l} label={l} value={fmt(s!.value)} meta={s!} />
                ))}
                {w.followers.ratio && <Fact label="Follower pro Follow" value={w.followers.ratio.value.toFixed(2).replace('.', ',')} meta={w.followers.ratio} />}
              </div>
            </Block>
          )}

          {/* accounts & emojis */}
          {(w.creators || w.emojis) && (
            <Block n="07" title="Accounts & Emojis">
              <div className="grid gap-14 lap:grid-cols-3">
                {w.creators && (w.creators.shared.length > 0 || w.creators.liked.length > 0) && (
                  <RankList title={w.creators.shared.length ? 'In Chats geteilt' : 'Meiste Likes'} meta={w.creators.meta} items={(w.creators.shared.length ? w.creators.shared : w.creators.liked).map((x) => ({ name: n('@' + x.name), count: x.count, avatar: { name: '@' + x.name, username: x.name } }))} />
                )}
                {w.creators && w.creators.shared.length > 0 && w.creators.liked.length > 0 && (
                  <RankList title="Meiste Likes" meta={w.creators.meta} items={w.creators.liked.map((x) => ({ name: n('@' + x.name), count: x.count, avatar: { name: '@' + x.name, username: x.name } }))} />
                )}
                {w.emojis && <RankList title="Emojis" meta={w.emojis.meta} items={w.emojis.top.map((e) => ({ name: e.name, count: e.count }))} big />}
              </div>
            </Block>
          )}

          {/* red flags */}
          {w.redFlags.length > 0 && (
            <Block n="08" title="Red Flags 🚩">
              <ol className="grid gap-x-10 tab:grid-cols-2">
                {w.redFlags.map((f, i) => (
                  <Reveal as="li" key={i} className="flex items-start justify-between gap-6 border-t border-white/10 py-6">
                    <span className="text-xl font-medium leading-snug tracking-tight">{anonText(f.text, f.names, n)}</span>
                    <QualityBadge meta={f.meta} />
                  </Reveal>
                ))}
              </ol>
            </Block>
          )}

          {/* data quality */}
          <Block n="09" title="Datenqualität & Quellen">
            <div className="grid gap-14 lap:grid-cols-[1fr_1.4fr]">
              <div>
                <p className="leading-relaxed text-paper/60">Jede Zahl hat eine Quelle. Wir unterscheiden vier Stufen und lassen Statistiken weg, statt sie zu erfinden.</p>
                <ul className="mt-6 space-y-4">
                  {(['exact', 'derived', 'estimated', 'unavailable'] as Quality[]).map((q) => (
                    <li key={q} className="flex gap-3">
                      <span className="mt-2"><QualityDot q={q} /></span>
                      <div><div className="font-semibold">{QUALITY_LABEL[q]}</div><div className="text-sm text-paper/55">{QUALITY_HINT[q]}</div></div>
                    </li>
                  ))}
                </ul>
                <p className="mt-6 font-grotesk text-xs text-paper/55">{data.fileCount} Dateien ausgewertet{data.warnings.length ? ` · ${data.warnings.length} übersprungen` : ''}. Uhrzeiten in der Zeitzone dieses Geräts.</p>
              </div>
              <ul>
                {w.availability.map((a) => (
                  <li key={a.label} className="grid grid-cols-[1fr_auto] gap-x-6 border-t border-white/10 py-4">
                    <span className="font-semibold">{a.label}</span>
                    <span className="eyebrow inline-flex items-center gap-1.5 !text-[0.65rem] text-paper/70"><QualityDot q={a.quality} />{QUALITY_LABEL[a.quality]}</span>
                    <span className="col-span-2 mt-1 text-sm text-paper/55">{a.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Block>

          {/* data control */}
          <section className="mt-24 rounded-[var(--radius-panel)] bg-ink-2 p-7 ring-1 ring-white/10 tab:p-10">
            <h2 className="text-2xl font-semibold tracking-tight">Deine Daten, deine Entscheidung</h2>
            <p className="mt-2 max-w-2xl text-paper/60">
              {isDemo ? 'Das sind Demo-Daten mit erfundenen Personen.' : saved ? 'Deine ausgewerteten Daten sind lokal in diesem Browser gespeichert (ohne Nachrichtentexte und Medien).' : 'Deine Daten liegen nur im Arbeitsspeicher dieses Tabs. Schließt du ihn, sind sie weg.'}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {!isDemo && !saved && (
                <button onClick={onSave} className="inline-flex items-center gap-2 rounded-full bg-white/5 px-5 py-3 ring-1 ring-white/15 transition hover:bg-white/10"><Save className="h-4 w-4" /> Auf diesem Gerät merken</button>
              )}
              {confirmDelete ? (
                <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ ease: EASE }} className="flex flex-wrap items-center gap-3">
                  <span className="text-sm text-paper/70">Wirklich alles löschen?</span>
                  <button onClick={onDelete} className="rounded-full bg-flag px-5 py-3 font-semibold text-paper">Ja, löschen</button>
                  <button onClick={() => setConfirmDelete(false)} className="rounded-full px-5 py-3 text-paper/70 ring-1 ring-white/15">Abbrechen</button>
                </motion.div>
              ) : (
                <button onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-flag ring-1 ring-flag/40 transition hover:bg-flag/10"><Trash2 className="h-4 w-4" /> Alle Daten löschen</button>
              )}
            </div>
          </section>
        </main>

        <ShareSheet open={share} onClose={() => setShare(false)} slides={slides} anon={anon} setAnon={setAnon} exporter={exporter} />
        {exporter.node}
      </div>
    </PrivacyContext.Provider>
  )
}

function TopBtn({ children, icon, onClick, active, className = '' }: { children: ReactNode; icon: ReactNode; onClick: () => void; active?: boolean; className?: string }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm transition ${active ? 'bg-paper text-ink' : 'text-paper/75 hover:bg-white/8 hover:text-paper'} ${className}`}>
      {icon}<span>{children}</span>
    </button>
  )
}

function Block({ n, title, aside, children }: { n: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-24 tab:mt-32">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <Reveal>
          <div className="eyebrow text-mute">{n}</div>
          <h2 className="display mt-3 text-[clamp(2.6rem,6vw,5rem)]">{title}</h2>
        </Reveal>
        {aside}
      </div>
      {children}
    </section>
  )
}

function Fact({ label, value, sub, meta }: { label: string; value: string; sub?: string; meta: Meta }) {
  return (
    <Reveal className="border-t border-white/10 py-5">
      <div className="flex items-center justify-between gap-2 text-paper/60"><span>{label}</span><QualityBadge meta={meta} /></div>
      <div className="mt-2 text-3xl font-semibold tracking-tight">{value}</div>
      {sub && <div className="text-sm text-paper/50">{sub}</div>}
    </Reveal>
  )
}

function Chart({ title, values, labels, highlight, color }: { title: string; values: number[]; labels: string[]; highlight: number; color: string }) {
  const max = Math.max(...values, 1)
  return (
    <Reveal>
      <div className="text-xl font-semibold tracking-tight">{title}</div>
      <div className="mt-6 flex h-48 items-end gap-[3px] tab:h-56" role="img" aria-label={title}>
        {values.map((v, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end gap-2">
            <motion.div
              className={`w-full rounded-t-[4px] ${i === highlight ? color : 'bg-white/15'}`}
              initial={{ height: 0 }}
              whileInView={{ height: `${(v / max) * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1.1, delay: i * 0.02, ease: EASE }}
              title={`${labels[i] || i}: ${fmt(v)}`}
            />
            <span className="h-4 text-center font-grotesk text-[10px] text-paper/55">{labels[i]}</span>
          </div>
        ))}
      </div>
    </Reveal>
  )
}

function RankList({ title, items, meta, note, big }: { title: string; items: { name: string; count: number; sub?: string; avatar?: { name: string; username?: string } }[]; meta: Meta; note?: string; big?: boolean }) {
  return (
    <Reveal>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xl font-semibold tracking-tight">{title}</span>
        <QualityBadge meta={meta} />
      </div>
      <ol className="mt-4">
        {items.slice(0, 8).map((x, i) => (
          <li key={x.name + i} className="flex items-baseline justify-between gap-4 border-t border-white/10 py-3">
            <span className="flex min-w-0 items-baseline gap-3">
              <span className="tabular w-5 font-grotesk text-xs text-paper/55">{i + 1}</span>
              {x.avatar && <ContactAvatar name={x.avatar.name} username={x.avatar.username} ring={false} className="h-7 w-7 self-center" />}
              <span className={`truncate ${big ? 'text-2xl' : 'font-medium'}`}>{x.name}</span>
              {x.sub && <span className="hidden truncate text-xs text-paper/55 tab:inline">{x.sub}</span>}
            </span>
            <span className="tabular font-grotesk text-sm text-paper/60">{x.count > 0 ? fmt(x.count) : '–'}</span>
          </li>
        ))}
      </ol>
      {note && <p className="mt-3 text-xs text-paper/55">{note}</p>}
    </Reveal>
  )
}

function People({ w }: { w: Wrapped }) {
  const contacts = w.dms!.contacts.slice(0, 10)
  const max = contacts[0]?.total ?? 1
  return (
    <PrivacyContext.Consumer>
      {({ n }) => (
        <div>
          <div className="hidden grid-cols-[2rem_1.4fr_2fr_repeat(3,5.5rem)] gap-4 pb-3 font-grotesk text-xs uppercase tracking-[0.12em] text-paper/55 lap:grid">
            <span>#</span><span>Person</span><span>Gesendet / Empfangen</span><span className="text-right">Gesamt</span><span className="text-right">Reels</span><span className="text-right">Nachts</span>
          </div>
          <ol>
            {contacts.map((c, i) => (
              <Reveal as="li" key={c.name} delay={i * 0.03} className="grid grid-cols-[2rem_1fr_auto] items-center gap-x-4 gap-y-2 border-t border-white/10 py-4 lap:grid-cols-[2rem_1.4fr_2fr_repeat(3,5.5rem)]">
                <span className="tabular font-grotesk text-sm text-paper/55">{i + 1}</span>
                <span className="flex min-w-0 items-center gap-3">
                  <ContactAvatar name={c.name} username={c.username} className="h-10 w-10" />
                  <span className="truncate text-lg font-semibold tracking-tight">{i < 3 ? n(c.name) : firstName(n(c.name))}</span>
                </span>
                <span className="tabular text-right font-grotesk lap:order-last lap:hidden">{fmt(c.total)}</span>
                <div className="col-span-3 flex h-2 overflow-hidden rounded-full bg-white/5 lap:col-span-1" style={{ width: `${Math.max(12, (c.total / max) * 100)}%` }} title={`${fmt(c.sent)} gesendet · ${fmt(c.received)} empfangen`}>
                  <div className="h-full bg-pink" style={{ width: `${(c.sent / Math.max(1, c.total)) * 100}%` }} />
                  <div className="h-full flex-1 bg-violet" />
                </div>
                <span className="tabular hidden text-right font-grotesk lap:block">{fmt(c.total)}</span>
                <span className="tabular hidden text-right font-grotesk text-paper/60 lap:block">{fmt(c.reelsSent + c.reelsReceived)}</span>
                <span className="tabular hidden text-right font-grotesk text-paper/60 lap:block">{fmt(c.night)}</span>
              </Reveal>
            ))}
          </ol>
          <div className="mt-4 flex gap-5 font-grotesk text-xs text-paper/50">
            <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-pink" />von dir</span>
            <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-violet" />an dich</span>
            {w.dms!.groupsTop && <span>Aktivste Gruppe: <b className="text-paper/80">{n(w.dms!.groupsTop.name)}</b> ({fmt(w.dms!.groupsTop.count)})</span>}
          </div>
        </div>
      )}
    </PrivacyContext.Consumer>
  )
}
