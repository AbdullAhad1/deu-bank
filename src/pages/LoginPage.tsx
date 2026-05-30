import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, User, Shield, Fingerprint, ScanFace, Grid3X3, Loader2 } from 'lucide-react'
import { isBiometricAvailable, registerBiometric, authenticateWithBiometric, getEnrolledUserId, isUserEnrolled, clearBiometricStore, getCredentialStore } from '../utils/biometric'
import { authenticateUser, authenticateWithPin, setCurrentSession, findUser, UserProfile, getAllUsers } from '../utils/database'
import { startFaceScan } from '../utils/faceScan'
import { is2FAEnabled, get2FAData, verifyTOTP } from '../utils/twoFactor'
import './LoginPage.css'

interface LoginPageProps {
  onLogin: (user: UserProfile) => void
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [biometricSupported, setBiometricSupported] = useState(false)
  const [biometricLoading, setBiometricLoading] = useState(false)
  const [biometricError, setBiometricError] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [pin, setPin] = useState('')
  const [pinUsername, setPinUsername] = useState('')
  const [faceScanLoading, setFaceScanLoading] = useState(false)
  const [faceScanStatus, setFaceScanStatus] = useState('')
  const [showFaceScan, setShowFaceScan] = useState(false)
  const [show2FA, setShow2FA] = useState(false)
  const [twoFACode, setTwoFACode] = useState('')
  const [pending2FAUser, setPending2FAUser] = useState<UserProfile | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    isBiometricAvailable().then(setBiometricSupported)
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')

    if (!username.trim() || !password.trim()) {
      setLoginError('Please enter username and password')
      return
    }

    const user = authenticateUser(username, password)
    if (user) {
      // Check if 2FA is enabled
      if (is2FAEnabled(user.id)) {
        setPending2FAUser(user)
        setShow2FA(true)
        return
      }
      setCurrentSession(user.id)
      onLogin(user)
    } else {
      setLoginError('Invalid username or password')
    }
  }

  const handle2FAVerify = () => {
    if (!pending2FAUser) return
    const data = get2FAData(pending2FAUser.id)
    if (!data) return

    if (verifyTOTP(data.secret, twoFACode)) {
      setCurrentSession(pending2FAUser.id)
      onLogin(pending2FAUser)
      setShow2FA(false)
      setTwoFACode('')
      setPending2FAUser(null)
    } else {
      setLoginError('Invalid 2FA code. Try again.')
      setTwoFACode('')
    }
  }

  const handlePinSubmit = () => {
    setLoginError('')
    if (!pinUsername.trim()) {
      setLoginError('Please enter your username first')
      return
    }
    const user = authenticateWithPin(pinUsername, pin)
    if (user) {
      setCurrentSession(user.id)
      onLogin(user)
    } else {
      setLoginError('Invalid PIN or username')
      setPin('')
    }
  }

  const handleBiometricLogin = async () => {
    setBiometricError('')
    setBiometricLoading(true)

    try {
      const users = getAllUsers()
      if (users.length === 0) {
        setBiometricError('No accounts found. Please open an account first.')
        setBiometricLoading(false)
        return
      }

      // Is anyone already enrolled for Touch ID on this device?
      const enrolledUserId = getEnrolledUserId()

      if (enrolledUserId) {
        // Authenticate the enrolled user via Touch ID
        const result = await authenticateWithBiometric(enrolledUserId)
        if (result.success) {
          const user = users.find((u) => u.id === enrolledUserId)
          if (user) {
            setCurrentSession(user.id)
            onLogin(user)
          } else {
            // Enrolled user no longer exists in DB — clear stale enrollment
            clearBiometricStore()
            setBiometricError('Enrolled account was deleted. Enrollment cleared — try again.')
          }
        } else if (result.error?.includes('already enrolled') || result.error?.includes('InvalidState')) {
          // Credential exists in browser but localStorage lost it — clear and retry
          clearBiometricStore()
          setBiometricError('Touch ID enrollment stale — cleared. Type your username and tap again to re-enroll.')
        } else {
          setBiometricError(result.error || 'Verification failed')
        }
      } else {
        // No enrollment yet — need a username to enroll Touch ID
        if (!username.trim()) {
          setBiometricError('Enter your username above, then tap to set up Touch ID')
          setBiometricLoading(false)
          return
        }
        const user = findUser(username)
        if (!user) {
          setBiometricError('User not found. Check your username.')
          setBiometricLoading(false)
          return
        }
        if (isUserEnrolled(user.id)) {
          // Already enrolled, just authenticate
          const result = await authenticateWithBiometric(user.id)
          if (result.success) {
            setCurrentSession(user.id)
            onLogin(user)
          } else if (result.error?.includes('already enrolled') || result.error?.includes('InvalidState')) {
            clearBiometricStore()
            setBiometricError('Enrollment stale — cleared. Tap again to re-enroll.')
          } else {
            setBiometricError(result.error || 'Verification failed')
          }
        } else {
          // Enroll Touch ID for this user
          const result = await registerBiometric(user.id, user.email, `${user.firstName} ${user.lastName}`)
          if (result.success) {
            setCurrentSession(user.id)
            onLogin(user)
          } else if (result.error?.includes('already enrolled') || result.error?.includes('InvalidState')) {
            // Browser already has a credential for this user but store is missing — recover
            const store = getCredentialStore()
            store[user.id] = 'recovered_' + Date.now()
            localStorage.setItem('deu_biometric_store', JSON.stringify(store))
            setCurrentSession(user.id)
            onLogin(user)
          } else {
            setBiometricError(result.error || 'Touch ID setup failed')
          }
        }
      }
    } catch (e: any) {
      setBiometricError(e?.message || 'Touch ID not available')
    } finally {
      setBiometricLoading(false)
    }
  }

  const handleFaceScan = async () => {
    const users = getAllUsers()
    if (users.length === 0) {
      setLoginError('No accounts found. Please open an account first.')
      return
    }
    if (!username.trim() && users.length > 1) {
      setLoginError('Enter your username above, then tap Face Scan')
      return
    }

    setFaceScanLoading(true)
    setShowFaceScan(true)
    setFaceScanStatus('Initializing camera...')

    // Wait for video element to be available
    await new Promise(resolve => setTimeout(resolve, 100))

    if (!videoRef.current) {
      setFaceScanLoading(false)
      setShowFaceScan(false)
      setLoginError('Camera element not ready')
      return
    }

    const result = await startFaceScan(videoRef.current, setFaceScanStatus)

    if (result.success) {
      setFaceScanStatus('Face verified ✓')
      await new Promise(resolve => setTimeout(resolve, 800))

      const targetUser = username.trim() ? findUser(username) : users[0]
      if (targetUser) {
        setCurrentSession(targetUser.id)
        onLogin(targetUser)
      } else {
        setLoginError('User not found')
      }
    } else {
      setLoginError(result.error || 'Face scan failed')
    }

    setFaceScanLoading(false)
    setShowFaceScan(false)
  }

  return (
    <div className="login-page">
      {/* Face Scan Modal */}
      {showFaceScan && (
        <div className="face-scan-overlay">
          <div className="face-scan-modal">
            <div className="face-scan-frame">
              <video ref={videoRef} className="face-scan-video" autoPlay playsInline muted />
              <div className="face-scan-border"></div>
            </div>
            <p className="face-scan-status">{faceScanStatus}</p>
            <button className="face-scan-cancel" onClick={() => { setShowFaceScan(false); setFaceScanLoading(false) }}>Cancel</button>
          </div>
        </div>
      )}

      {/* 2FA Modal */}
      {show2FA && (
        <div className="face-scan-overlay">
          <div className="twofa-modal">
            <Shield size={32} className="twofa-icon" />
            <h3>Two-Factor Authentication</h3>
            <p>Enter the 6-digit code from your authenticator app</p>
            <input
              type="text"
              className="twofa-input"
              maxLength={6}
              value={twoFACode}
              onChange={(e) => setTwoFACode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              autoFocus
              onKeyDown={(e) => { if (e.key === 'Enter' && twoFACode.length === 6) handle2FAVerify() }}
            />
            {loginError && <p className="twofa-error">{loginError}</p>}
            <button className="twofa-verify-btn" onClick={handle2FAVerify} disabled={twoFACode.length !== 6}>
              Verify
            </button>
            <button className="face-scan-cancel" onClick={() => { setShow2FA(false); setTwoFACode(''); setPending2FAUser(null) }}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {/* Header */}
      <header className="login-header">
        <div className="logo">
          <div className="logo-icon">
            <img src="/logo.svg" alt="DEU Bank" className="logo-img" />
          </div>
          <div className="logo-text">
            <h1>DEU BANK</h1>
            <p>Banking for a Better Tomorrow</p>
          </div>
        </div>
        <nav className="login-nav">
          <a href="#">Personal</a>
          <a href="#">Business</a>
          <a href="#">Wealth</a>
          <a href="#">About Us</a>
          <a href="#">Contact</a>
        </nav>
        <div className="header-actions">
          <a href="#" className="header-link">◎ Branches & ATMs</a>
          <a href="#" className="header-link">? Help & Support</a>
          <a href="#" className="header-link">🌐 English ▾</a>
        </div>
      </header>

      {/* Main Content */}
      <main className="login-main">
        <div className="login-left">
          <h2 className="hero-title">
            Banking<br />
            Beyond Limits
          </h2>
          <p className="hero-subtitle">
            Secure. Reliable. Innovative.<br />
            Experience banking that empowers<br />
            your life and grows your future.
          </p>

          <div className="features-row">
            <div className="feature-item">
              <div className="feature-icon">
                <Shield size={24} />
              </div>
              <h4>Secure Banking</h4>
              <p>Advanced security to protect you</p>
            </div>
            <div className="feature-item">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                  <path d="M2 17l10 5 10-5"/>
                  <path d="M2 12l10 5 10-5"/>
                </svg>
              </div>
              <h4>Sustainable Future</h4>
              <p>Committed to a greener and better tomorrow</p>
            </div>
            <div className="feature-item">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <path d="M7 7h4v4H7z"/>
                  <path d="M13 7h4"/>
                  <path d="M13 11h4"/>
                  <path d="M7 15h10"/>
                </svg>
              </div>
              <h4>Smart Solutions</h4>
              <p>Innovative tools for smarter decisions</p>
            </div>
            <div className="feature-item">
              <div className="feature-icon">
                <User size={24} />
              </div>
              <h4>Personalized Care</h4>
              <p>Solutions tailored to your needs</p>
            </div>
          </div>
        </div>

        <div className="login-right">
          <div className="login-card">
            <h2>Welcome Back</h2>
            <p className="login-card-subtitle">Sign in to access your account securely</p>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Username / Email</label>
                <div className="input-wrapper">
                  <User size={18} className="input-icon" />
                  <input
                    type="text"
                    placeholder="Enter your username or email"
                    value={username}
                    onChange={(e) => { setUsername(e.target.value); setLoginError('') }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Password</label>
                <div className="input-wrapper">
                  <Lock size={18} className="input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setLoginError('') }}
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                </div>
                <a href="#" className="forgot-link">Forgot Password?</a>
              </div>

              <button type="submit" className="sign-in-btn">
                <Lock size={18} />
                Sign In
              </button>
              {loginError && <p className="login-error">{loginError}</p>}
            </form>

            <div className="divider">
              <span>OR</span>
            </div>

            <div className="alt-login">
              <button
                className={`alt-login-btn ${!biometricSupported ? 'disabled' : ''}`}
                onClick={handleBiometricLogin}
                disabled={biometricLoading || !biometricSupported}
                aria-label="Fingerprint login"
              >
                {biometricLoading ? <Loader2 size={24} className="spinning" /> : <Fingerprint size={24} />}
                <span>Fingerprint</span>
              </button>
              <button
                className="alt-login-btn"
                onClick={handleFaceScan}
                disabled={faceScanLoading}
                aria-label="Face ID login"
              >
                {faceScanLoading ? <Loader2 size={24} className="spinning" /> : <ScanFace size={24} />}
                <span>Face Scan</span>
              </button>
              <button className="alt-login-btn" onClick={() => setShowPin(true)} aria-label="PIN login">
                <Grid3X3 size={24} />
                <span>PIN Login</span>
              </button>
            </div>
            {biometricError && <p className="biometric-error">{biometricError}</p>}
            {!biometricSupported && (
              <p className="biometric-note">Touch ID requires Safari/Chrome on a Mac with Touch ID, on localhost or HTTPS</p>
            )}
            {biometricSupported && (
              <p className="biometric-note">First time? Type your username above, then tap Fingerprint to enroll Touch ID</p>
            )}

            {showPin && (
              <div className="pin-entry">
                <div className="form-group" style={{ marginBottom: 10 }}>
                  <input
                    type="text"
                    placeholder="Username"
                    value={pinUsername}
                    onChange={(e) => setPinUsername(e.target.value)}
                    className="pin-input"
                    style={{ width: '100%', letterSpacing: 'normal', fontSize: 14 }}
                  />
                </div>
                <label>Enter 4-digit PIN</label>
                <input
                  type="password"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className="pin-input"
                  autoFocus
                  onKeyDown={(e) => { if (e.key === 'Enter' && pin.length === 4) handlePinSubmit() }}
                />
                <div className="pin-actions">
                  <button className="pin-submit" onClick={handlePinSubmit} disabled={pin.length !== 4}>Verify</button>
                  <button className="pin-cancel" onClick={() => { setShowPin(false); setPin(''); setPinUsername('') }}>Cancel</button>
                </div>
              </div>
            )}

            <p className="signup-link">
              Don't have an account? <a href="/register" onClick={(e) => { e.preventDefault(); navigate('/register') }}><strong>Open an Account</strong></a>
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="login-footer">
        <div className="footer-left">
          <Shield size={16} />
          <span>Your security is our priority.<br />DEU Bank is regulated and licensed.</span>
        </div>
        <div className="footer-badges">
          <span>🔒 Secure Transactions</span>
          <span>🔐 256-bit Encryption</span>
          <span>🛡️ FDIC Insured</span>
        </div>
        <div className="footer-right">
          © 2024 DEU Bank. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
