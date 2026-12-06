import type { Metadata } from 'next'
import { AuthScreen } from '@/components/auth/auth-screen'
import { safeNextPath } from '@/lib/auth/redirect'

export const metadata: Metadata = {
  title: 'Sign up · NAUX',
  description: 'Create a NAUX account to save your sets and favourite songs.',
}

type SignUpPageProps = {
  searchParams: Promise<{ next?: string }>
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const { next } = await searchParams
  return <AuthScreen mode="sign-up" next={safeNextPath(next)} callbackFailed={false} />
}
