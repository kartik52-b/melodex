import type { LanguageChoice } from './song'

export type SetMode = 'ai' | 'basic'

export interface SetRequest {
  room: string
  language: LanguageChoice
  previousIds: string[]
  shuffle: boolean
}

export interface SetResponse {
  songIds: string[]
  mode: SetMode
}
