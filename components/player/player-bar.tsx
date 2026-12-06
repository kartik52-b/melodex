'use client'

import { Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react'
import { playbackEngine } from '@/lib/player/playback-engine'
import { HOOK_SEGMENT_SECONDS } from '@/lib/player/timing'
import { isPlayingStatus, usePlayerStore } from '@/store/player-store'
import { Waveform } from './waveform'

const CONTROL_BUTTON =
  'grid size-10 shrink-0 place-items-center rounded-full text-foreground transition-colors hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-transparent'

export function PlayerBar() {
  const queue = usePlayerStore((state) => state.queue)
  const index = usePlayerStore((state) => state.index)
  const status = usePlayerStore((state) => state.status)
  const position = usePlayerStore((state) => state.position)
  const volume = usePlayerStore((state) => state.volume)
  const notice = usePlayerStore((state) => state.notice)

  const song = index >= 0 ? queue[index] : undefined
  const hasQueue = queue.length > 0
  const isPlaying = isPlayingStatus(status)
  const isBlocked = status === 'blocked'
  const progress = Math.min(100, (position / HOOK_SEGMENT_SECONDS) * 100)

  return (
    <section aria-label="Music player" className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-surface">
      {notice && (
        <p role="status" aria-live="polite" className="mx-auto max-w-6xl px-4 pt-2 text-xs text-accent">
          {notice}
        </p>
      )}

      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pt-2 pb-1 md:gap-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Waveform active={status === 'playing'} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{song ? song.title : 'Nothing playing'}</p>
            <p className="truncate text-xs text-muted">
              {song ? `${song.artist} · ${song.language}` : 'Build a set or pick a song to start.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => playbackEngine.prev()}
            disabled={!hasQueue}
            aria-label="Previous song"
            className={CONTROL_BUTTON}
          >
            <SkipBack className="size-5" aria-hidden="true" />
          </button>

          {isBlocked ? (
            <button
              type="button"
              onClick={() => playbackEngine.resume()}
              aria-label="Tap to start playback"
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-background transition-transform hover:scale-105"
            >
              Tap to start
            </button>
          ) : (
            <button
              type="button"
              onClick={() => playbackEngine.toggle()}
              disabled={!hasQueue}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="grid size-12 place-items-center rounded-full bg-accent text-background transition-transform hover:scale-105 disabled:opacity-40 disabled:hover:scale-100"
            >
              {isPlaying ? <Pause className="size-5" aria-hidden="true" /> : <Play className="size-5 translate-x-px" aria-hidden="true" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => playbackEngine.next()}
            disabled={!hasQueue}
            aria-label="Next song"
            className={CONTROL_BUTTON}
          >
            <SkipForward className="size-5" aria-hidden="true" />
          </button>
        </div>

        <label className="hidden w-36 items-center gap-2 text-muted md:flex">
          <Volume2 className="size-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">Volume</span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={volume}
            onChange={(event) => playbackEngine.setVolume(Number(event.target.value))}
            className="w-full accent-accent"
          />
        </label>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-2">
        <label className="flex items-center gap-3 text-xs text-muted">
          <span className="w-16 shrink-0 tabular-nums">{formatSeconds(position)}</span>
          <span className="sr-only">Position in hook</span>
          <input
            type="range"
            min={0}
            max={100}
            step={0.1}
            value={progress}
            disabled={!song}
            onChange={(event) => playbackEngine.seekFraction(Number(event.target.value) / 100)}
            className="w-full accent-accent disabled:opacity-40"
          />
          <span className="w-16 shrink-0 text-right tabular-nums">{formatSeconds(HOOK_SEGMENT_SECONDS)}</span>
        </label>
      </div>
    </section>
  )
}

function formatSeconds(totalSeconds: number): string {
  const seconds = Math.floor(totalSeconds)
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}
