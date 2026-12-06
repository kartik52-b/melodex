import Link from 'next/link'
import { AuthForm } from '@/components/auth/auth-form'
import { isSupabaseConfigured } from '@/lib/supabase/config'

type AuthMode = 'sign-in' | 'sign-up'

type AuthScreenProps = {
  mode: AuthMode
  next: string
  callbackFailed: boolean
}

const SWITCH_COPY: Record<AuthMode, { title: string; intro: string; label: string; linkText: string; href: string }> = {
  'sign-in': {
    title: 'LOG IN',
    intro: 'Log in to save your sets, favourite songs, and see what you played recently.',
    label: 'New to NAUX?',
    linkText: 'Create an account',
    href: '/sign-up',
  },
  'sign-up': {
    title: 'SIGN UP',
    intro: 'Create an account to save sets and keep your favourites in one place.',
    label: 'Already have an account?',
    linkText: 'Log in',
    href: '/login',
  },
}

export function AuthScreen({ mode, next, callbackFailed }: AuthScreenProps) {
  const copy = SWITCH_COPY[mode]
  const switchHref = next === '/' ? copy.href : `${copy.href}?next=${encodeURIComponent(next)}`

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-col gap-10 px-5 py-14">
      <header className="flex flex-col gap-3">
        <h1 className="font-display text-5xl tracking-wide text-foreground">{copy.title}</h1>
        <p className="leading-relaxed text-muted">{copy.intro}</p>
      </header>

      {isSupabaseConfigured() ? (
        <AuthForm mode={mode} next={next} callbackFailed={callbackFailed} />
      ) : (
        <p role="status" className="rounded-md border border-white/10 bg-surface p-4 text-sm leading-relaxed text-muted">
          Accounts are not set up for this deployment yet. You can still build and play sets as a guest.
        </p>
      )}

      <p className="text-sm text-muted">
        {copy.label}{' '}
        <Link href={switchHref} className="text-accent underline-offset-4 hover:underline">
          {copy.linkText}
        </Link>
      </p>
    </main>
  )
}
