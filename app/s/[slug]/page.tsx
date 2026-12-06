import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LibrarySection } from '@/components/library/library-section'
import { getSharedSet } from '@/lib/sets/saved-sets'

const SHARE_SLUG_PATTERN = /^[a-z0-9]{12,32}$/

type SharedSetPageProps = {
  params: Promise<{ slug: string }>
}

export const metadata: Metadata = {
  title: 'Shared set · NAUX',
  description: 'A hook-by-hook party set shared from NAUX.',
}

export default async function SharedSetPage({ params }: SharedSetPageProps) {
  const { slug } = await params
  if (!SHARE_SLUG_PATTERN.test(slug)) notFound()

  const sharedSet = await getSharedSet(slug)
  if (!sharedSet) notFound()

  return (
    <main id="main" className="mx-auto flex max-w-4xl flex-col gap-12 px-5 pt-10 pb-44 md:pt-16">
      <header className="flex flex-col gap-4">
        {sharedSet.roomText && <p className="text-sm font-semibold tracking-widest text-muted uppercase">{sharedSet.roomText}</p>}
        <h1 className="font-display text-6xl leading-[0.9] tracking-wide uppercase md:text-8xl">{sharedSet.name}</h1>
      </header>
      <LibrarySection
        heading="Songs in order"
        emptyText="This set has no songs."
        songs={sharedSet.songs}
      />
    </main>
  )
}
