import type { CollectionConfig } from 'payload'
import { anyone, staff } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Picture', plural: 'Pictures' },
  admin: { group: 'Content' },
  access: { read: anyone, create: staff, update: staff, delete: staff },
  fields: [{ name: 'alt', label: 'What is in the picture', type: 'text', required: true }],
  upload: { mimeTypes: ['image/jpeg', 'image/png', 'image/webp'] },
}
