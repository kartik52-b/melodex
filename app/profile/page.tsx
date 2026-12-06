import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ProfileForm } from '@/components/auth/profile-form'
import { SignOutButton } from '@/components/auth/sign-out-button'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Profile · NAUX',
  description: 'Your NAUX profile and display name.',
}

export default async function ProfilePage() {
  if (!isSupabaseConfigured()) redirect('/login')

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/profile')

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('id', user.id)
    .maybeSingle()

  const email = user.email ?? ''
  const displayName = profile?.display_name ?? (email.split('@')[0] || 'Listener')

  return (
    <main id="main" className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-5 py-14">
      <header className="flex flex-col gap-3">
        <h1 className="font-display text-5xl tracking-wide text-foreground">PROFILE</h1>
        <p className="break-all text-muted">{email}</p>
      </header>

      {error ? (
        <p role="alert" className="text-sm text-accent">
          We couldn&apos;t load your profile. Refresh the page to try again.
        </p>
      ) : (
        <ProfileForm initialDisplayName={displayName} />
      )}

      <SignOutButton />
    </main>
  )
}
