import { Unzip, UnzipInflate, unzipSync } from 'fflate'
import { ExportBuilder, isHtmlExportPath, routeFile } from './extract'
import { SECTION_LABELS, type NExport } from './types'

export interface InputFile {
  file: Blob & { name: string; size: number }
  /** path inside a picked folder (webkitRelativePath) or the file name */
  path: string
}

export interface Progress {
  phase: 'reading' | 'parsing' | 'finishing'
  pct: number
  detail: string
}

const MAX_JSON_BYTES = 512 * 1024 * 1024 // single JSON file safety limit
const MAX_TOTAL_JSON_BYTES = 3 * 1024 * 1024 * 1024 // zip-bomb guard
const CHUNK = 4 * 1024 * 1024

const utf8 = new TextDecoder('utf-8')

function concat(chunks: Uint8Array[], size: number) {
  const out = new Uint8Array(size)
  let o = 0
  for (const c of chunks) { out.set(c, o); o += c.length }
  return out
}

/**
 * Parses one or more Instagram export ZIPs (Instagram splits large exports into several parts)
 * and/or loose JSON files. Only JSON files with a known role are decompressed; photos and videos are skipped.
 */
export async function ingest(inputs: InputFile[], onProgress: (p: Progress) => void): Promise<NExport> {
  const builder = new ExportBuilder(inputs.some((i) => /\.zip$/i.test(i.file.name)) ? 'zip' : 'files')
  const totalBytes = inputs.reduce((s, i) => s + i.file.size, 0) || 1
  let doneBytes = 0
  let jsonBytes = 0
  let htmlSeen = 0
  let lastPost = 0
  const report = (detail: string, extra = 0, force = false) => {
    const now = Date.now()
    if (!force && now - lastPost < 80) return
    lastPost = now
    onProgress({ phase: 'reading', pct: Math.min(0.98, (doneBytes + extra) / totalBytes), detail })
  }

  const handleJson = (path: string, bytes: Uint8Array) => {
    jsonBytes += bytes.length
    if (jsonBytes > MAX_TOTAL_JSON_BYTES) throw new Error('Das Archiv enthält ungewöhnlich viele Daten und wurde aus Sicherheitsgründen gestoppt.')
    try {
      builder.addJson(path, JSON.parse(utf8.decode(bytes)))
    } catch (e) {
      builder.warn(`${shortPath(path)}: konnte nicht gelesen werden (${(e as Error).message.slice(0, 80)})`)
    }
  }

  // The account owner's own profile picture (media/profile/<YYYYMM>/…): keep the newest one.
  let photo: { path: string; bytes: Uint8Array } | null = null
  const handlePhoto = (path: string, bytes: Uint8Array) => {
    if (!photo || path.localeCompare(photo.path) > 0) photo = { path, bytes }
  }

  for (const input of inputs) {
    const name = input.file.name.toLowerCase()
    if (name.endsWith('.zip')) {
      try {
        await streamZip(input, (p, extra) => report(friendly(p), extra), handleJson, () => htmlSeen++, handlePhoto)
      } catch (e) {
        // Fallback for archives the streaming reader cannot handle (e.g. some ZIP64 layouts)
        if (input.file.size > 1.8 * 1024 ** 3) throw new Error(`„${input.file.name}“ konnte nicht entpackt werden: ${(e as Error).message}`)
        report('Versuche es auf anderem Weg …', 0, true)
        const buf = new Uint8Array(await input.file.arrayBuffer())
        const files = unzipSync(buf, {
          filter: (f) => {
            if (isHtmlExportPath(f.name)) htmlSeen++
            if (PROFILE_PHOTO_RE.test(f.name)) return f.originalSize <= MAX_PHOTO_BYTES
            return routeFile(f.name) !== null && f.originalSize <= MAX_JSON_BYTES
          },
        })
        for (const [p, bytes] of Object.entries(files)) (PROFILE_PHOTO_RE.test(p) ? handlePhoto : handleJson)(p, bytes)
      }
    } else if (name.endsWith('.json')) {
      if (routeFile(input.path) || routeFile(`x/${input.file.name}`)) {
        const p = routeFile(input.path) ? input.path : input.file.name
        if (input.file.size <= MAX_JSON_BYTES) handleJson(p, new Uint8Array(await input.file.arrayBuffer()))
      }
    } else if (PROFILE_PHOTO_RE.test(input.path) && input.file.size <= MAX_PHOTO_BYTES) {
      handlePhoto(input.path, new Uint8Array(await input.file.arrayBuffer()))
    } else if (name.endsWith('.html') && isHtmlExportPath(input.path)) {
      htmlSeen++
    }
    doneBytes += input.file.size
    report('Datei gelesen', 0, true)
  }

  onProgress({ phase: 'finishing', pct: 0.99, detail: 'Werte aus' })
  const data = builder.finish()
  data.htmlOnly = data.fileCount === 0 && htmlSeen > 0
  const ph = photo as { path: string; bytes: Uint8Array } | null
  if (ph) data.owner.photo = await toAvatar(ph.bytes, ph.path)
  return data
}

function shortPath(p: string) {
  const parts = p.split('/')
  return parts.slice(-2).join('/')
}

async function streamZip(
  input: InputFile,
  onFileProgress: (path: string, extraBytes: number) => void,
  onJson: (path: string, bytes: Uint8Array) => void,
  onHtml: () => void,
  onImage: (path: string, bytes: Uint8Array) => void = () => {},
) {
  const uz = new Unzip()
  uz.register(UnzipInflate)
  let failure: Error | null = null
  let read = 0
  uz.onfile = (f) => {
    if (isHtmlExportPath(f.name)) onHtml()
    if (PROFILE_PHOTO_RE.test(f.name) && (f.originalSize ?? 0) <= MAX_PHOTO_BYTES) {
      const parts: Uint8Array[] = []
      let n = 0
      f.ondata = (err, chunk, final) => {
        if (err) return
        n += chunk.length
        if (n > MAX_PHOTO_BYTES) { f.terminate(); return }
        parts.push(chunk)
        if (final) onImage(f.name, concat(parts, n))
      }
      f.start()
      return
    }
    if (!routeFile(f.name)) return // not started → skipped without inflating
    if (f.originalSize != null && f.originalSize > MAX_JSON_BYTES) return
    const chunks: Uint8Array[] = []
    let size = 0
    f.ondata = (err, chunk, final) => {
      if (err) { failure = err; return }
      size += chunk.length
      if (size > MAX_JSON_BYTES) { f.terminate(); return }
      chunks.push(chunk)
      if (final) {
        onFileProgress(f.name, read)
        try { onJson(f.name, concat(chunks, size)) } catch (e) { failure = e as Error }
      }
    }
    f.start()
  }
  const reader = (input.file.stream() as ReadableStream<Uint8Array>).getReader()
  for (;;) {
    const { value, done } = await reader.read()
    if (done) { uz.push(new Uint8Array(0), true); break }
    // push in bounded slices so progress stays smooth for huge chunks
    for (let o = 0; o < value.length; o += CHUNK) {
      uz.push(value.subarray(o, Math.min(value.length, o + CHUNK)), false)
      if (failure) throw failure
    }
    read += value.length
    onFileProgress(input.path, read)
  }
  if (failure) throw failure
}

/** Plain-language progress text instead of file paths. */
function friendly(path: string): string {
  const r = routeFile(path)
  if (!r) return 'Durchsuche dein Paket …'
  if (r.kind === 'thread') return 'Lese deine Chats …'
  return `Lese ${SECTION_LABELS[r.key]} …`
}

export const PROFILE_PHOTO_RE = /(?:^|\/)media\/profile\/(?:[^/]+\/)*[^/]+\.(?:jpe?g|png|webp)$/i
const MAX_PHOTO_BYTES = 8 * 1024 ** 2

/** Downscale the profile picture to a small JPEG data URL (kept local, survives postMessage and IndexedDB). */
async function toAvatar(bytes: Uint8Array, path: string): Promise<string | undefined> {
  const type = /\.png$/i.test(path) ? 'image/png' : /\.webp$/i.test(path) ? 'image/webp' : 'image/jpeg'
  const blob = new Blob([bytes as BlobPart], { type })
  try {
    const bmp = await createImageBitmap(blob)
    const k = Math.min(1, 360 / Math.min(bmp.width, bmp.height))
    const c = new OffscreenCanvas(Math.max(1, Math.round(bmp.width * k)), Math.max(1, Math.round(bmp.height * k)))
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    bmp.close()
    return await dataUrl(await c.convertToBlob({ type: 'image/jpeg', quality: 0.88 }))
  } catch {
    return bytes.length <= 2 * 1024 ** 2 ? dataUrl(blob) : undefined
  }
}

async function dataUrl(b: Blob): Promise<string> {
  const u = new Uint8Array(await b.arrayBuffer())
  let bin = ''
  for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000))
  return `data:${b.type};base64,${btoa(bin)}`
}
