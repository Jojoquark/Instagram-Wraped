import type { InputFile, Progress } from './ingest'
import type { NExport } from './types'

/** Runs the import in a Web Worker so the UI stays fluid; nothing leaves the device. */
export function importExport(inputs: InputFile[], onProgress: (p: Progress) => void): { promise: Promise<NExport>; cancel: () => void } {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  let reject!: (e: Error) => void
  const promise = new Promise<NExport>((res, rej) => {
    reject = rej
    worker.onmessage = (ev) => {
      const m = ev.data
      if (m.type === 'progress') onProgress(m)
      else if (m.type === 'done') { res(m.data); worker.terminate() }
      else if (m.type === 'error') { rej(new Error(m.message)); worker.terminate() }
    }
    worker.onerror = (e) => { rej(new Error(e.message || 'Worker-Fehler')); worker.terminate() }
  })
  worker.postMessage({ inputs })
  return { promise, cancel: () => { worker.terminate(); reject(new Error('cancelled')) } }
}
