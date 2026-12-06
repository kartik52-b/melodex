import 'server-only'
import { cache } from 'react'
import catalog from '@/data/songs.json'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'
import type { LanguageChoice, Song } from '@/types/song'

const bundledSongs = catalog as Song[]

type SongRow = {
  id: string
  title: string
  artist: string
  language: Song['language']
  mood: Song['mood']
  energy: number
  hook_start: number
  youtube_id: string
}

function toSong(row: SongRow): Song {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    language: row.language,
    mood: row.mood,
    energy: row.energy,
    hookStart: row.hook_start,
    youtubeId: row.youtube_id,
  }
}

export const loadSongs = cache(async (): Promise<Song[]> => {
  if (!isSupabaseConfigured()) return bundledSongs

  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('songs')
      .select('id, title, artist, language, mood, energy, hook_start, youtube_id')
      .order('title')

    if (error) {
      console.error('[naux] song catalog query failed, using bundled songs:', error.code)
      return bundledSongs
    }
    if (!data || data.length === 0) return bundledSongs

    return (data as SongRow[]).map(toSong)
  } catch (error) {
    console.error('[naux] song catalog unavailable, using bundled songs:', error)
    return bundledSongs
  }
})

export function getSongsByIds(catalog: Song[], ids: string[]): Song[] {
  const songsById = new Map(catalog.map((song) => [song.id, song]))
  return ids.flatMap((id) => songsById.get(id) ?? [])
}

export function matchesLanguage(song: Song, language: LanguageChoice): boolean {
  return language === 'both' || song.language.toLowerCase() === language
}
