import type { Mood } from '@/types/song'

export const MOOD_ORDER: Mood[] = ['party', 'wedding', 'road-trip', 'chill']

export const MOOD_LABELS: Record<Mood, string> = {
  party: 'Party',
  wedding: 'Wedding',
  'road-trip': 'Road trip',
  chill: 'Chill',
}

export const LANGUAGE_LABELS = {
  both: 'Both',
  hindi: 'Hindi',
  punjabi: 'Punjabi',
} as const
