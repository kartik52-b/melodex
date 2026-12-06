import Link from 'next/link'

export function EmptySet() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="font-display text-5xl tracking-wide uppercase md:text-6xl">No set yet</h1>
      <p className="text-lg text-muted">Describe a room on the home page and NAUX will build the set for you.</p>
      <Link
        href="/"
        className="inline-flex h-12 w-fit items-center rounded-full bg-accent px-6 font-display text-xl tracking-wide text-background uppercase transition-transform hover:scale-[1.02]"
      >
        Build a set
      </Link>
    </div>
  )
}
