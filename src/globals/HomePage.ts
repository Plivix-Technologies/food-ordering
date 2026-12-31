import type { GlobalConfig } from 'payload'
import { anyone, staff } from '../access'

export const HomePage: GlobalConfig = {
  slug: 'home-page',
  label: 'Home page',
  admin: { group: 'Content' },
  access: { read: anyone, update: staff },
  fields: [
    { name: 'brandName', type: 'text', required: true, defaultValue: 'Dastarkhwan' },
    { name: 'headline', type: 'text', required: true, defaultValue: 'Good food, delivered to your door' },
    { name: 'intro', type: 'textarea', defaultValue: 'Pick a restaurant, choose your dishes and pay cash when the food arrives.' },
    { name: 'bannerImage', type: 'upload', relationTo: 'media', label: 'Banner picture' },
    { name: 'orderPhone', type: 'text', label: 'Phone number for call orders' },
  ],
}
