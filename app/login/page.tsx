import type { Metadata } from 'next'
import { AuthScreen } from '@/components/auth/auth-screen'
import { safeNextPath } from '@/lib/auth/redirect'

export const metadata: Metadata = {
  title: 'Log in · NAUX',
  description: 'Log in to NAUX to save sets, favourite songs, and see your listening history.',
}

type LoginPageProps = {
  searchParams: Promise<{ next?: string; error?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, error } = await searchParams
  return <AuthScreen mode="sign-in" next={safeNextPath(next)} callbackFailed={error === 'callback'} />
}
