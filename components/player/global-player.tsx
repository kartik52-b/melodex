'use client'

import { useEffect, useRef } from 'react'
import { playbackEngine } from '@/lib/player/playback-engine'
import { useKeyboardControls } from '@/lib/player/use-keyboard-controls'
import { PlayerBar } from './player-bar'

const EMBED_SIZE_PX = 200

export function GlobalPlayer() {
  const firstStageRef = useRef<HTMLDivElement>(null)
  const secondStageRef = useRef<HTMLDivElement>(null)
  useKeyboardControls()

  useEffect(() => {
    const first = firstStageRef.current
    const second = secondStageRef.current
    if (!first || !second) return

    playbackEngine.attach([first, second])
    return () => playbackEngine.detach()
  }, [])

  return (
    <>
      {/* The official YouTube embeds play audio; the UI shows the waveform instead of the video frame. */}
      <div aria-hidden="true" className="pointer-events-none fixed right-0 bottom-0 size-px overflow-hidden opacity-0">
        <div ref={firstStageRef} style={{ width: EMBED_SIZE_PX, height: EMBED_SIZE_PX }} />
        <div ref={secondStageRef} style={{ width: EMBED_SIZE_PX, height: EMBED_SIZE_PX }} />
      </div>
      <PlayerBar />
    </>
  )
}
