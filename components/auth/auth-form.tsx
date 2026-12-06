'use client'

import { useRouter } from 'next/navigation'
import { type ComponentProps, useActionState, useEffect, useState } from 'react'
import { useSWRConfig } from 'swr'
import { signIn, signUp } from '@/app/auth/actions'
import { browserCallbackUrl } from '@/lib/auth/callback-url'
import { mapAuthError, NETWORK_ERROR_MESSAGE } from '@/lib/auth/messages'
import { IDLE_AUTH_STATE } from '@/lib/auth/types'
import { ACCOUNT_KEY } from '@/lib/auth/use-account'
import { createClient } from '@/lib/supabase/client'

type AuthFormProps = {
  mode: 'sign-in' | 'sign-up'
  next: string
  callbackFailed: boolean
}

const FIELD_CLASS =
  'h-12 w-full rounded-md border border-white/15 bg-surface px-4 text-base text-foreground placeholder:text-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'

const SUBMIT_CLASS =
  'h-12 w-full rounded-full bg-accent font-display text-lg tracking-wide text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-60'

const GOOGLE_CLASS =
  'flex h-12 w-full items-center justify-center rounded-full border border-white/20 text-base text-foreground transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-60'

type TextFieldProps = { id: string; label: string; name: string } & ComponentProps<'input'>

function TextField({ id, label, ...inputProps }: TextFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <input id={id} className={FIELD_CLASS} {...inputProps} />
    </div>
  )
}

export function AuthForm({ mode, next, callbackFailed }: AuthFormProps) {
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const isSignUp = mode === 'sign-up'
  const [state, formAction, isPending] = useActionState(isSignUp ? signUp : signIn, IDLE_AUTH_STATE)
  const [googlePending, setGooglePending] = useState(false)
  const [googleError, setGoogleError] = useState<string | null>(null)

  useEffect(() => {
    if (state.status !== 'success') return
    const nextPath = state.next
    void mutate(ACCOUNT_KEY).then(() => {
      router.replace(nextPath)
      router.refresh()
    })
  }, [state, mutate, router])

  async function handleGoogleSignIn() {
    setGooglePending(true)
    setGoogleError(null)
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: browserCallbackUrl(next) },
      })
      if (error) {
        setGoogleError(mapAuthError(error))
        setGooglePending(false)
      }
    } catch {
      setGoogleError(NETWORK_ERROR_MESSAGE)
      setGooglePending(false)
    }
  }

  const visibleError = state.status === 'error' ? state.message : googleError
  const submitLabel = isPending
    ? isSignUp
      ? 'Creating account...'
      : 'Logging in...'
    : isSignUp
      ? 'Create account'
      : 'Log in'

  return (
    <div className="flex flex-col gap-8">
      <button type="button" onClick={handleGoogleSignIn} disabled={googlePending || isPending} className={GOOGLE_CLASS}>
        {googlePending ? 'Redirecting to Google...' : 'Continue with Google'}
      </button>

      <div className="flex items-center gap-4 text-xs uppercase tracking-widest text-muted">
        <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
        or with email
        <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
      </div>

      <form action={formAction} className="flex flex-col gap-5">
        <input type="hidden" name="next" value={next} />

        {isSignUp && (
          <TextField
            id="displayName"
            name="displayName"
            label="Display name"
            type="text"
            autoComplete="nickname"
            maxLength={40}
            required
          />
        )}

        <TextField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
        />

        <TextField
          id="password"
          name="password"
          label="Password"
          type="password"
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          maxLength={72}
          required
        />

        <button type="submit" disabled={isPending} className={SUBMIT_CLASS}>
          {submitLabel}
        </button>

        <div aria-live="polite" className="min-h-5 text-sm">
          {visibleError && (
            <p role="alert" className="text-accent">
              {visibleError}
            </p>
          )}
          {!visibleError && callbackFailed && (
            <p role="alert" className="text-accent">
              That sign-in link did not work. Try again.
            </p>
          )}
          {state.status === 'check-email' && (
            <p role="status" className="rounded-md border border-white/10 bg-surface p-4 leading-relaxed text-foreground">
              We sent a confirmation link to {state.email}. Open it to activate your account, then log in.
            </p>
          )}
        </div>
      </form>
    </div>
  )
}
