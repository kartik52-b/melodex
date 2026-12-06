import { matchesLanguage } from '@/lib/songs'
import type { Mood, Song } from '@/types/song'
import type { SetRequest } from '@/types/set'

export const SET_SIZE = 10

const MOOD_MISMATCH_PENALTY = 2.5
const PREVIOUS_PENALTY = 4
const SHUFFLE_NOISE = 1.5

type EnergyCurve = ReadonlyArray<readonly [progress: number, energy: number]>

const PARTY_CURVE: EnergyCurve = [
  [0, 5],
  [0.45, 8.5],
  [0.7, 9],
  [1, 8],
]

const CHILL_CURVE: EnergyCurve = [
  [0, 3],
  [0.5, 5],
  [1, 3],
]

const MOOD_KEYWORDS: ReadonlyArray<readonly [Mood, RegExp]> = [
  ['wedding', /wedding|sangeet|shaadi|baraat|mehndi|vidaai|reception/i],
  ['road-trip', /road|drive|highway|trip|safar/i],
  ['chill', /chill|relax|calm|sleep|slow|lounge|study|soft/i],
]

export function inferMood(room: string): Mood {
  return MOOD_KEYWORDS.find(([, pattern]) => pattern.test(room))?.[0] ?? 'party'
}

function energyTarget(curve: EnergyCurve, progress: number): number {
  for (let index = 1; index < curve.length; index++) {
    const [startProgress, startEnergy] = curve[index - 1]
    const [endProgress, endEnergy] = curve[index]
    if (progress <= endProgress) {
      const local = (progress - startProgress) / (endProgress - startProgress)
      return startEnergy + (endEnergy - startEnergy) * local
    }
  }
  return curve[curve.length - 1][1]
}

function scoreSong(song: Song, target: number, mood: Mood, previous: Set<string>, shuffle: boolean): number {
  let score = Math.abs(song.energy - target)
  if (song.mood !== mood) score += MOOD_MISMATCH_PENALTY
  if (previous.has(song.id)) score += PREVIOUS_PENALTY
  if (shuffle) score += Math.random() * SHUFFLE_NOISE
  return score
}

export function pickBasicSongIds({ room, language, previousIds, shuffle }: SetRequest, catalog: Song[]): string[] {
  const mood = inferMood(room)
  const curve = mood === 'chill' ? CHILL_CURVE : PARTY_CURVE
  const pool = catalog.filter((song) => matchesLanguage(song, language))
  const previous = new Set(previousIds)
  const setSize = Math.min(SET_SIZE, pool.length)
  const picked = new Set<string>()
  const ids: string[] = []

  for (let position = 0; position < setSize; position++) {
    const progress = setSize === 1 ? 0 : position / (setSize - 1)
    const target = energyTarget(curve, progress)

    let best: Song | null = null
    let bestScore = Number.POSITIVE_INFINITY
    for (const song of pool) {
      if (picked.has(song.id)) continue
      const score = scoreSong(song, target, mood, previous, shuffle)
      if (score < bestScore) {
        best = song
        bestScore = score
      }
    }

    if (!best) break
    picked.add(best.id)
    ids.push(best.id)
  }

  return ids
}
