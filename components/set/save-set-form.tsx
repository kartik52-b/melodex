'use client'

import Link from 'next/link'
import { useActionState, useId } from 'react'
import { saveSetAction, type SaveSetState } from '@/app/saved/actions'
import type { LanguageChoice } from '@/types/song'

type SaveSetFormProps = {
  songIds: string[]
  room: string
  language: LanguageChoice
}

const INITIAL_STATE: SaveSetState = { status: 'idle' }

export function SaveSetForm({ songIds, room, language }: SaveSetFormProps) {
  const [state, formAction, isPending] = useActionState(saveSetAction, INITIAL_STATE)
  const nameFieldId = useId()
  const headingId = useId()
  const statusId = useId()

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 border-t border-white/10 pt-8">
      <h2 id={headingId} className="font-display text-3xl tracking-wide uppercase">
        Save this set
      </h2>
      <form action={formAction} aria-describedby={statusId} className="flex flex-col gap-4 sm:flex-row sm:items-end">
        {songIds.map((songId) => (
          <input key={songId} type="hidden" name="songId" value={songId} />
        ))}
        <input type="hidden" name="room" value={room} />
        <input type="hidden" name="language" value={language} />
        <div className="flex flex-1 flex-col gap-2">
          <label htmlFor={nameFieldId} className="text-sm font-medium text-foreground">
            Set name
          </label>
          <input
            id={nameFieldId}
            name="name"
            required
            maxLength={80}
            defaultValue={`${room} set`}
            className="rounded-md border border-white/15 bg-surface px-4 py-3 text-foreground focus-visible:outline-2 focus-visible:outline-accent"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-full bg-accent px-6 py-3 font-display text-lg tracking-wide text-background uppercase disabled:opacity-60"
        >
          {isPending ? 'Saving…' : 'Save set'}
        </button>
      </form>
      <p id={statusId} role="status" aria-live="polite" className="min-h-6 text-sm text-muted">
        {state.status === 'error' && <span className="text-accent">{state.message}</span>}
        {state.status === 'saved' && (
          <>
            Saved &ldquo;{state.name}&rdquo;.{' '}
            <Link href="/saved" className="text-cream underline underline-offset-4">
              See your saved sets
            </Link>
          </>
        )}
      </p>
    </section>
  )
}
