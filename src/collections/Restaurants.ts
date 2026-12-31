import type { CollectionConfig } from 'payload'
import { adminField, adminOnly, staff, staffField, isStaff } from '../access'
import { slugify } from '../lib/slug'

const time = (value: unknown) =>
  !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value)) || 'Use 24-hour time, for example 13:30'

export const Restaurants: CollectionConfig = {
  slug: 'restaurants',
  admin: { useAsTitle: 'name', group: 'Menu', defaultColumns: ['name', 'availability', 'published'] },
  access: {
    read: ({ req }) => (isStaff(req.user) ? true : { published: { equals: true } }),
    create: staff,
    update: staff,
    delete: adminOnly,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { description: 'Web address. Leave empty to fill from the name.' },
      hooks: { beforeValidate: [({ value, data }) => slugify(value || data?.name || '')] },
    },
    { name: 'published', type: 'checkbox', defaultValue: true, label: 'Show on website' },
    { name: 'featured', type: 'checkbox', defaultValue: false, label: 'Feature on home page' },
    { name: 'cuisines', type: 'relationship', relationTo: 'cuisines', hasMany: true },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'cover', type: 'upload', relationTo: 'media', label: 'Cover picture' },
    { name: 'address', type: 'text' },
    { name: 'phone', type: 'text', access: { read: staffField } },
    { name: 'deliveryArea', type: 'text', label: 'Delivery area' },
    { name: 'deliveryFee', type: 'number', min: 0, defaultValue: 0, label: 'Delivery fee (Rs)' },
    { name: 'minimumOrder', type: 'number', min: 0, defaultValue: 0, label: 'Minimum order (Rs)' },
    { name: 'deliveryMinutes', type: 'number', min: 0, label: 'Usual delivery time (minutes)' },
    {
      type: 'row',
      fields: [
        { name: 'opensAt', type: 'text', defaultValue: '12:00', validate: time },
        { name: 'closesAt', type: 'text', defaultValue: '23:00', validate: time },
      ],
    },
    {
      name: 'availability',
      type: 'select',
      required: true,
      defaultValue: 'auto',
      options: [
        { label: 'Follow opening hours', value: 'auto' },
        { label: 'Open now', value: 'open' },
        { label: 'Closed now', value: 'closed' },
      ],
    },
    {
      type: 'collapsible',
      label: 'Agency commission (never shown on the website)',
      fields: [
        {
          name: 'commissionType',
          type: 'select',
          defaultValue: 'percent',
          access: { read: staffField, create: adminField, update: adminField },
          options: [
            { label: 'Percent of food total', value: 'percent' },
            { label: 'Fixed amount per order', value: 'fixed' },
          ],
        },
        {
          name: 'commissionValue',
          type: 'number',
          min: 0,
          access: { read: staffField, create: adminField, update: adminField },
        },
      ],
    },
  ],
}
