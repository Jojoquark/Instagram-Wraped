import { zipSync } from 'fflate'
import { getFontEmbedCSS, toBlob } from 'html-to-image'

export const EXPORT_W = 405
export const EXPORT_H = 720
const RATIO = 1080 / EXPORT_W // → 1080×1920, Instagram story format

let fontCSS: Promise<string> | null = null

export async function nodeToPng(node: HTMLElement): Promise<Blob> {
  fontCSS ??= getFontEmbedCSS(node).catch(() => '')
  const css = await fontCSS
  const blob = await toBlob(node, {
    pixelRatio: RATIO,
    width: EXPORT_W,
    height: EXPORT_H,
    cacheBust: false,
    fontEmbedCSS: css,
    skipAutoScale: true,
  })
  if (!blob) throw new Error('Bild konnte nicht erzeugt werden.')
  return blob
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Uses the native share sheet with files where supported (mobile), otherwise downloads. */
export async function shareOrDownload(blobs: { blob: Blob; name: string }[], title: string): Promise<'shared' | 'downloaded'> {
  const files = blobs.map((b) => new File([b.blob], b.name, { type: 'image/png' }))
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.share && nav.canShare?.({ files }) && matchMedia('(pointer: coarse)').matches) {
    try {
      await nav.share({ files, title })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'shared'
    }
  }
  if (blobs.length === 1) {
    download(blobs[0].blob, blobs[0].name)
  } else {
    const entries: Record<string, Uint8Array> = {}
    for (const b of blobs) entries[b.name] = new Uint8Array(await b.blob.arrayBuffer())
    download(new Blob([zipSync(entries, { level: 0 }) as BlobPart], { type: 'application/zip' }), 'instagram-wrapped.zip')
  }
  return 'downloaded'
}
