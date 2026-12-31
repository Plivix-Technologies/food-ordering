import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Categories } from './collections/Categories'
import { Cuisines } from './collections/Cuisines'
import { Media } from './collections/Media'
import { MenuItems } from './collections/MenuItems'
import { Orders } from './collections/Orders'
import { Restaurants } from './collections/Restaurants'
import { Users } from './collections/Users'
import { HomePage } from './globals/HomePage'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: { user: Users.slug, avatar: 'default', importMap: { baseDir: path.resolve(dirname) } },
  collections: [Orders, Restaurants, Categories, MenuItems, Cuisines, Media, Users],
  globals: [HomePage],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({ push: false, pool: { connectionString: process.env.DATABASE_URL || '' } }),
  sharp,
})
