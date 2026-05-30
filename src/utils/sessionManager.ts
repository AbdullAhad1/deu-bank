/**
 * Session timeout manager.
 * Auto-logs out user after period of inactivity.
 */

const TIMEOUT_KEY = 'deu_session_timeout'
const LAST_ACTIVITY_KEY = 'deu_last_activity'
const DEFAULT_TIMEOUT = 5 * 60 * 1000 // 5 minutes

export function getSessionTimeout(userId: string): number {
  const stored = localStorage.getItem(`${TIMEOUT_KEY}_${userId}`)
  return stored ? parseInt(stored) : DEFAULT_TIMEOUT
}

export function setSessionTimeout(userId: string, ms: number): void {
  localStorage.setItem(`${TIMEOUT_KEY}_${userId}`, String(ms))
}

export function updateLastActivity(): void {
  sessionStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()))
}

export function getLastActivity(): number {
  const stored = sessionStorage.getItem(LAST_ACTIVITY_KEY)
  return stored ? parseInt(stored) : Date.now()
}

export function isSessionExpired(userId: string): boolean {
  const timeout = getSessionTimeout(userId)
  if (timeout === 0) return false // 0 means disabled
  const lastActivity = getLastActivity()
  return (Date.now() - lastActivity) > timeout
}

/**
 * Start monitoring user activity. Returns cleanup function.
 */
export function startActivityMonitor(userId: string, onTimeout: () => void): () => void {
  updateLastActivity()

  const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'mousemove']
  const handleActivity = () => updateLastActivity()

  events.forEach(event => window.addEventListener(event, handleActivity, { passive: true }))

  const checkInterval = setInterval(() => {
    if (isSessionExpired(userId)) {
      onTimeout()
    }
  }, 10000) // Check every 10 seconds

  return () => {
    events.forEach(event => window.removeEventListener(event, handleActivity))
    clearInterval(checkInterval)
  }
}

// Timeout options for settings
export const TIMEOUT_OPTIONS = [
  { label: 'Disabled', value: 0 },
  { label: '1 minute', value: 60000 },
  { label: '5 minutes', value: 300000 },
  { label: '15 minutes', value: 900000 },
  { label: '30 minutes', value: 1800000 },
  { label: '1 hour', value: 3600000 },
]
