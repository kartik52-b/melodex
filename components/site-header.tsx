import Link from 'next/link'
import { AccountNav } from '@/components/auth/account-nav'

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="font-display text-3xl tracking-wide text-accent transition-opacity hover:opacity-80">
          NAUX
        </Link>
        <nav aria-label="Main" className="flex items-center gap-4 text-sm text-muted sm:gap-6">
          <Link href="/" className="transition-colors hover:text-foreground">
            Home
          </Link>
          <Link href="/songs" className="transition-colors hover:text-foreground">
            Song lists
          </Link>
          <AccountNav />
        </nav>
      </div>
    </header>
  )
}
