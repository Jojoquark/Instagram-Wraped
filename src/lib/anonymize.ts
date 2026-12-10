import { createContext, useContext } from 'react'
import type { Wrapped } from './analyze/types'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export type NameFn = (name: string) => string

/**
 * Builds a stable alias map: people become "Person A", "Person B" … in ranking order,
 * accounts (@handles) become "@account_1" … . Celebrities/artists are kept (public figures).
 */
export function buildAliaser(w: Wrapped): NameFn {
  const people = new Map<string, string>()
  const accounts = new Map<string, string>()
  const addPerson = (n?: string) => {
    if (!n || people.has(n)) return
    const i = people.size
    people.set(n, `Person ${LETTERS[i % 26]}${i >= 26 ? Math.floor(i / 26) : ''}`)
  }
  w.dms?.contacts.forEach((c) => addPerson(c.name))
  if (w.dms?.groupsTop) people.set(w.dms.groupsTop.name, 'Gruppenchat')
  return (name: string) => {
    if (!name) return name
    if (name.startsWith('@')) {
      const key = name.toLowerCase()
      if (!accounts.has(key)) accounts.set(key, `@account_${accounts.size + 1}`)
      return accounts.get(key)!
    }
    if (!people.has(name)) addPerson(name)
    return people.get(name)!
  }
}

export interface Privacy {
  anon: boolean
  n: NameFn
}

export const PrivacyContext = createContext<Privacy>({ anon: false, n: (s) => s })
export const usePrivacy = () => useContext(PrivacyContext)

/** First name only – used on share cards even when not anonymized. */
export const firstName = (s: string) => (s.startsWith('@') || s.startsWith('Person ') ? s : s.split(/\s+/)[0])

/** Replaces embedded names in a generated sentence. */
export function anonText(text: string, names: string[] | undefined, n: NameFn) {
  let out = text
  for (const name of names ?? []) out = out.split(name).join(n(name))
  return out
}
