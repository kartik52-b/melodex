'use client'

import { Play } from 'lucide-react'
import { FavouriteButton } from '@/components/library/favourite-button'
import { Waveform } from '@/components/player/waveform'
import { recordListen } from '@/lib/library/record-listen'
import { playbackEngine } from '@/lib/player/playback-engine'
import { MOOD_LABELS } from '@/lib/moods'
import { isPlayingStatus, usePlayerStore } from '@/store/player-store'
import type { Song } from '@/types/song'

export function SongRow({ song, queue, index }: { song: Song; queue: Song[]; index: number }) {
  const isCurrent = usePlayerStore((state) => state.queue[state.index]?.id === song.id)
  const status = usePlayerStore((state) => state.status)
  const isPlaying = isCurrent && isPlayingStatus(status)

  function handlePlay() {
    if (isCurrent) {
      playbackEngine.toggle()
      return
    }
    recordListen(song.id)
    playbackEngine.playQueue(queue, index)
  }

  return (
    <div className="grid grid-cols-[2.5rem_1fr_auto_auto] items-center gap-4 py-3">
      <button
        type="button"
        onClick={handlePlay}
        aria-label={`${isPlaying ? 'Pause' : 'Play'} ${song.title} by ${song.artist}`}
        className="grid size-10 place-items-center rounded-full border border-white/15 text-foreground transition-colors hover:border-accent hover:text-accent"
      >
        {isPlaying ? <Waveform active /> : <Play className="size-4 translate-x-px" aria-hidden="true" />}
      </button>

      <div className="min-w-0">
        <p className={`truncate font-semibold ${isCurrent ? 'text-accent' : 'text-foreground'}`}>{song.title}</p>
        <p className="truncate text-sm text-muted">{song.artist}</p>
      </div>

      <dl className="hidden grid-cols-3 gap-x-6 text-sm sm:grid">
        <div>
          <dt className="sr-only">Language</dt>
          <dd className="text-cream">{song.language}</dd>
        </div>
        <div>
          <dt className="sr-only">Mood</dt>
          <dd className="text-muted">{MOOD_LABELS[song.mood]}</dd>
        </div>
        <div>
          <dt className="sr-only">Energy</dt>
          <dd className="text-muted tabular-nums">Energy {song.energy}/10</dd>
        </div>
      </dl>

      <FavouriteButton songId={song.id} songTitle={song.title} />
    </div>
  )
}
