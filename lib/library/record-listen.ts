export function recordListen(songId: string): void {
  void fetch('/api/history', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ songId }),
  }).catch(() => undefined)
}
