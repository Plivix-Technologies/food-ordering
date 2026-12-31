import type { CollectionConfig } from 'payload'
import { publishedRestaurant, staff } from '../access'

export const MenuItems: CollectionConfig = {
  slug: 'menu-items',
  labels: { singular: 'Menu item', plural: 'Menu items' },
  admin: {
    useAsTitle: 'name',
    group: 'Menu',
    defaultColumns: ['name', 'restaurant', 'price', 'available'],
  },
  defaultSort: 'name',
  access: { read: publishedRestaurant, create: staff, update: staff, delete: staff },
  fields: [
    { name: 'restaurant', type: 'relationship', relationTo: 'restaurants', required: true, index: true },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      filterOptions: ({ data }) =>
        data?.restaurant ? { restaurant: { equals: data.restaurant } } : true,
    },
    { name: 'name', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
    { name: 'price', type: 'number', required: true, min: 0, label: 'Price (Rs)' },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'available', type: 'checkbox', defaultValue: true, label: 'Available (untick when sold out)' },
    { name: 'showOnHome', type: 'checkbox', label: 'Show in the big slider on the home page' },
  ],
}
