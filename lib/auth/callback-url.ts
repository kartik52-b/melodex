import { safeNextPath } from './redirect'

export function browserCallbackUrl(next: string): string {
  const configured = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL
  if (configured) return configured
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNextPath(next))}`
}
