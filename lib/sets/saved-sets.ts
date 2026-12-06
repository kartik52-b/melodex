import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { LanguageChoice } from '@/types/song'

export type SavedSet = {
  id: string
  name: string
  roomText: string
  languageChoice: LanguageChoice
  songIds: string[]
  createdAt: string
}

export type NewSavedSet = {
  name: string
  roomText: string
  languageChoice: LanguageChoice
  songIds: string[]
}

type SavedSetRow = {
  id: string
  name: string
  room_text: string
  language_choice: LanguageChoice
  created_at: string
  saved_set_songs: { song_id: string; position: number }[]
}

export async function getSignedInUserId(): Promise<string | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user?.id ?? null
}

export async function listSavedSets(): Promise<SavedSet[]> {
  const supabase = await createClient()
  const userId = await getSignedInUserId()
  if (!userId) return []

  const { data, error } = await supabase
    .from('saved_sets')
    .select('id, name, room_text, language_choice, created_at, saved_set_songs(song_id, position)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error

  return (data as SavedSetRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    roomText: row.room_text,
    languageChoice: row.language_choice,
    songIds: [...row.saved_set_songs]
      .sort((a, b) => a.position - b.position)
      .map((entry) => entry.song_id),
    createdAt: row.created_at,
  }))
}

export async function createSavedSet(input: NewSavedSet): Promise<string> {
  const supabase = await createClient()
  const userId = await getSignedInUserId()
  if (!userId) throw new Error('Cannot save a set without a signed-in user.')

  const { data: savedSet, error: setError } = await supabase
    .from('saved_sets')
    .insert({
      user_id: userId,
      name: input.name,
      room_text: input.roomText,
      language_choice: input.languageChoice,
    })
    .select('id')
    .single()

  if (setError) throw setError

  const { error: songsError } = await supabase.from('saved_set_songs').insert(
    input.songIds.map((songId, position) => ({
      set_id: savedSet.id,
      song_id: songId,
      position,
    })),
  )

  if (songsError) {
    await supabase.from('saved_sets').delete().eq('id', savedSet.id)
    throw songsError
  }

  return savedSet.id
}

export async function deleteSavedSet(setId: string): Promise<void> {
  const supabase = await createClient()
  const userId = await getSignedInUserId()
  if (!userId) return

  const { error } = await supabase.from('saved_sets').delete().eq('id', setId).eq('user_id', userId)
  if (error) throw error
}
