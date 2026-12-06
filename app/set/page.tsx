import type { Metadata } from 'next'
import Link from 'next/link'
import { EmptySet } from '@/components/set/empty-set'
import { SaveSetForm } from '@/components/set/save-set-form'
import { SetView } from '@/components/set/set-view'
import { parseSetIds } from '@/lib/set/href'
import { getSignedInUserId } from '@/lib/sets/saved-sets'
import { getSongsByIds, loadSongs } from '@/lib/songs'
import type { SetMode } from '@/types/set'
import type { LanguageChoice } from '@/types/song'

export const metadata: Metadata = {
  title: 'Your set · NAUX',
  description: 'A Hindi and Punjabi party set, in order, built by NAUX.',
}

type SetPageProps = {
  searchParams: Promise<{ ids?: string; room?: string; lang?: string; mode?: string }>
}

function parseLanguage(value: string | undefined): LanguageChoice {
  return value === 'hindi' || value === 'punjabi' ? value : 'both'
}

function parseMode(value: string | undefined): SetMode {
  return value === 'basic' ? 'basic' : 'ai'
}

export default async function SetPage({ searchParams }: SetPageProps) {
  const params = await searchParams
  const catalog = await loadSongs()
  const songs = getSongsByIds(catalog, parseSetIds(params.ids))

  if (songs.length === 0) {
    return (
      <main id="main" className="mx-auto flex max-w-6xl px-5 pt-10 pb-44 md:pt-16">
        <EmptySet />
      </main>
    )
  }

  const room = params.room?.trim().slice(0, 200) || 'Your room'
  const language = parseLanguage(params.lang)
  const mode = parseMode(params.mode)
  const songIds = songs.map((song) => song.id)
  const isSignedIn = (await getSignedInUserId()) !== null
  const returnPath = `/set?${new URLSearchParams({ ids: songIds.join(','), room, lang: language }).toString()}`

  return (
    <main id="main" className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pt-10 pb-44 md:pt-16">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-semibold tracking-wide text-muted uppercase">For {room}</p>
          <span className="rounded-full border border-white/15 px-3 py-1 text-xs text-cream">
            {mode === 'basic' ? 'Basic mode' : 'AI picked'}
          </span>
        </div>
        <h1 className="font-display text-6xl leading-[0.9] tracking-wide uppercase md:text-8xl">Your set</h1>
      </header>
      <SetView key={songIds.join(',')} songs={songs} room={room} language={language} mode={mode} />
      {isSignedIn ? (
        <SaveSetForm songIds={songIds} room={room} language={language} />
      ) : (
        <Link
          href={`/login?next=${encodeURIComponent(returnPath)}`}
          className="w-fit rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-cream"
        >
          Log in to save this set
        </Link>
      )}
    </main>
  )
}
