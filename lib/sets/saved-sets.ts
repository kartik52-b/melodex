import 'server-only'
import { randomBytes } from 'node:crypto'
import { createClient } from '@/lib/supabase/server'
import type { LanguageChoice, Song } from '@/types/song'

const SHARE_SLUG_LENGTH = 16
const SHARE_SLUG_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'

export type SavedSet = {
  id: string
  name: string
  roomText: string
  languageChoice: LanguageChoice
  songIds: string[]
  shareSlug: string | null
  createdAt: string
}

export type NewSavedSet = {
  name: string
  roomText: string
  languageChoice: LanguageChoice
  songIds: string[]
}

export type SharedSet = {
  name: string
  roomText: string
  languageChoice: LanguageChoice
  songs: Song[]
}

type SavedSetRow = {
  id: string
  name: string
  room_text: string
  language_choice: LanguageChoice
  share_slug: string | null
  created_at: string
  saved_set_songs: { song_id: string; position: number }[]
}

type SharedSetRow = {
  name: string
  roomText: string
  languageChoice: LanguageChoice
  songs: {
    id: string
    title: string
    artist: string
    language: Song['language']
    mood: Song['mood']
    energy: number
    hookStart: number
    youtubeId: string
  }[]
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
    .select('id, name, room_text, language_choice, share_slug, created_at, saved_set_songs(song_id, position)')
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
    shareSlug: row.share_slug,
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

function createShareSlug(): string {
  return Array.from(randomBytes(SHARE_SLUG_LENGTH), (byte) => SHARE_SLUG_ALPHABET[byte % SHARE_SLUG_ALPHABET.length]).join('')
}

export async function ensureShareSlug(setId: string): Promise<string> {
  const supabase = await createClient()
  const userId = await getSignedInUserId()
  if (!userId) throw new Error('Cannot share a set without a signed-in user.')

  const { data: existing, error: readError } = await supabase
    .from('saved_sets')
    .select('share_slug')
    .eq('id', setId)
    .eq('user_id', userId)
    .single()

  if (readError) throw readError
  if (existing.share_slug) return existing.share_slug

  const shareSlug = createShareSlug()
  const { error: updateError } = await supabase
    .from('saved_sets')
    .update({ share_slug: shareSlug })
    .eq('id', setId)
    .eq('user_id', userId)

  if (updateError) throw updateError
  return shareSlug
}

export async function getSharedSet(shareSlug: string): Promise<SharedSet | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_shared_set', { p_slug: shareSlug })

  if (error) throw error
  if (!data) return null

  const row = data as SharedSetRow
  return {
    name: row.name,
    roomText: row.roomText,
    languageChoice: row.languageChoice,
    songs: row.songs.map((song) => ({
      id: song.id,
      title: song.title,
      artist: song.artist,
      language: song.language,
      mood: song.mood,
      energy: song.energy,
      hookStart: song.hookStart,
      youtubeId: song.youtubeId,
    })),
  }
}
