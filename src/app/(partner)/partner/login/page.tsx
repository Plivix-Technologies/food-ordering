import { SignInForm } from '@/components/panel/SignInForm'
import { signIn } from '../actions'

export default function LoginPage() {
  return <SignInForm heading="Your menu and your orders, in one place." note="Change dishes and prices whenever you like. The website updates straight away." action={signIn} />
}
