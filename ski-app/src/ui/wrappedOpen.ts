import { localDate } from '@/engine/season'

/** Das Wrapped öffnet am letzten Tag um 15 Uhr. */
export const wrappedOpen = (ends: string, now = new Date()) => localDate(now) > ends || (localDate(now) === ends && now.getHours() >= 15)
