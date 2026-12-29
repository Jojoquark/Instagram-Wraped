import type { FriendDay, Person } from '@/engine/board'

export interface Trip {
  id: string
  name: string
  place: string | null
  starts: string
  ends: string
  /** Von dir angelegt */
  mine: boolean
  /** false = du bist eingeladen, hast aber noch nicht zugesagt */
  joined: boolean
  code: string
  members: Person[]
  invited: Person[]
}

export interface Circle {
  me: Person
  code: string
  people: Person[]
  incoming: Person[]
  outgoing: Person[]
  /** Eigene Tage, Tage von Freunden und von Mitreisenden */
  days: FriendDay[]
  trips: Trip[]
}
