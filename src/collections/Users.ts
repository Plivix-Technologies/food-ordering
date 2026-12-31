import type { CollectionConfig } from 'payload'
import { adminField, adminOnly, isStaff } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', group: 'Team', defaultColumns: ['email', 'role'] },
  auth: true,
  access: {
    admin: ({ req }) => isStaff(req.user),
    create: adminOnly,
    delete: adminOnly,
    read: ({ req }) =>
      req.user?.role === 'admin' ? true : req.user ? { id: { equals: req.user.id } } : false,
    update: ({ req }) =>
      req.user?.role === 'admin' ? true : req.user ? { id: { equals: req.user.id } } : false,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        // The very first account becomes the admin.
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', req })
          if (totalDocs === 0) data.role = 'admin'
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'agent',
      saveToJWT: true,
      access: { create: adminField, update: adminField },
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Order agent', value: 'agent' },
        { label: 'Restaurant', value: 'restaurant' },
      ],
    },
    {
      name: 'restaurant',
      type: 'relationship',
      relationTo: 'restaurants',
      access: { create: adminField, update: adminField },
      admin: { condition: (data) => data?.role === 'restaurant', description: 'This login sees only the orders of this restaurant, at /partner.' },
      validate: (value: unknown, { data }: { data: { role?: string } }) =>
        data?.role !== 'restaurant' || Boolean(value) || 'Choose the restaurant this login belongs to.',
    },
  ],
}
