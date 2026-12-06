import type { LanguageChoice } from '@/types/song'
import type { SetRequest } from '@/types/set'

const LANGUAGE_CHOICES: LanguageChoice[] = ['both', 'hindi', 'punjabi']
const ROOM_MIN_LENGTH = 3
const ROOM_MAX_LENGTH = 200
const PREVIOUS_IDS_MAX = 24

type ParseResult = { ok: true; value: SetRequest } | { ok: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseSetRequest(body: unknown): ParseResult {
  if (!isRecord(body)) {
    return { ok: false, error: 'Send a JSON object with a room description.' }
  }

  const room = typeof body.room === 'string' ? body.room.trim() : ''
  if (room.length < ROOM_MIN_LENGTH || room.length > ROOM_MAX_LENGTH) {
    return { ok: false, error: `Describe the room in ${ROOM_MIN_LENGTH} to ${ROOM_MAX_LENGTH} characters.` }
  }

  const language = LANGUAGE_CHOICES.find((choice) => choice === body.language)
  if (!language) {
    return { ok: false, error: 'Choose Both, Hindi, or Punjabi.' }
  }

  const previousIds = Array.isArray(body.previousIds)
    ? body.previousIds.filter((id): id is string => typeof id === 'string').slice(0, PREVIOUS_IDS_MAX)
    : []

  return {
    ok: true,
    value: { room, language, previousIds, shuffle: body.shuffle === true },
  }
}
