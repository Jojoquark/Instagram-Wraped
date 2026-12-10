const decoder = new TextDecoder('utf-8', { fatal: true })

/**
 * Instagram exports encode UTF-8 bytes as individual \u00XX code points
 * ("Ã¤" instead of "ä", "ð\u009f\u0098\u0082" instead of "😂").
 * Re-interpret such strings as UTF-8. Strings that are already correct are returned unchanged.
 */
export function fixText(s: string | undefined | null): string {
  if (!s) return ''
  let high = false
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    if (c > 255) return s
    if (c > 127) high = true
  }
  if (!high) return s
  const bytes = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i)
  try {
    return decoder.decode(bytes)
  } catch {
    return s
  }
}

const EMOJI_RE = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*/gu

export function extractEmojis(s: string, max = 12): string[] {
  if (!s) return []
  const m = s.match(EMOJI_RE)
  if (!m) return []
  return m.slice(0, max).map(normalizeEmoji)
}

/** Stable key for counting; single BMP symbols get the emoji presentation selector so ❤ renders as ❤️. */
export function normalizeEmoji(e: string) {
  const base = e.replace(/️/g, '')
  if (Array.from(base).length === 1 && base.codePointAt(0)! < 0x1f000) return base + '️'
  return base
}
