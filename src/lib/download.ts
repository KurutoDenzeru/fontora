import { downloadFiles, type FontMeta } from "./fonts"

const crcTable = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ data[i]) & 0xff]
  }
  return (crc ^ 0xffffffff) >>> 0
}

/** Minimal ZIP writer (STORE method, no compression) for font file bundles. */
export function zipStore(
  files: Array<{ name: string; data: Uint8Array<ArrayBuffer> }>
): Blob {
  const encoder = new TextEncoder()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  const central: Uint8Array<ArrayBuffer>[] = []
  let offset = 0

  for (const file of files) {
    const nameBytes = encoder.encode(file.name)
    const crc = crc32(file.data)
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(6, 0x0800, true)
    local.setUint16(8, 0, true)
    local.setUint32(14, crc, true)
    local.setUint32(18, file.data.length, true)
    local.setUint32(22, file.data.length, true)
    local.setUint16(26, nameBytes.length, true)
    chunks.push(new Uint8Array(local.buffer), nameBytes, file.data)

    const cen = new DataView(new ArrayBuffer(46))
    cen.setUint32(0, 0x02014b50, true)
    cen.setUint16(4, 20, true)
    cen.setUint16(6, 20, true)
    cen.setUint16(8, 0x0800, true)
    cen.setUint16(10, 0, true)
    cen.setUint32(16, crc, true)
    cen.setUint32(20, file.data.length, true)
    cen.setUint32(24, file.data.length, true)
    cen.setUint16(28, nameBytes.length, true)
    cen.setUint32(42, offset, true)
    central.push(new Uint8Array(cen.buffer), nameBytes)

    offset += 30 + nameBytes.length + file.data.length
  }

  const centralSize = central.reduce((sum, c) => sum + c.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, centralSize, true)
  end.setUint32(16, offset, true)

  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], {
    type: "application/zip",
  })
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function fetchFile(url: string): Promise<Uint8Array<ArrayBuffer>> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Download failed: ${res.status}`)
  return new Uint8Array(await res.arrayBuffer())
}

function fileNameFor(url: string, fontId: string): string {
  const base = url.split("/").pop() ?? `${fontId}.woff2`
  return base.endsWith(".woff2") ? base : `${fontId}.woff2`
}

export async function downloadFontZip(
  font: FontMeta,
  weights?: number[]
): Promise<void> {
  const urls = downloadFiles(font, weights)
  const files = await Promise.all(
    urls.map(async (url) => ({
      name: fileNameFor(url, font.id),
      data: await fetchFile(url),
    }))
  )
  saveBlob(zipStore(files), `${font.id}.zip`)
}

export async function downloadSelectionZip(
  selected: FontMeta[]
): Promise<void> {
  const entries: Array<{ name: string; data: Uint8Array<ArrayBuffer> }> = []
  for (const font of selected) {
    const urls = downloadFiles(font)
    for (const url of urls) {
      entries.push({
        name: `${font.id}/${fileNameFor(url, font.id)}`,
        data: await fetchFile(url),
      })
    }
  }
  saveBlob(zipStore(entries), "fontora-selection.zip")
}

export async function fetchFileSizeKb(url: string): Promise<number | null> {
  try {
    const res = await fetch(url, { method: "HEAD" })
    const len = res.headers.get("content-length")
    return len ? Math.round((Number(len) / 1024) * 10) / 10 : null
  } catch {
    return null
  }
}
