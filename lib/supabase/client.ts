import { createBrowserClient } from '@supabase/ssr'
import { getSupabaseConfig } from './config'

type BrowserClient = ReturnType<typeof createBrowserClient>

let browserClient: BrowserClient | undefined

export function createClient(): BrowserClient {
  if (browserClient) return browserClient
  const config = getSupabaseConfig()
  if (!config) throw new Error('Supabase is not configured.')
  browserClient = createBrowserClient(config.url, config.anonKey)
  return browserClient
}
