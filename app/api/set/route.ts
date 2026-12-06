import { generateSet } from '@/lib/set/generate-set'
import { parseSetRequest } from '@/lib/set/parse-request'
import { loadSongs } from '@/lib/songs'

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null)
  const parsed = parseSetRequest(body)

  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 })
  }

  return Response.json(await generateSet(parsed.value, await loadSongs()))
}
