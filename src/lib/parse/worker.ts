/// <reference lib="webworker" />
import { ingest, type InputFile } from './ingest'

self.onmessage = async (ev: MessageEvent<{ inputs: InputFile[] }>) => {
  try {
    const data = await ingest(ev.data.inputs, (p) => self.postMessage({ type: 'progress', ...p }))
    self.postMessage({ type: 'done', data })
  } catch (e) {
    self.postMessage({ type: 'error', message: (e as Error)?.message ?? String(e) })
  }
}
