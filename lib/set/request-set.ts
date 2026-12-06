import type { SetMode, SetRequest, SetResponse } from '@/types/set'

const GENERIC_ERROR = 'NAUX could not build the set. Try again.'

function isSetResponse(value: unknown): value is SetResponse {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as { songIds?: unknown; mode?: unknown }
  const modes: SetMode[] = ['ai', 'basic']
  return (
    Array.isArray(candidate.songIds) &&
    candidate.songIds.every((id) => typeof id === 'string') &&
    modes.includes(candidate.mode as SetMode)
  )
}

export async function requestSet(body: SetRequest): Promise<SetResponse> {
  const response = await fetch('/api/set', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const payload: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : GENERIC_ERROR
    throw new Error(message)
  }

  if (!isSetResponse(payload)) {
    throw new Error(GENERIC_ERROR)
  }

  return payload
}
