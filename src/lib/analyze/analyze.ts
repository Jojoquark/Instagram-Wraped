import type { NExport, NMessage, NTimedOwner } from '../parse/types'
import { extractEmojis, normalizeEmoji } from '../parse/text'
import { compileArtists, type CompiledArtist } from './artists'
import { computePersonality } from './personality'
import { DEFAULT_REEL_PREFS, FALLBACK_ACT_EVERY, type ArtistHit, type Award, type Contact, type Meta, type Quality, type Ranked, type ReelPrefs, type ReelTime, type Stat, type Wrapped } from './types'

export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']
export const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']

const DAY = 86_400_000
const LOCAL_TZ_NOTE = 'Uhrzeiten in der Zeitzone dieses Geräts.'

/* --------------------------------- helpers -------------------------------- */

export function dayKey(t: number) {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const weekdayIdx = (t: number) => (new Date(t).getDay() + 6) % 7
const argmax = (arr: number[]) => arr.reduce((best, v, i) => (v > arr[best] ? i : best), 0)
const sum = (arr: number[]) => arr.reduce((s, v) => s + v, 0)

export function formatDay(key: string, withYear = false) {
  const [y, m, d] = key.split('-').map(Number)
  return `${d}. ${MONTHS[m - 1]}${withYear ? ` ${y}` : ''}`
}

function rank(map: Map<string, number>, n = 10): Ranked[] {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([name, count]) => ({ name, count }))
}

function inc(map: Map<string, number>, k: string, by = 1) {
  map.set(k, (map.get(k) ?? 0) + by)
}

function longestStreak(days: Set<string>): { days: number; from: string; to: string } {
  const sorted = [...days].sort()
  let best = { days: 0, from: '', to: '' }
  let start = 0
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0) {
      const prev = new Date(sorted[i - 1] + 'T12:00:00').getTime()
      const cur = new Date(sorted[i] + 'T12:00:00').getTime()
      if (Math.round((cur - prev) / DAY) !== 1) start = i
    }
    const len = i - start + 1
    if (len > best.days) best = { days: len, from: sorted[start], to: sorted[i] }
  }
  return best
}

function median(arr: number[]) {
  if (!arr.length) return null
  const s = [...arr].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Years that contain any timestamped activity, newest first. */
export function availableYears(d: NExport): number[] {
  const years = new Map<number, number>()
  const add = (t: number) => {
    const y = new Date(t).getFullYear()
    years.set(y, (years.get(y) ?? 0) + 1)
  }
  for (const th of d.threads) for (const m of th.messages) add(m.t)
  // only the owner's own actions define a "year" – follower dates are other people's actions
  for (const list of [d.likes, d.comments, d.saved, d.storyLikes, d.likedComments])
    for (const x of list) add(x.t)
  for (const list of [d.posts, d.stories, d.reels]) for (const t of list) add(t)
  return [...years.entries()].filter(([, c]) => c >= 20).map(([y]) => y).sort((a, b) => b - a)
}

/** Picks the most recent year with meaningful activity. */
export function defaultYear(d: NExport): number {
  const years = availableYears(d)
  if (!years.length) return new Date().getFullYear()
  return years[0]
}

/* ------------------------------ main analysis ----------------------------- */

export function analyze(d: NExport, year: number, prefs: ReelPrefs = DEFAULT_REEL_PREFS): Wrapped {
  const start = new Date(year, 0, 1).getTime()
  const end = new Date(year + 1, 0, 1).getTime()
  const inYear = (t: number) => t >= start && t < end
  const tf = <T extends { t: number }>(list: T[]) => list.filter((x) => inYear(x.t))
  const tn = (list: number[]) => list.filter(inYear)

  // Last timestamp in the export → period label for partial years
  let lastTs = 0
  const bump = (t: number) => { if (t > lastTs && t < end) lastTs = t }
  for (const th of d.threads) { const m = th.messages[th.messages.length - 1]; if (m) bump(m.t) }
  for (const l of [d.likes, d.comments, d.saved, d.storyLikes]) for (const x of l) bump(x.t)
  const isPartialYear = lastTs > 0 && lastTs >= start && lastTs < end - 14 * DAY
  const periodLabel = isPartialYear
    ? `1. Januar – ${formatDay(dayKey(lastTs))} ${year}`
    : `1. Januar – 31. Dezember ${year}`

  const has = (k: keyof NExport['sections']) => !!d.sections[k]?.length
  const meta = (quality: Quality, source: string, method: string, limits?: string): Meta => ({
    quality, source, method, period: periodLabel, ...(limits ? { limits } : {}),
  })
  const stat = <T,>(value: T, quality: Quality, source: string, method: string, limits?: string): Stat<T> => ({
    value, ...meta(quality, source, method, limits),
  })

  /* ----------------------------- activity log ----------------------------- */
  const byMonth = new Array(12).fill(0)
  const byWeekday = new Array(7).fill(0)
  const byHour = new Array(24).fill(0)
  const dayCounts = new Map<string, number>()
  const logAct = (t: number) => {
    const dt = new Date(t)
    byMonth[dt.getMonth()]++
    byWeekday[weekdayIdx(t)]++
    byHour[dt.getHours()]++
    inc(dayCounts, dayKey(t))
  }

  const me = d.ownerSenderName
  const w: Wrapped = {
    year,
    periodLabel,
    isPartialYear,
    owner: d.owner,
    totals: {},
    personality: undefined as never,
    awards: [],
    redFlags: [],
    availability: [],
    richness: 0,
  }

  /* ------------------------------- messages ------------------------------- */
  const musicTexts: string[] = []
  if (has('messages') && d.threads.length) {
    const contacts: Contact[] = []
    let sent = 0, received = 0, reelsSent = 0, reelsReceived = 0, night = 0, mine = 0
    const kinds: Record<string, number> = {}
    const dmMonth = new Array(12).fill(0)
    const dmHour = new Array(24).fill(0)
    const weekCounts = new Map<string, number>()
    const groupSent = new Map<string, number>()
    const groupTotal = new Map<string, number>()
    let marathon: { name: string; day: string; count: number } | undefined
    let activeChats = 0
    const sharedCreators = new Map<string, number>()
    const emojiCounts = new Map<string, number>()
    let emojiTotal = 0

    // Usernames that definitely exist in this export: only used to confirm a chat folder's username.
    // keyed without dots/underscores: chat folder names drop them ("lorenz.429" → "lorenz429_…")
    const known = new Map<string, string>()
    const norm = (u: string) => u.toLowerCase().replace(/[._]/g, '')
    const addKnown = (u?: string) => { if (u && /^[a-z0-9._]{1,30}$/i.test(u)) { const k = norm(u); if (!known.has(k)) known.set(k, u.toLowerCase()) } }
    for (const x of d.following) addKnown(x.u)
    for (const x of d.followers) addKnown(x.u)
    for (const list of [d.likes, d.comments, d.saved, d.storyLikes, d.storyInteractions, d.likedComments]) for (const x of list) addKnown(x.u)
    for (const th of d.threads) for (const m of th.messages) addKnown(m.o)

    for (const th of d.threads) {
      const msgs = th.messages.filter((m) => inYear(m.t) && m.k !== 'like')
      if (!msgs.length) continue
      activeChats++
      const other = th.isGroup ? th.title : (th.participants.find((p) => p !== me) ?? th.title)
      const c: Contact = {
        name: other, sent: 0, received: 0, total: 0, reelsSent: 0, reelsReceived: 0, night: 0,
        bestDay: { day: '', count: 0 }, streak: 0, initiatedByMe: 0, initiatedByThem: 0,
        medianReplyMin: null, replies: 0,
      }
      if (!th.isGroup) {
        const prefix = th.id.replace(/^req:/, '').replace(/_\d+$/, '').toLowerCase()
        const hit = prefix ? known.get(norm(prefix)) : undefined
        if (hit) c.username = hit
      }
      const days = new Map<string, number>()
      const replyGaps: number[] = []
      let prev: NMessage | undefined
      for (const m of msgs) {
        const fromMe = m.s === me
        const h = new Date(m.t).getHours()
        kinds[m.k] = (kinds[m.k] ?? 0) + 1
        if (fromMe) {
          sent++; c.sent++; mine++
          logAct(m.t)
          if (h < 5) { night++; c.night++ }
          if (m.e) for (const e of m.e) { inc(emojiCounts, e); emojiTotal++ }
        } else {
          received++; c.received++
        }
        if (m.k === 'reel') {
          if (fromMe) { reelsSent++; c.reelsSent++ } else { reelsReceived++; c.reelsReceived++ }
        }
        if (m.o && (m.k === 'reel' || m.k === 'post')) inc(sharedCreators, m.o)
        if (m.h) musicTexts.push(m.h)
        dmMonth[new Date(m.t).getMonth()]++
        dmHour[h]++
        const dk = dayKey(m.t)
        days.set(dk, (days.get(dk) ?? 0) + 1)
        const wd = new Date(m.t)
        wd.setHours(0, 0, 0, 0)
        wd.setDate(wd.getDate() - weekdayIdx(m.t))
        inc(weekCounts, dayKey(wd.getTime()))
        // conversation starts (gap ≥ 6h) and reply times
        if (!prev || m.t - prev.t > 6 * 3_600_000) {
          if (fromMe) c.initiatedByMe++
          else c.initiatedByThem++
        } else if (!th.isGroup && prev.s === me && !fromMe) {
          replyGaps.push((m.t - prev.t) / 60000)
        }
        prev = m
      }
      for (const r of th.reactionsGiven) for (const e of extractEmojis(r, 4)) { inc(emojiCounts, e); emojiTotal++ }
      c.total = c.sent + c.received
      for (const [day, count] of days) {
        if (count > c.bestDay.count) c.bestDay = { day, count }
      }
      c.streak = longestStreak(new Set(days.keys())).days
      c.medianReplyMin = median(replyGaps)
      c.replies = replyGaps.length
      if (!marathon || c.bestDay.count > marathon.count) marathon = { name: other, ...c.bestDay }
      if (th.isGroup) {
        inc(groupSent, other, c.sent)
        inc(groupTotal, other, c.total)
      } else contacts.push(c)
    }

    // Merge threads that point to the same person (e.g. split inbox + request thread)
    const merged = new Map<string, Contact>()
    for (const c of contacts) {
      const ex = merged.get(c.name)
      if (!ex) { merged.set(c.name, c); continue }
      for (const k of ['sent', 'received', 'total', 'reelsSent', 'reelsReceived', 'night', 'initiatedByMe', 'initiatedByThem', 'replies'] as const) ex[k] += c[k]
      if (c.bestDay.count > ex.bestDay.count) ex.bestDay = c.bestDay
      ex.streak = Math.max(ex.streak, c.streak)
      ex.medianReplyMin = ex.medianReplyMin ?? c.medianReplyMin
      ex.username = ex.username ?? c.username
    }
    const people = [...merged.values()].sort((a, b) => b.total - a.total)

    if (sent + received > 0) {
      const src = 'messages/inbox/*/message_*.json'
      const ownerNote = me ? undefined : 'Der eigene Name konnte nicht sicher erkannt werden; gesendet/empfangen kann vertauscht sein.'
      w.totals.sent = stat(sent, me ? 'exact' : 'estimated', src, 'Alle Nachrichten mit dir als Absender:in, ohne „Gefällt mir“-Systemmeldungen.', ownerNote)
      w.totals.received = stat(received, me ? 'exact' : 'estimated', src, 'Alle Nachrichten anderer Personen in deinen Chats (inkl. Gruppen).', ownerNote)
      const topReelSender = [...people].sort((a, b) => b.reelsReceived - a.reelsReceived)[0]
      const topReelReceiver = [...people].sort((a, b) => b.reelsSent - a.reelsSent)[0]
      const nightPerson = [...people].sort((a, b) => b.night - a.night)[0]
      const fastest = people
        .filter((p) => p.replies >= 25 && p.medianReplyMin != null)
        .sort((a, b) => a.medianReplyMin! - b.medianReplyMin!)[0]
      const initiator = people.filter((p) => p.initiatedByThem >= 5).sort((a, b) => b.initiatedByThem - a.initiatedByThem)[0]
      const peakWeekIdx = rank(weekCounts, 1)[0]
      const gTop = rank(groupTotal, 1)[0]
      w.dms = {
        contacts: people,
        groupsTop: gTop ? { ...gTop, sent: groupSent.get(gTop.name) ?? 0 } : undefined,
        activeChats: stat(activeChats, 'exact', src, 'Chats mit mindestens einer Nachricht im Zeitraum.'),
        reelsSent: stat(reelsSent, 'exact', src, 'Geteilte Inhalte mit Reel-Link, von dir gesendet.', 'Erkennt nur Reels, deren Link im Export steht. Gelöschte oder nicht verfügbare Inhalte fehlen.'),
        reelsReceived: stat(reelsReceived, 'exact', src, 'Geteilte Inhalte mit Reel-Link, an dich gesendet.', 'Erkennt nur Reels, deren Link im Export steht.'),
        topReelSender: topReelSender?.reelsReceived ? topReelSender : undefined,
        topReelReceiver: topReelReceiver?.reelsSent ? topReelReceiver : undefined,
        nightPerson: nightPerson?.night >= 3 ? nightPerson : undefined,
        fastest,
        initiator,
        marathon: marathon && marathon.count >= 10 ? marathon : undefined,
        byMonth: dmMonth,
        byHour: dmHour,
        peakWeek: peakWeekIdx ? { start: peakWeekIdx.name, count: peakWeekIdx.count } : undefined,
        nightShare: stat(mine ? night / mine : 0, 'derived', src, 'Anteil deiner Nachrichten zwischen 0:00 und 4:59 Uhr.', LOCAL_TZ_NOTE),
        kinds,
        meta: meta('exact', src, 'Zählung pro Chat; Gruppenchats getrennt gewertet.'),
      }
      if (sharedCreators.size) {
        w.creators = {
          shared: rank(sharedCreators, 8),
          liked: [],
          meta: meta('exact', src, 'Ursprüngliche Accounts der in Chats geteilten Reels und Beiträge (beide Richtungen).'),
        }
      }
      if (emojiTotal >= 5) {
        w.emojis = {
          top: rank(emojiCounts, 8),
          total: emojiTotal,
          meta: meta('derived', src, 'Emojis in deinen eigenen Textnachrichten plus deine Reaktionen. Nachrichtentexte werden nicht gespeichert.'),
        }
      }
    }
  }

  /* ---------------------------- simple counters --------------------------- */
  const simple = (
    key: keyof Wrapped['totals'],
    section: keyof NExport['sections'],
    list: number[],
    src: string,
    method: string,
    log = true,
    limits?: string,
  ) => {
    if (!has(section)) return
    w.totals[key] = stat(list.length, 'exact', src, method, limits)
    if (log) for (const t of list) logAct(t)
  }
  const likes = tf(d.likes)
  const saved = tf(d.saved)
  const comments = tf(d.comments)
  const storyLikes = tf(d.storyLikes)
  const storyInter = d.storyInteractions.filter((x) => inYear(x.t))
  const posts = tn(d.posts), stories = tn(d.stories), reels = tn(d.reels)

  simple('likes', 'likes', likes.map((x) => x.t), 'likes/liked_posts.json', 'Anzahl der Einträge in deinen gelikten Beiträgen.', true, 'Instagram exportiert nur Likes, die noch bestehen.')
  simple('comments', 'comments', comments.map((x) => x.t), 'comments/post_comments*.json, reels_comments.json', 'Anzahl deiner Kommentare.')
  simple('saved', 'saved', saved.map((x) => x.t), 'saved/saved_posts.json', 'Beiträge, die du gespeichert hast (Speicherdatum im Zeitraum).', true, 'Nur noch gespeicherte Beiträge sind enthalten.')
  simple('storyLikes', 'storyLikes', storyLikes.map((x) => x.t), 'story_interactions/story_likes.json', 'Anzahl deiner Story-Likes.')
  simple('storyInteractions', 'storyInteractions', storyInter.map((x) => x.t), 'story_interactions/*.json', 'Umfragen, Quiz, Fragen, Slider und Countdowns, an denen du teilgenommen hast.')
  simple('posts', 'posts', posts, 'content/posts_*.json', 'Veröffentlichte Beiträge (Karussells zählen einfach).')
  simple('stories', 'stories', stories, 'content/stories.json', 'Veröffentlichte Story-Elemente.', true, 'Archivierte Stories; bei deaktiviertem Archiv evtl. unvollständig.')
  simple('reels', 'reels', reels, 'content/reels.json', 'Veröffentlichte Reels.')
  simple('likedComments', 'likedComments', tf(d.likedComments).map((x) => x.t), 'likes/liked_comments.json', 'Gelikte Kommentare.')
  simple('searches', 'searches', tn(d.searches), 'recent_searches/*.json', 'Gespeicherte Suchen.', false, 'Instagram speichert nur den jüngeren Suchverlauf.')

  /* ------------------------------- activity ------------------------------- */
  const totalAct = sum(byMonth)
  if (totalAct >= 20) {
    const pm = argmax(byMonth)
    // the running month of a partial year is incomplete and must not count as "quietest"
    const lastMonth = isPartialYear ? new Date(lastTs).getMonth() : 12
    const nonZero = byMonth.map((v, i) => [v, i] as const).filter(([v, i]) => v > 0 && i < lastMonth)
    const qm = nonZero.length ? nonZero.reduce((a, b) => (b[0] < a[0] ? b : a))[1] : pm
    const busiest = rank(dayCounts, 1)[0]
    const actSrc = 'Nachrichten, Likes, Kommentare, Speicherungen, Story-Likes und eigene Inhalte'
    const actMethod = 'Summe aller zeitgestempelten Aktionen, die du selbst ausgeführt hast.'
    const daily = new Array(Math.round((end - start) / DAY)).fill(0)
    for (const [k, v] of dayCounts) {
      const [y, m, dd] = k.split('-').map(Number)
      const idx = Math.round((new Date(y, m - 1, dd).getTime() - start) / DAY)
      if (idx >= 0 && idx < daily.length) daily[idx] = v
    }
    w.activity = {
      byMonth, byWeekday, byHour, daily,
      peakMonth: stat(pm, 'derived', actSrc, actMethod),
      quietMonth: stat(qm, 'derived', actSrc, 'Monat mit den wenigsten (aber >0) Aktionen.'),
      peakWeekday: stat(argmax(byWeekday), 'derived', actSrc, actMethod, LOCAL_TZ_NOTE),
      peakHour: stat(argmax(byHour), 'derived', actSrc, actMethod, LOCAL_TZ_NOTE),
      streak: stat(longestStreak(new Set(dayCounts.keys())), 'derived', actSrc, 'Längste Folge aufeinanderfolgender Tage mit mindestens einer dokumentierten Aktion.', 'Reines Scrollen/Ansehen ist nicht dokumentiert – deine echte Serie ist vermutlich länger.'),
      busiestDay: stat({ day: busiest.name, count: busiest.count }, 'derived', actSrc, 'Tag mit den meisten dokumentierten Aktionen.'),
      activeDays: stat(dayCounts.size, 'derived', actSrc, 'Tage mit mindestens einer dokumentierten Aktion.'),
      total: stat(totalAct, 'derived', actSrc, actMethod, 'Ansehen von Inhalten ist nicht vollständig exportiert und daher nicht enthalten.'),
    }
  }

  /* -------------------------------- stories ------------------------------- */
  if (has('stories') || has('storyLikes') || has('storyInteractions')) {
    const storyMonth = new Array(12).fill(0)
    for (const t of stories) storyMonth[new Date(t).getMonth()]++
    const topLiked = new Map<string, number>()
    for (const x of storyLikes) if (x.u) inc(topLiked, x.u)
    const byKind: Record<string, number> = {}
    for (const x of storyInter) byKind[x.kind] = (byKind[x.kind] ?? 0) + 1
    const replies = w.dms?.kinds.story_reply
    w.stories = {
      published: w.totals.stories,
      peakMonth: stories.length >= 3 ? stat(argmax(storyMonth), 'exact', 'content/stories.json', 'Monat mit den meisten veröffentlichten Stories.') : undefined,
      byMonth: stories.length ? storyMonth : undefined,
      likesGiven: w.totals.storyLikes,
      topLiked: rank(topLiked, 5),
      interactionsByKind: byKind,
      replies: replies ? stat(replies, 'derived', 'messages/inbox', 'Systemnachrichten „replied to/reacted to … story“ in deinen Chats (beide Richtungen).', 'Abhängig von der Exportsprache.') : undefined,
    }
  }

  /* ------------------------------- followers ------------------------------ */
  if (has('followers') || has('following')) {
    const fSrc = 'connections/followers_and_following/'
    const f: NonNullable<Wrapped['followers']> = {}
    const followerSet = new Set(d.followers.map((x) => x.u).filter(Boolean) as string[])
    const followingSet = new Set(d.following.map((x) => x.u).filter(Boolean) as string[])
    if (has('followers')) {
      const newF = tf(d.followers)
      const fm = new Array(12).fill(0)
      for (const x of newF) fm[new Date(x.t).getMonth()]++
      f.total = stat(d.followers.length, 'exact', fSrc + 'followers_*.json', 'Anzahl der Follower zum Exportzeitpunkt.', 'Stand: Exportdatum, nicht 31. Dezember.')
      f.newInYear = stat(newF.length, 'derived', fSrc + 'followers_*.json', 'Heutige Follower, die dir im Zeitraum gefolgt sind.', 'Personen, die dir gefolgt und später wieder entfolgt sind, sind nicht im Export.')
      f.atStart = stat(d.followers.filter((x) => x.t < start).length, 'estimated', fSrc + 'followers_*.json', 'Heutige Follower mit Folgedatum vor dem 1. Januar.', 'Untergrenze: Wer dir seitdem entfolgt ist, fehlt.')
      f.byMonth = fm
    }
    if (has('following')) {
      f.following = stat(d.following.length, 'exact', fSrc + 'following.json', 'Accounts, denen du zum Exportzeitpunkt folgst.')
      f.newFollowing = stat(tf(d.following).length, 'derived', fSrc + 'following.json', 'Accounts, denen du im Zeitraum gefolgt bist und noch folgst.')
    }
    if (has('followers') && has('following') && followerSet.size && followingSet.size) {
      let mutual = 0
      for (const u of followingSet) if (followerSet.has(u)) mutual++
      f.mutual = stat(mutual, 'exact', fSrc, 'Schnittmenge aus Followern und gefolgten Accounts (Benutzernamen).')
      f.notFollowingBack = stat(followingSet.size - mutual, 'exact', fSrc, 'Du folgst ihnen, sie dir (laut Export) nicht.', 'Inkl. Promis, Marken und Creator, die selten zurückfolgen.')
      f.fans = stat(followerSet.size - mutual, 'exact', fSrc, 'Sie folgen dir, du ihnen nicht.')
      f.ratio = stat(followerSet.size / Math.max(1, followingSet.size), 'derived', fSrc, 'Follower geteilt durch gefolgte Accounts.')
    }
    if (has('unfollowed')) {
      f.unfollowed = stat(tf(d.unfollowed).length, 'exact', fSrc + 'recently_unfollowed_profiles.json', 'Accounts, denen du kürzlich entfolgt bist.', 'Instagram listet nur kürzliche Entfolgungen.')
    }
    w.followers = f
  }

  /* ------------------------------ liked owners ---------------------------- */
  const likedOwners = new Map<string, number>()
  for (const x of likes) if (x.u) inc(likedOwners, x.u)
  if (likedOwners.size) {
    w.creators = w.creators ?? { shared: [], liked: [], meta: meta('exact', 'likes/liked_posts.json', 'Accounts, deren Beiträge du geliked hast.') }
    w.creators.liked = rank(likedOwners, 8)
  }

  /* --------------------------------- music -------------------------------- */
  w.music = detectMusic(musicTexts, likes, storyLikes, d.following, meta)

  /* ------------------------------- reel time ------------------------------ */
  const periodDays = Math.max(1, Math.round(((isPartialYear ? lastTs : end) - start) / DAY))
  w.reelTime = estimateReelTime(d, inYear, me, periodDays, prefs, meta)

  /* -------------------------------- comments ------------------------------- */
  if (comments.length >= 3) {
    const src = 'comments/post_comments*.json, reels_comments.json'
    const byAcc = new Map<string, number>()
    const emo = new Map<string, number>()
    const byMonth = Array(12).fill(0) as number[]
    const byHour = Array(24).fill(0) as number[]
    let chars = 0, emojiOnly = 0, onReels = 0, mentions = 0, longest = 0
    for (const c of comments) {
      if (c.u && c.u !== d.owner.username) byAcc.set(c.u, (byAcc.get(c.u) ?? 0) + 1)
      for (const e of c.e ?? []) emo.set(e, (emo.get(e) ?? 0) + 1)
      const dt = new Date(c.t)
      byMonth[dt.getMonth()]++
      byHour[dt.getHours()]++
      chars += c.len
      longest = Math.max(longest, c.len)
      if (c.reel) onReels++
      mentions += c.m ?? 0
      // emoji-only: every grapheme is an emoji
      if (c.e?.length && c.len > 0 && c.len <= c.e.length) emojiOnly++
    }
    const top = [...byAcc].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5)
    const peakMonth = byMonth.indexOf(Math.max(...byMonth))
    w.comments = {
      total: stat(comments.length, 'exact', src, 'Alle Kommentare, die du im Zeitraum geschrieben hast.', 'Gelöschte Kommentare sind nicht enthalten.'),
      onReels,
      topAccounts: top,
      topEmojis: [...emo].map(([name, count]) => ({ name: normalizeEmoji(name), count })).sort((a, b) => b.count - a.count).slice(0, 5),
      avgLength: chars / comments.length,
      longest,
      emojiOnlyShare: emojiOnly / comments.length,
      mentions,
      byMonth,
      peakMonth,
      peakHour: byHour.indexOf(Math.max(...byHour)),
      meta: meta('exact', src, 'Gezählt aus deinen Kommentaren. Die Texte werden nur beim Einlesen kurz angesehen (Länge, Emojis, Erwähnungen) und nicht gespeichert.'),
    }
  }

  /* ----------------------- personality, awards, flags ---------------------- */
  w.personality = computePersonality(w, d)
  w.awards = buildAwards(w, meta, likedOwners)
  w.redFlags = buildRedFlags(w, meta)
  w.availability = buildAvailability(d)
  w.richness = [w.totals.sent, w.totals.likes, w.dms?.contacts.length, w.followers?.total, w.stories?.published, w.music?.artists.length].filter(Boolean).length
  return w
}

/* ------------------------------ music detection ---------------------------- */

let compiled: CompiledArtist[] | null = null

function detectMusic(
  texts: string[],
  likes: NTimedOwner[],
  storyLikes: NTimedOwner[],
  following: NTimedOwner[],
  meta: (q: Quality, s: string, m: string, l?: string) => Meta,
): Wrapped['music'] {
  compiled ??= compileArtists()
  const hits = new Map<string, ArtistHit>()
  const hit = (c: CompiledArtist, via: string, n = 1, follows = false) => {
    const a = c.artist
    const h = hits.get(a.id) ?? { id: a.id, name: a.name, genre: a.genre, scene: a.scene, count: 0, follows: false, via: [] }
    h.count += n
    h.follows ||= follows
    if (!h.via.includes(via)) h.via.push(via)
    hits.set(a.id, h)
  }
  const handleIndex = new Map<string, CompiledArtist>()
  for (const c of compiled) for (const h of c.handles) handleIndex.set(h, c)

  for (const t of texts) {
    // one share counts at most once per artist
    const found = new Set<CompiledArtist>()
    for (const c of compiled) if (c.re && c.re.test(t)) found.add(c)
    const owner = t.trim().split(' ').pop()
    if (owner && handleIndex.has(owner)) found.add(handleIndex.get(owner)!)
    for (const c of found) hit(c, 'geteilte Inhalte')
  }
  for (const x of likes) if (x.u && handleIndex.has(x.u)) hit(handleIndex.get(x.u)!, 'Likes')
  for (const x of storyLikes) if (x.u && handleIndex.has(x.u)) hit(handleIndex.get(x.u)!, 'Story-Likes')
  for (const x of following) if (x.u && handleIndex.has(x.u)) hit(handleIndex.get(x.u)!, 'du folgst', 0, true)

  const artists = [...hits.values()].filter((h) => h.count > 0 || h.follows).sort((a, b) => b.count - a.count || Number(b.follows) - Number(a.follows))
  if (!artists.length) return undefined
  const genres = new Map<string, number>()
  const scenes = new Map<string, number>()
  for (const h of artists) {
    inc(genres, h.genre, Math.max(1, h.count))
    inc(scenes, h.scene, Math.max(1, h.count))
  }
  return {
    artists: artists.slice(0, 12),
    genres: rank(genres, 6),
    scenes: rank(scenes, 6),
    meta: meta(
      'estimated',
      'Geteilte Reels/Beiträge (Bildunterschrift, Link, Creator), Likes, Story-Likes, gefolgte Accounts',
      'Abgleich mit einer Künstler-Datenbank (Namen, Hashtags, offizielle Accounts).',
      'Instagram-Interaktionen, keine Hörgewohnheiten: Ein geteilter Song heißt nicht, dass du ihn gehört hast.',
    ),
  }
}

/* --------------------------------- awards --------------------------------- */

function fmtMin(min: number) {
  if (min < 1) return `${Math.max(1, Math.round(min * 60))} Sek.`
  if (min < 90) return `${Math.round(min)} Min.`
  return `${(min / 60).toFixed(1).replace('.', ',')} Std.`
}

function buildAwards(w: Wrapped, meta: (q: Quality, s: string, m: string, l?: string) => Meta, likedOwners: Map<string, number>): Award[] {
  const out: Award[] = []
  const src = 'messages/inbox'
  const dms = w.dms
  if (dms?.contacts[0]) {
    const c = dms.contacts[0]
    out.push({ id: 'spouse', title: 'Dein Instagram-Ehepartner', name: c.name, username: c.username, value: c.total.toLocaleString('de-DE'), detail: 'Nachrichten hin und her', meta: meta('exact', src, 'Meiste Nachrichten (gesendet + empfangen) in einem Einzelchat.') })
  }
  if (dms?.topReelSender) {
    const c = dms.topReelSender
    out.push({ id: 'reel_dealer', title: 'Reel-Lieferant:in des Jahres', name: c.name, username: c.username, value: c.reelsReceived.toLocaleString('de-DE'), detail: 'Reels an dich geschickt', meta: meta('exact', src, 'Meiste empfangene Reel-Links von einer Person.') })
  }
  if (dms?.nightPerson) {
    const c = dms.nightPerson
    out.push({ id: 'night_chat', title: 'Dein 3-Uhr-nachts-Chat', name: c.name, username: c.username, value: c.night.toLocaleString('de-DE'), detail: 'deiner Nachrichten zwischen 0 und 5 Uhr', meta: meta('derived', src, 'Meiste von dir gesendete Nachrichten zwischen 0:00 und 4:59.', LOCAL_TZ_NOTE) })
  }
  if (dms?.fastest && dms.fastest.medianReplyMin != null) {
    const c = dms.fastest
    out.push({ id: 'always_online', title: 'Immer online', name: c.name, username: c.username, value: fmtMin(c.medianReplyMin!), detail: 'mittlere Antwortzeit auf deine Nachrichten', meta: meta('derived', src, 'Median der Zeit zwischen deiner Nachricht und ihrer direkten Antwort (Lücken über 6 Std. ignoriert, mind. 25 Antworten).') })
  }
  if (dms?.initiator) {
    const c = dms.initiator
    out.push({ id: 'regular', title: 'Dein digitaler Stammgast', name: c.name, username: c.username, value: c.initiatedByThem.toLocaleString('de-DE'), detail: 'Mal hat diese Person das Gespräch eröffnet', meta: meta('derived', src, 'Erste Nachricht nach mindestens 6 Stunden Funkstille, von der anderen Person.') })
  }
  if (dms?.marathon) {
    out.push({ id: 'marathon', title: 'Chat-Marathon', name: dms.marathon.name, username: dms.contacts.find((x) => x.name === dms.marathon!.name)?.username, value: dms.marathon.count.toLocaleString('de-DE'), detail: `Nachrichten an einem Tag (${formatDay(dms.marathon.day)})`, meta: meta('exact', src, 'Meiste Nachrichten in einem Chat an einem Kalendertag.') })
  }
  const topLiked = [...likedOwners.entries()].sort((a, b) => b[1] - a[1])[0]
  if (topLiked && topLiked[1] >= 5) {
    out.push({ id: 'addiction', title: 'Deine größte Instagram-Sucht', name: '@' + topLiked[0], username: topLiked[0], value: topLiked[1].toLocaleString('de-DE'), detail: 'Beiträge dieses Accounts geliked', meta: meta('exact', 'likes/liked_posts.json', 'Account mit den meisten von dir gelikten Beiträgen.') })
  }
  const topStory = w.stories?.topLiked[0]
  if (topStory && topStory.count >= 5) {
    out.push({ id: 'story_fan', title: 'Story-Stalker:in (liebevoll gemeint)', name: '@' + topStory.name, username: topStory.name, value: topStory.count.toLocaleString('de-DE'), detail: 'Stories dieser Person geliked', meta: meta('exact', 'story_interactions/story_likes.json', 'Meiste Story-Likes für einen Account.') })
  }
  const npc = dms?.contacts.find((c) => c.sent >= 20 && c.received <= c.sent * 0.25)
  if (npc) {
    out.push({ id: 'npc', title: 'Dein persönlicher NPC', name: npc.name, username: npc.username, value: `${npc.sent}:${npc.received}`, detail: 'deine vs. ihre Nachrichten – du redest, sie nickt', meta: meta('derived', src, 'Einzelchat mit mind. 20 eigenen Nachrichten, in dem die andere Seite höchstens ein Viertel so viel schreibt.') })
  }
  const longest = dms?.contacts.slice().sort((a, b) => b.streak - a.streak)[0]
  if (longest && longest.streak >= 5) {
    out.push({ id: 'streak', title: 'Längste Chat-Serie', name: longest.name, username: longest.username, value: `${longest.streak} Tage`, detail: 'am Stück geschrieben', meta: meta('exact', src, 'Längste Folge aufeinanderfolgender Tage mit mind. einer Nachricht im Chat.') })
  }
  if (w.activity) {
    const m = w.activity.quietMonth.value
    if (m !== w.activity.peakMonth.value) {
      out.push({ id: 'quiet', title: 'Dein Detox-Monat', name: MONTHS[m], value: w.activity.byMonth[m].toLocaleString('de-DE'), detail: 'Aktionen – dein ruhigster Monat', meta: w.activity.quietMonth })
    }
  }
  return out
}

function buildRedFlags(w: Wrapped, meta: (q: Quality, s: string, m: string, l?: string) => Meta) {
  const out: Wrapped['redFlags'] = []
  const dms = w.dms
  const pct = (x: number) => `${Math.round(x * 100)} %`
  if (dms && dms.nightShare.value >= 0.08) out.push({ text: `${pct(dms.nightShare.value)} deiner Nachrichten hast du zwischen Mitternacht und 5 Uhr geschrieben.`, meta: dms.nightShare })
  if (dms && w.totals.sent) {
    const reelShare = dms.reelsSent.value / Math.max(1, w.totals.sent.value)
    if (reelShare >= 0.15) out.push({ text: `Jede ${Math.max(2, Math.round(1 / reelShare))}. Nachricht von dir war ein Reel. Worte sind überbewertet.`, meta: meta('derived', 'messages/inbox', 'Von dir gesendete Reels geteilt durch deine Nachrichten.') })
  }
  if (dms?.contacts[0] && w.totals.sent && w.totals.received) {
    const c = dms.contacts[0]
    const share = c.total / (w.totals.sent.value + w.totals.received.value)
    if (share >= 0.25) out.push({ text: `${pct(share)} aller Nachrichten gingen an oder kamen von ${c.name}. Andere Menschen existieren auch.`, meta: meta('derived', 'messages/inbox', 'Nachrichten im Top-Chat geteilt durch alle Nachrichten.'), names: [c.name] })
  }
  if (w.followers?.notFollowingBack && w.followers.following && w.followers.notFollowingBack.value / Math.max(1, w.followers.following.value) >= 0.3) {
    out.push({ text: `${w.followers.notFollowingBack.value.toLocaleString('de-DE')} Accounts, denen du folgst, folgen dir nicht zurück.`, meta: w.followers.notFollowingBack })
  }
  if (w.totals.likes && w.totals.sent && w.totals.likes.value > w.totals.sent.value * 2 && w.totals.likes.value > 500) {
    out.push({ text: `Du hast ${(w.totals.likes.value / Math.max(1, w.totals.sent.value)).toFixed(1).replace('.', ',')}× so oft geliked wie geschrieben. Doppeltipp statt Dialog.`, meta: meta('derived', 'likes + messages', 'Likes geteilt durch gesendete Nachrichten.') })
  }
  if (w.totals.saved && w.totals.saved.value >= 100) {
    out.push({ text: `${w.totals.saved.value.toLocaleString('de-DE')} gespeicherte Beiträge. Du schaust sie dir ganz sicher irgendwann an.`, meta: w.totals.saved })
  }
  const hour = w.activity?.peakHour.value
  if (hour != null && (hour <= 4 || hour >= 23)) {
    out.push({ text: `Deine aktivste Stunde: ${hour}:00 Uhr. Schlaf ist wohl optional.`, meta: w.activity!.peakHour })
  }
  if (dms?.marathon && dms.marathon.count >= 300) {
    out.push({ text: `${dms.marathon.count} Nachrichten an einem einzigen Tag mit ${dms.marathon.name}. Alles okay?`, meta: meta('exact', 'messages/inbox', 'Meiste Nachrichten in einem Chat an einem Tag.'), names: [dms.marathon.name] })
  }
  return out.slice(0, 5)
}

function buildAvailability(d: NExport): Wrapped['availability'] {
  const ok = (k: keyof NExport['sections']) => !!d.sections[k]?.length
  const rows: Wrapped['availability'] = [
    { label: 'Nachrichten & Chats', quality: ok('messages') ? 'exact' : 'unavailable', note: ok('messages') ? 'Zeitstempel, Absender:in, Art der Nachricht' : 'Nicht im Export (Nachrichten beim Export auswählen).' },
    { label: 'Likes', quality: ok('likes') ? 'exact' : 'unavailable', note: ok('likes') ? 'Bestehende Likes mit Datum' : 'Nicht im Export.' },
    { label: 'Kommentare', quality: ok('comments') ? 'exact' : 'unavailable', note: ok('comments') ? 'Datum und Account' : 'Nicht im Export.' },
    { label: 'Gespeichert', quality: ok('saved') ? 'exact' : 'unavailable', note: ok('saved') ? 'Speicherdatum' : 'Nicht im Export.' },
    { label: 'Eigene Stories & Beiträge', quality: ok('stories') || ok('posts') ? 'exact' : 'unavailable', note: ok('stories') || ok('posts') ? 'Veröffentlichungsdatum' : 'Nicht im Export.' },
    { label: 'Follower-Entwicklung', quality: ok('followers') ? 'estimated' : 'unavailable', note: ok('followers') ? 'Nur aktuelle Follower mit Folgedatum – Verluste nicht rekonstruierbar' : 'Nicht im Export.' },
    { label: 'Reel-Zeit', quality: 'estimated', note: 'Instagram exportiert keine Wiedergabedauer. Geschätzt aus deinen gelikten, verschickten und gespeicherten Reels (Quote aus dem Reel-Verlauf gemessen), dem Reel-Verlauf oder deiner Bildschirmzeit-Angabe, nie unter den nachweislich angefassten Reels.' },
    { label: 'Aufrufe & Reichweite eigener Beiträge', quality: 'unavailable', note: 'Nicht Teil des persönlichen Datenexports.' },
  ]
  return rows
}

/* ------------------------------- reel watch time ---------------------------- */

/**
 * Instagram does not export how long you watched anything. Three honest approaches, all labelled
 * as estimates:
 *  1. Lower bound: every reel you provably touched (sent, liked, saved) must have been watched at
 *     least once → unique reels × assumed seconds.
 *  2. Calibration: story_interactions/stories_viewed.json is (despite its name) a ~30-day log of watched
 *     reels. Reels you liked, sent or saved are watched for sure, so their share found in the log tells
 *     how complete it is; corrected views ÷ those reels = with every how-many-th reel you do something.
 *  3. Rate: reels per day from that log (or the sparse videos_watched.json), projected onto the period.
 *  4. Activity: reels liked, sent or saved in the period × measured (or chosen, or assumed) factor.
 *  5. Manual: the user's own daily screen time × their estimated reel share.
 */
function estimateReelTime(
  d: NExport,
  inYear: (t: number) => boolean,
  me: string | undefined,
  days: number,
  prefs: ReelPrefs,
  meta: (q: Quality, s: string, m: string, l?: string) => Meta,
): ReelTime | undefined {
  const sec = prefs.secPerReel
  const funnel = { liked: 0, saved: 0, sent: 0, received: 0 }
  const out: Omit<ReelTime, 'best'> & { best?: ReelTime['best'] } = { prefs, days, funnel, topWatched: [] }
  const assumption = `Annahme: Ø ${sec} Sekunden pro Reel (anpassbar).`

  // 1. lower bound
  const ids = new Set<string>()
  let anonymous = 0
  for (const th of d.threads) for (const m of th.messages) {
    if (m.k !== 'reel' || m.s !== me || !inYear(m.t)) continue
    if (m.rid) ids.add(m.rid)
    else anonymous++
  }
  funnel.sent = ids.size + anonymous
  for (const th of d.threads) for (const m of th.messages) if (m.k === 'reel' && m.s !== me && inYear(m.t)) funnel.received++
  const likedIds = new Set<string>()
  const savedIds = new Set<string>()
  for (const x of d.likes) if (x.rid && inYear(x.t)) likedIds.add(x.rid)
  for (const x of d.saved) if (x.rid && inYear(x.t)) savedIds.add(x.rid)
  funnel.liked = likedIds.size
  funnel.saved = savedIds.size
  for (const id of [...likedIds, ...savedIds]) ids.add(id)
  const reels = ids.size + anonymous
  if (reels >= 5) {
    out.lowerBound = {
      value: { reels, minutes: (reels * sec) / 60 },
      ...meta('estimated', 'Von dir verschickte, gelikte und gespeicherte Reels', `Anzahl verschiedener Reels, mit denen du nachweislich etwas gemacht hast, × Ø-Dauer. ${assumption}`, 'Untergrenze: Reels, die du nur angeschaut hast, fehlen. Die echte Zeit ist fast sicher deutlich höher.'),
    }
  }

  // 2. calibration from the ~30-day reel view log (stories_viewed.json lists reels, not stories)
  const viewedLog = (d.reelsViewed ?? []).filter((x) => x.rid)
  const viewedIds = new Set(viewedLog.map((x) => x.rid!))
  if (viewedIds.size >= 50) {
    const ts = viewedLog.map((x) => x.t).sort((a, b) => a - b)
    const from = ts[0]
    const to = ts[ts.length - 1]
    const windowDays = Math.max(1, Math.round((to - from) / DAY) || 1)
    // every reel liked, sent or saved in the log's window, whatever year is analysed: this measures
    // behaviour, not the period. People who never like but send a lot are measured just as well.
    const inWin = (t: number) => t >= from && t <= to
    const actedInWindow = new Set<string>()
    for (const x of d.likes) if (x.rid && inWin(x.t)) actedInWindow.add(x.rid)
    for (const x of d.saved) if (x.rid && inWin(x.t)) actedInWindow.add(x.rid)
    for (const th of d.threads) for (const m of th.messages) if (m.k === 'reel' && m.s === me && m.rid && inWin(m.t)) actedInWindow.add(m.rid)
    let overlap = 0
    for (const id of actedInWindow) if (viewedIds.has(id)) overlap++
    if (actedInWindow.size >= 20 && overlap >= 10) {
      // a reel you liked or sent was certainly watched, so the share of them found in the log says how complete it is
      const coverage = Math.min(1, Math.max(0.2, overlap / actedInWindow.size))
      const watchedInWindow = Math.round(viewedIds.size / coverage)
      const actEvery = Math.min(200, Math.max(1.2, watchedInWindow / actedInWindow.size))
      out.calibration = { viewed: viewedIds.size, from: dayKey(from), to: dayKey(to), windowDays, actedInWindow: actedInWindow.size, overlap, coverage, watchedInWindow, perDay: watchedInWindow / windowDays, actEvery }
    }
  }

  // 3. rate: reels per day from a view log, projected onto the period
  const authorsOf = viewedLog.length >= 50 ? viewedLog : d.videosWatched
  const byAuthor = new Map<string, number>()
  for (const x of authorsOf) if (x.u) byAuthor.set(x.u, (byAuthor.get(x.u) ?? 0) + 1)
  out.topWatched = [...byAuthor].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5)
  const cal = out.calibration
  if (cal) {
    const minutesPerDay = (cal.perDay * sec) / 60
    out.rate = {
      value: { videos: cal.watchedInWindow, windowDays: cal.windowDays, from: cal.from, to: cal.to, minutesPerDay, minutes: minutesPerDay * days },
      ...meta('estimated', 'your_instagram_activity/story_interactions/stories_viewed.json (Reel-Verlauf)', `${cal.viewed.toLocaleString('de-DE')} Reels im Verlauf, darin ${Math.round(cal.coverage * 100)} % der Reels, die du in der Zeit geliked, verschickt oder gespeichert hast, → ≈ ${cal.watchedInWindow.toLocaleString('de-DE')} Reels in ${cal.windowDays} Tagen × ${days} Tage. ${assumption}`, `Instagram speichert diesen Verlauf nur für etwa einen Monat (${formatDay(cal.from)} – ${formatDay(cal.to, true)}). Die Hochrechnung geht davon aus, dass du das ganze Jahr so viel geschaut hast wie in diesem Monat.`),
    }
  } else {
    const watched = d.videosWatched.map((x) => x.t).sort((a, b) => a - b)
    if (watched.length >= 10) {
      const from = watched[0]
      const to = watched[watched.length - 1]
      const windowDays = Math.max(1, Math.ceil((to - from) / DAY))
      const minutesPerDay = (watched.length / windowDays) * sec / 60
      out.rate = {
        value: { videos: watched.length, windowDays, from: dayKey(from), to: dayKey(to), minutesPerDay, minutes: minutesPerDay * days },
        ...meta('estimated', 'ads_information/…/videos_watched.json', `${watched.length} angesehene Videos in ${windowDays} Tagen → Videos pro Tag × Ø-Dauer × ${days} Tage. ${assumption}`, `Instagram speichert diesen Verlauf nur für wenige Tage (${formatDay(dayKey(from))} – ${formatDay(dayKey(to), true)}). Die Hochrechnung geht davon aus, dass du das ganze Jahr ähnlich viel geschaut hast.`),
      }
    }
  }

  // 4. projection from everything you did with reels (liked, sent, saved): the logs cover the whole
  // year, so busy and quiet months both count, and it works for people who never like
  const actSource: 'user' | 'measured' | 'assumed' = prefs.actEvery ? 'user' : cal ? 'measured' : 'assumed'
  const actEvery = prefs.actEvery || cal?.actEvery || FALLBACK_ACT_EVERY
  if (reels >= 20) {
    const est = Math.round(reels * actEvery)
    const every = fmtEvery(actEvery)
    const how =
      actSource === 'measured'
        ? `Gemessen: In deinem Reel-Verlauf (${formatDay(cal!.from)} – ${formatDay(cal!.to, true)}) hast du mit ${cal!.actedInWindow.toLocaleString('de-DE')} von ≈ ${cal!.watchedInWindow.toLocaleString('de-DE')} Reels etwas gemacht, also mit etwa jedem ${every}.`
        : actSource === 'user'
          ? `Deine Angabe: mit jedem ${every}. Reel machst du etwas.`
          : `Annahme: mit jedem ${every}. Reel machst du etwas (anpassbar).`
    out.fromActivity = {
      value: { reels: est, acted: reels, liked: funnel.liked, sent: funnel.sent, saved: funnel.saved, minutes: (est * sec) / 60, actEvery, source: actSource },
      ...meta('estimated', 'Gelikte, verschickte und gespeicherte Reels' + (actSource === 'measured' ? ' + Reel-Verlauf' : ''), `${reels.toLocaleString('de-DE')} verschiedene Reels geliked, verschickt oder gespeichert × ${every}. ${how} ${assumption}`, actSource === 'measured' ? 'Geht davon aus, dass du das ganze Jahr ähnlich oft likest, verschickst oder speicherst wie im gemessenen Monat.' : 'Wie oft du mit einem Reel etwas machst, ist eine Annahme. Wer selten likt oder verschickt, hat deutlich mehr gesehen.'),
    }
  }

  // 5. manual screen time
  if (prefs.dailyMinutes && prefs.dailyMinutes > 0) {
    const minutesPerDay = prefs.dailyMinutes * prefs.reelShare
    out.manual = {
      value: { minutesPerDay, minutes: minutesPerDay * days },
      ...meta('estimated', 'Deine Angabe (Bildschirmzeit)', `${Math.round(prefs.dailyMinutes)} Min. Instagram pro Tag × ${Math.round(prefs.reelShare * 100)} % Reels × ${days} Tage.`, 'Beruht auf deiner eigenen Angabe, nicht auf dem Export.'),
    }
  }

  const count = (min: number) => Math.round((min * 60) / sec)
  // Never below what you provably touched. With a measured like rate the like projection is best: it
  // covers the whole year. Otherwise take the higher projection, because short view logs are samples.
  const floor = out.lowerBound?.value.reels ?? 0
  const actBest = out.fromActivity && { minutes: out.fromActivity.value.minutes, count: out.fromActivity.value.reels, basis: 'activity' as const, meta: out.fromActivity }
  const rateBest = out.rate && { minutes: out.rate.value.minutes, count: count(out.rate.value.minutes), basis: 'rate' as const, meta: out.rate }
  const proj = actBest && actSource !== 'assumed' ? actBest : [actBest, rateBest].filter((x) => !!x).sort((a, b) => b.count - a.count)[0]
  if (out.manual) out.best = { minutes: out.manual.value.minutes, count: count(out.manual.value.minutes), basis: 'manual', meta: out.manual }
  else if (proj && proj.count > floor) out.best = proj
  else if (out.lowerBound) out.best = { minutes: out.lowerBound.value.minutes, count: floor, basis: 'lower', meta: out.lowerBound }
  return out.best ? (out as ReelTime) : undefined
}

/** "geliked, verschickt oder gespeichert", leaving out what the person never does */
export function actVerbs(v: { liked: number; sent: number; saved: number }, join = 'oder'): string {
  const w = [v.liked && 'geliked', v.sent && 'verschickt', v.saved && 'gespeichert'].filter(Boolean) as string[]
  if (!w.length) return 'verschickt'
  return w.length === 1 ? w[0] : `${w.slice(0, -1).join(', ')} ${join} ${w[w.length - 1]}`
}

/** 3.83 → "3,8", 24.6 → "25" */
export function fmtEvery(n: number): string {
  return (n < 10 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('de-DE')
}

/** "≈ 243 Stunden", "≈ 45 Minuten" */
export function formatDuration(minutes: number): { value: string; unit: string } {
  if (minutes < 90) return { value: Math.max(1, Math.round(minutes)).toLocaleString('de-DE'), unit: 'Minuten' }
  const h = minutes / 60
  return { value: (h < 10 ? Math.round(h * 10) / 10 : Math.round(h)).toLocaleString('de-DE'), unit: 'Stunden' }
}
