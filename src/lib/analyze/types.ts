export type Quality = 'exact' | 'derived' | 'estimated' | 'unavailable'

export interface Meta {
  quality: Quality
  /** export file(s) / data the value is based on */
  source: string
  /** how it was computed */
  method: string
  /** time range the value covers */
  period: string
  /** known limitations */
  limits?: string
}

export interface Stat<T = number> extends Meta {
  value: T
}

export interface Contact {
  name: string
  /** Instagram username, only when it could be matched reliably (chat folder ↔ known account) */
  username?: string
  sent: number
  received: number
  total: number
  reelsSent: number
  reelsReceived: number
  night: number
  bestDay: { day: string; count: number }
  streak: number
  initiatedByMe: number
  initiatedByThem: number
  medianReplyMin: number | null
  replies: number
}

export interface Ranked {
  name: string
  count: number
}

export interface Personality {
  id: PersonalityId
  title: string
  tagline: string
  description: string
  scores: { id: PersonalityId; title: string; score: number; reason: string }[]
}

export type PersonalityId =
  | 'ghost'
  | 'butterfly'
  | 'reel_addict'
  | 'main_character'
  | 'night_owl'
  | 'observer'
  | 'influencer'
  | 'loyal'

export interface ArtistHit {
  id: string
  name: string
  genre: string
  scene: string
  count: number
  follows: boolean
  via: string[]
}

export interface Award {
  id: string
  title: string
  name: string
  /** Instagram username for the profile picture, when known */
  username?: string
  value: string
  detail: string
  meta: Meta
}

/** User-adjustable assumptions for the reel watch-time estimate. */
export interface ReelPrefs {
  /** assumed average seconds watched per reel */
  secPerReel: number
  /** the user's own daily Instagram minutes from screen time (optional) */
  dailyMinutes?: number
  /** share of Instagram time spent on reels, 0–1 (only used with dailyMinutes) */
  reelShare: number
  /** with roughly every N-th reel you watch you do something (like, send, save); unset = measured from the export (or the fallback) */
  actEvery?: number
}

export const DEFAULT_REEL_PREFS: ReelPrefs = { secPerReel: 20, reelShare: 0.5 }
/** used when neither the user nor the export says how often they like, send or save a reel */
export const FALLBACK_ACT_EVERY = 20

export interface ReelTime {
  prefs: ReelPrefs
  /** days in the analysed period */
  days: number
  /** reels you provably touched (sent, liked, saved) × assumed duration */
  lowerBound?: Stat<{ reels: number; minutes: number }>
  /** rate from Instagram's short "videos watched" log, projected onto the period */
  rate?: Stat<{ videos: number; windowDays: number; from: string; to: string; minutesPerDay: number; minutes: number }>
  /** reels liked, sent or saved × "with every N-th reel you do something" */
  fromActivity?: Stat<{ reels: number; acted: number; liked: number; sent: number; saved: number; minutes: number; actEvery: number; source: 'measured' | 'user' | 'assumed' }>
  /**
   * Measured from Instagram's ~30-day reel view log: which share of the reels you liked, sent or saved in
   * that window also appear in the log (= how complete the log is), and from that how often you act.
   */
  calibration?: {
    viewed: number
    from: string
    to: string
    windowDays: number
    actedInWindow: number
    overlap: number
    /** share of liked reels that the log contains, 0–1 */
    coverage: number
    /** estimated reels watched in the window, corrected for the log's gaps */
    watchedInWindow: number
    perDay: number
    actEvery: number
  }
  /** from the user's own screen-time input */
  manual?: Stat<{ minutesPerDay: number; minutes: number }>
  /** the most informative available value; count = estimated number of reels watched */
  best: { minutes: number; count: number; basis: 'manual' | 'rate' | 'activity' | 'lower'; meta: Meta }
  /** what you did with reels in the period (exact counts of unique reels) */
  funnel: { liked: number; saved: number; sent: number; received: number }
  /** most-watched accounts in Instagram's short "videos watched" log */
  topWatched: { name: string; count: number }[]
}

export interface Wrapped {
  year: number
  periodLabel: string
  isPartialYear: boolean
  owner: { username?: string; name?: string; /** own profile picture from the export (data URL), never other people's */ photo?: string }
  totals: {
    sent?: Stat
    received?: Stat
    likes?: Stat
    comments?: Stat
    saved?: Stat
    storyLikes?: Stat
    storyInteractions?: Stat
    posts?: Stat
    stories?: Stat
    reels?: Stat
    likedComments?: Stat
    searches?: Stat
  }
  dms?: {
    contacts: Contact[]
    groupsTop?: Ranked & { sent: number }
    activeChats: Stat
    reelsSent: Stat
    reelsReceived: Stat
    topReelSender?: Contact
    topReelReceiver?: Contact
    nightPerson?: Contact
    fastest?: Contact
    initiator?: Contact
    marathon?: { name: string; day: string; count: number }
    byMonth: number[]
    byHour: number[]
    peakWeek?: { start: string; count: number }
    nightShare: Stat
    kinds: Record<string, number>
    meta: Meta
  }
  activity?: {
    byMonth: number[]
    byWeekday: number[]
    byHour: number[]
    /** actions per day of the year, index 0 = 1 January */
    daily: number[]
    peakMonth: Stat<number>
    quietMonth: Stat<number>
    peakWeekday: Stat<number>
    peakHour: Stat<number>
    streak: Stat<{ days: number; from: string; to: string }>
    busiestDay: Stat<{ day: string; count: number }>
    activeDays: Stat
    total: Stat
  }
  stories?: {
    published?: Stat
    peakMonth?: Stat<number>
    byMonth?: number[]
    likesGiven?: Stat
    topLiked: Ranked[]
    interactionsByKind: Record<string, number>
    replies?: Stat
  }
  followers?: {
    total?: Stat
    newInYear?: Stat
    atStart?: Stat
    following?: Stat
    newFollowing?: Stat
    mutual?: Stat
    notFollowingBack?: Stat
    fans?: Stat
    ratio?: Stat
    unfollowed?: Stat
    byMonth?: number[]
  }
  creators?: { shared: Ranked[]; liked: Ranked[]; meta: Meta }
  emojis?: { top: Ranked[]; total: number; meta: Meta }
  music?: { artists: ArtistHit[]; genres: Ranked[]; scenes: Ranked[]; meta: Meta }
  reelTime?: ReelTime
  comments?: {
    total: Stat
    onReels: number
    topAccounts: { name: string; count: number }[]
    topEmojis: { name: string; count: number }[]
    avgLength: number
    longest: number
    emojiOnlyShare: number
    mentions: number
    byMonth: number[]
    peakMonth: number
    peakHour: number
    meta: Meta
  }
  personality: Personality
  awards: Award[]
  redFlags: { text: string; meta: Meta; /** names contained in text (for anonymization) */ names?: string[] }[]
  availability: { label: string; quality: Quality; note: string }[]
  /** rough number of slides the story will need */
  richness: number
}
