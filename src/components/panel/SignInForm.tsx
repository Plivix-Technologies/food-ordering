import { ActionForm, type FormState } from './ActionForm'

export function SignInForm({ heading, note, hint = 'Use the email and password the agency gave you.', action }: { heading: string; note: string; hint?: string; action: (form: FormData) => Promise<FormState> }) {
  return (
    <main className="grid min-h-screen bg-white md:grid-cols-2">
      <div className="grid place-items-center p-6">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-2 text-sm text-muted">{hint}</p>
          <ActionForm action={action} className="mt-6 flex flex-col gap-4">
            <label className="field">Email<input className="input" name="email" type="email" autoComplete="username" required /></label>
            <label className="field">Password<input className="input" name="password" type="password" autoComplete="current-password" required /></label>
            <button className="btn btn-brand h-11 w-full">Sign in</button>
          </ActionForm>
        </div>
      </div>
      <div className="hidden flex-col justify-center bg-side p-14 text-white md:flex">
        <p className="max-w-md text-4xl font-semibold leading-tight">{heading}</p>
        <p className="mt-4 max-w-sm text-white/70">{note}</p>
      </div>
    </main>
  )
}
