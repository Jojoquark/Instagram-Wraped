import { usePrivacy } from '../lib/anonymize'
import { useRemoteAvatar } from '../lib/avatars'

const COLORS = ['#ff2e7e', '#7a3cff', '#ff7a1a', '#d40fc2', '#3d8bff', '#1fbf8f']

/**
 * Profile picture of another account (opt-in, see lib/avatars) with a story-style ring.
 * Falls back to initials. Anonymized mode never shows pictures or real initials.
 */
export function ContactAvatar({ name, username, className = '', ring = true }: { name: string; username?: string; className?: string; ring?: boolean }) {
  const { anon, n } = usePrivacy()
  const src = useRemoteAvatar(anon ? undefined : username)
  const label = n(name).replace(/^@/, '')
  const initials = label.split(/[\s._]+/).filter(Boolean).slice(0, 2).map((x) => x[0]?.toUpperCase()).join('') || '?'
  let h = 0
  for (const ch of label) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return (
    <span aria-hidden className={`relative inline-block shrink-0 rounded-full ${ring ? 'bg-[conic-gradient(from_200deg,#ffc93d,#ff7a1a,#ff2e7e,#d40fc2,#7a3cff,#ffc93d)]' : ''} ${className}`}>
      {ring && <span className="absolute inset-[5%] rounded-full bg-ink" />}
      <span className={`absolute ${ring ? 'inset-[10%]' : 'inset-0'} grid place-items-center overflow-hidden rounded-full font-semibold text-paper [container-type:inline-size]`} style={{ background: COLORS[h % COLORS.length] }}>
        {src ? <img src={src} alt="" className="h-full w-full object-cover" draggable={false} /> : <span className="text-[38cqw] leading-none">{initials}</span>}
      </span>
    </span>
  )
}
