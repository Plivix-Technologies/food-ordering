import { ActionForm } from '@/components/panel/ActionForm'
import { ConfirmButton } from '@/components/panel/ConfirmButton'
import { ExportLink, ListBar, pageHref, Pager } from '@/components/panel/List'
import { PageHead } from '@/components/panel/Shell'
import { roleName, staffList } from '@/lib/admin-lists'
import { requireAdmin } from '@/lib/staff'
import { paginate, readQuery } from '@/lib/table'
import { addStaff, manageStaff } from './actions'

export default async function Staff({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const me = await requireAdmin()
  const params = await searchParams
  const q = readQuery(params.q)
  const { rows, page, pages, total } = paginate(await staffList(q), Number(params.page), 10)
  return (
    <div className="max-w-3xl">
      <PageHead title="Staff" note="Agency accounts. Administrators manage everything; order staff handle orders." />
      <ListBar path="/admin/staff" q={q} placeholder="Name, email or role">
        <ExportLink href={pageHref('/admin/export/staff', { q })} />
      </ListBar>
      <ul className="card mb-2 divide-y divide-line py-1">
        {rows.length === 0 && <li className="py-2 text-center text-sm text-muted">No account matches.</li>}
        {rows.map((u) => (
          <li key={u.id} className="py-1.5">
            <ActionForm action={manageStaff} reset className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="userId" value={u.id} />
              <span className="min-w-48 flex-1"><span className="block text-sm font-medium">{u.name}</span><span className="block text-xs text-muted">{u.email}</span></span>
              <span className="chip bg-page text-muted">{roleName(u.role)}</span>
              <input className="input mt-0 w-44" type="password" name="password" placeholder="New password" aria-label={`New password for ${u.email}`} autoComplete="new-password" minLength={10} />
              <button className="btn" name="intent" value="password">Set password</button>
              {u.id !== me.id && <ConfirmButton question={`Remove ${u.email}?`} className="btn text-brand" name="intent" value="remove">Remove</ConfirmButton>}
            </ActionForm>
          </li>
        ))}
      </ul>
      <div className="mb-2 empty:hidden"><Pager page={page} pages={pages} total={total} noun="accounts" href={(n) => pageHref('/admin/staff', { q, page: n })} /></div>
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
