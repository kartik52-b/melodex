'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { buildSetHref } from '@/lib/set/href'
import { requestSet } from '@/lib/set/request-set'
import type { LanguageChoice } from '@/types/song'
import { LanguageToggle } from './language-toggle'

const ROOM_PICKS: { label: string; room: string }[] = [
  { label: 'College party', room: 'College party, 20 people, high energy' },
  { label: 'Wedding sangeet', room: 'Wedding sangeet, family crowd, mix of dhol and slow songs' },
  { label: 'Road trip', room: 'Road trip, four friends, windows down' },
  { label: 'House party', room: 'House party, 12 people, keep it fun' },
  { label: 'Chill evening', room: 'Chill evening, small dinner, relaxed' },
]

const ROOM_MIN_LENGTH = 3
const ROOM_MAX_LENGTH = 200

export function RoomForm() {
  const router = useRouter()
  const [room, setRoom] = useState('')
  const [language, setLanguage] = useState<LanguageChoice>('both')
  const [error, setError] = useState<string | null>(null)
  const [isBuilding, setIsBuilding] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isBuilding) return

    const trimmedRoom = room.trim()
    if (trimmedRoom.length < ROOM_MIN_LENGTH) {
      setError(`Describe the room in at least ${ROOM_MIN_LENGTH} characters.`)
      return
    }

    setError(null)
    setIsBuilding(true)
    try {
      const set = await requestSet({ room: trimmedRoom, language, previousIds: [], shuffle: false })
      router.push(buildSetHref({ songIds: set.songIds, room: trimmedRoom, language, mode: set.mode }))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'NAUX could not build the set. Try again.')
      setIsBuilding(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8" aria-busy={isBuilding}>
      <div className="flex flex-col gap-3">
        <label htmlFor="room" className="text-sm font-semibold text-cream">
          Describe the room
        </label>
        <input
          id="room"
          name="room"
          type="text"
          value={room}
          onChange={(event) => setRoom(event.target.value)}
          maxLength={ROOM_MAX_LENGTH}
          autoComplete="off"
          placeholder="College house party, 20 people, high energy"
          disabled={isBuilding}
          className="h-14 w-full rounded-xl border border-white/15 bg-surface px-4 text-base text-foreground placeholder:text-muted/70 transition-colors focus:border-accent focus:outline-none disabled:opacity-60"
        />
      </div>

      <div role="group" aria-label="Quick picks" className="flex flex-wrap gap-2">
        {ROOM_PICKS.map((pick) => (
          <button
            key={pick.label}
            type="button"
            onClick={() => setRoom(pick.room)}
            disabled={isBuilding}
            className="rounded-full border border-white/15 px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-foreground disabled:opacity-50"
          >
            {pick.label}
          </button>
        ))}
      </div>

      <LanguageToggle value={language} onChange={setLanguage} disabled={isBuilding} />

      <button
        type="submit"
        disabled={isBuilding}
        className="inline-flex h-14 items-center justify-center rounded-full bg-accent px-8 font-display text-2xl tracking-wide text-background uppercase transition-transform hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100"
      >
        {isBuilding ? 'Building your set…' : 'Play my set'}
      </button>

      {error && (
        <p role="alert" className="text-sm text-accent">
          {error}
        </p>
      )}
    </form>
  )
}
