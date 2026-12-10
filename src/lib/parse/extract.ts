import { extractEmojis, fixText } from './text'
import type { MsgKind, NComment, NExport, NMessage, NThread, NTimedOwner, SectionKey } from './types'

/* eslint-disable @typescript-eslint/no-explicit-any */
type J = any

/** Normalize seconds / milliseconds to milliseconds; returns 0 for implausible values. */
export function toMs(v: unknown): number {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN
  if (!Number.isFinite(n) || n <= 0) return 0
  const ms = n < 1e11 ? n * 1000 : n
  // Instagram launched 2010; reject obviously broken values
  if (ms < Date.UTC(2010, 0, 1) || ms > Date.UTC(2100, 0, 1)) return 0
  return ms
}

/** Flatten the common wrapper shapes ({key: [...]}, [...]) into a list of entries. */
export function entriesOf(json: J): J[] {
  if (Array.isArray(json)) return json
  if (json && typeof json === 'object') {
    const out: J[] = []
    for (const v of Object.values(json)) if (Array.isArray(v)) out.push(...v)
    return out
  }
  return []
}

const TIME_KEYS = ['timestamp', 'timestamp_ms', 'creation_timestamp', 'taken_at']

/** Best-effort timestamp of one export entry across the known export generations. */
export function tsOf(e: J): number {
  if (!e || typeof e !== 'object') return 0
  for (const k of TIME_KEYS) if (e[k] != null) {
    const t = toMs(e[k])
    if (t) return t
  }
  const sl = e.string_list_data
  if (Array.isArray(sl)) for (const x of sl) {
    const t = toMs(x?.timestamp)
    if (t) return t
  }
  const sm = e.string_map_data
  if (sm && typeof sm === 'object') {
    for (const v of Object.values<J>(sm)) {
      const t = toMs(v?.timestamp)
      if (t) return t
    }
  }
  if (Array.isArray(e.media)) for (const m of e.media) {
    const t = toMs(m?.creation_timestamp ?? m?.timestamp)
    if (t) return t
  }
  if (Array.isArray(e.label_values)) {
    for (const lv of e.label_values) {
      const t = toMs(lv?.timestamp_value ?? lv?.timestamp)
      if (t) return t
    }
  }
  return 0
}

// Newer exports nest the account as {Name, Username, URL}; "Name" is the display name
// (may contain spaces/emoji), so labels are tried in this order and "Name" only as a last resort.
const LABEL_PRIORITY = [/^(user ?name|benutzername|nutzername)$/i, /^(media owner|owner|author|autor|inhaber:?in)$/i]
const LABEL_FALLBACK = /^(account|konto|name)$/i
const PROFILE_URL = /instagram\.com\/(?:_u\/)?([A-Za-z0-9._]{1,30})\/?(?:[?#].*)?$/

function findLabel(lv: J, re: RegExp, depth = 0): string | undefined {
  if (!Array.isArray(lv) || depth > 5) return undefined
  for (const x of lv) {
    if (!x || typeof x !== 'object') continue
    if (typeof x.label === 'string' && re.test(x.label.trim()) && typeof x.value === 'string' && x.value) return x.value
    const nested = findLabel(x.dict, re, depth + 1) ?? findLabel(x.vec, re, depth + 1)
    if (nested) return nested
  }
  return undefined
}

/** profile URL inside an owner block, e.g. {label: "URL", value: "https://www.instagram.com/someone"} */
function findProfileUrl(lv: J, depth = 0, inOwner = false): string | undefined {
  if (!Array.isArray(lv) || depth > 5) return undefined
  for (const x of lv) {
    if (!x || typeof x !== 'object') continue
    const owner = inOwner || (typeof x.title === 'string' && LABEL_PRIORITY[1].test(x.title.trim()))
    if (owner && typeof x.label === 'string' && /^url$/i.test(x.label) && typeof x.value === 'string') {
      const m = x.value.match(PROFILE_URL)
      if (m && !['p', 'reel', 'reels', 'stories', 'tv', 'explore'].includes(m[1].toLowerCase())) return m[1]
    }
    const nested = findProfileUrl(x.dict, depth + 1, owner) ?? findProfileUrl(x.vec, depth + 1, owner)
    if (nested) return nested
  }
  return undefined
}

function searchLabelValues(lv: J): string | undefined {
  for (const re of LABEL_PRIORITY) {
    const v = findLabel(lv, re)
    if (v) return v
  }
  return findProfileUrl(lv) ?? findLabel(lv, LABEL_FALLBACK)
}

/** Username the entry refers to (owner of the liked post, follower name, …). */
export function ownerOf(e: J): string | undefined {
  if (!e || typeof e !== 'object') return undefined
  const sm = e.string_map_data
  if (sm && typeof sm === 'object') {
    for (const k of ['Media Owner', 'Author', 'Owner', 'Username', 'Benutzername', 'Autor']) {
      const v = sm[k]?.value
      if (typeof v === 'string' && v) return clean(v)
    }
  }
  const lvOwner = Array.isArray(e.label_values) ? searchLabelValues(e.label_values) : undefined
  if (lvOwner && /^@?[A-Za-z0-9._]{1,30}$/.test(lvOwner.trim())) return clean(lvOwner)
  if (typeof e.title === 'string' && e.title.trim()) return clean(e.title)
  const sl = e.string_list_data
  if (Array.isArray(sl) && typeof sl[0]?.value === 'string' && sl[0].value) return clean(sl[0].value)
  if (Array.isArray(sl) && typeof sl[0]?.href === 'string') {
    const m = sl[0].href.match(/instagram\.com\/(?:_u\/)?([A-Za-z0-9._]+)/)
    if (m) return clean(m[1])
  }
  return lvOwner ? clean(lvOwner) : undefined
}

function clean(s: string) {
  return fixText(s).trim().replace(/^@/, '').toLowerCase()
}

const REEL_ID_RE = /instagram\.com\/(?:share\/)?reels?\/([A-Za-z0-9_-]{5,})/i

/** Shortcode of a reel link, e.g. https://www.instagram.com/reel/AbC123/ → AbC123 */
export function reelId(link: unknown): string | undefined {
  return typeof link === 'string' ? link.match(REEL_ID_RE)?.[1] : undefined
}

/** First link found in an entry, across the known export shapes. */
export function hrefOf(e: J): string | undefined {
  if (!e || typeof e !== 'object') return undefined
  if (typeof e.href === 'string') return e.href
  for (const x of Array.isArray(e.string_list_data) ? e.string_list_data : []) if (typeof x?.href === 'string') return x.href
  if (e.string_map_data && typeof e.string_map_data === 'object')
    for (const v of Object.values<J>(e.string_map_data)) if (typeof v?.href === 'string') return v.href
  for (const lv of Array.isArray(e.label_values) ? e.label_values : []) {
    if (typeof lv?.href === 'string') return lv.href
    if (typeof lv?.value === 'string' && /^https?:\/\//.test(lv.value)) return lv.value
  }
  return undefined
}

export function timedOwners(json: J): NTimedOwner[] {
  const out: NTimedOwner[] = []
  for (const e of entriesOf(json)) {
    const t = tsOf(e)
    if (!t) continue
    const x: NTimedOwner = { t }
    const u = ownerOf(e)
    if (u) x.u = u
    const rid = reelId(hrefOf(e))
    if (rid) x.rid = rid
    out.push(x)
  }
  return out
}

const COMMENT_LABEL = /^(comment|kommentar)$/i
const graphemes = (() => {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment(s: string): Iterable<unknown> } }).Segmenter
  const seg = Seg ? new Seg(undefined, { granularity: 'grapheme' }) : null
  return (s: string) => (seg ? [...seg.segment(s)].length : [...s].length)
})()

/** Own comments: time, account, length, emojis, mentions. The text is read here and dropped. */
export function ownComments(json: J, reel: boolean): NComment[] {
  const out: NComment[] = []
  for (const e of entriesOf(json)) {
    const t = tsOf(e)
    if (!t) continue
    let raw: unknown = e?.string_map_data?.Comment?.value ?? e?.string_map_data?.Kommentar?.value
    if (raw == null && Array.isArray(e?.label_values)) raw = e.label_values.find((x: J) => typeof x?.label === 'string' && COMMENT_LABEL.test(x.label.trim()))?.value
    const text = fixText(typeof raw === 'string' ? raw : '')
    const c: NComment = { t, len: graphemes(text.trim()) }
    const u = ownerOf(e)
    if (u) c.u = u
    const em = extractEmojis(text, 8)
    if (em.length) c.e = em
    const mentions = text.match(/@[A-Za-z0-9._]+/g)?.length ?? 0
    if (mentions) c.m = mentions
    if (reel) c.reel = true
    out.push(c)
  }
  return out
}

export function timestamps(json: J): number[] {
  const out: number[] = []
  for (const e of entriesOf(json)) {
    const t = tsOf(e)
    if (t) out.push(t)
  }
  return out
}

/* ------------------------------------------------------------------ */
/* Messages                                                           */
/* ------------------------------------------------------------------ */

const LIKE_RE = /^(liked a message|.{0,60} liked a message|reacted .{1,16} to your message|hat eine nachricht mit „gefällt mir“ markiert)$/i
const STORY_RE = /(replied to (your|their) story|reacted .{0,16}to (your|their) story|mentioned (you|.{1,40}) in (their|your) story|auf deine story geantwortet|auf ihre story geantwortet)/i
const CALL_RE = /(started (a|an) (video|audio) (chat|call)|(video|audio) (chat|call) ended|missed (a|an) (video|audio) (chat|call))/i

export function classifyMessage(m: J): { k: MsgKind; o?: string; h?: string; rid?: string } {
  const content = typeof m.content === 'string' ? fixText(m.content) : ''
  const share = m.share
  if (share && typeof share === 'object') {
    const link: string = typeof share.link === 'string' ? share.link : ''
    const o = typeof share.original_content_owner === 'string' ? clean(share.original_content_owner) : undefined
    const text = typeof share.share_text === 'string' ? fixText(share.share_text) : ''
    const h = `${text} ${link} ${o ?? ''}`.toLowerCase().slice(0, 220)
    let k: MsgKind = 'link'
    if (/instagram\.com\/(reels?|share\/reel)\//i.test(link) || /\/reel\//i.test(link)) k = 'reel'
    else if (/instagram\.com\/(p|share\/p)\//i.test(link)) k = 'post'
    else if (/instagram\.com\/stories\//i.test(link)) k = 'story_share'
    else if (!link && (text || o)) k = 'post'
    return { k, o, h, rid: k === 'reel' ? reelId(link) : undefined }
  }
  if (STORY_RE.test(content)) return { k: 'story_reply' }
  if (LIKE_RE.test(content.trim())) return { k: 'like' }
  if (Array.isArray(m.photos) && m.photos.length) return { k: 'photo' }
  if (Array.isArray(m.videos) && m.videos.length) return { k: 'video' }
  if (Array.isArray(m.audio_files) && m.audio_files.length) return { k: 'voice' }
  if (m.call_duration != null || CALL_RE.test(content)) return { k: 'other' }
  if (Array.isArray(m.gifs) && m.gifs.length) return { k: 'other' }
  if (m.sticker) return { k: 'other' }
  if (content) return { k: 'text' }
  return { k: 'other' }
}

export function parseThreadFile(json: J, id: string, isRequest: boolean): NThread | null {
  if (!json || !Array.isArray(json.messages)) return null
  const participants: string[] = Array.isArray(json.participants)
    ? json.participants.map((p: J) => fixText(p?.name)).filter(Boolean)
    : []
  const messages: NMessage[] = []
  const reactionsGiven: string[] = []
  for (const m of json.messages) {
    const t = toMs(m?.timestamp_ms ?? m?.timestamp)
    if (!t) continue
    const s = fixText(m.sender_name)
    const { k, o, h, rid } = classifyMessage(m)
    const msg: NMessage = { t, s, k }
    if (o) msg.o = o
    if (rid) msg.rid = rid
    if (h) msg.h = h
    if (k === 'text') {
      const e = extractEmojis(fixText(m.content))
      if (e.length) msg.e = e
    }
    if (Array.isArray(m.reactions)) {
      for (const r of m.reactions) {
        if (r && typeof r.reaction === 'string') {
          // actor is resolved to the owner later, stored with a marker
          reactionsGiven.push(`${fixText(r.actor)}\u0000${fixText(r.reaction)}`)
        }
      }
    }
    messages.push(msg)
  }
  return {
    id,
    title: fixText(json.title) || participants.join(', '),
    participants,
    isGroup: participants.length > 2,
    isRequest,
    messages,
    reactionsGiven,
  }
}

/* ------------------------------------------------------------------ */
/* Path routing                                                       */
/* ------------------------------------------------------------------ */

type Route =
  | { kind: 'thread'; id: string; isRequest: boolean }
  | { kind: 'section'; key: SectionKey }

const SECTION_PATTERNS: [RegExp, SectionKey][] = [
  [/(^|\/)personal_information\.json$/, 'personal'],
  [/(^|\/)liked_posts\.json$/, 'likes'],
  [/(^|\/)liked_comments\.json$/, 'likedComments'],
  [/(^|\/)comments\/(post_comments(_\d+)?|reels_comments|comments)\.json$/, 'comments'],
  [/(^|\/)saved_posts\.json$/, 'saved'],
  [/(^|\/)story_interactions\/story_likes\.json$/, 'storyLikes'],
  [/(^|\/)story_interactions\/(polls|quizzes|emoji_sliders|questions|countdowns|emoji_story_reactions|story_reaction_sticker_reactions)\.json$/, 'storyInteractions'],
  [/(^|\/)(content|media)\/posts(_\d+)?\.json$/, 'posts'],
  [/(^|\/)(content|media)\/stories\.json$/, 'stories'],
  [/(^|\/)(content|media)\/reels\.json$/, 'reels'],
  [/(^|\/)followers(_\d+)?\.json$/, 'followers'],
  [/(^|\/)following\.json$/, 'following'],
  [/(^|\/)recently_unfollowed_(profiles|accounts)\.json$/, 'unfollowed'],
  [/(^|\/)posts_viewed\.json$/, 'postsViewed'],
  [/(^|\/)videos_watched\.json$/, 'videosWatched'],
  [/(^|\/)(stories_viewed|reels_viewed|videos_viewed)\.json$/, 'reelsViewed'],
  [/(^|\/)(account|profile|word_or_phrase|tag|keyword)_searches\.json$/, 'searches'],
  [/(^|\/)login_activity\.json$/, 'logins'],
]

export function routeFile(path: string): Route | null {
  const p = path.replace(/\\/g, '/').toLowerCase()
  if (!p.endsWith('.json')) return null
  const mt = p.match(/(?:^|\/)messages\/(inbox|message_requests|filtered_threads)\/([^/]+)\/message_\d+\.json$/)
  if (mt) return { kind: 'thread', id: `${mt[1] === 'inbox' ? '' : 'req:'}${mt[2]}`, isRequest: mt[1] !== 'inbox' }
  for (const [re, key] of SECTION_PATTERNS) if (re.test(p)) return { kind: 'section', key }
  return null
}

export function isRelevantPath(path: string): boolean {
  return routeFile(path) !== null
}

export function isHtmlExportPath(path: string): boolean {
  const p = path.toLowerCase()
  return /(^|\/)messages\/inbox\/[^/]+\/message_\d+\.html$/.test(p) || /(^|\/)(followers_\d+|following|liked_posts|personal_information)\.html$/.test(p)
}

function readPersonal(json: J): { username?: string; name?: string } {
  const out: { username?: string; name?: string } = {}
  for (const e of entriesOf(json)) {
    const sm = e?.string_map_data
    if (sm) {
      const u = sm.Username?.value ?? sm.Benutzername?.value
      const n = sm.Name?.value
      if (u && !out.username) out.username = clean(u)
      if (n && !out.name) out.name = fixText(n)
    }
    if (Array.isArray(e?.label_values)) {
      for (const lv of e.label_values) {
        if (/^(username|benutzername)$/i.test(lv?.label) && lv.value && !out.username) out.username = clean(lv.value)
        if (/^name$/i.test(lv?.label) && lv.value && !out.name) out.name = fixText(lv.value)
      }
    }
  }
  return out
}

function storyKind(path: string) {
  const m = path.toLowerCase().match(/story_interactions\/([a-z_]+)\.json$/)
  return m ? m[1] : 'other'
}

/** Accumulates parsed files into an NExport. */
export class ExportBuilder {
  data: NExport
  private threadMap = new Map<string, NThread>()

  constructor(source: NExport['source']) {
    this.data = {
      ...emptyExportShape(),
      source,
    }
  }

  private mark(key: SectionKey, path: string) {
    const list = (this.data.sections[key] ??= [])
    if (list.length < 20) list.push(path)
  }

  addJson(path: string, json: J) {
    const r = routeFile(path)
    if (!r) return
    this.data.fileCount++
    const d = this.data
    if (r.kind === 'thread') {
      const t = parseThreadFile(json, r.id, r.isRequest)
      if (!t) return
      this.mark('messages', path)
      const existing = this.threadMap.get(r.id)
      if (existing) {
        existing.messages.push(...t.messages)
        existing.reactionsGiven.push(...t.reactionsGiven)
      } else this.threadMap.set(r.id, t)
      return
    }
    this.mark(r.key, path)
    switch (r.key) {
      case 'personal':
        d.owner = { ...readPersonal(json), ...prune(d.owner) }
        break
      case 'likes': d.likes.push(...timedOwners(json)); break
      case 'likedComments': d.likedComments.push(...timedOwners(json)); break
      case 'comments': d.comments.push(...ownComments(json, /reels_comments/i.test(path))); break
      case 'saved': d.saved.push(...timedOwners(json)); break
      case 'storyLikes': d.storyLikes.push(...timedOwners(json)); break
      case 'storyInteractions': {
        const kind = storyKind(path)
        d.storyInteractions.push(...timedOwners(json).map((x) => ({ ...x, kind })))
        break
      }
      case 'posts': d.posts.push(...timestamps(json)); break
      case 'stories': d.stories.push(...timestamps(json)); break
      case 'reels': d.reels.push(...timestamps(json)); break
      case 'followers': d.followers.push(...timedOwners(json)); break
      case 'following': d.following.push(...timedOwners(json)); break
      case 'unfollowed': d.unfollowed.push(...timedOwners(json)); break
      case 'postsViewed': d.postsViewed.push(...timedOwners(json)); break
      case 'videosWatched': d.videosWatched.push(...timedOwners(json)); break
      // despite its name this log lists reels; keep only entries that link to one
      case 'reelsViewed': d.reelsViewed.push(...timedOwners(json).filter((x) => x.rid)); break
      case 'searches': d.searches.push(...timestamps(json)); break
      case 'logins': d.logins.push(...timestamps(json)); break
    }
  }

  warn(msg: string) {
    if (this.data.warnings.length < 50) this.data.warnings.push(msg)
  }

  finish(): NExport {
    const d = this.data
    d.threads = [...this.threadMap.values()]
    for (const t of d.threads) t.messages.sort((a, b) => a.t - b.t)
    d.ownerSenderName = resolveOwnerSender(d)
    const me = d.ownerSenderName
    // Keep emoji + reaction aggregates only for the owner's own activity.
    for (const t of d.threads) {
      for (const m of t.messages) if (m.e && m.s !== me) delete m.e
      t.reactionsGiven = t.reactionsGiven
        .filter((r) => r.split('\u0000')[0] === me)
        .map((r) => r.split('\u0000')[1])
    }
    d.followers = dedupeOwners(d.followers)
    d.following = dedupeOwners(d.following)
    return d
  }
}

function prune<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== '')) as Partial<T>
}

function dedupeOwners(list: NTimedOwner[]): NTimedOwner[] {
  const seen = new Map<string, NTimedOwner>()
  const anon: NTimedOwner[] = []
  for (const x of list) {
    if (!x.u) { anon.push(x); continue }
    const prev = seen.get(x.u)
    if (!prev || x.t < prev.t) seen.set(x.u, x)
  }
  return [...seen.values(), ...anon]
}

/**
 * The export does not flag which sender is the owner. The owner is the one participant
 * present in (almost) every thread. Falls back to the profile name.
 */
export function resolveOwnerSender(d: NExport): string | undefined {
  const counts = new Map<string, number>()
  for (const t of d.threads) for (const p of new Set(t.participants)) counts.set(p, (counts.get(p) ?? 0) + 1)
  const name = d.owner.name
  if (d.threads.length >= 2) {
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1])
    if (sorted[0] && sorted[0][1] >= Math.max(2, d.threads.length * 0.6)) {
      if (name && counts.get(name) === sorted[0][1]) return name
      return sorted[0][0]
    }
  }
  if (name && counts.has(name)) return name
  if (d.owner.username && counts.has(d.owner.username)) return d.owner.username
  return d.threads.length === 1 ? undefined : name
}

function emptyExportShape(): NExport {
  return {
    version: 1,
    source: 'zip',
    owner: {},
    threads: [],
    likes: [], likedComments: [], comments: [], saved: [], storyLikes: [], storyInteractions: [],
    posts: [], stories: [], reels: [],
    followers: [], following: [], unfollowed: [],
    postsViewed: [], videosWatched: [], reelsViewed: [], searches: [], logins: [],
    sections: {}, warnings: [], htmlOnly: false, fileCount: 0,
  }
}
