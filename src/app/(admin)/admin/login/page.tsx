import { SignInForm } from '@/components/panel/SignInForm'
import { signIn } from '../auth-actions'

export default function LoginPage() {
  return <SignInForm heading="Restaurants, logins and the website." note="Add a restaurant, set its commission and change what customers see." hint="For agency administrators." action={signIn} />
}
