export interface YouTubePlayerEvent {
  data: number
}

export interface YouTubePlayerOptions {
  width: number
  height: number
  playerVars: Record<string, string | number>
  events: {
    onReady: () => void
    onStateChange: (event: YouTubePlayerEvent) => void
    onError: (event: YouTubePlayerEvent) => void
  }
}

export interface YouTubeCueOptions {
  videoId: string
  startSeconds: number
}

export interface YouTubePlayer {
  cueVideoById: (options: YouTubeCueOptions) => void
  loadVideoById: (options: YouTubeCueOptions) => void
  playVideo: () => void
  pauseVideo: () => void
  stopVideo: () => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  setVolume: (volume: number) => void
  getCurrentTime: () => number
  destroy: () => void
}

export interface YouTubeNamespace {
  Player: new (element: HTMLElement, options: YouTubePlayerOptions) => YouTubePlayer
}

export const YouTubePlayerState = {
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
} as const

declare global {
  interface Window {
    YT?: YouTubeNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}
