import { ExportBuilder } from './parse/extract'
import type { NExport } from './parse/types'

/* Deterministic fictional data in the real Instagram export format. All names are invented. */

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Encode a string the way Instagram does (UTF-8 bytes as \u00XX code points). */
export function mojibake(s: string) {
  return Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join('')
}

const ME = 'Alex Demo'
const PEOPLE = [
  { name: 'Lena Sommer', weight: 30, night: 0.12, reels: 0.12, reply: 3 },
  { name: 'Mo Okafor', weight: 18, night: 0.35, reels: 0.8, reply: 9 },
  { name: 'Jonas Brandt', weight: 11, night: 0.05, reels: 0.15, reply: 40 },
  { name: 'Aylin Kaya', weight: 9, night: 0.1, reels: 0.25, reply: 1.2 },
  { name: 'Noah Weiß', weight: 6, night: 0.08, reels: 0.5, reply: 25 },
  { name: 'Sophie Laurent', weight: 4, night: 0.02, reels: 0.1, reply: 60 },
  { name: 'Elif Demir', weight: 3, night: 0.15, reels: 0.2, reply: 15 },
  { name: 'Ben Fischer', weight: 2, night: 0.05, reels: 0.4, reply: 90 },
  { name: 'Mila Nowak', weight: 2, night: 0.02, reels: 0.05, reply: 30 },
]
const CREATORS = ['comedy.daily', 'apache_207', 'memes.de', 'kendricklamar', 'foodie.berlin', 'shirindavid', 'travel.frames', 'ninachuba', 'gym.reels', 'sabrinacarpenter', 'centralcee', 'katzencontent']
const CAPTIONS: Record<string, string> = {
  apache_207: 'Apache 207 live 🔥 #apache207',
  kendricklamar: 'not like us 🌴 #kendricklamar',
  shirindavid: 'Shirin David – Studio Session',
  ninachuba: 'Nina Chuba Tour Vlog ✨',
  sabrinacarpenter: 'Sabrina Carpenter on stage',
  centralcee: 'Central Cee freestyle 🇬🇧',
  'memes.de': 'Wenn der Wecker klingelt 😭',
  'comedy.daily': 'POV: Montag',
}
const EMOJIS = ['😂', '😭', '❤️', '🔥', '💀', '🥹', '👀', '✨', '🙏', '😅']
const WORDS = ['haha', 'ok', 'wann', 'morgen', 'safe', 'digga', 'omg', 'ja', 'nein', 'lol', 'krass', 'wo bist du', 'komm', 'gleich da']

function hourFor(r: () => number, night: number) {
  const x = r()
  if (x < night) return Math.floor(r() * 5)
  const evening = [17, 18, 19, 20, 21, 21, 22, 22, 23, 12, 13, 15, 16, 8, 9, 10]
  return evening[Math.floor(r() * evening.length)]
}

export function demoRawFiles(year = new Date().getFullYear()): Record<string, unknown> {
  const r = rng(2026)
  const files: Record<string, unknown> = {}
  const root = 'instagram-alex.wrapped-demo/'
  // fixed end date keeps the demo deterministic (same numbers on every visit)
  const end = new Date(year, 11, 1).getTime()
  const start = new Date(year - 1, 6, 1).getTime()
  const span = end - start
  const ts = () => start + r() * span
  const seasonal = () => {
    // more activity in summer & december
    for (;;) {
      const t = ts()
      const m = new Date(t).getMonth()
      const w = [0.7, 0.6, 0.7, 0.8, 0.9, 1, 1, 0.95, 0.8, 0.85, 0.9, 1][m]
      if (r() < w) return t
    }
  }

  files[root + 'personal_information/personal_information/personal_information.json'] = {
    profile_user: [{ string_map_data: { Username: { value: 'alex.wrapped' }, Name: { value: mojibake(ME) } } }],
  }

  // ---- 1:1 threads
  PEOPLE.forEach((p, idx) => {
    const messages: Record<string, unknown>[] = []
    const sessions = Math.round(p.weight * 14)
    for (let s = 0; s < sessions; s++) {
      const base = seasonal()
      const d = new Date(base)
      d.setHours(hourFor(r, p.night), Math.floor(r() * 60))
      let t = d.getTime()
      const len = 3 + Math.floor(r() * (p.weight > 15 ? 40 : 16))
      let fromMe = r() < 0.5
      for (let i = 0; i < len; i++) {
        const sender = fromMe ? ME : p.name
        const msg: Record<string, unknown> = { sender_name: mojibake(sender), timestamp_ms: Math.round(t), is_geoblocked_for_viewer: false }
        const x = r()
        if (x < p.reels * 0.35) {
          const c = CREATORS[Math.floor(r() * r() * CREATORS.length)]
          msg.share = { link: `https://www.instagram.com/reel/${Math.floor(r() * 1e10).toString(36)}/`, share_text: mojibake(CAPTIONS[c] ?? 'unbedingt anschauen'), original_content_owner: c }
          msg.content = `${sender} sent an attachment.`
        } else if (x < p.reels * 0.35 + 0.03) {
          msg.photos = [{ uri: 'photo.jpg', creation_timestamp: Math.round(t / 1000) }]
        } else if (x < p.reels * 0.35 + 0.05) {
          msg.audio_files = [{ uri: 'audio.mp4', creation_timestamp: Math.round(t / 1000) }]
        } else if (x < p.reels * 0.35 + 0.07) {
          msg.content = fromMe ? `You replied to their story` : `Replied to your story`
        } else {
          const w = WORDS[Math.floor(r() * WORDS.length)]
          const e = r() < 0.35 ? ' ' + EMOJIS[Math.floor(r() * r() * EMOJIS.length)] : ''
          msg.content = mojibake(w + e)
        }
        if (r() < 0.06) msg.reactions = [{ reaction: mojibake(EMOJIS[Math.floor(r() * 4)]), actor: mojibake(fromMe ? p.name : ME) }]
        messages.push(msg)
        const gap = fromMe ? p.reply * (0.2 + r() * 1.6) : 1 + r() * 8
        t += gap * 60_000
        if (r() < 0.55) fromMe = !fromMe
      }
    }
    // a marathon day with Lena
    if (idx === 0) {
      let t = new Date(year, 6, 14, 10).getTime()
      for (let i = 0; i < 380; i++) {
        messages.push({ sender_name: mojibake(i % 2 ? p.name : ME), timestamp_ms: Math.round(t), content: mojibake(WORDS[i % WORDS.length]) })
        t += 2 * 60_000 + r() * 60_000
      }
    }
    messages.sort((a, b) => (b.timestamp_ms as number) - (a.timestamp_ms as number))
    const slug = p.name.split(' ')[0].toLowerCase() + '_' + (1000 + idx * 137)
    files[`${root}your_instagram_activity/messages/inbox/${slug}/message_1.json`] = {
      participants: [{ name: mojibake(p.name) }, { name: mojibake(ME) }],
      messages,
      title: mojibake(p.name),
      is_still_participant: true,
      thread_path: `inbox/${slug}`,
    }
  })

  // ---- group chat
  {
    const members = ['Lena Sommer', 'Mo Okafor', 'Aylin Kaya', 'Ben Fischer', ME]
    const messages = []
    for (let i = 0; i < 900; i++) {
      const sender = members[Math.floor(r() * members.length)]
      messages.push({ sender_name: mojibake(sender), timestamp_ms: Math.round(seasonal()), content: mojibake(WORDS[Math.floor(r() * WORDS.length)]) })
    }
    files[`${root}your_instagram_activity/messages/inbox/abifahrt_99/message_1.json`] = {
      participants: members.map((name) => ({ name: mojibake(name) })),
      messages,
      title: mojibake('Abifahrt 🌊'),
      thread_path: 'inbox/abifahrt_99',
    }
  }

  // ---- likes, saved, comments, story likes
  const likeOwners = ['katzencontent', 'apache_207', 'travel.frames', 'lena.sommer', 'mo.okafor', 'foodie.berlin', 'memes.de', 'ninachuba', 'kendricklamar', 'aylin.k']
  const likedReels: { href: string; t: number }[] = []
  files[root + 'your_instagram_activity/likes/liked_posts.json'] = {
    likes_media_likes: Array.from({ length: 2600 }, () => {
      const o = likeOwners[Math.floor(r() * r() * likeOwners.length)]
      const t = seasonal()
      const kind = r() < 0.45 ? 'reel' : 'p'
      const href = `https://www.instagram.com/${kind}/${Math.floor(r() * 1e12).toString(36)}/`
      if (kind === 'reel') likedReels.push({ href, t })
      return { title: o, string_list_data: [{ href, value: '👍', timestamp: Math.round(t / 1000) }] }
    }),
  }
  files[root + 'your_instagram_activity/saved/saved_posts.json'] = {
    saved_saved_media: Array.from({ length: 214 }, () => ({ title: likeOwners[Math.floor(r() * likeOwners.length)], string_map_data: { 'Saved on': { href: 'https://www.instagram.com/p/x/', timestamp: Math.round(seasonal() / 1000) } } })),
  }
  const COMMENTS = ['😂😂😂', '🔥', 'ich kann nicht mehr 😭', '@lena.sommer das sind wir', 'wie unfassbar gut ist das bitte', '❤️', 'needed this today', 'WO IST DAS 😍', '@mo.okafor schau mal', 'bester content auf der app', '👏👏', 'ok aber warum ist das so wahr', 'Rezept bitte!!', '😮‍💨', 'kann ich bestätigen 😅', 'unterschätzt', 'das ist so ein vibe ✨']
  const comment = () => ({
    string_map_data: { Comment: { value: mojibake(COMMENTS[Math.floor(r() * r() * COMMENTS.length)]) }, 'Media Owner': { value: likeOwners[Math.floor(r() * r() * likeOwners.length)] }, Time: { timestamp: Math.round(seasonal() / 1000) } },
  })
  files[root + 'your_instagram_activity/comments/post_comments_1.json'] = Array.from({ length: 160 }, comment)
  files[root + 'your_instagram_activity/comments/reels_comments.json'] = { comments_reels_comments: Array.from({ length: 118 }, comment) }
  const storyOwners = ['lena.sommer', 'mo.okafor', 'aylin.k', 'jonas.brandt', 'noah.w', 'sophie.l']
  files[root + 'your_instagram_activity/story_interactions/story_likes.json'] = {
    story_activities_story_likes: Array.from({ length: 640 }, () => ({ title: storyOwners[Math.floor(r() * r() * storyOwners.length)], string_list_data: [{ timestamp: Math.round(seasonal() / 1000) }] })),
  }
  files[root + 'your_instagram_activity/story_interactions/polls.json'] = {
    story_activities_polls: Array.from({ length: 48 }, () => ({ title: storyOwners[Math.floor(r() * storyOwners.length)], string_list_data: [{ timestamp: Math.round(seasonal() / 1000) }] })),
  }

  // ---- short "videos watched" log (Instagram only keeps a few days)
  files[root + 'ads_information/ads_and_topics/videos_watched.json'] = {
    impressions_history_videos_watched: Array.from({ length: 1320 }, () => ({
      string_map_data: { Author: { value: CREATORS[Math.floor(r() * CREATORS.length)] }, Time: { timestamp: Math.round((end - r() * 12 * 86_400_000) / 1000) } },
    })),
  }

  // ---- ~30-day reel log (named stories_viewed.json, but lists reels): most liked reels plus many only watched
  const logFrom = end - 30 * 86_400_000
  const reelEntry = (href: string, t: number) => ({
    timestamp: Math.round(t / 1000),
    media: [],
    label_values: [{ label: 'URL', value: href, href }, { title: 'Owner', dict: [{ dict: [{ label: 'Username', value: CREATORS[Math.floor(r() * CREATORS.length)] }] }] }],
  })
  const recentLiked = likedReels.filter((x) => x.t >= logFrom && x.t <= end)
  files[root + 'your_instagram_activity/story_interactions/stories_viewed.json'] = [
    ...recentLiked.filter(() => r() < 0.9).map((x) => reelEntry(x.href, x.t)),
    ...Array.from({ length: recentLiked.length * 5 }, () => reelEntry(`https://www.instagram.com/reel/${Math.floor(r() * 1e12).toString(36)}/`, logFrom + r() * (end - logFrom))),
  ]

  // ---- own content
  files[root + 'your_instagram_activity/media/stories.json'] = {
    ig_stories: Array.from({ length: 186 }, () => ({ uri: 'media/stories/x.jpg', creation_timestamp: Math.round(seasonal() / 1000), title: '' })),
  }
  files[root + 'your_instagram_activity/media/posts_1.json'] = Array.from({ length: 23 }, () => ({ media: [{ uri: 'media/posts/x.jpg', creation_timestamp: Math.round(seasonal() / 1000), title: '' }] }))
  files[root + 'your_instagram_activity/media/reels.json'] = {
    ig_reels_media: Array.from({ length: 7 }, () => ({ media: [{ uri: 'media/reels/x.mp4', creation_timestamp: Math.round(seasonal() / 1000), title: '' }] })),
  }

  // ---- followers / following
  const followerNames = Array.from({ length: 842 }, (_, i) => `friend_${i}`)
  const followingNames = [...followerNames.slice(0, 610), ...Array.from({ length: 160 }, (_, i) => `celeb_${i}`), 'apache_207', 'kendricklamar', 'ninachuba', 'sabrinacarpenter', 'shirindavid', 'centralcee']
  const followTs = (i: number, n: number) => Math.round((new Date(2018, 0, 1).getTime() + (i / n) ** 0.7 * (end - new Date(2018, 0, 1).getTime())) / 1000)
  files[root + 'connections/followers_and_following/followers_1.json'] = followerNames.map((u, i) => ({
    title: '', media_list_data: [], string_list_data: [{ href: `https://www.instagram.com/${u}`, value: u, timestamp: followTs(i, followerNames.length) }],
  }))
  files[root + 'connections/followers_and_following/following.json'] = {
    relationships_following: followingNames.map((u, i) => ({ title: u, string_list_data: [{ href: `https://www.instagram.com/_u/${u}`, timestamp: followTs(i, followingNames.length) }] })),
  }
  return files
}

export function buildDemo(): NExport {
  const b = new ExportBuilder('demo')
  for (const [path, json] of Object.entries(demoRawFiles())) b.addJson(path, json)
  return b.finish()
}
