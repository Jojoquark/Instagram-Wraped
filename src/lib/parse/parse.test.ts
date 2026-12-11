import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { classifyMessage, ExportBuilder, ownerOf, routeFile, toMs, tsOf } from './extract'
import { extractEmojis, fixText } from './text'
import { ingest } from './ingest'
import { demoRawFiles, mojibake } from '../demo'
import { analyze, availableYears } from '../analyze/analyze'

describe('text repair', () => {
  it('repairs Instagram mojibake', () => {
    expect(fixText(mojibake('Grüße 😂'))).toBe('Grüße 😂')
    expect(fixText('plain')).toBe('plain')
    expect(fixText('already ✓ fine')).toBe('already ✓ fine')
  })
  it('extracts emojis', () => {
    expect(extractEmojis('haha 😂😂 ❤\uFE0F ❤')).toEqual(['😂', '😂', '❤\uFE0F', '❤\uFE0F'])
  })
})

describe('routing', () => {
  it('routes known files across export generations', () => {
    expect(routeFile('x/your_instagram_activity/messages/inbox/lena_1/message_1.json')).toEqual({ kind: 'thread', id: 'lena_1', isRequest: false })
    expect(routeFile('messages/inbox/lena_1/message_2.json')).toMatchObject({ kind: 'thread', id: 'lena_1' })
    expect(routeFile('messages/message_requests/x_2/message_1.json')).toMatchObject({ isRequest: true })
    expect(routeFile('a/your_instagram_activity/likes/liked_posts.json')).toEqual({ kind: 'section', key: 'likes' })
    expect(routeFile('a/connections/followers_and_following/followers_1.json')).toEqual({ kind: 'section', key: 'followers' })
    expect(routeFile('a/your_instagram_activity/content/posts_1.json')).toEqual({ kind: 'section', key: 'posts' })
    expect(routeFile('a/media/posts/2024/photo.jpg')).toBeNull()
    expect(routeFile('a/messages/inbox/x/photos/1.json')).toBeNull()
  })
})

describe('entry helpers', () => {
  it('normalizes timestamps', () => {
    expect(toMs(1700000000)).toBe(1700000000000)
    expect(toMs(1700000000000)).toBe(1700000000000)
    expect(toMs(5)).toBe(0)
  })
  it('reads timestamps and owners from different shapes', () => {
    expect(tsOf({ string_list_data: [{ timestamp: 1700000000 }] })).toBe(1700000000000)
    expect(tsOf({ string_map_data: { Time: { timestamp: 1700000000 } } })).toBe(1700000000000)
    expect(tsOf({ media: [{ creation_timestamp: 1700000000 }] })).toBe(1700000000000)
    expect(ownerOf({ title: 'Some.User' })).toBe('some.user')
    expect(ownerOf({ title: '', string_list_data: [{ value: 'abc' }] })).toBe('abc')
    expect(ownerOf({ string_map_data: { 'Media Owner': { value: 'xyz' } } })).toBe('xyz')
    expect(ownerOf({ label_values: [{ label: 'Username', value: 'deep' }] })).toBe('deep')
  })
  it('classifies messages', () => {
    expect(classifyMessage({ share: { link: 'https://www.instagram.com/reel/abc12/' } })).toMatchObject({ k: 'reel', rid: 'abc12' })
    expect(classifyMessage({ share: { link: 'https://www.instagram.com/p/abc/' } }).k).toBe('post')
    expect(classifyMessage({ content: 'Liked a message' }).k).toBe('like')
    expect(classifyMessage({ content: 'Replied to your story' }).k).toBe('story_reply')
    expect(classifyMessage({ content: 'hey' }).k).toBe('text')
    expect(classifyMessage({ audio_files: [{}] }).k).toBe('voice')
  })
})

describe('builder + analysis on demo export', () => {
  const b = new ExportBuilder('files')
  for (const [p, j] of Object.entries(demoRawFiles(2026))) b.addJson(p, j)
  const data = b.finish()

  it('detects the owner and drops other people\'s emoji', () => {
    expect(data.ownerSenderName).toBe('Alex Demo')
    expect(data.owner.username).toBe('alex.wrapped')
    for (const t of data.threads) for (const m of t.messages) if (m.e) expect(m.s).toBe('Alex Demo')
  })

  it('produces a wrapped with rankings and quality metadata', () => {
    expect(availableYears(data)).toContain(2026)
    const w = analyze(data, 2026)
    expect(w.totals.sent!.value).toBeGreaterThan(100)
    expect(w.totals.sent!.quality).toBe('exact')
    expect(w.dms!.contacts[0].name).toBe('Lena Sommer')
    expect(w.dms!.marathon!.name).toBe('Lena Sommer')
    expect(w.followers!.mutual!.value).toBe(610)
    expect(w.music!.artists.length).toBeGreaterThan(2)
    expect(w.music!.meta.quality).toBe('estimated')
    expect(w.personality.id).toBeTruthy()
    expect(w.totals.searches).toBeUndefined() // not in export → no artificial zero
    expect(w.followers!.unfollowed).toBeUndefined()
  })

  it('estimates reel watch time from the videos-watched log and a lower bound', () => {
    // without the ~30-day reel log only the short ads "videos watched" log is left
    const noLog = { ...data, reelsViewed: [] }
    const w = analyze(noLog, 2026)
    const rt = w.reelTime!
    expect(rt.calibration).toBeUndefined()
    expect(rt.rate!.value.windowDays).toBeLessThanOrEqual(12)
    expect(rt.rate!.quality).toBe('estimated')
    expect(rt.lowerBound!.value.reels).toBeGreaterThan(100)
    expect(rt.best.basis).toBe('rate')
    // the provable lower bound must not exceed the projection
    expect(rt.lowerBound!.value.minutes).toBeLessThan(rt.rate!.value.minutes)
    const manual = analyze(noLog, 2026, { secPerReel: 20, dailyMinutes: 60, reelShare: 0.5 }).reelTime!
    expect(manual.best.basis).toBe('manual')
    expect(manual.manual!.value.minutesPerDay).toBe(30)

    // a sparse "videos watched" log (a sample) must not drag the estimate below the activity projection
    const sparse = { ...noLog, videosWatched: data.videosWatched.slice(0, 12) }
    sparse.videosWatched = sparse.videosWatched.map((x, i) => ({ ...x, t: Date.UTC(2026, 0, 1) + i * 25 * 86_400_000 }))
    const s2 = analyze(sparse, 2026).reelTime!
    expect(s2.best.basis).toBe('activity')
    expect(s2.best.count).toBeGreaterThanOrEqual(s2.lowerBound!.value.reels)
  })

  it('measures from the reel view log how often you like, send or save', () => {
    // the demo export has such a log too
    const demo = analyze(data, 2026).reelTime!
    expect(demo.calibration!.actEvery).toBeGreaterThan(2)
    expect(demo.best.basis).toBe('activity')

    const DAY = 86_400_000
    const start = Date.UTC(2026, 10, 10)
    // 400 liked reels over the year, 100 of them inside the 30-day log window
    const likes = Array.from({ length: 400 }, (_, i) => ({ t: i < 100 ? start + (i % 30) * DAY + 3600_000 : Date.UTC(2026, 0, 5) + i * DAY / 2, rid: `L${i}` }))
    // the log holds 90 of the 100 liked reels (90 % complete) plus 310 reels that were only watched
    const reelsViewed = [
      ...likes.slice(0, 90).map((x) => ({ t: x.t, rid: x.rid })),
      ...Array.from({ length: 310 }, (_, i) => ({ t: start + (i % 30) * DAY + 7200_000, rid: `V${i}` })),
      { t: start, rid: 'V-first' },
      { t: start + 30 * DAY, rid: 'V-last' },
    ]
    const rt = analyze({ ...data, likes, saved: [], threads: [], reelsViewed }, 2026).reelTime!
    const cal = rt.calibration!
    expect(cal.viewed).toBe(402)
    expect(cal.actedInWindow).toBe(100)
    expect(cal.coverage).toBeCloseTo(0.9)
    expect(cal.watchedInWindow).toBe(Math.round(402 / 0.9))
    expect(cal.actEvery).toBeCloseTo(4.47, 1)
    expect(rt.fromActivity!.value.source).toBe('measured')
    expect(rt.best.basis).toBe('activity')
    expect(rt.best.count).toBe(Math.round(400 * cal.actEvery))
    // an explicit choice still wins over the measurement
    const own = analyze({ ...data, likes, saved: [], threads: [], reelsViewed }, 2026, { secPerReel: 20, reelShare: 0.5, actEvery: 10 }).reelTime!
    expect(own.fromActivity!.value.source).toBe('user')
    expect(own.best.count).toBe(4000)
  })

  it('projects from sent reels for people who never like', () => {
    const DAY = 86_400_000
    const start = Date.UTC(2026, 10, 10)
    const me = data.ownerSenderName!
    // 300 reels sent over the year, 60 of them inside the 30-day log window; not a single like
    const sent = Array.from({ length: 300 }, (_, i) => ({ t: i < 60 ? start + (i % 30) * DAY + 3600_000 : Date.UTC(2026, 0, 5) + i * DAY, s: me, k: 'reel' as const, rid: `S${i}` }))
    const threads = [{ id: 'friend_1', title: 'Friend', participants: [me, 'Friend'], isGroup: false, isRequest: false, messages: sent, reactionsGiven: [] }]
    const reelsViewed = [
      ...sent.slice(0, 60).map((x) => ({ t: x.t, rid: x.rid })),
      ...Array.from({ length: 540 }, (_, i) => ({ t: start + (i % 30) * DAY + 7200_000, rid: `V${i}` })),
      { t: start, rid: 'V-first' },
      { t: start + 30 * DAY, rid: 'V-last' },
    ]
    const base = { ...data, likes: [], saved: [], threads, videosWatched: [] }
    const rt = analyze({ ...base, reelsViewed }, 2026).reelTime!
    expect(rt.funnel.liked).toBe(0)
    expect(rt.calibration!.actedInWindow).toBe(60)
    expect(rt.calibration!.actEvery).toBeCloseTo(602 / 60, 1)
    expect(rt.best.basis).toBe('activity')
    expect(rt.best.count).toBe(Math.round(300 * rt.calibration!.actEvery))
    // without any view log the sent reels still carry the (assumed) projection, far above the 300 sent
    const noLog = analyze({ ...base, reelsViewed: [] }, 2026).reelTime!
    expect(noLog.fromActivity!.value.source).toBe('assumed')
    expect(noLog.best.basis).toBe('activity')
    expect(noLog.best.count).toBe(300 * 20)
  })

  it('reads the reel view log and drops story entries', () => {
    expect(routeFile('a/your_instagram_activity/story_interactions/stories_viewed.json')).toEqual({ kind: 'section', key: 'reelsViewed' })
    const b = new ExportBuilder('files')
    b.addJson('a/your_instagram_activity/story_interactions/stories_viewed.json', [
      { timestamp: 1790000000, media: [], label_values: [{ label: 'URL', value: 'https://www.instagram.com/reel/ABCdef123/' }] },
      { timestamp: 1790000100, media: [], label_values: [{ label: 'URL', value: 'https://www.instagram.com/stories/someone/123/' }] },
    ])
    expect(b.finish().reelsViewed).toEqual([{ t: 1790000000000, rid: 'ABCdef123' }])
  })
})

describe('zip ingest', () => {
  it('reads a zip, skips media and reports html-only exports', async () => {
    const entries: Record<string, Uint8Array> = {}
    for (const [p, j] of Object.entries(demoRawFiles(2026))) entries[p] = strToU8(JSON.stringify(j))
    entries['instagram-x/media/posts/202601/big.jpg'] = new Uint8Array(1024)
    const zip = zipSync(entries)
    const file = new File([zip], 'instagram-export.zip')
    const data = await ingest([{ file, path: file.name }], () => {})
    expect(data.threads.length).toBe(10)
    expect(data.likes.length).toBe(2600)

    const html = zipSync({ 'ig/messages/inbox/a_1/message_1.html': strToU8('<html></html>') })
    const hf = new File([html], 'old.zip')
    const hd = await ingest([{ file: hf, path: hf.name }], () => {})
    expect(hd.htmlOnly).toBe(true)
  })

  it('survives corrupt json without crashing', async () => {
    const zip = zipSync({ 'a/likes/liked_posts.json': strToU8('{not json') })
    const f = new File([zip], 'a.zip')
    const d = await ingest([{ file: f, path: f.name }], () => {})
    expect(d.warnings.length).toBe(1)
  })
})

describe('contact usernames and profile photo', () => {
  it('assigns a username only when the chat folder matches a known account', async () => {
    const files = demoRawFiles()
    const zip = zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(JSON.stringify(v))])))
    const f = new File([zip], 'export.zip')
    const d = await ingest([{ file: f, path: f.name }], () => {})
    const th = d.threads.find((t) => !t.isGroup)!
    const prefix = th.id.replace(/_\d+$/, '')
    const year = availableYears(d)[0]
    expect(analyze(d, year).dms!.contacts.every((c) => !c.username)).toBe(true)
    d.following.push({ t: Date.now(), u: prefix })
    const c = analyze(d, year).dms!.contacts.find((x) => th.participants.includes(x.name))!
    expect(c.username).toBe(prefix)
  })

  it('picks the newest own profile photo from media/profile', async () => {
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])
    const zip = zipSync({ 'media/profile/202301/a.jpg': jpg, 'media/profile/202411/b.jpg': new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9, 9]), 'media/posts/202411/c.jpg': jpg })
    const f = new File([zip], 'a.zip')
    const d = await ingest([{ file: f, path: f.name }], () => {})
    expect(d.owner.photo).toBe('data:image/jpeg;base64,' + btoa(String.fromCharCode(0xff, 0xd8, 0xff, 0xe0, 9, 9, 9)))
  })
})

describe('comments', () => {
  it('keeps only the shape of comments, never the text', async () => {
    const entry = (v: string, ts: number) => ({ string_map_data: { Comment: { value: mojibake(v) }, 'Media Owner': { value: 'some.account' }, Time: { timestamp: ts } } })
    const zip = zipSync({
      'your_instagram_activity/comments/post_comments_1.json': strToU8(JSON.stringify([entry('geheimer text @freund 😂', 1767225600 + 86400)])),
      'your_instagram_activity/comments/reels_comments.json': strToU8(JSON.stringify({ comments_reels_comments: [entry('🔥🔥', 1767225600 + 2 * 86400)] })),
    })
    const d = await ingest([{ file: new File([zip], 'a.zip'), path: 'a.zip' }], () => {})
    expect(d.comments).toHaveLength(2)
    expect(JSON.stringify(d)).not.toContain('geheimer')
    const post = d.comments.find((c) => !c.reel)!
    expect(post).toMatchObject({ u: 'some.account', len: 23, m: 1 })
    expect(post.e).toEqual(['😂'])
    expect(d.comments.find((c) => c.reel)!.len).toBe(2)
  })
})

describe('owner usernames in the nested label_values format', () => {
  it('prefers the username over the display name', () => {
    const e = {
      timestamp: 1767225600,
      label_values: [
        { label: 'URL', value: 'https://www.instagram.com/reel/ABC123/' },
        { title: 'Owner', dict: [{ dict: [{ label: 'URL', value: 'https://www.instagram.com/lucy.otter' }, { label: 'Name', value: 'lucy 🦦' }, { label: 'Username', value: 'lucy.otter' }], title: '' }] },
      ],
    }
    expect(ownerOf(e)).toBe('lucy.otter')
  })
  it('falls back to the profile URL when no username label exists', () => {
    const e = { timestamp: 1, label_values: [{ title: 'Owner', dict: [{ dict: [{ label: 'URL', value: 'https://www.instagram.com/viral.memes/' }, { label: 'Name', value: 'viral' }], title: '' }] }] }
    expect(ownerOf(e)).toBe('viral.memes')
  })
})
