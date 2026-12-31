import type { CollectionConfig } from 'payload'
import { publishedRestaurant, staff } from '../access'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Menu category', plural: 'Menu categories' },
  admin: { useAsTitle: 'name', group: 'Menu', defaultColumns: ['name', 'restaurant', 'order'] },
  defaultSort: 'order',
  access: { read: publishedRestaurant, create: staff, update: staff, delete: staff },
  fields: [
    { name: 'restaurant', type: 'relationship', relationTo: 'restaurants', required: true, index: true },
    { name: 'name', type: 'text', required: true },
    { name: 'order', type: 'number', defaultValue: 0 },
  ],
}
