'use client'

import Link from 'next/link'
import { Heart } from 'lucide-react'
import { useState } from 'react'
import { useFavourites } from '@/lib/library/use-favourites'

const ICON_BUTTON_CLASS =
  'grid size-10 place-items-center rounded-full border border-white/15 text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50'

export function FavouriteButton({ songId, songTitle }: { songId: string; songTitle: string }) {
  const { songIds, isSignedIn, setFavourite } = useFavourites()
  const [isPending, setIsPending] = useState(false)
  const [hasError, setHasError] = useState(false)
  const isFavourite = songIds.includes(songId)

  if (isSignedIn === false) {
    return (
      <Link href="/login?next=/library" aria-label={`Log in to favourite ${songTitle}`} className={ICON_BUTTON_CLASS}>
        <Heart className="size-4" aria-hidden="true" />
      </Link>
    )
  }

  async function handleToggle() {
    setIsPending(true)
    setHasError(false)
    try {
      await setFavourite(songId, !isFavourite)
    } catch {
      setHasError(true)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleToggle}
        disabled={isSignedIn === null || isPending}
        aria-pressed={isFavourite}
        aria-label={`${isFavourite ? 'Remove' : 'Add'} ${songTitle} ${isFavourite ? 'from' : 'to'} favourites`}
        className={`${ICON_BUTTON_CLASS} ${isFavourite ? 'border-accent text-accent' : ''}`}
      >
        <Heart className="size-4" fill={isFavourite ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
      {hasError && (
        <span role="alert" className="sr-only">
          Could not update favourites.
        </span>
      )}
    </>
  )
}
