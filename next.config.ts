import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  // Room for a 5 MB picture plus the rest of the form.
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  serverExternalPackages: ['pg'],
  turbopack: { root: path.resolve(dirname) },
}

export default nextConfig
