export type Language = 'Hindi' | 'Punjabi'

export type Mood = 'party' | 'wedding' | 'road-trip' | 'chill'

export type LanguageChoice = 'both' | 'hindi' | 'punjabi'

export interface Song {
  id: string
  title: string
  artist: string
  language: Language
  mood: Mood
  energy: number
  hookStart: number
  youtubeId: string
}
