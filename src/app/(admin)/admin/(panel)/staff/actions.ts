'use server'

import { and, eq, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import type { FormState } from '@/components/panel/ActionForm'
import { db, user } from '@/db'
import { formText } from '@/lib/forms'
import { requireAdmin } from '@/lib/staff'
import { createUser, setPassword } from '@/lib/users'

export async function addStaff(form: FormData): Promise<FormState> {
  await requireAdmin()
  const email = formText(form, 'email', 120)
  const name = formText(form, 'name', 80)
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return { error: 'Enter a name and a valid email address.' }
  try {
    await createUser({ email, name, password: String(form.get('password') ?? ''), role: form.get('role') === 'admin' ? 'admin' : 'agent' })
  } catch (error) {
    return { error: (error as Error).message }
  }
  revalidatePath('/admin/staff')
  return { ok: 'Account created.' }
}

export async function manageStaff(form: FormData): Promise<FormState> {
  const me = await requireAdmin()
  const [account] = await db.select().from(user).where(and(eq(user.id, formText(form, 'userId', 64)), inArray(user.role, ['admin', 'agent'])))
  if (!account) return { error: 'This account no longer exists.' }
  if (form.get('intent') === 'remove') {
    // Also guarantees that one administrator always remains.
    if (account.id === me.id) return { error: 'You cannot remove your own account.' }
    await db.delete(user).where(eq(user.id, account.id))
    revalidatePath('/admin/staff')
    return { ok: 'Account removed.' }
  }
  try {
    await setPassword(account.id, String(form.get('password') ?? ''))
  } catch (error) {
    return { error: (error as Error).message }
  }
  return { ok: account.id === me.id ? 'Password changed. Sign in again.' : 'Password changed.' }
}
