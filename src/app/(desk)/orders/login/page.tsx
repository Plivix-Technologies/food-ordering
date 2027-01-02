import { SignInForm } from '@/components/panel/SignInForm'
import { signIn } from '../actions'

export default function LoginPage() {
  return <SignInForm heading="Every order, on one screen." note="Confirm and follow website orders for all restaurants." action={signIn} />
}
