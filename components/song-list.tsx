import { MOOD_LABELS, MOOD_ORDER } from '@/lib/moods'
import type { Song } from '@/types/song'
import { SongRow } from './song-row'

type SongListProps = { songs: Song[] }

export function SongList({ songs }: SongListProps) {
  return (
    <div className="flex flex-col gap-14">
      {MOOD_ORDER.map((mood) => {
        const group = songs.filter((song) => song.mood === mood)
        if (group.length === 0) return null

        return (
          <section key={mood} aria-labelledby={`mood-${mood}`} className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id={`mood-${mood}`} className="font-display text-4xl tracking-wide uppercase md:text-5xl">
                {MOOD_LABELS[mood]}
              </h2>
              <p className="text-sm text-muted">{group.length} songs</p>
            </div>
            <ol className="divide-y divide-white/10 border-y border-white/10">
              {group.map((song, index) => (
                <li key={song.id}>
                  <SongRow song={song} queue={group} index={index} />
                </li>
              ))}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
