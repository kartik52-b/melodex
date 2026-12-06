import { NextResponse } from 'next/server'
import { recordPlay } from '@/lib/library/library'
import { getSignedInUserId } from '@/lib/sets/saved-sets'
import { getSongsByIds, loadSongs } from '@/lib/songs'

export async function POST(request: Request) {
  if (!(await getSignedInUserId())) {
    return NextResponse.json({ error: 'Log in to track listening.' }, { status: 401 })
  }

  const body = (await request.json().catch(() => null)) as { songId?: unknown } | null
  if (!body || typeof body.songId !== 'string') {
    return NextResponse.json({ error: 'Invalid listen.' }, { status: 400 })
  }

  const catalog = await loadSongs()
  if (getSongsByIds(catalog, [body.songId]).length !== 1) {
    return NextResponse.json({ error: 'Unknown song.' }, { status: 404 })
  }

  await recordPlay(body.songId)
  return new NextResponse(null, { status: 204 })
}
