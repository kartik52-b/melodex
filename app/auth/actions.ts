'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { mapAuthError, NETWORK_ERROR_MESSAGE } from '@/lib/auth/messages'
import { safeNextPath } from '@/lib/auth/redirect'
import type { AuthState, ProfileState } from '@/lib/auth/types'
import { createClient } from '@/lib/supabase/server'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 72
const MAX_DISPLAY_NAME_LENGTH = 40

function readText(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : ''
}

function readPassword(formData: FormData): string {
  const value = formData.get('password')
  return typeof value === 'string' ? value : ''
}

async function serverCallbackUrl(next: string): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL
  if (configured) return configured

  const requestHeaders = await headers()
  const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host') ?? 'localhost:3000'
  const protocol = requestHeaders.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${protocol}://${host}/auth/callback?next=${encodeURIComponent(next)}`
}

export async function signIn(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const email = readText(formData, 'email').toLowerCase()
  const password = readPassword(formData)
  const next = safeNextPath(readText(formData, 'next'))

  if (!EMAIL_PATTERN.test(email)) return { status: 'error', message: 'Enter a valid email address.' }
  if (!password) return { status: 'error', message: 'Enter your password.' }

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { status: 'error', message: mapAuthError(error) }
  } catch (error) {
    console.error('[auth] sign-in request failed', error)
    return { status: 'error', message: NETWORK_ERROR_MESSAGE }
  }

  return { status: 'success', next }
}

export async function signUp(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const displayName = readText(formData, 'displayName')
  const email = readText(formData, 'email').toLowerCase()
  const password = readPassword(formData)
  const next = safeNextPath(readText(formData, 'next'))

  if (!displayName || displayName.length > MAX_DISPLAY_NAME_LENGTH) {
    return { status: 'error', message: `Enter a display name up to ${MAX_DISPLAY_NAME_LENGTH} characters.` }
  }
  if (!EMAIL_PATTERN.test(email)) return { status: 'error', message: 'Enter a valid email address.' }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { status: 'error', message: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.` }
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return { status: 'error', message: `Use ${MAX_PASSWORD_LENGTH} characters or fewer for your password.` }
  }

  try {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: await serverCallbackUrl(next),
      },
    })
    if (error) return { status: 'error', message: mapAuthError(error) }
    if (data.session) return { status: 'success', next }
    return { status: 'check-email', email }
  } catch (error) {
    console.error('[auth] sign-up request failed', error)
    return { status: 'error', message: NETWORK_ERROR_MESSAGE }
  }
}

export async function updateDisplayName(_previous: ProfileState, formData: FormData): Promise<ProfileState> {
  const displayName = readText(formData, 'displayName')

  if (!displayName || displayName.length > MAX_DISPLAY_NAME_LENGTH) {
    return { status: 'error', message: `Enter a display name up to ${MAX_DISPLAY_NAME_LENGTH} characters.` }
  }

  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { status: 'error', message: 'Log in to change your display name.' }

    const { error } = await supabase.from('profiles').update({ display_name: displayName }).eq('id', user.id)
    if (error) {
      console.error('[auth] profile update failed', error.code)
      return { status: 'error', message: "Couldn't save your name. Try again." }
    }
  } catch (error) {
    console.error('[auth] profile request failed', error)
    return { status: 'error', message: NETWORK_ERROR_MESSAGE }
  }

  revalidatePath('/profile')
  return { status: 'saved', displayName }
}
