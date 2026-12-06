const FALLBACK_PATH = '/'

export function safeNextPath(path: string | null | undefined): string {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
    return FALLBACK_PATH
  }
  return path
}
