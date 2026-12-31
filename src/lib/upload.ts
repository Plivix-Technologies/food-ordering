import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

export const MEDIA_DIR = process.env.MEDIA_DIR || path.join(process.cwd(), 'media')
const MAX_BYTES = 5 * 1024 * 1024

/*
 * Every upload is decoded and written again as WebP, so only real pictures are ever stored.
 * Returns the file name, or null when the form field was left empty.
 */
export async function saveImage(value: FormDataEntryValue | null): Promise<string | null> {
  if (!(value instanceof File) || value.size === 0) return null
  if (value.size > MAX_BYTES) throw new Error('The picture is larger than 5 MB.')
  let out: Buffer
  try {
    const image = sharp(Buffer.from(await value.arrayBuffer()), { limitInputPixels: 40_000_000 })
    const { format } = await image.metadata()
    if (!['jpeg', 'png', 'webp', 'avif', 'gif'].includes(format || '')) throw new Error()
    out = await image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
  } catch {
    throw new Error('That file is not a picture we can read. Use JPG, PNG or WebP.')
  }
  const name = `${randomUUID()}.webp`
  await mkdir(MEDIA_DIR, { recursive: true })
  await writeFile(path.join(MEDIA_DIR, name), out)
  return name
}
