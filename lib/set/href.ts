import type { LanguageChoice } from '@/types/song'
import type { SetMode } from '@/types/set'

const MAX_SET_SIZE = 12

export function parseSetIds(raw: string | undefined): string[] {
  if (!raw) return []
  const ids = raw
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  return [...new Set(ids)].slice(0, MAX_SET_SIZE)
}

export function buildSetHref({
  songIds,
  room,
  language,
  mode,
}: {
  songIds: string[]
  room: string
  language: LanguageChoice
  mode: SetMode
}): string {
  const params = new URLSearchParams({
    ids: songIds.join(','),
    room,
    lang: language,
    mode,
  })
  return `/set?${params.toString()}`
}
