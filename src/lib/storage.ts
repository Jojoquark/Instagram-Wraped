import type { NExport } from './parse/types'

/**
 * Optional, opt-in persistence in IndexedDB on this device only.
 * Stores the reduced export (no message texts, no media) so the Wrapped can be reopened.
 */
const DB = 'instagram-wrapped'
const STORE = 'kv'
const KEY = 'export'

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => res(req.result)
    req.onerror = () => rej(req.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise<T>((res, rej) => {
    const t = db.transaction(STORE, mode)
    const r = fn(t.objectStore(STORE))
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
    t.oncomplete = () => db.close()
  })
}

export async function saveLocal(data: NExport) {
  await tx('readwrite', (s) => s.put({ savedAt: Date.now(), data }, KEY))
}

export async function loadLocal(): Promise<{ savedAt: number; data: NExport } | undefined> {
  try {
    return await tx('readonly', (s) => s.get(KEY))
  } catch {
    return undefined
  }
}

export async function deleteLocal() {
  try {
    await tx('readwrite', (s) => s.delete(KEY))
    indexedDB.deleteDatabase(DB)
  } catch {
    /* nothing stored */
  }
}
