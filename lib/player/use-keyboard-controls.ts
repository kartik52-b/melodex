'use client'

import { useEffect } from 'react'
import { playbackEngine } from './playback-engine'

const INTERACTIVE_SELECTOR =
  'input, textarea, select, button, a[href], [contenteditable="true"], [role="slider"], [role="radio"]'

export function useKeyboardControls(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.target instanceof HTMLElement && event.target.closest(INTERACTIVE_SELECTOR)) return

      switch (event.key) {
        case ' ':
          event.preventDefault()
          playbackEngine.toggle()
          break
        case 'ArrowRight':
          event.preventDefault()
          playbackEngine.next()
          break
        case 'ArrowLeft':
          event.preventDefault()
          playbackEngine.prev()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}
