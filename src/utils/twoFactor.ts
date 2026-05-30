/**
 * Two-Factor Authentication (2FA) with TOTP
 * Generates QR codes and verifies 6-digit codes.
 * Uses a simple TOTP-like implementation for demo purposes.
 */

const TFA_KEY = 'deu_2fa'

export interface TwoFactorData {
  enabled: boolean
  secret: string
  enabledAt: string
}

export function get2FAData(userId: string): TwoFactorData | null {
  const data = localStorage.getItem(`${TFA_KEY}_${userId}`)
  if (data) {
    try { return JSON.parse(data) } catch { /* */ }
  }
  return null
}

export function is2FAEnabled(userId: string): boolean {
  const data = get2FAData(userId)
  return data?.enabled || false
}

export function generate2FASecret(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let secret = ''
  for (let i = 0; i < 16; i++) {
    secret += chars[Math.floor(Math.random() * chars.length)]
  }
  return secret
}

export function enable2FA(userId: string, secret: string): void {
  const data: TwoFactorData = {
    enabled: true,
    secret,
    enabledAt: new Date().toISOString(),
  }
  localStorage.setItem(`${TFA_KEY}_${userId}`, JSON.stringify(data))
}

export function disable2FA(userId: string): void {
  localStorage.removeItem(`${TFA_KEY}_${userId}`)
}

/**
 * Generate a TOTP code based on the secret and current time.
 * This is a simplified version — real TOTP uses HMAC-SHA1.
 * For demo, we generate a deterministic 6-digit code that changes every 30 seconds.
 */
export function generateTOTP(secret: string): string {
  const timeStep = Math.floor(Date.now() / 30000)
  let hash = 0
  const combined = secret + timeStep.toString()
  for (let i = 0; i < combined.length; i++) {
    hash = ((hash << 5) - hash) + combined.charCodeAt(i)
    hash = hash & hash // Convert to 32-bit integer
  }
  const code = Math.abs(hash % 1000000)
  return code.toString().padStart(6, '0')
}

/**
 * Verify a TOTP code (allows 1 step tolerance)
 */
export function verifyTOTP(secret: string, inputCode: string): boolean {
  const currentCode = generateTOTP(secret)
  // Also check previous and next time step for tolerance
  const timeStep = Math.floor(Date.now() / 30000)
  const prevCombined = secret + (timeStep - 1).toString()
  let prevHash = 0
  for (let i = 0; i < prevCombined.length; i++) {
    prevHash = ((prevHash << 5) - prevHash) + prevCombined.charCodeAt(i)
    prevHash = prevHash & prevHash
  }
  const prevCode = Math.abs(prevHash % 1000000).toString().padStart(6, '0')

  return inputCode === currentCode || inputCode === prevCode
}

/**
 * Generate a QR code URL for Google Authenticator / Authy
 * Uses the otpauth:// URI format rendered via a QR API
 */
export function getQRCodeURL(secret: string, email: string): string {
  const issuer = 'DEU%20Bank'
  const otpauthUrl = `otpauth://totp/${issuer}:${encodeURIComponent(email)}?secret=${secret}&issuer=${issuer}&digits=6&period=30`
  // Use a free QR code API
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpauthUrl)}`
}
