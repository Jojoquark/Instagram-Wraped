import type { ReactElement } from 'react'
import type { Meta, Wrapped } from '../lib/analyze/types'
import { AwardsSlide, CardSlide, CreatorsSlide, EmojiSlide, FlagsSlide, MusicSlide, OutroSlide, PersonaSlide, pickAwards } from './slides/fun'
import { IntroSlide, MessagesSlide, ReelsSlide, SpouseSlide, Top5Slide, TotalsSlide } from './slides/people'
import { ReelCountSlide, ReelTimeSlide } from './slides/reeltime'
import { CommentsSlide } from './slides/comments'
import { ClockSlide, FollowersSlide, MarathonSlide, MonthsSlide, StoriesSlide, StreakSlide } from './slides/time'

export interface SlideDef {
  id: string
  label: string
  /** chrome tone on top of the slide */
  tone: 'light' | 'dark'
  /** particle colours for this slide (empty = none) */
  particles: string[]
  duration: number
  render: () => ReactElement
  /** colours for the moving gradient light (defaults to particles / tone) */
  glow?: string[]
  /** quality metadata for the "how was this calculated" panel */
  meta?: Meta[]
}

/**
 * Builds the story dynamically: a slide only exists when the export contains the data it needs.
 * No placeholder zeros, no invented values.
 */
export function buildSlides(w: Wrapped): SlideDef[] {
  const s: SlideDef[] = []
  const add = (d: Omit<SlideDef, 'duration'> & { duration?: number }) => s.push({ duration: 8500, ...d })
  const dms = w.dms
  const t = w.totals

  add({ id: 'intro', label: 'Intro', tone: 'light', particles: ['#ffc93d', '#ff2e7e', '#7a3cff', '#ffffff'], duration: 5000, render: () => <IntroSlide w={w} /> })

  const totalsCount = [t.sent, t.likes, t.stories, t.saved, t.comments, t.storyLikes].filter(Boolean).length
  if (totalsCount >= 2)
    add({ id: 'totals', label: 'Deine Zahlen', tone: 'dark', particles: [], render: () => <TotalsSlide w={w} />, meta: [t.sent, t.likes, t.stories, t.saved].filter(Boolean) as Meta[] })

  if (t.sent && t.received && t.sent.value + t.received.value >= 20)
    add({ id: 'messages', label: 'Nachrichten', tone: 'light', particles: [], render: () => <MessagesSlide w={w} />, meta: [t.sent, t.received] })

  if (dms?.contacts[0] && dms.contacts[0].total >= 10)
    add({ id: 'spouse', label: 'Ehepartner', tone: 'light', particles: [], render: () => <SpouseSlide w={w} />, meta: [dms.meta] })

  if (dms && dms.contacts.length >= 3)
    add({ id: 'top5', label: 'Top-Kontakte', tone: 'light', particles: [], render: () => <Top5Slide w={w} />, meta: [dms.meta] })

  if (dms && dms.reelsReceived.value + dms.reelsSent.value >= 5)
    add({ id: 'reels', label: 'Reels', tone: 'dark', particles: [], render: () => <ReelsSlide w={w} />, meta: [dms.reelsReceived, dms.reelsSent] })

  const rt = w.reelTime
  if (rt && rt.best.minutes >= 10) {
    add({ id: 'reelcount', label: 'Reels gesehen', tone: 'light', particles: [], glow: ['#ffc93d', '#ff2e7e', '#7a3cff'], duration: 10000, render: () => <ReelCountSlide w={w} />, meta: [rt.best.meta] })
    add({ id: 'reeltime', label: 'Reel-Zeit', tone: 'light', particles: [], duration: 10000, render: () => <ReelTimeSlide w={w} />, meta: [rt.best.meta] })
  }

  if (w.activity)
    add({ id: 'clock', label: 'Uhrzeit', tone: 'light', particles: ['#ffffff', '#4d7cff'], render: () => <ClockSlide w={w} />, meta: [w.activity.peakHour, ...(dms ? [dms.nightShare] : [])] })

  if (dms?.marathon)
    add({ id: 'marathon', label: 'Chat-Marathon', tone: 'light', particles: [], render: () => <MarathonSlide w={w} /> })

  if (w.activity)
    add({ id: 'months', label: 'Monate', tone: 'dark', particles: [], render: () => <MonthsSlide w={w} />, meta: [w.activity.peakMonth, w.activity.activeDays] })

  if (w.activity && w.activity.streak.value.days >= 3)
    add({ id: 'streak', label: 'Serie', tone: 'light', particles: [], render: () => <StreakSlide w={w} />, meta: [w.activity.streak] })

  const awards1 = pickAwards(w.awards, ['spouse', 'reel_dealer', 'marathon', 'night_chat'])
  if (awards1.length >= 2)
    add({ id: 'awards', label: 'Auszeichnungen', tone: 'dark', particles: [], duration: 9000, render: () => <AwardsSlide awards={awards1} title="And the Insta goes to …" tone="paper" />, meta: awards1.map((a) => a.meta) })

  const st = w.stories
  if (st && ((st.published?.value ?? 0) > 0 || (st.likesGiven?.value ?? 0) >= 10))
    add({ id: 'stories', label: 'Stories', tone: 'light', particles: [], render: () => <StoriesSlide w={w} />, meta: [st.published, st.likesGiven].filter(Boolean) as Meta[] })

  const f = w.followers
  if (f && (f.newInYear || f.mutual))
    add({ id: 'followers', label: 'Follower', tone: 'dark', particles: [], render: () => <FollowersSlide w={w} />, meta: [f.newInYear, f.mutual, f.atStart].filter(Boolean) as Meta[] })

  const c = w.creators
  if (w.comments && w.comments.total.value >= 10)
    add({ id: 'comments', label: 'Kommentare', tone: 'light', particles: [], glow: ['#3dc8ff', '#ff2e7e', '#ffc93d'], duration: 9500, render: () => <CommentsSlide w={w} />, meta: [w.comments.total, w.comments.meta] })

  if (c && (c.shared.length >= 3 || c.liked.length >= 3))
    add({ id: 'creators', label: 'Accounts', tone: 'light', particles: [], render: () => <CreatorsSlide w={w} />, meta: [c.meta] })

  if (w.music && w.music.artists.length >= 1)
    add({ id: 'music', label: 'Musik', tone: 'light', particles: [], duration: 8000, render: () => <MusicSlide w={w} />, meta: [w.music.meta] })

  if (w.emojis && w.emojis.top.length >= 3)
    add({ id: 'emoji', label: 'Emoji', tone: 'light', particles: [], render: () => <EmojiSlide w={w} />, meta: [w.emojis.meta] })

  if (w.redFlags.length >= 2)
    add({ id: 'flags', label: 'Red Flags', tone: 'light', particles: [], duration: 9000, render: () => <FlagsSlide w={w} />, meta: w.redFlags.map((r) => r.meta) })

  add({ id: 'persona', label: 'Persönlichkeit', tone: 'light', particles: ['#ffffff', '#ffc93d', '#ff2e7e'], duration: 9000, render: () => <PersonaSlide w={w} /> })
  add({ id: 'card', label: 'Zusammenfassung', tone: 'light', particles: [], duration: 10000, render: () => <CardSlide w={w} /> })
  add({ id: 'outro', label: 'Outro', tone: 'light', particles: ['#ffc93d', '#ff2e7e', '#7a3cff', '#ffffff'], duration: 8000, render: () => <OutroSlide w={w} /> })
  return s
}
