'use client'

import { Waveform } from '@/components/player/waveform'
import type { Song } from '@/types/song'

export function SetTrackList({
  songs,
  activeIndex,
  isPlaying,
  onPlayIndex,
}: {
  songs: Song[]
  activeIndex: number
  isPlaying: boolean
  onPlayIndex: (index: number) => void
}) {
  return (
    <ol className="divide-y divide-white/10 border-y border-white/10">
      {songs.map((song, index) => {
        const isActive = index === activeIndex
        const label = isActive ? 'Now playing' : index === activeIndex + 1 ? 'Up next' : null

        return (
          <li key={song.id}>
            <button
              type="button"
              onClick={() => onPlayIndex(index)}
              aria-current={isActive ? 'true' : undefined}
              aria-label={`Play ${song.title} by ${song.artist}`}
              className="grid w-full grid-cols-[2rem_1fr_auto] items-center gap-4 py-4 text-left transition-colors hover:bg-white/[0.03]"
            >
              <span className="flex items-center justify-center font-display text-2xl text-muted tabular-nums">
                {isActive && isPlaying ? <Waveform active /> : String(index + 1).padStart(2, '0')}
              </span>
              <span className="min-w-0">
                <span className={`block truncate font-semibold ${isActive ? 'text-accent' : 'text-foreground'}`}>
                  {song.title}
                </span>
                <span className="block truncate text-sm text-muted">{song.artist}</span>
              </span>
              <span className="flex flex-col items-end gap-1 text-xs">
                {label && <span className={isActive ? 'font-semibold text-accent' : 'text-cream'}>{label}</span>}
                <span className="text-muted">
                  {song.language} · {song.energy}/10
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
