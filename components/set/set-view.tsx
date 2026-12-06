'use client'

import { Check, RefreshCw, Share2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Waveform } from '@/components/player/waveform'
import { playbackEngine } from '@/lib/player/playback-engine'
import { buildSetHref } from '@/lib/set/href'
import { requestSet } from '@/lib/set/request-set'
import { isPlayingStatus, usePlayerStore } from '@/store/player-store'
import type { SetMode } from '@/types/set'
import type { LanguageChoice, Song } from '@/types/song'
import { SetTrackList } from './set-track-list'

const OUTLINE_BUTTON =
  'inline-flex h-12 items-center gap-2 rounded-full border border-white/15 px-5 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50'

export function SetView({
  songs,
  room,
  language,
  mode,
}: {
  songs: Song[]
  room: string
  language: LanguageChoice
  mode: SetMode
}) {
  const router = useRouter()
  const queue = usePlayerStore((state) => state.queue)
  const index = usePlayerStore((state) => state.index)
  const status = usePlayerStore((state) => state.status)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  const isThisSetQueued = queue.length === songs.length && queue.every((song, position) => song.id === songs[position].id)
  const activeIndex = isThisSetQueued ? index : -1
  const nowPlaying = activeIndex >= 0 ? songs[activeIndex] : null
  const upNext = activeIndex >= 0 ? (songs[activeIndex + 1] ?? null) : null
  const isPlaying = isThisSetQueued && isPlayingStatus(status)

  function handlePlaySet() {
    if (isThisSetQueued) {
      playbackEngine.toggle()
      return
    }
    playbackEngine.playQueue(songs, 0)
  }

  async function handleRegenerate() {
    setError(null)
    setIsRegenerating(true)
    try {
      const set = await requestSet({
        room,
        language,
        previousIds: songs.map((song) => song.id),
        shuffle: true,
      })
      router.push(buildSetHref({ songIds: set.songIds, room, language, mode: set.mode }))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'NAUX could not build a new set. Try again.')
      setIsRegenerating(false)
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  return (
    <div className="flex flex-col gap-12">
      <section aria-labelledby="now-playing-heading" className="flex flex-col gap-6">
        <h2 id="now-playing-heading" className="sr-only">
          Now playing
        </h2>
        {nowPlaying ? (
          <div className="flex flex-col gap-3">
            <p className="flex items-center gap-3 text-sm font-semibold text-cream">
              <Waveform active={status === 'playing'} />
              Now playing
            </p>
            <p className="font-display text-4xl leading-none tracking-wide uppercase md:text-6xl">{nowPlaying.title}</p>
            <p className="text-muted">
              {nowPlaying.artist}
              {upNext && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-cream">Up next: {upNext.title}</span>
                </>
              )}
            </p>
          </div>
        ) : (
          <p className="max-w-xl text-lg text-muted">Your set is ready. Press play to start from the first hook.</p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handlePlaySet}
            disabled={isRegenerating}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 font-display text-xl tracking-wide text-background uppercase transition-transform hover:scale-[1.02]"
          >
            {isPlaying ? 'Pause set' : 'Play set'}
          </button>
          <button type="button" onClick={handleRegenerate} disabled={isRegenerating} className={OUTLINE_BUTTON}>
            <RefreshCw className="size-4" aria-hidden="true" />
            {isRegenerating ? 'Regenerating…' : 'Regenerate'}
          </button>
          <button type="button" onClick={handleCopyLink} className={OUTLINE_BUTTON}>
            {copyState === 'copied' ? <Check className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
            {copyState === 'copied' ? 'Link copied' : copyState === 'failed' ? 'Copy failed' : 'Copy share link'}
          </button>
        </div>

        {error && (
          <p role="alert" className="text-sm text-accent">
            {error}
          </p>
        )}
      </section>

      <section aria-labelledby="queue-heading" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="queue-heading" className="font-display text-3xl tracking-wide uppercase">
            The set
          </h2>
          <p className="text-sm text-muted">{songs.length} songs, in order</p>
        </div>
        <SetTrackList
          songs={songs}
          activeIndex={activeIndex}
          isPlaying={isPlaying}
          onPlayIndex={(position) => playbackEngine.playQueue(songs, position)}
        />
      </section>
    </div>
  )
}
