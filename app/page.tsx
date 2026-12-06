import Link from 'next/link'
import { RoomForm } from '@/components/room-form'

export default function HomePage() {
  return (
    <main id="main" className="mx-auto flex max-w-6xl flex-col gap-14 px-5 pt-10 pb-44 md:pt-20">
      <section className="flex flex-col gap-6">
        <h1 className="font-display text-[clamp(6rem,24vw,15rem)] leading-[0.85] tracking-tight text-accent uppercase">
          NAUX
        </h1>
        <p className="font-display text-3xl tracking-wide text-cream uppercase md:text-5xl">The aux, handled.</p>
        <p className="max-w-xl text-base leading-relaxed text-muted md:text-lg">
          Tell NAUX the room and it plays the set: Hindi and Punjabi party songs that drop straight into the hook.
        </p>
      </section>

      <section aria-labelledby="build-heading" className="max-w-2xl">
        <h2 id="build-heading" className="sr-only">
          Build your set
        </h2>
        <RoomForm />
      </section>

      <Link
        href="/songs"
        className="w-fit text-sm font-semibold text-cream underline-offset-4 transition-colors hover:text-accent hover:underline"
      >
        Browse song lists
      </Link>
    </main>
  )
}
