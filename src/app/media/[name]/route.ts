import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { MEDIA_DIR } from '@/lib/upload'

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  // Only names this app writes; nothing that could leave the folder.
  if (!/^[0-9a-f-]{36}\.webp$/.test(name)) return new Response('Not found', { status: 404 })
  try {
    const body = await readFile(path.join(MEDIA_DIR, name))
    return new Response(new Uint8Array(body), { headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
