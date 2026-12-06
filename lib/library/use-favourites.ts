'use client'

import useSWR from 'swr'

type FavouritesResponse = { songIds: string[] }

const FAVOURITES_KEY = '/api/favourites'

async function fetchFavourites(url: string): Promise<FavouritesResponse | null> {
  const response = await fetch(url)
  if (response.status === 401) return null
  if (!response.ok) throw new Error('Could not load favourites.')
  return response.json()
}

export function useFavourites() {
  const { data, isLoading, mutate } = useSWR<FavouritesResponse | null>(FAVOURITES_KEY, fetchFavourites)

  async function setFavourite(songId: string, favourite: boolean) {
    const response = await fetch(FAVOURITES_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ songId, favourite }),
    })
    if (!response.ok) throw new Error('Could not update favourites.')
    const next: FavouritesResponse = await response.json()
    await mutate(next, { revalidate: false })
  }

  return {
    songIds: data?.songIds ?? [],
    isSignedIn: isLoading || data === undefined ? null : data !== null,
    setFavourite,
  }
}
