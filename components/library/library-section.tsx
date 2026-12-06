import type { Song } from '@/types/song'

type LibrarySectionProps = {
  heading: string
  emptyText: string
  songs: Song[]
}

export function LibrarySection({ heading, emptyText, songs }: LibrarySectionProps) {
  return (
    <section aria-labelledby={`${heading.replace(/\s+/g, '-').toLowerCase()}-heading`} className="flex flex-col gap-4">
      <h2
        id={`${heading.replace(/\s+/g, '-').toLowerCase()}-heading`}
        className="font-display text-4xl tracking-wide uppercase"
      >
        {heading}
      </h2>
      {songs.length === 0 ? (
        <p className="text-muted">{emptyText}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-white/10 border-y border-white/10">
          {songs.map((song) => (
            <li key={song.id} className="flex flex-col py-3">
              <span className="font-semibold text-foreground">{song.title}</span>
              <span className="text-sm text-muted">{song.artist}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
