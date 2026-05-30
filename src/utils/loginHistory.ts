/**
 * Login history tracking.
 * Records device, browser, time, and simulated IP for each login.
 */

export interface LoginRecord {
  id: string
  timestamp: string
  device: string
  browser: string
  os: string
  ip: string
  location: string
  status: 'success' | 'failed'
}

const HISTORY_KEY = 'deu_login_history'

export function getLoginHistory(userId: string): LoginRecord[] {
  const data = localStorage.getItem(`${HISTORY_KEY}_${userId}`)
  if (data) {
    try { return JSON.parse(data) } catch { /* */ }
  }
  return []
}

function saveLoginHistory(userId: string, history: LoginRecord[]): void {
  localStorage.setItem(`${HISTORY_KEY}_${userId}`, JSON.stringify(history.slice(0, 50)))
}

export function recordLogin(userId: string, status: 'success' | 'failed' = 'success'): void {
  const history = getLoginHistory(userId)
  const ua = navigator.userAgent

  const record: LoginRecord = {
    id: Date.now().toString(36),
    timestamp: new Date().toISOString(),
    device: getDevice(ua),
    browser: getBrowser(ua),
    os: getOS(ua),
    ip: generateIP(),
    location: getLocation(),
    status,
  }

  history.unshift(record)
  saveLoginHistory(userId, history)
}

function getDevice(ua: string): string {
  if (ua.includes('iPhone')) return 'iPhone'
  if (ua.includes('iPad')) return 'iPad'
  if (ua.includes('Android')) return 'Android Device'
  if (ua.includes('Mac')) return 'MacBook'
  if (ua.includes('Windows')) return 'Windows PC'
  if (ua.includes('Linux')) return 'Linux PC'
  return 'Unknown Device'
}

function getBrowser(ua: string): string {
  if (ua.includes('Chrome') && !ua.includes('Edg')) return 'Chrome'
  if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Safari'
  if (ua.includes('Firefox')) return 'Firefox'
  if (ua.includes('Edg')) return 'Edge'
  return 'Unknown Browser'
}

function getOS(ua: string): string {
  if (ua.includes('Mac OS')) return 'macOS'
  if (ua.includes('Windows')) return 'Windows'
  if (ua.includes('Linux')) return 'Linux'
  if (ua.includes('Android')) return 'Android'
  if (ua.includes('iOS') || ua.includes('iPhone')) return 'iOS'
  return 'Unknown OS'
}

function generateIP(): string {
  // Generate a realistic-looking IP (not real)
  const octets = [
    Math.floor(Math.random() * 200) + 10,
    Math.floor(Math.random() * 255),
    Math.floor(Math.random() * 255),
    Math.floor(Math.random() * 255),
  ]
  return octets.join('.')
}

function getLocation(): string {
  // Simulated location based on timezone
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  if (tz.includes('Asia/Seoul')) return 'Seoul, South Korea'
  if (tz.includes('Asia/Dhaka')) return 'Dhaka, Bangladesh'
  if (tz.includes('America/New_York')) return 'New York, USA'
  if (tz.includes('America/Los_Angeles')) return 'California, USA'
  if (tz.includes('Europe/London')) return 'London, UK'
  if (tz.includes('Asia/Tokyo')) return 'Tokyo, Japan'
  return tz.split('/').pop()?.replace('_', ' ') || 'Unknown'
}
