import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, User, Mail, Phone, Shield, ArrowLeft } from 'lucide-react'
import { registerUser, setCurrentSession, UserProfile } from '../utils/database'
import './LoginPage.css'

interface RegisterPageProps {
  onRegister: (user: UserProfile) => void
}

export default function RegisterPage({ onRegister }: RegisterPageProps) {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    username: '',
    password: '',
    confirmPassword: '',
    pin: '',
  })

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setError('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validation
    if (!form.firstName || !form.lastName || !form.email || !form.username || !form.password || !form.pin) {
      setError('All fields are required')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (form.pin.length !== 4) {
      setError('PIN must be exactly 4 digits')
      return
    }

    try {
      const newUser = registerUser({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        username: form.username,
        password: form.password,
        pin: form.pin,
      })
      setCurrentSession(newUser.id)
      onRegister(newUser)
    } catch (err: any) {
      setError(err.message || 'Registration failed')
    }
  }

  return (
    <div className="login-page">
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
          <a href="#" className="header-link">🌐 English ▾</a>
        </div>
      </header>

      <main className="login-main" style={{ justifyContent: 'center' }}>
        <div className="login-card register-card">
          <button className="back-btn" onClick={() => navigate('/')}>
            <ArrowLeft size={18} />
            Back to Login
          </button>
          <h2>Open an Account</h2>
          <p className="login-card-subtitle">Start your banking journey with DEU Bank — $0 to get started</p>

          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>First Name</label>
                <div className="input-wrapper">
                  <User size={18} className="input-icon" />
                  <input
                    type="text"
                    placeholder="First name"
                    value={form.firstName}
                    onChange={(e) => updateField('firstName', e.target.value)}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Last Name</label>
                <div className="input-wrapper">
                  <User size={18} className="input-icon" />
                  <input
                    type="text"
                    placeholder="Last name"
                    value={form.lastName}
                    onChange={(e) => updateField('lastName', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <Mail size={18} className="input-icon" />
                <input
                  type="email"
                  placeholder="your@email.com"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Phone Number</label>
              <div className="input-wrapper">
                <Phone size={18} className="input-icon" />
                <input
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Username</label>
              <div className="input-wrapper">
                <User size={18} className="input-icon" />
                <input
                  type="text"
                  placeholder="Choose a username"
                  value={form.username}
                  onChange={(e) => updateField('username', e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Password</label>
                <div className="input-wrapper">
                  <Lock size={18} className="input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min 6 characters"
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label>Confirm Password</label>
                <div className="input-wrapper">
                  <Lock size={18} className="input-icon" />
                  <input
                    type="password"
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => updateField('confirmPassword', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label>4-Digit PIN (for quick login)</label>
              <div className="input-wrapper">
                <Shield size={18} className="input-icon" />
                <input
                  type="password"
                  maxLength={4}
                  placeholder="4-digit PIN"
                  value={form.pin}
                  onChange={(e) => updateField('pin', e.target.value.replace(/\D/g, ''))}
                />
              </div>
            </div>

            {error && <p className="login-error">{error}</p>}

            <button type="submit" className="sign-in-btn">
              <Shield size={18} />
              Create Account
            </button>
          </form>

          <p className="signup-link" style={{ marginTop: 20 }}>
            Already have an account? <a href="/" onClick={(e) => { e.preventDefault(); navigate('/') }}>Sign In</a>
          </p>
        </div>
      </main>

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
