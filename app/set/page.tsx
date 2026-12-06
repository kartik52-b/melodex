import type { Metadata } from 'next'
import { EmptySet } from '@/components/set/empty-set'
import { SetView } from '@/components/set/set-view'
import { parseSetIds } from '@/lib/set/href'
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
      <SetView key={songs.map((song) => song.id).join(',')} songs={songs} room={room} language={language} mode={mode} />
    </main>
  )
}
