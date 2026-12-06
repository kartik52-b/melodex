import { isPlayingStatus, usePlayerStore, type PlayerState } from '@/store/player-store'
import type { Song } from '@/types/song'
import { YouTubePlayerState, type YouTubeNamespace, type YouTubePlayer } from '@/types/youtube'
import { FADE_SECONDS, HOOK_SEGMENT_SECONDS } from './timing'
import { loadYouTubeApi } from './youtube-api'

const TICK_MS = 250
const FADE_STEP_MS = 100
const START_TIMEOUT_MS = 4000
const RESTART_THRESHOLD_SECONDS = 5
const PLAYER_SIZE = { width: 200, height: 113 }
const BLOCKED_MESSAGE = 'Your browser paused playback. Tap to start.'
const SET_FINISHED_MESSAGE = 'Set finished.'
const NO_PLAYABLE_MESSAGE = 'No playable songs left in this set.'

interface Slot {
  player: YouTubePlayer | null
  queueIndex: number
  ready: boolean
  cued: boolean
  state: number
}

interface Crossfade {
  outgoing: Slot
  incoming: Slot | null
}

function createSlot(): Slot {
  return { player: null, queueIndex: -1, ready: false, cued: false, state: -1 }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export class PlaybackEngine {
  private slots: [Slot, Slot] = [createSlot(), createSlot()]
  private activeSlot = 0
  private session = 0
  private wantPlaying = false
  private unplayable = new Set<string>()
  private crossfade: Crossfade | null = null
  private tickTimer: number | null = null
  private fadeTimer: number | null = null
  private startTimer: number | null = null

  private get state(): PlayerState {
    return usePlayerStore.getState()
  }

  private get active(): Slot {
    return this.slots[this.activeSlot]
  }

  private get inactive(): Slot {
    return this.slots[1 - this.activeSlot]
  }

  private isReady(): boolean {
    return this.slots.every((slot) => slot.ready && slot.player !== null)
  }

  attach(containers: [HTMLElement, HTMLElement]): void {
    this.detach()
    const session = ++this.session

    this.tickTimer = window.setInterval(() => this.tick(), TICK_MS)

    loadYouTubeApi()
      .then((YT) => {
        if (session !== this.session) return
        this.slots = [
          this.createSlot(YT, containers[0], session, 0),
          this.createSlot(YT, containers[1], session, 1),
        ]
      })
      .catch(() => {
        if (session !== this.session) return
        usePlayerStore.setState({ status: 'idle', notice: 'The YouTube player could not load. Check your connection.' })
      })
  }

  detach(): void {
    this.session++
    this.clearFade()
    this.clearTimer('start')
    if (this.tickTimer !== null) window.clearInterval(this.tickTimer)
    this.tickTimer = null
    for (const slot of this.slots) {
      slot.player?.destroy()
      slot.player = null
    }
    this.slots = [createSlot(), createSlot()]
    this.activeSlot = 0
    this.wantPlaying = false
  }

  private createSlot(YT: YouTubeNamespace, container: HTMLElement, session: number, slotIndex: number): Slot {
    const host = document.createElement('div')
    container.appendChild(host)

    const slot = createSlot()
    slot.player = new YT.Player(host, {
      ...PLAYER_SIZE,
      playerVars: {
        controls: 0,
        disablekb: 1,
        playsinline: 1,
        rel: 0,
        modestbranding: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          if (session === this.session) this.handleReady(slotIndex)
        },
        onStateChange: (event) => {
          if (session === this.session) this.handleStateChange(slotIndex, event.data)
        },
        onError: (event) => {
          if (session === this.session) this.handleError(slotIndex, event.data)
        },
      },
    })
    return slot
  }

  playQueue(songs: Song[], startIndex = 0): void {
    if (songs.length === 0) return
    this.wantPlaying = true
    usePlayerStore.setState({ queue: songs, index: startIndex, position: 0, notice: null })
    if (!this.isReady()) {
      usePlayerStore.setState({ status: 'loading' })
      return
    }
    this.loadCurrent()
  }

  toggle(): void {
    if (this.state.queue.length === 0) return
    if (this.wantPlaying && isPlayingStatus(this.state.status)) {
      this.pause()
      return
    }
    this.resume()
  }

  resume(): void {
    const { queue, status } = this.state
    if (queue.length === 0) return
    if (status === 'ended') {
      this.playQueue(queue, 0)
      return
    }

    this.wantPlaying = true
    if (!this.isReady()) {
      usePlayerStore.setState({ status: 'loading' })
      return
    }

    this.active.player?.playVideo()
    usePlayerStore.setState({ status: 'loading', notice: null })
    this.armStartTimer()
  }

  pause(): void {
    this.wantPlaying = false
    this.clearFade()
    this.clearTimer('start')
    this.active.player?.pauseVideo()
    usePlayerStore.setState({ status: 'paused' })
  }

  next(): void {
    if (this.state.queue.length === 0) return
    this.skipForward(null)
  }

  prev(): void {
    const { queue, index, position } = this.state
    if (queue.length === 0) return
    if (position > RESTART_THRESHOLD_SECONDS) {
      this.seekFraction(0)
      return
    }

    const target = this.previousPlayable(index - 1)
    if (target === -1) {
      this.seekFraction(0)
      return
    }

    this.cancelCrossfade()
    usePlayerStore.setState({ index: target, position: 0, notice: null })
    this.loadCurrent()
  }

  seekFraction(fraction: number): void {
    const song = this.currentSong()
    const slot = this.active
    if (!song || !slot.player || this.crossfade) return

    const clamped = clamp(fraction, 0, 1)
    slot.player.seekTo(song.hookStart + clamped * HOOK_SEGMENT_SECONDS, true)
    usePlayerStore.setState({ position: clamped * HOOK_SEGMENT_SECONDS })
  }

  setVolume(volume: number): void {
    const next = clamp(Math.round(volume), 0, 100)
    usePlayerStore.setState({ volume: next })
    if (!this.crossfade) this.active.player?.setVolume(next)
  }

  stop(): void {
    this.wantPlaying = false
    this.clearFade()
    this.clearTimer('start')
    for (const slot of this.slots) {
      slot.player?.stopVideo()
      slot.queueIndex = -1
      slot.cued = false
    }
    usePlayerStore.setState({ queue: [], index: -1, status: 'idle', position: 0, notice: null })
  }

  private currentSong(): Song | null {
    const { queue, index } = this.state
    return index >= 0 ? (queue[index] ?? null) : null
  }

  private nextPlayable(from: number): number {
    const { queue } = this.state
    for (let index = Math.max(0, from); index < queue.length; index++) {
      if (!this.unplayable.has(queue[index].id)) return index
    }
    return -1
  }

  private previousPlayable(from: number): number {
    const { queue } = this.state
    for (let index = Math.min(from, queue.length - 1); index >= 0; index--) {
      if (!this.unplayable.has(queue[index].id)) return index
    }
    return -1
  }

  private handleReady(slotIndex: number): void {
    this.slots[slotIndex].ready = true
    if (this.isReady()) this.loadCurrent()
  }

  private handleStateChange(slotIndex: number, state: number): void {
    const slot = this.slots[slotIndex]
    slot.state = state
    if (state === YouTubePlayerState.CUED) slot.cued = true
    if (slotIndex !== this.activeSlot || this.crossfade) return

    switch (state) {
      case YouTubePlayerState.PLAYING:
        this.clearTimer('start')
        usePlayerStore.setState({ status: 'playing', notice: null })
        break
      case YouTubePlayerState.BUFFERING:
        if (this.wantPlaying) usePlayerStore.setState({ status: 'loading' })
        break
      case YouTubePlayerState.PAUSED:
        if (!this.wantPlaying) usePlayerStore.setState({ status: 'paused' })
        break
      case YouTubePlayerState.ENDED:
        this.skipForward(null)
        break
    }
  }

  private handleError(slotIndex: number, _errorCode: number): void {
    const slot = this.slots[slotIndex]
    const erroredSong = slot.queueIndex >= 0 ? this.state.queue[slot.queueIndex] : undefined
    if (erroredSong) this.unplayable.add(erroredSong.id)

    if (slotIndex === this.activeSlot) {
      if (this.crossfade) {
        this.completeCrossfade()
        return
      }
      const notice = erroredSong
        ? `${erroredSong.title} is unavailable. Skipping...`
        : 'This video is unavailable. Skipping...'
      this.skipForward(notice)
      return
    }

    if (this.crossfade) this.cancelCrossfade()
    this.cueNext()
  }

  private skipForward(notice: string | null): void {
    const target = this.nextPlayable(this.state.index + 1)
    if (target === -1) {
      this.finish(notice ? NO_PLAYABLE_MESSAGE : SET_FINISHED_MESSAGE)
      return
    }
    this.cancelCrossfade()
    usePlayerStore.setState({ index: target, position: 0, notice })
    this.loadCurrent()
  }

  private loadCurrent(): void {
    const { queue, index, volume } = this.state
    if (!this.isReady() || index < 0) return

    const current = this.nextPlayable(index)
    if (current === -1) {
      this.finish(NO_PLAYABLE_MESSAGE)
      return
    }

    this.cancelCrossfade()
    this.clearTimer('start')
    const song = queue[current]
    const active = this.active
    const player = active.player
    if (!player) return

    this.inactive.player?.pauseVideo()
    active.queueIndex = current
    usePlayerStore.setState({ index: current, position: 0 })
    player.setVolume(volume)

    if (this.wantPlaying) {
      player.loadVideoById({ videoId: song.youtubeId, startSeconds: song.hookStart })
      usePlayerStore.setState({ status: 'loading' })
      this.armStartTimer()
    } else {
      player.cueVideoById({ videoId: song.youtubeId, startSeconds: song.hookStart })
      usePlayerStore.setState({ status: 'paused' })
    }

    this.cueNext()
  }

  private cueNext(): void {
    const { queue, index } = this.state
    const other = this.inactive
    const nextIndex = this.nextPlayable(index + 1)
    other.queueIndex = nextIndex
    other.cued = false
    if (!other.player || nextIndex === -1) return

    const song = queue[nextIndex]
    other.player.cueVideoById({ videoId: song.youtubeId, startSeconds: song.hookStart })
  }

  private tick(): void {
    if (!this.wantPlaying || this.crossfade || !this.isReady()) return

    const { queue, index, position } = this.state
    const song = queue[index]
    const slot = this.active
    if (!song || !slot.player || slot.queueIndex !== index) return

    const elapsed = slot.player.getCurrentTime() - song.hookStart
    const clampedPosition = clamp(elapsed, 0, HOOK_SEGMENT_SECONDS)
    if (Math.abs(clampedPosition - position) >= 0.1) {
      usePlayerStore.setState({ position: clampedPosition })
    }

    const remaining = HOOK_SEGMENT_SECONDS - elapsed
    if (remaining > FADE_SECONDS) return

    const nextIndex = this.nextPlayable(index + 1)
    if (nextIndex === -1) {
      this.startCrossfade(slot, null, () => this.finish(SET_FINISHED_MESSAGE))
      return
    }

    const incoming = this.inactive
    const canCrossfade = incoming.player !== null && incoming.cued && incoming.queueIndex === nextIndex
    if (canCrossfade) {
      this.startCrossfade(slot, incoming, () => this.completeCrossfade())
    } else if (elapsed >= HOOK_SEGMENT_SECONDS) {
      this.skipForward(null)
    }
  }

  private startCrossfade(outgoing: Slot, incoming: Slot | null, onDone: () => void): void {
    this.crossfade = { outgoing, incoming }
    incoming?.player?.setVolume(0)
    incoming?.player?.playVideo()

    const fadeMs = FADE_SECONDS * 1000
    let elapsed = 0
    this.fadeTimer = window.setInterval(() => {
      elapsed += FADE_STEP_MS
      const ratio = Math.min(1, elapsed / fadeMs)
      const volume = this.state.volume
      outgoing.player?.setVolume(Math.round(volume * (1 - ratio)))
      incoming?.player?.setVolume(Math.round(volume * ratio))
      if (ratio >= 1) onDone()
    }, FADE_STEP_MS)
  }

  private completeCrossfade(): void {
    const outgoing = this.active
    this.clearFade()
    const volume = this.state.volume
    outgoing.player?.pauseVideo()
    outgoing.player?.setVolume(volume)

    this.activeSlot = 1 - this.activeSlot
    const incoming = this.active
    const isAudible = incoming.state === YouTubePlayerState.PLAYING
    usePlayerStore.setState({
      index: incoming.queueIndex,
      position: 0,
      notice: null,
      status: isAudible ? 'playing' : 'loading',
    })
    if (!isAudible) this.armStartTimer()
    this.cueNext()
  }

  private cancelCrossfade(): void {
    if (!this.crossfade) return
    const { outgoing, incoming } = this.crossfade
    this.clearFade()
    incoming?.player?.pauseVideo()
    outgoing.player?.setVolume(this.state.volume)
  }

  private clearFade(): void {
    if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer)
    this.fadeTimer = null
    this.crossfade = null
  }

  private armStartTimer(): void {
    this.clearTimer('start')
    this.startTimer = window.setTimeout(() => {
      this.startTimer = null
      if (this.wantPlaying && this.state.status === 'loading') {
        usePlayerStore.setState({ status: 'blocked', notice: BLOCKED_MESSAGE })
      }
    }, START_TIMEOUT_MS)
  }

  private clearTimer(kind: 'start'): void {
    if (this.startTimer !== null) window.clearTimeout(this.startTimer)
    this.startTimer = null
  }

  private finish(message: string): void {
    this.wantPlaying = false
    this.clearFade()
    this.clearTimer('start')
    for (const slot of this.slots) slot.player?.pauseVideo()
    usePlayerStore.setState({ status: 'ended', position: 0, notice: message })
  }
}

export const playbackEngine = new PlaybackEngine()
