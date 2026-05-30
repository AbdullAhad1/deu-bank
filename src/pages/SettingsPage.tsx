import { useState } from 'react'
import {
  User, Mail, Phone, Lock, Camera, Shield, ChevronRight,
  Fingerprint, Smartphone, Monitor, Sun, Moon, Check, MapPin,
  Globe, Calendar, CreditCard, Activity
} from 'lucide-react'
import { UserProfile, updateUser } from '../utils/database'
import { Theme } from '../utils/theme'
import { useCurrency } from '../contexts/CurrencyContext'
import { is2FAEnabled, generate2FASecret, enable2FA, disable2FA, get2FAData, getQRCodeURL, generateTOTP, verifyTOTP } from '../utils/twoFactor'
import { getLoginHistory, LoginRecord } from '../utils/loginHistory'
import { getSessionTimeout, setSessionTimeout, TIMEOUT_OPTIONS } from '../utils/sessionManager'
import './SettingsPage.css'

interface SettingsPageProps {
  user: UserProfile
  refreshUser: () => void
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

type SettingsTab = 'profile' | 'security' | 'preferences' | 'notifications' | 'linked' | 'limits' | 'privacy'

export default function SettingsPage({ user, refreshUser, theme, onThemeChange }: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')
  const currencyCtx = useCurrency()

  // 2FA
  const [show2FASetup, setShow2FASetup] = useState(false)
  const [tfaSecret] = useState(() => generate2FASecret())
  const [tfaVerifyCode, setTfaVerifyCode] = useState('')
  const [tfaError, setTfaError] = useState('')

  // Login history
  const loginHistory = getLoginHistory(user.id)

  // Profile photo
  const [profilePhoto, setProfilePhoto] = useState<string | null>(
    localStorage.getItem(`deu_photo_${user.id}`) || null
  )

  // Profile form
  const [firstName, setFirstName] = useState(user.firstName)
  const [lastName, setLastName] = useState(user.lastName)
  const [email, setEmail] = useState(user.email)
  const [phone, setPhone] = useState(user.phone)
  const [address, setAddress] = useState(user.address || '')
  const [city, setCity] = useState(user.city || '')
  const [postalCode, setPostalCode] = useState(user.postalCode || '')
  const [nationality, setNationality] = useState(user.nationality || '')
  const [profileSuccess, setProfileSuccess] = useState('')
  const [profileError, setProfileError] = useState('')

  // Security - password
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const handleProfileSave = () => {
    setProfileError('')
    setProfileSuccess('')
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setProfileError('Name and email are required')
      return
    }
    const updated = updateUser(user.id, {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
      nationality: nationality.trim(),
    })
    if (updated) {
      setProfileSuccess('Profile updated successfully')
      refreshUser()
      setTimeout(() => setProfileSuccess(''), 3000)
    } else {
      setProfileError('Failed to update profile')
    }
  }

  const handlePasswordChange = () => {
    setPasswordError('')
    setPasswordSuccess('')
    if (!currentPassword) {
      setPasswordError('Enter your current password')
      return
    }
    if (currentPassword !== user.password) {
      setPasswordError('Current password is incorrect')
      return
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match')
      return
    }
    const updated = updateUser(user.id, { password: newPassword })
    if (updated) {
      setPasswordSuccess('Password changed successfully')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setShowPasswordForm(false)
      refreshUser()
      setTimeout(() => setPasswordSuccess(''), 3000)
    }
  }

  const handleEnable2FA = () => {
    setTfaError('')
    if (tfaVerifyCode.length !== 6) { setTfaError('Enter 6-digit code'); return }
    if (verifyTOTP(tfaSecret, tfaVerifyCode)) {
      enable2FA(user.id, tfaSecret)
      setShow2FASetup(false)
      setTfaVerifyCode('')
    } else {
      setTfaError('Invalid code. Make sure your authenticator is synced.')
    }
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      setProfilePhoto(dataUrl)
      localStorage.setItem(`deu_photo_${user.id}`, dataUrl)
    }
    reader.readAsDataURL(file)
  }

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'profile', label: 'Profile' },
    { id: 'security', label: 'Security' },
    { id: 'preferences', label: 'Preferences' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'linked', label: 'Linked Accounts' },
    { id: 'limits', label: 'Limits' },
    { id: 'privacy', label: 'Privacy' },
  ]

  const joinedDate = new Date(user.createdAt).toLocaleDateString('en-US', {
    day: 'numeric', month: 'short', year: 'numeric'
  })

  return (
    <div className="settings-page">
      <div className="settings-top">
        <h1>Settings</h1>
        <p>Manage your account preferences, security settings and more.</p>
      </div>

      {/* Tabs */}
      <div className="settings-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="settings-layout">
        {/* Main Content */}
        <div className="settings-main">
          {activeTab === 'profile' && (
            <>
              {/* Profile Card */}
              <section className="settings-card">
                <h3>Profile Information</h3>
                <p className="card-subtitle">Manage your personal information and account details.</p>

                <div className="profile-header-card">
                  <div className="profile-avatar-section">
                    <div className="profile-avatar-large">
                      {profilePhoto ? (
                        <img src={profilePhoto} alt="Profile" className="avatar-img" />
                      ) : (
                        <>{user.firstName[0]}{user.lastName[0]}</>
                      )}
                    </div>
                    <div className="profile-info">
                      <h4>{user.firstName} {user.lastName} <span className="verified-badge">✓ Verified</span></h4>
                      <p>{user.email}</p>
                      <p>{user.phone || '+1 000 000 0000'}</p>
                    </div>
                  </div>
                  <div className="profile-meta">
                    <div className="meta-item">
                      <span className="meta-label">Customer ID</span>
                      <span className="meta-value">DEU{user.id.slice(0, 8).toUpperCase()}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Account Type</span>
                      <span className="meta-value">Personal</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Joined Date</span>
                      <span className="meta-value">{joinedDate}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Preferred Language</span>
                      <span className="meta-value">English</span>
                    </div>
                  </div>
                </div>

                <label className="update-photo-btn" htmlFor="photo-upload">
                  <Camera size={16} />
                  Update Photo
                  <input
                    id="photo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    style={{ display: 'none' }}
                  />
                </label>
              </section>

              {/* Personal Details */}
              <section className="settings-card">
                <h3>Personal Details</h3>
                <div className="details-form">
                  <div className="form-row-2">
                    <div className="form-field">
                      <label>Full Name</label>
                      <input
                        type="text"
                        value={`${firstName} ${lastName}`}
                        onChange={(e) => {
                          const parts = e.target.value.split(' ')
                          setFirstName(parts[0] || '')
                          setLastName(parts.slice(1).join(' ') || '')
                        }}
                      />
                    </div>
                    <div className="form-field">
                      <label>Address</label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Enter your address"
                      />
                    </div>
                  </div>
                  <div className="form-row-2">
                    <div className="form-field">
                      <label>Email Address</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <div className="form-field">
                      <label>City</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Enter city"
                      />
                    </div>
                  </div>
                  <div className="form-row-2">
                    <div className="form-field">
                      <label>Phone Number</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 000 000 0000"
                      />
                    </div>
                    <div className="form-field">
                      <label>Postal Code</label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="Enter postal code"
                      />
                    </div>
                  </div>

                  {profileError && <p className="settings-error">{profileError}</p>}
                  {profileSuccess && <p className="settings-success"><Check size={14} /> {profileSuccess}</p>}

                  <div className="form-actions">
                    <button className="save-btn" onClick={handleProfileSave}>Save Changes</button>
                  </div>
                </div>
              </section>

              {/* Account Preferences */}
              <section className="settings-card">
                <h3>Account Preferences</h3>
                <p className="card-subtitle">Manage your account preferences and display settings.</p>

                <div className="preference-row">
                  <div className="preference-info">
                    <span className="preference-label">Theme</span>
                    <span className="preference-desc">Choose your preferred theme</span>
                  </div>
                  <div className="theme-buttons">
                    <button
                      className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
                      onClick={() => onThemeChange('light')}
                    >
                      <Sun size={16} />
                      Light
                    </button>
                    <button
                      className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
                      onClick={() => onThemeChange('dark')}
                    >
                      <Moon size={16} />
                      Dark
                    </button>
                    <button className="theme-btn">
                      <Monitor size={16} />
                      System
                    </button>
                  </div>
                </div>

                <div className="preference-row">
                  <div className="preference-info">
                    <span className="preference-label">Currency</span>
                    <span className="preference-desc">Select your preferred currency</span>
                  </div>
                  <select className="preference-select" value={currencyCtx.currency} onChange={(e) => currencyCtx.setCurrency(e.target.value)}>
                    {currencyCtx.currencies.map(c => (
                      <option key={c.code} value={c.code}>{c.code} - {c.name} ({c.symbol})</option>
                    ))}
                  </select>
                </div>
              </section>
            </>
          )}

          {activeTab === 'security' && (
            <>
              <section className="settings-card">
                <h3>Security Settings</h3>
                <p className="card-subtitle">Manage your account security and authentication methods.</p>

                {/* Change Password */}
                <div className="security-item" onClick={() => setShowPasswordForm(!showPasswordForm)}>
                  <div className="security-icon"><Lock size={18} /></div>
                  <div className="security-info">
                    <span className="security-label">Change Password</span>
                    <span className="security-desc">Update your account password</span>
                  </div>
                  <ChevronRight size={18} className="security-arrow" />
                </div>

                {showPasswordForm && (
                  <div className="inline-form">
                    <div className="form-field">
                      <label>Current Password</label>
                      <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Enter current password" />
                    </div>
                    <div className="form-field">
                      <label>New Password</label>
                      <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 6 characters" />
                    </div>
                    <div className="form-field">
                      <label>Confirm Password</label>
                      <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" />
                    </div>
                    {passwordError && <p className="settings-error">{passwordError}</p>}
                    {passwordSuccess && <p className="settings-success"><Check size={14} /> {passwordSuccess}</p>}
                    <button className="save-btn" onClick={handlePasswordChange}>Update Password</button>
                  </div>
                )}

                {/* 2FA */}
                <div className="security-item" onClick={() => setShow2FASetup(!show2FASetup)}>
                  <div className="security-icon"><Shield size={18} /></div>
                  <div className="security-info">
                    <span className="security-label">Two-Factor Authentication</span>
                    <span className="security-desc">{is2FAEnabled(user.id) ? 'Enabled — click to manage' : 'Add extra security to your account'}</span>
                  </div>
                  <span className={`security-status ${is2FAEnabled(user.id) ? 'enabled' : ''}`}>
                    {is2FAEnabled(user.id) ? 'Enabled' : 'Disabled'}
                  </span>
                </div>

                {show2FASetup && (
                  <div className="inline-form">
                    {!is2FAEnabled(user.id) ? (
                      <>
                        <p style={{ fontSize: 13, color: 'var(--text-gray)', marginBottom: 12 }}>
                          Scan this QR code with Google Authenticator, Authy, or any TOTP app:
                        </p>
                        <div style={{ textAlign: 'center', marginBottom: 12 }}>
                          <img src={getQRCodeURL(tfaSecret, user.email)} alt="2FA QR Code" style={{ borderRadius: 8, border: '1px solid var(--border-color)' }} />
                        </div>
                        <p style={{ fontSize: 11, color: 'var(--text-light)', textAlign: 'center', marginBottom: 12 }}>
                          Secret key: <code style={{ background: 'var(--bg-light)', padding: '2px 6px', borderRadius: 4 }}>{tfaSecret}</code>
                        </p>
                        <div className="form-field">
                          <label>Enter 6-digit code to verify</label>
                          <input type="text" maxLength={6} value={tfaVerifyCode} onChange={(e) => setTfaVerifyCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" />
                        </div>
                        {tfaError && <p className="settings-error">{tfaError}</p>}
                        <button className="save-btn" onClick={handleEnable2FA}>Enable 2FA</button>
                      </>
                    ) : (
                      <>
                        <p style={{ fontSize: 13, color: 'var(--text-gray)', marginBottom: 12 }}>
                          2FA is active. Your current code: <strong style={{ fontSize: 18, letterSpacing: 2 }}>{generateTOTP(get2FAData(user.id)?.secret || '')}</strong>
                          <br /><small>(refreshes every 30 seconds)</small>
                        </p>
                        <button className="save-btn" style={{ background: '#ef4444' }} onClick={() => { disable2FA(user.id); setShow2FASetup(false) }}>
                          Disable 2FA
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* Session Timeout */}
                <div className="security-item">
                  <div className="security-icon"><Activity size={18} /></div>
                  <div className="security-info">
                    <span className="security-label">Session Timeout</span>
                    <span className="security-desc">Auto-logout after inactivity</span>
                  </div>
                  <select className="preference-select" style={{ minWidth: 140 }} value={getSessionTimeout(user.id)} onChange={(e) => setSessionTimeout(user.id, parseInt(e.target.value))}>
                    {TIMEOUT_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                {/* Biometric */}
                <div className="security-item">
                  <div className="security-icon"><Fingerprint size={18} /></div>
                  <div className="security-info">
                    <span className="security-label">Biometric Login</span>
                    <span className="security-desc">Touch ID / Face Scan for quick access</span>
                  </div>
                  <ChevronRight size={18} className="security-arrow" />
                </div>
              </section>

              {/* Login History */}
              <section className="settings-card">
                <h3>Login History</h3>
                <p className="card-subtitle">Recent login activity on your account</p>
                {loginHistory.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--text-light)', textAlign: 'center', padding: 20 }}>No login history yet</p>
                ) : (
                  <div className="login-history-list">
                    {loginHistory.slice(0, 10).map(record => (
                      <div key={record.id} className="lh-item">
                        <div className={`lh-status ${record.status}`}>{record.status === 'success' ? '✓' : '✗'}</div>
                        <div className="lh-info">
                          <span className="lh-device">{record.device} • {record.browser}</span>
                          <span className="lh-meta">{record.os} • {record.ip} • {record.location}</span>
                        </div>
                        <span className="lh-time">{new Date(record.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === 'preferences' && (
            <section className="settings-card">
              <h3>Display Preferences</h3>
              <p className="card-subtitle">Customize how the app looks and feels.</p>

              <div className="preference-row">
                <div className="preference-info">
                  <span className="preference-label">Theme</span>
                  <span className="preference-desc">Choose your preferred theme</span>
                </div>
                <div className="theme-buttons">
                  <button className={`theme-btn ${theme === 'light' ? 'active' : ''}`} onClick={() => onThemeChange('light')}>
                    <Sun size={16} /> Light
                  </button>
                  <button className={`theme-btn ${theme === 'dark' ? 'active' : ''}`} onClick={() => onThemeChange('dark')}>
                    <Moon size={16} /> Dark
                  </button>
                  <button className="theme-btn">
                    <Monitor size={16} /> System
                  </button>
                </div>
              </div>

              <div className="preference-row">
                <div className="preference-info">
                  <span className="preference-label">Language</span>
                  <span className="preference-desc">Select your preferred language</span>
                </div>
                <select className="preference-select">
                  <option>English</option>
                  <option>Arabic</option>
                  <option>Urdu</option>
                  <option>French</option>
                </select>
              </div>

              <div className="preference-row">
                <div className="preference-info">
                  <span className="preference-label">Currency</span>
                  <span className="preference-desc">Select your preferred currency</span>
                </div>
                <select className="preference-select" value={currencyCtx.currency} onChange={(e) => currencyCtx.setCurrency(e.target.value)}>
                  {currencyCtx.currencies.map(c => (
                    <option key={c.code} value={c.code}>{c.code} - {c.name} ({c.symbol})</option>
                  ))}
                </select>
              </div>

              <div className="preference-row">
                <div className="preference-info">
                  <span className="preference-label">Sound Effects</span>
                  <span className="preference-desc">Play sounds on transactions and actions</span>
                </div>
                <label className="toggle-switch">
                  <input type="checkbox" defaultChecked={localStorage.getItem('deu_sounds_enabled') !== 'false'} onChange={(e) => localStorage.setItem('deu_sounds_enabled', String(e.target.checked))} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
            </section>
          )}

          {(activeTab === 'notifications' || activeTab === 'linked' || activeTab === 'limits' || activeTab === 'privacy') && (
            <section className="settings-card">
              <h3>{tabs.find(t => t.id === activeTab)?.label}</h3>
              <p className="card-subtitle">This section is coming soon.</p>
              <div className="coming-soon">
                <Shield size={40} />
                <p>Feature under development</p>
              </div>
            </section>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="settings-sidebar">
          {/* Security Overview */}
          <div className="sidebar-card security-overview">
            <div className="security-overview-header">
              <div className="security-check-icon">
                <Shield size={24} />
              </div>
              <div>
                <h4>Security Overview</h4>
                <p>Your account is secure</p>
                <p className="security-sub">All security settings are active</p>
              </div>
            </div>
            <a href="#" className="view-details-link" onClick={(e) => { e.preventDefault(); setActiveTab('security') }}>View Details →</a>
          </div>

          {/* Quick Settings */}
          <div className="sidebar-card">
            <h4>Quick Settings</h4>
            <div className="quick-settings-list">
              <div className="quick-setting-item" onClick={() => { setActiveTab('security'); setShowPasswordForm(true) }}>
                <Lock size={16} />
                <span>Change Password</span>
                <ChevronRight size={14} />
              </div>
              <div className="quick-setting-item">
                <Fingerprint size={16} />
                <span>Enable Biometric Login</span>
                <ChevronRight size={14} />
              </div>
              <div className="quick-setting-item">
                <Shield size={16} />
                <span>Two-Factor Authentication</span>
                <span className="quick-status">Enabled</span>
              </div>
              <div className="quick-setting-item">
                <Activity size={16} />
                <span>Login Activity</span>
                <ChevronRight size={14} />
              </div>
            </div>
          </div>

          {/* Devices */}
          <div className="sidebar-card">
            <h4>Devices</h4>
            <div className="devices-list">
              <div className="device-item">
                <Monitor size={18} />
                <div className="device-info">
                  <span className="device-name">MacBook Pro</span>
                  <span className="device-detail">Current Device • <span className="this-device">This Device</span></span>
                </div>
              </div>
              <div className="device-item">
                <Smartphone size={18} />
                <div className="device-info">
                  <span className="device-name">iPhone 15 Pro</span>
                  <span className="device-detail">2 hours ago</span>
                </div>
              </div>
              <div className="device-item">
                <Monitor size={18} />
                <div className="device-info">
                  <span className="device-name">iPad Air</span>
                  <span className="device-detail">2 days ago</span>
                </div>
              </div>
            </div>
            <a href="#" className="view-details-link">View All Devices →</a>
          </div>

          {/* Help Card */}
          <div className="sidebar-card help-card">
            <div className="help-content">
              <h4>Need Help?</h4>
              <p>If you need any help with your account or settings, we are here for you.</p>
              <button className="contact-support-btn">Contact Support</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
