import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LibrarySection } from '@/components/library/library-section'
import { listFavouriteSongIds, listRecentPlayIds } from '@/lib/library/library'
import { getSignedInUserId } from '@/lib/sets/saved-sets'
import { getSongsByIds, loadSongs } from '@/lib/songs'

const RECENT_PLAY_LIMIT = 20

export const metadata: Metadata = {
  title: 'Library · NAUX',
  description: 'Your favourite songs and recently played hooks.',
}

export default async function LibraryPage() {
  if (!(await getSignedInUserId())) redirect('/login?next=/library')

  const [catalog, favouriteIds, recentIds] = await Promise.all([
    loadSongs(),
    listFavouriteSongIds(),
    listRecentPlayIds(RECENT_PLAY_LIMIT),
  ])

  return (
    <main id="main" className="mx-auto flex max-w-4xl flex-col gap-12 px-5 pt-10 pb-44 md:pt-16">
      <header className="flex flex-col gap-4">
        <h1 className="font-display text-6xl leading-[0.9] tracking-wide uppercase md:text-8xl">Library</h1>
        <p className="max-w-xl text-lg text-muted">Songs you have favourited and hooks you played recently.</p>
      </header>
      <LibrarySection
        heading="Favourites"
        emptyText="Tap the heart on any song to save it here."
        songs={getSongsByIds(catalog, favouriteIds)}
      />
      <LibrarySection
        heading="Recently played"
        emptyText="Songs you play will show up here."
        songs={getSongsByIds(catalog, recentIds)}
      />
    </main>
  )
}
