'use client'

import { useActionState, useEffect, useState } from 'react'
import { useSWRConfig } from 'swr'
import { updateDisplayName } from '@/app/auth/actions'
import { IDLE_PROFILE_STATE } from '@/lib/auth/types'
import { ACCOUNT_KEY } from '@/lib/auth/use-account'

type ProfileFormProps = { initialDisplayName: string }

export function ProfileForm({ initialDisplayName }: ProfileFormProps) {
  const { mutate } = useSWRConfig()
  const [displayName, setDisplayName] = useState(initialDisplayName)
  const [state, formAction, isPending] = useActionState(updateDisplayName, IDLE_PROFILE_STATE)

  useEffect(() => {
    if (state.status === 'saved') void mutate(ACCOUNT_KEY)
  }, [state, mutate])

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="displayName" className="text-sm font-medium text-foreground">
          Display name
        </label>
        <input
          id="displayName"
          name="displayName"
          type="text"
          autoComplete="nickname"
          maxLength={40}
          required
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          className="h-12 w-full rounded-md border border-white/15 bg-surface px-4 text-base text-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="h-12 w-full rounded-full bg-accent font-display text-lg tracking-wide text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-60 sm:w-auto sm:px-8"
      >
        {isPending ? 'Saving...' : 'Save name'}
      </button>

      <div aria-live="polite" className="min-h-5 text-sm">
        {state.status === 'saved' && <p className="text-muted">Saved.</p>}
        {state.status === 'error' && (
          <p role="alert" className="text-accent">
            {state.message}
          </p>
        )}
      </div>
    </form>
  )
}
