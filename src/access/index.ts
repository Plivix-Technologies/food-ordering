import type { Access, FieldAccess } from 'payload'

export type Role = 'admin' | 'agent' | 'restaurant'

const hasRole = (user: unknown, roles: Role[]) =>
  Boolean(user && roles.includes((user as { role?: Role }).role as Role))

export const anyone: Access = () => true
export const adminOnly: Access = ({ req }) => hasRole(req.user, ['admin'])
export const staff: Access = ({ req }) => hasRole(req.user, ['admin', 'agent'])
export const adminField: FieldAccess = ({ req }) => hasRole(req.user, ['admin'])
export const staffField: FieldAccess = ({ req }) => hasRole(req.user, ['admin', 'agent'])
export const isStaff = (user: unknown) => hasRole(user, ['admin', 'agent'])
export const publishedRestaurant: Access = ({ req }) =>
  isStaff(req.user) ? true : { 'restaurant.published': { equals: true } }
