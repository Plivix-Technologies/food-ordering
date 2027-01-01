import { asc, inArray } from 'drizzle-orm'
import { ActionForm } from '@/components/panel/ActionForm'
import { ConfirmButton } from '@/components/panel/ConfirmButton'
import { PageHead } from '@/components/panel/Shell'
import { db, user } from '@/db'
import { requireAdmin } from '@/lib/staff'
import { addStaff, manageStaff } from './actions'

export default async function Staff() {
  const me = await requireAdmin()
  const rows = await db.select().from(user).where(inArray(user.role, ['admin', 'agent'])).orderBy(asc(user.name))
  return (
    <div className="max-w-3xl">
      <PageHead title="Staff" note="Agency accounts. Administrators manage everything; order staff handle orders." />
      <ul className="card mb-2 divide-y divide-line py-1">
        {rows.map((u) => (
          <li key={u.id} className="py-1.5">
            <ActionForm action={manageStaff} reset className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="userId" value={u.id} />
              <span className="min-w-48 flex-1"><span className="block text-sm font-medium">{u.name}</span><span className="block text-xs text-muted">{u.email}</span></span>
              <span className="chip bg-page text-muted">{u.role === 'admin' ? 'Administrator' : 'Order staff'}</span>
              <input className="input mt-0 w-44" type="password" name="password" placeholder="New password" aria-label={`New password for ${u.email}`} autoComplete="new-password" minLength={10} />
              <button className="btn" name="intent" value="password">Set password</button>
              {u.id !== me.id && <ConfirmButton question={`Remove ${u.email}?`} className="btn text-brand" name="intent" value="remove">Remove</ConfirmButton>}
            </ActionForm>
          </li>
        ))}
      </ul>
      <ActionForm action={addStaff} reset className="card grid gap-2 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">New account</h2>
        <label className="field">Name<input className="input" name="name" required /></label>
        <label className="field">Email<input className="input" name="email" type="email" autoComplete="off" required /></label>
        <label className="field">Password (10 or more)<input className="input" name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
        <label className="field">Role
          <select className="input" name="role" defaultValue="agent">
            <option value="agent">Order staff</option>
            <option value="admin">Administrator</option>
          </select>
        </label>
        <div className="sm:col-span-2"><button className="btn btn-brand">Create account</button></div>
      </ActionForm>
    </div>
  )
}
