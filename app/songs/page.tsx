import type { Metadata } from 'next'
import { SongList } from '@/components/song-list'
import { loadSongs } from '@/lib/songs'

export const metadata: Metadata = {
  title: 'Song lists · NAUX',
  description: 'Hindi and Punjabi party, wedding, road trip, and chill songs, grouped by mood.',
}

export default async function SongsPage() {
  const songs = await loadSongs()

  return (
    <main id="main" className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pt-10 pb-44 md:pt-16">
      <header className="flex flex-col gap-4">
        <h1 className="font-display text-6xl tracking-wide uppercase md:text-8xl">Song lists</h1>
        <p className="max-w-xl text-base leading-relaxed text-muted md:text-lg">
          Every song NAUX can drop into a set, grouped by mood. Press play on any song to hear its hook.
        </p>
      </header>
      <SongList songs={songs} />
    </main>
  )
}
