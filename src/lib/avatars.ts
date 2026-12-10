import { createContext, useContext, useEffect, useState } from 'react'

/**
 * Optional profile pictures of other accounts. Instagram's own endpoints cannot be called from a
 * static website (CORS, login), so this goes through unavatar.io, which looks up the public
 * Instagram profile picture. Only usernames are sent, only after the user opted in, never in demo
 * mode. Results are kept in memory as data URLs so the PNG export keeps working.
 */
export const AVATAR_HOST = 'unavatar.io'
const url = (u: string) => `https://${AVATAR_HOST}/instagram/${encodeURIComponent(u)}?fallback=false`
const USERNAME_RE = /^[a-z0-9._]{1,30}$/i

const cache = new Map<string, Promise<string | null>>()
let running = 0
const queue: (() => void)[] = []
const slot = () => new Promise<void>((r) => { if (running < 4) { running++; r() } else queue.push(() => { running++; r() }) })
const release = () => { running--; queue.shift()?.() }

export function fetchAvatar(username: string): Promise<string | null> {
  const u = username.replace(/^@/, '').toLowerCase()
  if (!USERNAME_RE.test(u)) return Promise.resolve(null)
  let p = cache.get(u)
  if (!p) {
    p = (async () => {
      await slot()
      try {
        const res = await fetch(url(u), { credentials: 'omit', referrerPolicy: 'no-referrer' })
        const type = res.headers.get('content-type') ?? ''
        if (!res.ok || !type.startsWith('image/')) return null
        const blob = await res.blob()
        if (blob.size < 200 || blob.size > 3 * 1024 ** 2) return null
        return await new Promise<string>((ok, bad) => { const fr = new FileReader(); fr.onload = () => ok(fr.result as string); fr.onerror = bad; fr.readAsDataURL(blob) })
      } catch { return null } finally { release() }
    })()
    cache.set(u, p)
  }
  return p
}

export function clearAvatarCache() { cache.clear() }

export const AvatarContext = createContext<{ enabled: boolean }>({ enabled: false })

export function useRemoteAvatar(username?: string): string | null {
  const { enabled } = useContext(AvatarContext)
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    setSrc(null)
    if (!enabled || !username) return
    let alive = true
    fetchAvatar(username).then((s) => { if (alive) setSrc(s) })
    return () => { alive = false }
  }, [enabled, username])
  return src
}
