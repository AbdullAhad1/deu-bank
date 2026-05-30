/**
 * Simulated email verification / OTP flow.
 */

const OTP_KEY = 'deu_otp'
const VERIFIED_KEY = 'deu_email_verified'

export function generateOTP(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

export function storeOTP(email: string, otp: string): void {
  localStorage.setItem(OTP_KEY, JSON.stringify({ email, otp, expires: Date.now() + 300000 })) // 5 min
}

export function verifyOTP(email: string, inputOtp: string): boolean {
  const data = localStorage.getItem(OTP_KEY)
  if (!data) return false
  const { email: storedEmail, otp, expires } = JSON.parse(data)
  if (Date.now() > expires) return false
  if (storedEmail !== email) return false
  return otp === inputOtp
}

export function markEmailVerified(userId: string): void {
  localStorage.setItem(`${VERIFIED_KEY}_${userId}`, 'true')
}

export function isEmailVerified(userId: string): boolean {
  return localStorage.getItem(`${VERIFIED_KEY}_${userId}`) === 'true'
}

/**
 * Simulate sending an OTP email (shows in console and returns the code for demo).
 */
export function sendVerificationEmail(email: string): string {
  const otp = generateOTP()
  storeOTP(email, otp)
  console.log(`[DEU Bank] Verification code sent to ${email}: ${otp}`)
  return otp // Return for demo display
}
