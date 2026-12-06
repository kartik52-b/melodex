import 'server-only'
import { matchesLanguage } from '@/lib/songs'
import type { Song } from '@/types/song'
import type { SetRequest } from '@/types/set'

const ANTHROPIC_MESSAGES_URL = 'https://api.anthropic.com/v1/messages'
const ANTHROPIC_VERSION = '2023-06-01'
const DEFAULT_MODEL = 'claude-sonnet-5-5'
const REQUEST_TIMEOUT_MS = 15_000
const MIN_SET_SIZE = 8
const MAX_SET_SIZE = 12

const SYSTEM_PROMPT = [
  'You are NAUX, a DJ who builds party sets of Hindi and Punjabi songs.',
  'Choose songs only from the catalog you are given and only by their id.',
  'Reply with a single JSON object and nothing else.',
].join(' ')

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function describeCatalog(pool: Song[]): string {
  return pool
    .map((song) => `${song.id} | ${song.title} | ${song.artist} | ${song.language} | ${song.mood} | energy ${song.energy}`)
    .join('\n')
}

function buildPrompt(request: SetRequest, pool: Song[]): string {
  const previousNote =
    request.previousIds.length > 0
      ? `Prefer songs outside this previous set: ${request.previousIds.join(', ')}.`
      : ''

  return [
    `Room: ${request.room}`,
    `Language choice: ${request.language}`,
    'Pick between 8 and 12 distinct songs and order them as one set.',
    'Energy starts medium, peaks around the middle, and stays high toward the end.',
    'Do not end on a low-energy song unless the room is chill.',
    previousNote,
    'Return only JSON in this shape: {"songIds": ["id", "id"]}',
    '',
    'Catalog (id | title | artist | language | mood | energy):',
    describeCatalog(pool),
  ]
    .filter(Boolean)
    .join('\n')
}

function extractText(payload: unknown): string {
  if (!isRecord(payload) || !Array.isArray(payload.content)) return ''
  return payload.content
    .flatMap((block) =>
      isRecord(block) && block.type === 'text' && typeof block.text === 'string' ? [block.text] : [],
    )
    .join('')
}

function parseSongIds(text: string): string[] {
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) return []

  let parsed: unknown
  try {
    parsed = JSON.parse(match[0])
  } catch {
    return []
  }

  if (!isRecord(parsed) || !Array.isArray(parsed.songIds)) return []
  return parsed.songIds.filter((id): id is string => typeof id === 'string')
}

function keepValidIds(ids: string[], pool: Song[]): string[] {
  const allowed = new Set(pool.map((song) => song.id))
  const unique = [...new Set(ids)]
  return unique.filter((id) => allowed.has(id)).slice(0, MAX_SET_SIZE)
}

export async function pickSongIdsWithClaude(request: SetRequest, apiKey: string, catalog: Song[]): Promise<string[]> {
  const pool = catalog.filter((song) => matchesLanguage(song, request.language))

  const response = await fetch(ANTHROPIC_MESSAGES_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
      max_tokens: 600,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildPrompt(request, pool) }],
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })

  if (!response.ok) {
    throw new Error(`Claude API responded with status ${response.status}`)
  }

  const payload: unknown = await response.json()
  const validIds = keepValidIds(parseSongIds(extractText(payload)), pool)

  if (validIds.length < MIN_SET_SIZE) {
    throw new Error(`Claude returned ${validIds.length} usable songs`)
  }

  return validIds
}
