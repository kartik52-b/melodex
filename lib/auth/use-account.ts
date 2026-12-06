'use client'

import { useEffect } from 'react'
import useSWR from 'swr'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export const ACCOUNT_KEY = 'account'

export type Account = { email: string; displayName: string }

async function fetchAccount(): Promise<Account | null> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('id', user.id)
    .maybeSingle()

  const email = user.email ?? ''
  return { email, displayName: profile?.display_name ?? (email.split('@')[0] || 'Listener') }
}

export function useAccount() {
  const swr = useSWR<Account | null>(isSupabaseConfigured() ? ACCOUNT_KEY : null, fetchAccount)
  const { mutate } = swr

  useEffect(() => {
    if (!isSupabaseConfigured()) return
    const {
      data: { subscription },
    } = createClient().auth.onAuthStateChange(() => {
      void mutate()
    })
    return () => subscription.unsubscribe()
  }, [mutate])

  return swr
}
