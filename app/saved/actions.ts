'use server'

import { revalidatePath } from 'next/cache'
import { getSongsByIds, loadSongs } from '@/lib/songs'
import { createSavedSet, deleteSavedSet, ensureShareSlug, getSignedInUserId } from '@/lib/sets/saved-sets'
import type { LanguageChoice } from '@/types/song'

export type SaveSetState =
  | { status: 'idle' }
  | { status: 'saved'; name: string }
  | { status: 'error'; message: string }

const MAX_NAME_LENGTH = 80
const MAX_ROOM_LENGTH = 300
const MAX_SONGS = 30
const LANGUAGE_CHOICES: readonly LanguageChoice[] = ['both', 'hindi', 'punjabi']
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function readText(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : ''
}

export async function saveSetAction(_previous: SaveSetState, formData: FormData): Promise<SaveSetState> {
  if (!(await getSignedInUserId())) return { status: 'error', message: 'Log in to save sets.' }

  const name = readText(formData, 'name')
  if (!name || name.length > MAX_NAME_LENGTH) {
    return { status: 'error', message: `Name your set up to ${MAX_NAME_LENGTH} characters.` }
  }

  const roomText = readText(formData, 'room').slice(0, MAX_ROOM_LENGTH)
  const languageValue = readText(formData, 'language') as LanguageChoice
  const languageChoice = LANGUAGE_CHOICES.includes(languageValue) ? languageValue : 'both'

  const requestedIds = formData.getAll('songId').filter((value): value is string => typeof value === 'string')
  const catalog = await loadSongs()
  const songIds = getSongsByIds(catalog, requestedIds).map((song) => song.id)

  if (songIds.length === 0 || songIds.length !== requestedIds.length || songIds.length > MAX_SONGS) {
    return { status: 'error', message: `Pick between 1 and ${MAX_SONGS} songs from the catalog.` }
  }

  try {
    await createSavedSet({ name, roomText, languageChoice, songIds })
  } catch (error) {
    console.error('[sets] save failed', error)
    return { status: 'error', message: "Couldn't save this set. Try again." }
  }

  revalidatePath('/saved')
  return { status: 'saved', name }
}

export async function deleteSetAction(formData: FormData): Promise<void> {
  const setId = readText(formData, 'setId')
  if (!UUID_PATTERN.test(setId)) return

  try {
    await deleteSavedSet(setId)
  } catch (error) {
    console.error('[sets] delete failed', error)
    return
  }

  revalidatePath('/saved')
}

export async function createShareLinkAction(formData: FormData): Promise<void> {
  const setId = readText(formData, 'setId')
  if (!UUID_PATTERN.test(setId)) return

  try {
    await ensureShareSlug(setId)
  } catch (error) {
    console.error('[sets] share link failed', error)
    return
  }

  revalidatePath('/saved')
}
