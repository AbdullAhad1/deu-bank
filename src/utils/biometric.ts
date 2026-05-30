/**
 * Web Authentication API (WebAuthn) for real Touch ID / biometric verification.
 * On a MacBook this triggers the native Touch ID prompt.
 *
 * Requirements:
 *  - Must run on https:// OR http://localhost (secure context)
 *  - Browser must support platform authenticators (Safari & Chrome on Mac do)
 */

export interface BiometricResult {
  success: boolean
  error?: string
}

function generateChallenge(): ArrayBuffer {
  const challenge = new Uint8Array(32)
  crypto.getRandomValues(challenge)
  return challenge.buffer as ArrayBuffer
}

function strToBuffer(str: string): ArrayBuffer {
  const encoded = new TextEncoder().encode(str)
  const buf = new ArrayBuffer(encoded.byteLength)
  new Uint8Array(buf).set(encoded)
  return buf
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64)
  const buf = new ArrayBuffer(binary.length)
  const view = new Uint8Array(buf)
  for (let i = 0; i < binary.length; i++) {
    view[i] = binary.charCodeAt(i)
  }
  return buf
}

/**
 * Normalize RP ID for local development.
 * WebAuthn requires rp.id to be a registrable domain, not an IP address.
 */
function getRpId(): string {
  const host = window.location.hostname
  if (host === '127.0.0.1' || host === '::1') return 'localhost'
  return host
}

/**
 * Check the environment supports WebAuthn platform authenticators.
 */
export async function isBiometricAvailable(): Promise<boolean> {
  // Secure context required (localhost counts as secure)
  if (!window.isSecureContext) {
    console.warn('[biometric] Not a secure context — WebAuthn disabled')
    return false
  }
  if (!window.PublicKeyCredential) {
    console.warn('[biometric] PublicKeyCredential not supported in this browser')
    return false
  }
  try {
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
    if (!available) {
      console.warn('[biometric] No platform authenticator (Touch ID) available on this device')
    }
    return available
  } catch (e) {
    console.error('[biometric] availability check failed', e)
    return false
  }
}

/**
 * Register Touch ID for a specific user. Triggers the native Touch ID prompt.
 * Stores the credential ID keyed by userId so multiple users can each enroll.
 */
export async function registerBiometric(
  userId: string,
  userName: string,
  displayName: string
): Promise<BiometricResult> {
  try {
    const createOptions: PublicKeyCredentialCreationOptions = {
      challenge: generateChallenge(),
      rp: {
        name: 'DEU Bank',
        id: getRpId(),
      },
      user: {
        id: strToBuffer(userId),
        name: userName,
        displayName: displayName,
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' },   // ES256
        { alg: -257, type: 'public-key' },  // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform', // built-in Touch ID / Face ID
        userVerification: 'required',
        residentKey: 'discouraged',          // non-discoverable = local only, NOT a passkey
      },
      timeout: 60000,
      attestation: 'none',
    }

    const credential = (await navigator.credentials.create({
      publicKey: createOptions,
    })) as PublicKeyCredential | null

    if (!credential) {
      return { success: false, error: 'No credential created' }
    }

    const credentialId = bufferToBase64(credential.rawId)
    // Store credential per user
    const store = getCredentialStore()
    store[userId] = credentialId
    localStorage.setItem('deu_biometric_store', JSON.stringify(store))

    return { success: true }
  } catch (error: any) {
    return { success: false, error: friendlyError(error) }
  }
}

/**
 * Authenticate with Touch ID. Triggers the native prompt.
 * If userId is given, restricts to that user's enrolled credential.
 */
export async function authenticateWithBiometric(userId?: string): Promise<BiometricResult> {
  try {
    const store = getCredentialStore()

    const requestOptions: PublicKeyCredentialRequestOptions = {
      challenge: generateChallenge(),
      rpId: getRpId(),
      userVerification: 'required',
      timeout: 60000,
    }

    // Restrict to a specific credential if we know which user
    if (userId) {
      const credId = store[userId]
      if (!credId) {
        return { success: false, error: 'Touch ID not enrolled for this account' }
      }
      requestOptions.allowCredentials = [
        {
          id: base64ToBuffer(credId),
          type: 'public-key',
          transports: ['internal'],
        },
      ]
    } else {
      // Allow any enrolled credential on this device
      const all = Object.values(store)
      if (all.length > 0) {
        requestOptions.allowCredentials = all.map((id) => ({
          id: base64ToBuffer(id),
          type: 'public-key' as const,
          transports: ['internal'] as AuthenticatorTransport[],
        }))
      }
    }

    const assertion = (await navigator.credentials.get({
      publicKey: requestOptions,
    })) as PublicKeyCredential | null

    if (!assertion) {
      return { success: false, error: 'Verification cancelled' }
    }

    return { success: true }
  } catch (error: any) {
    return { success: false, error: friendlyError(error) }
  }
}

/** Which userId (if any) has enrolled Touch ID on this device. */
export function getEnrolledUserId(): string | null {
  const store = getCredentialStore()
  const ids = Object.keys(store)
  return ids.length > 0 ? ids[0] : null
}

export function isUserEnrolled(userId: string): boolean {
  const store = getCredentialStore()
  return !!store[userId]
}

/** Clear all biometric enrollments from storage. Use when localStorage is wiped but browser still holds credentials. */
export function clearBiometricStore(): void {
  localStorage.removeItem('deu_biometric_store')
}

/** Read the raw credential store. */
export function getCredentialStore(): Record<string, string> {
  const data = localStorage.getItem('deu_biometric_store')
  if (!data) return {}
  try {
    return JSON.parse(data)
  } catch {
    return {}
  }
}

/** Translate WebAuthn DOMExceptions into readable messages. */
function friendlyError(error: any): string {
  const name = error?.name || ''
  switch (name) {
    case 'NotAllowedError':
      return 'Touch ID was cancelled or timed out'
    case 'InvalidStateError':
      return 'This device is already enrolled'
    case 'NotSupportedError':
      return 'Touch ID is not supported here'
    case 'SecurityError':
      return 'Blocked: must run on localhost or HTTPS'
    case 'AbortError':
      return 'Touch ID request was aborted'
    default:
      return error?.message || 'Touch ID failed'
  }
}
