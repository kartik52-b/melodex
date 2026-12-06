'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useSWRConfig } from 'swr'
import { ACCOUNT_KEY } from '@/lib/auth/use-account'
import { createClient } from '@/lib/supabase/client'

const DEFAULT_CLASS =
  'h-12 rounded-full border border-white/20 px-6 text-base text-foreground transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-60'

type SignOutButtonProps = { className?: string }

export function SignOutButton({ className = DEFAULT_CLASS }: SignOutButtonProps) {
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSignOut() {
    setIsPending(true)
    setError(null)
    try {
      const { error: signOutError } = await createClient().auth.signOut({ scope: 'local' })
      if (signOutError) throw signOutError
      await mutate(ACCOUNT_KEY, null, { revalidate: false })
      router.replace('/')
      router.refresh()
    } catch {
      setError("Couldn't log you out. Check your connection and try again.")
      setIsPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={handleSignOut} disabled={isPending} className={className}>
        {isPending ? 'Logging out...' : 'Log out'}
      </button>
      {error && (
        <p role="alert" className="text-sm text-accent">
          {error}
        </p>
      )}
    </div>
  )
}
