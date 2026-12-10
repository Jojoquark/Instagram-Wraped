/**
 * Normalized, privacy-reduced representation of an Instagram data export.
 * Message *text* is never stored here, only aggregate signals (kind, emoji counts).
 * Timestamps are unix milliseconds.
 */

export type MsgKind =
  | 'text'
  | 'reel'
  | 'post'
  | 'story_share'
  | 'link'
  | 'photo'
  | 'video'
  | 'voice'
  | 'story_reply'
  | 'like'
  | 'other'

export interface NMessage {
  t: number
  /** sender display name (as exported) */
  s: string
  k: MsgKind
  /** original content owner (username) for shared reels/posts */
  o?: string
  /** emojis used in this message (only stored for the account owner's own messages) */
  e?: string[]
  /** music hints: lowercase caption/link snippet, max 160 chars, only for shares */
  h?: string
  /** reel shortcode for shared reels (deduplication only) */
  rid?: string
}

export interface NThread {
  id: string
  title: string
  participants: string[]
  isGroup: boolean
  isRequest: boolean
  messages: NMessage[]
  /** reactions the owner gave inside this thread */
  reactionsGiven: string[]
}

/** One of your own comments. The text itself is never stored, only its shape. */
export interface NComment {
  t: number
  /** account whose post/reel you commented on */
  u?: string
  /** length in characters (grapheme clusters) */
  len: number
  /** emojis used */
  e?: string[]
  /** number of @mentions */
  m?: number
  /** comment on a reel (reels_comments.json) */
  reel?: boolean
}

export interface NTimedOwner {
  t: number
  /** account the interaction refers to (username), if exported */
  u?: string
  /** reel shortcode when the entry links to a reel */
  rid?: string
}

export interface NExport {
  version: 1
  source: 'zip' | 'files' | 'demo'
  owner: { username?: string; name?: string; /** own profile picture from the export (data URL), never other people's */ photo?: string }
  /** resolved display name used as sender_name for own messages */
  ownerSenderName?: string
  threads: NThread[]
  likes: NTimedOwner[]
  likedComments: NTimedOwner[]
  comments: NComment[]
  saved: NTimedOwner[]
  storyLikes: NTimedOwner[]
  storyInteractions: (NTimedOwner & { kind: string })[]
  posts: number[]
  stories: number[]
  reels: number[]
  followers: NTimedOwner[]
  following: NTimedOwner[]
  unfollowed: NTimedOwner[]
  postsViewed: NTimedOwner[]
  videosWatched: NTimedOwner[]
  /** reels from Instagram's ~30-day view log (story_interactions/stories_viewed.json, which actually lists reels) */
  reelsViewed: NTimedOwner[]
  searches: number[]
  logins: number[]
  /** which known data sections were found, mapped to the files they came from */
  sections: Partial<Record<SectionKey, string[]>>
  /** non-fatal parse problems (file + message) */
  warnings: string[]
  /** true when the export looks like HTML-only (needs JSON re-export) */
  htmlOnly: boolean
  fileCount: number
}

export type SectionKey =
  | 'messages'
  | 'personal'
  | 'likes'
  | 'likedComments'
  | 'comments'
  | 'saved'
  | 'storyLikes'
  | 'storyInteractions'
  | 'posts'
  | 'stories'
  | 'reels'
  | 'followers'
  | 'following'
  | 'unfollowed'
  | 'postsViewed'
  | 'videosWatched'
  | 'reelsViewed'
  | 'searches'
  | 'logins'

export const SECTION_LABELS: Record<SectionKey, string> = {
  messages: 'Direktnachrichten',
  personal: 'Profilinformationen',
  likes: 'Gelikte Beiträge',
  likedComments: 'Gelikte Kommentare',
  comments: 'Kommentare',
  saved: 'Gespeicherte Beiträge',
  storyLikes: 'Story-Likes',
  storyInteractions: 'Story-Interaktionen',
  posts: 'Eigene Beiträge',
  stories: 'Eigene Stories',
  reels: 'Eigene Reels',
  followers: 'Follower',
  following: 'Gefolgte Accounts',
  unfollowed: 'Kürzlich entfolgt',
  postsViewed: 'Angesehene Beiträge',
  videosWatched: 'Angesehene Videos',
  reelsViewed: 'Angesehene Reels',
  searches: 'Suchen',
  logins: 'Logins',
}

