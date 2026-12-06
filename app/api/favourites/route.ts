import { NextResponse } from 'next/server'
import { listFavouriteSongIds, setFavourite } from '@/lib/library/library'
import { getSignedInUserId } from '@/lib/sets/saved-sets'
import { getSongsByIds, loadSongs } from '@/lib/songs'

export async function GET() {
  if (!(await getSignedInUserId())) {
    return NextResponse.json({ error: 'Log in to see favourites.' }, { status: 401 })
  }

  return NextResponse.json({ songIds: await listFavouriteSongIds() })
}

export async function POST(request: Request) {
  if (!(await getSignedInUserId())) {
    return NextResponse.json({ error: 'Log in to save favourites.' }, { status: 401 })
  }

  const body = (await request.json().catch(() => null)) as { songId?: unknown; favourite?: unknown } | null
  if (!body || typeof body.songId !== 'string' || typeof body.favourite !== 'boolean') {
    return NextResponse.json({ error: 'Invalid favourite request.' }, { status: 400 })
  }

  const catalog = await loadSongs()
  if (getSongsByIds(catalog, [body.songId]).length !== 1) {
    return NextResponse.json({ error: 'Unknown song.' }, { status: 404 })
  }

  await setFavourite(body.songId, body.favourite)
  return NextResponse.json({ songIds: await listFavouriteSongIds() })
}
