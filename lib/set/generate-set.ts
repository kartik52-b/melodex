import 'server-only'
import type { Song } from '@/types/song'
import type { SetRequest, SetResponse } from '@/types/set'
import { pickBasicSongIds } from './basic-picker'
import { pickSongIdsWithClaude } from './claude-picker'

export async function generateSet(request: SetRequest, catalog: Song[]): Promise<SetResponse> {
  const apiKey = process.env.ANTHROPIC_API_KEY

  if (apiKey) {
    try {
      return { songIds: await pickSongIdsWithClaude(request, apiKey, catalog), mode: 'ai' }
    } catch (error) {
      console.error('[naux] Claude set generation failed, using basic mode:', error)
    }
  }

  return { songIds: pickBasicSongIds(request, catalog), mode: 'basic' }
}
