import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { getSignedInUserId } from '@/lib/sets/saved-sets'

export async function listFavouriteSongIds(): Promise<string[]> {
  const userId = await getSignedInUserId()
  if (!userId) return []

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('favorites')
    .select('song_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data as { song_id: string }[]).map((row) => row.song_id)
}

export async function setFavourite(songId: string, favourite: boolean): Promise<void> {
  const userId = await getSignedInUserId()
  if (!userId) throw new Error('Cannot change favourites without a signed-in user.')

  const supabase = await createClient()
  if (favourite) {
    const { error } = await supabase
      .from('favorites')
      .upsert({ user_id: userId, song_id: songId }, { onConflict: 'user_id,song_id', ignoreDuplicates: true })
    if (error) throw error
    return
  }

  const { error } = await supabase.from('favorites').delete().eq('user_id', userId).eq('song_id', songId)
  if (error) throw error
}

export async function recordPlay(songId: string): Promise<void> {
  const userId = await getSignedInUserId()
  if (!userId) return

  const supabase = await createClient()
  const { error } = await supabase.from('listening_history').insert({ user_id: userId, song_id: songId })
  if (error) throw error
}

export async function listRecentPlayIds(limit: number): Promise<string[]> {
  const userId = await getSignedInUserId()
  if (!userId) return []

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('listening_history')
    .select('song_id, played_at')
    .eq('user_id', userId)
    .order('played_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  const uniqueSongIds = new Set((data as { song_id: string }[]).map((row) => row.song_id))
  return [...uniqueSongIds]
}
