import Link from 'next/link'
import { createShareLinkAction, deleteSetAction } from '@/app/saved/actions'
import type { SavedSet } from '@/lib/sets/saved-sets'
import type { LanguageChoice } from '@/types/song'

const LANGUAGE_LABELS: Record<LanguageChoice, string> = {
  both: 'Hindi and Punjabi',
  hindi: 'Hindi',
  punjabi: 'Punjabi',
}

const SAVED_DATE_FORMAT = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' })

function buildSetHref(savedSet: SavedSet): string {
  const params = new URLSearchParams({
    ids: savedSet.songIds.join(','),
    lang: savedSet.languageChoice,
  })
  if (savedSet.roomText) params.set('room', savedSet.roomText)
  return `/set?${params.toString()}`
}

export function SavedSetCard({ savedSet }: { savedSet: SavedSet }) {
  const songCount = savedSet.songIds.length

  return (
    <article className="flex flex-col gap-4 border-b border-white/10 pb-6 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-3xl tracking-wide uppercase">{savedSet.name}</h2>
        <p className="text-sm text-muted">
          {songCount} {songCount === 1 ? 'song' : 'songs'} · {LANGUAGE_LABELS[savedSet.languageChoice]} · Saved{' '}
          {SAVED_DATE_FORMAT.format(new Date(savedSet.createdAt))}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link
          href={buildSetHref(savedSet)}
          className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-background"
        >
          Open set
        </Link>
        {savedSet.shareSlug ? (
          <Link
            href={`/s/${savedSet.shareSlug}`}
            className="rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-cream"
          >
            Shared link
          </Link>
        ) : (
          <form action={createShareLinkAction}>
            <input type="hidden" name="setId" value={savedSet.id} />
            <button
              type="submit"
              className="rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-cream"
            >
              Create share link
            </button>
          </form>
        )}
        <form action={deleteSetAction}>
          <input type="hidden" name="setId" value={savedSet.id} />
          <button
            type="submit"
            className="rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-cream"
          >
            Delete
          </button>
        </form>
      </div>
    </article>
  )
}
