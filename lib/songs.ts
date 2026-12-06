import catalog from '@/data/songs.json'
import type { LanguageChoice, Song } from '@/types/song'

export const songs: Song[] = catalog as Song[]

const songsById = new Map(songs.map((song) => [song.id, song]))

export function getSongsByIds(ids: string[]): Song[] {
  return ids.flatMap((id) => songsById.get(id) ?? [])
}

export function matchesLanguage(song: Song, language: LanguageChoice): boolean {
  return language === 'both' || song.language.toLowerCase() === language
}
