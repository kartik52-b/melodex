'use client'

import Link from 'next/link'
import { useAccount } from '@/lib/auth/use-account'
import { isSupabaseConfigured } from '@/lib/supabase/config'

const LINK_CLASS = 'transition-colors hover:text-foreground'

export function AccountNav() {
  const { data: account, isLoading } = useAccount()

  if (!isSupabaseConfigured()) return null

  if (isLoading) {
    return (
      <>
        <span className="sr-only">Checking your account</span>
        <span aria-hidden="true" className="h-4 w-16 animate-pulse rounded bg-white/10" />
      </>
    )
  }

  if (!account) {
    return (
      <Link href="/login" className={LINK_CLASS}>
        Log in
      </Link>
    )
  }

  return (
    <Link href="/profile" className={`${LINK_CLASS} max-w-36 truncate`}>
      {account.displayName}
    </Link>
  )
}
