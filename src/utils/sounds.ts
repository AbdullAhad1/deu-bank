/**
 * Sound effects for transactions and UI interactions.
 * Uses Web Audio API to generate sounds without external files.
 */

let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
  }
  return audioContext
}

const SOUNDS_ENABLED_KEY = 'deu_sounds_enabled'

export function isSoundEnabled(): boolean {
  return localStorage.getItem(SOUNDS_ENABLED_KEY) !== 'false'
}

export function setSoundEnabled(enabled: boolean): void {
  localStorage.setItem(SOUNDS_ENABLED_KEY, String(enabled))
}

function playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume = 0.3): void {
  if (!isSoundEnabled()) return
  try {
    const ctx = getAudioContext()
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)

    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime)

    gainNode.gain.setValueAtTime(volume, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration)

    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + duration)
  } catch {
    // Audio not available
  }
}

/**
 * Money received sound — pleasant ascending chime
 */
export function playDepositSound(): void {
  playTone(523, 0.15, 'sine', 0.2) // C5
  setTimeout(() => playTone(659, 0.15, 'sine', 0.2), 100) // E5
  setTimeout(() => playTone(784, 0.3, 'sine', 0.2), 200) // G5
}

/**
 * Money sent sound — soft descending tone
 */
export function playPaymentSound(): void {
  playTone(784, 0.1, 'sine', 0.15) // G5
  setTimeout(() => playTone(659, 0.1, 'sine', 0.15), 80) // E5
  setTimeout(() => playTone(523, 0.2, 'sine', 0.15), 160) // C5
}

/**
 * Success sound — quick double beep
 */
export function playSuccessSound(): void {
  playTone(880, 0.1, 'sine', 0.2) // A5
  setTimeout(() => playTone(1047, 0.2, 'sine', 0.2), 120) // C6
}

/**
 * Error sound — low buzz
 */
export function playErrorSound(): void {
  playTone(200, 0.3, 'square', 0.1)
}

/**
 * Click/tap sound — subtle tick
 */
export function playClickSound(): void {
  playTone(1200, 0.05, 'sine', 0.1)
}

/**
 * Notification sound — gentle bell
 */
export function playNotificationSound(): void {
  playTone(1047, 0.15, 'sine', 0.15) // C6
  setTimeout(() => playTone(1319, 0.25, 'sine', 0.15), 150) // E6
}
