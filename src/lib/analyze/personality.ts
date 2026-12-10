import type { NExport } from '../parse/types'
import type { Personality, PersonalityId, Wrapped } from './types'

const TYPES: Record<PersonalityId, { title: string; tagline: string; description: string }> = {
  night_owl: {
    title: 'The Night Owl',
    tagline: 'Wenn alle schlafen, bist du online.',
    description: 'Deine Daumen sind nach Mitternacht am wachsten. Ein großer Teil deiner Nachrichten entsteht, wenn der Rest der Welt längst offline ist.',
  },
  reel_addict: {
    title: 'The Reel Addict',
    tagline: 'Deine Love Language: „schau mal 😂“.',
    description: 'Reels sind für dich keine Unterhaltung, sondern Kommunikation. Du schickst sie, du bekommst sie, und du hast für jede Lage das passende.',
  },
  butterfly: {
    title: 'The Social Butterfly',
    tagline: 'Viele Chats. Viele Menschen. Kein Ende.',
    description: 'Dein Posteingang ist ein Netzwerk. Du hältst Kontakt zu auffällig vielen Leuten und bist in jedem Gruppenchat irgendwie dabei.',
  },
  loyal: {
    title: 'The Loyal One',
    tagline: 'Eine Person. Ein Chat. Für immer.',
    description: 'Statt überall ein bisschen bist du bei wenigen Menschen voll da. Ein Chat dominiert dein Jahr, und das ist auch gut so.',
  },
  main_character: {
    title: 'The Main Character',
    tagline: 'Das Leben ist deine Story.',
    description: 'Du teilst. Stories, Beiträge, Reels: Wer dir folgt, war dieses Jahr praktisch live dabei.',
  },
  observer: {
    title: 'The Observer',
    tagline: 'Sieht alles. Sagt wenig.',
    description: 'Du likest, speicherst und schaust zu, aber schreibst eher selten. Du weißt genau, was los ist, ohne dass es jemand merkt.',
  },
  ghost: {
    title: 'The Ghost',
    tagline: 'Account: vorhanden. Aktivität: Gerücht.',
    description: 'Du warst dieses Jahr eher auf Durchreise. Kaum Spuren und keine Dramen. Vielleicht der gesündeste Typ von allen.',
  },
  influencer: {
    title: 'The Influencer',
    tagline: 'Mehr Fans als Follows.',
    description: 'Dir folgen deutlich mehr Menschen, als du selbst folgst. Was du postest, landet in vielen Feeds.',
  },
}

const clamp = (x: number) => Math.max(0, Math.min(1, x))

/**
 * Transparent, rule-based scoring. Every score is in [0,1] and comes with a reason built from
 * real values. The highest score wins; ties favour the order in TYPES.
 */
export function computePersonality(w: Wrapped, _d: NExport): Personality {
  const sent = w.totals.sent?.value ?? 0
  const received = w.totals.received?.value ?? 0
  const likes = w.totals.likes?.value ?? 0
  const saved = w.totals.saved?.value ?? 0
  const ownContent = (w.totals.posts?.value ?? 0) + (w.totals.stories?.value ?? 0) + (w.totals.reels?.value ?? 0)
  const reels = (w.dms?.reelsSent.value ?? 0) + (w.dms?.reelsReceived.value ?? 0)
  const nightShare = w.dms?.nightShare.value ?? 0
  const contacts = w.dms?.contacts ?? []
  const activeContacts = contacts.filter((c) => c.total >= 30).length
  const topShare = contacts[0] && sent + received ? contacts[0].total / (sent + received) : 0
  const totalActions = w.activity?.total.value ?? 0
  const followers = w.followers?.total?.value ?? 0
  const ratio = w.followers?.ratio?.value ?? 0
  const pct = (x: number) => `${Math.round(x * 100)} %`

  const s: { id: PersonalityId; score: number; reason: string }[] = [
    { id: 'night_owl', score: clamp((nightShare - 0.04) / 0.2), reason: `${pct(nightShare)} deiner Nachrichten nach Mitternacht` },
    { id: 'reel_addict', score: clamp(sent + received ? (reels / (sent + received)) / 0.3 : 0), reason: `${reels.toLocaleString('de-DE')} Reels in deinen Chats` },
    { id: 'butterfly', score: clamp(activeContacts / 25), reason: `${activeContacts} Chats mit mehr als 30 Nachrichten` },
    { id: 'loyal', score: clamp((topShare - 0.15) / 0.35), reason: `${pct(topShare)} aller Nachrichten mit ${contacts[0]?.name ?? 'einer Person'}` },
    { id: 'main_character', score: clamp(ownContent / 150), reason: `${ownContent.toLocaleString('de-DE')} eigene Stories, Beiträge und Reels` },
    { id: 'observer', score: clamp(((likes + saved) / Math.max(1, sent) - 1) / 6) * clamp((likes + saved) / 300), reason: `${(likes + saved).toLocaleString('de-DE')} Likes & Saves vs. ${sent.toLocaleString('de-DE')} Nachrichten` },
    { id: 'influencer', score: followers >= 1000 ? clamp((ratio - 1.5) / 4) : 0, reason: `${followers.toLocaleString('de-DE')} Follower, Verhältnis ${ratio.toFixed(1).replace('.', ',')}` },
    { id: 'ghost', score: clamp(1 - totalActions / 400), reason: `${totalActions.toLocaleString('de-DE')} dokumentierte Aktionen im ganzen Jahr` },
  ]
  s.sort((a, b) => b.score - a.score)
  const win = s[0].score > 0.05 ? s[0].id : 'observer'
  return {
    id: win,
    ...TYPES[win],
    scores: s.map((x) => ({ ...x, title: TYPES[x.id].title })),
  }
}

export const PERSONALITY_TYPES = TYPES
