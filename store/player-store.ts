import { create } from 'zustand'
import type { Song } from '@/types/song'

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'blocked' | 'ended'

export interface PlayerState {
  queue: Song[]
  index: number
  status: PlayerStatus
  volume: number
  position: number
  notice: string | null
}

export const usePlayerStore = create<PlayerState>()(() => ({
  queue: [],
  index: -1,
  status: 'idle',
  volume: 80,
  position: 0,
  notice: null,
}))

export function isPlayingStatus(status: PlayerStatus): boolean {
  return status === 'playing' || status === 'loading'
}
