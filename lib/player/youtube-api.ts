import type { YouTubeNamespace } from '@/types/youtube'

const YOUTUBE_IFRAME_API_SRC = 'https://www.youtube.com/iframe_api'

let pendingLoad: Promise<YouTubeNamespace> | null = null

export function loadYouTubeApi(): Promise<YouTubeNamespace> {
  if (window.YT) return Promise.resolve(window.YT)
  if (pendingLoad) return pendingLoad

  pendingLoad = new Promise<YouTubeNamespace>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => {
      if (window.YT) resolve(window.YT)
    }

    const script = document.createElement('script')
    script.src = YOUTUBE_IFRAME_API_SRC
    script.async = true
    script.onerror = () => {
      pendingLoad = null
      reject(new Error('The YouTube player could not load.'))
    }
    document.head.appendChild(script)
  })

  return pendingLoad
}
