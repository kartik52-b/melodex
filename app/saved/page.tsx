import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { SavedSetCard } from '@/components/saved/saved-set-card'
import { getSignedInUserId, listSavedSets } from '@/lib/sets/saved-sets'

export const metadata: Metadata = {
  title: 'Saved sets · NAUX',
  description: 'Your saved Hindi and Punjabi party sets, ready to reopen.',
}

export default async function SavedPage() {
  if (!(await getSignedInUserId())) redirect('/login?next=/saved')

  const savedSets = await listSavedSets()

  return (
    <main id="main" className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pt-10 pb-44 md:pt-16">
      <header className="flex flex-col gap-4">
        <h1 className="font-display text-6xl leading-[0.9] tracking-wide uppercase md:text-8xl">Saved sets</h1>
        <p className="max-w-xl text-lg text-muted">Sets you saved from the builder, in the order you played them.</p>
      </header>

      {savedSets.length === 0 ? (
        <div className="flex flex-col gap-4">
          <p className="text-lg text-muted">You have no saved sets yet.</p>
          <Link href="/" className="w-fit rounded-full bg-accent px-6 py-3 font-semibold text-background">
            Build a set
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-6">
          {savedSets.map((savedSet) => (
            <li key={savedSet.id}>
              <SavedSetCard savedSet={savedSet} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
