import type { CollectionConfig, Field } from 'payload'
import { adminOnly, staff } from '../access'

// What the customer ordered is a record: staff change the status, never the figures.
const locked = <T extends Field>(field: T) =>
  ({ ...field, access: { update: () => false }, admin: { ...(field as { admin?: object }).admin, readOnly: true } }) as T

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'code',
    group: 'Orders',
    defaultColumns: ['code', 'status', 'customerName', 'phone', 'restaurant', 'total', 'createdAt'],
    listSearchableFields: ['code', 'customerName', 'phone'],
  },
  defaultSort: '-createdAt',
  // Website orders are created on the server after checking them. Nobody can create one through the API.
  access: { read: staff, create: () => false, update: staff, delete: adminOnly },
  fields: [
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      index: true,
      options: [
        { label: 'New', value: 'new' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Delivered', value: 'delivered' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    },
    locked({ name: 'code', type: 'text', required: true, unique: true, label: 'Order number' }),
    locked({ name: 'restaurant', type: 'relationship', relationTo: 'restaurants', required: true, index: true }),
    locked({ name: 'customerName', type: 'text', required: true, label: 'Customer name' }),
    locked({ name: 'phone', type: 'text', required: true, index: true }),
    locked({ name: 'address', type: 'textarea', required: true }),
    locked({ name: 'area', type: 'text', label: 'Area or landmark' }),
    locked({ name: 'note', type: 'textarea', label: 'Customer note' }),
    locked({
      name: 'items',
      type: 'array',
      required: true,
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', type: 'text', required: true },
            { name: 'quantity', type: 'number', required: true },
            { name: 'price', type: 'number', required: true, label: 'Price each (Rs)' },
          ],
        },
        { name: 'itemId', type: 'number', admin: { hidden: true } },
      ],
    }),
    locked({ name: 'subtotal', type: 'number', required: true, label: 'Food total (Rs)' }),
    locked({ name: 'deliveryFee', type: 'number', required: true, label: 'Delivery fee (Rs)' }),
    locked({ name: 'total', type: 'number', required: true, label: 'Total to collect (Rs)' }),
    locked({ name: 'commission', type: 'number', required: true, label: 'Agency commission (Rs)', admin: { position: 'sidebar' } }),
    { name: 'token', type: 'text', required: true, unique: true, admin: { hidden: true } },
    { name: 'requestId', type: 'text', required: true, unique: true, admin: { hidden: true } },
  ],
}
