import type { CollectionConfig } from 'payload'
import { anyone, staff } from '../access'
import { slugify } from '../lib/slug'

export const Cuisines: CollectionConfig = {
  slug: 'cuisines',
  admin: { useAsTitle: 'name', group: 'Menu' },
  defaultSort: 'order',
  access: { read: anyone, create: staff, update: staff, delete: staff },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { description: 'Leave empty to fill from the name.' },
      hooks: { beforeValidate: [({ value, data }) => slugify(value || data?.name || '')] },
    },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'order', type: 'number', defaultValue: 0 },
  ],
}
