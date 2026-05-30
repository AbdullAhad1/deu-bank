/**
 * Push notification simulation & email alerts system.
 * Uses browser Notification API for push notifications.
 * Simulates email alerts for large transactions.
 */

export interface AlertSetting {
  pushEnabled: boolean
  emailEnabled: boolean
  largeTransactionThreshold: number // USD amount that triggers alert
  loginAlerts: boolean
  transferAlerts: boolean
  billPayAlerts: boolean
}

export interface EmailAlert {
  id: string
  to: string
  subject: string
  body: string
  timestamp: string
  read: boolean
}

const ALERT_SETTINGS_KEY = 'deu_alert_settings'
const EMAIL_ALERTS_KEY = 'deu_email_alerts'

// Default settings
const DEFAULT_SETTINGS: AlertSetting = {
  pushEnabled: true,
  emailEnabled: true,
  largeTransactionThreshold: 500,
  loginAlerts: true,
  transferAlerts: true,
  billPayAlerts: true,
}

export function getAlertSettings(userId: string): AlertSetting {
  const data = localStorage.getItem(`${ALERT_SETTINGS_KEY}_${userId}`)
  if (data) {
    try { return { ...DEFAULT_SETTINGS, ...JSON.parse(data) } } catch { /* */ }
  }
  return DEFAULT_SETTINGS
}

export function saveAlertSettings(userId: string, settings: AlertSetting): void {
  localStorage.setItem(`${ALERT_SETTINGS_KEY}_${userId}`, JSON.stringify(settings))
}

// Email alerts
export function getEmailAlerts(userId: string): EmailAlert[] {
  const data = localStorage.getItem(`${EMAIL_ALERTS_KEY}_${userId}`)
  if (data) {
    try { return JSON.parse(data) } catch { /* */ }
  }
  return []
}

function saveEmailAlerts(userId: string, alerts: EmailAlert[]): void {
  localStorage.setItem(`${EMAIL_ALERTS_KEY}_${userId}`, JSON.stringify(alerts))
}

export function addEmailAlert(userId: string, email: string, subject: string, body: string): EmailAlert {
  const alerts = getEmailAlerts(userId)
  const newAlert: EmailAlert = {
    id: Date.now().toString(36),
    to: email,
    subject,
    body,
    timestamp: new Date().toISOString(),
    read: false,
  }
  alerts.unshift(newAlert)
  saveEmailAlerts(userId, alerts.slice(0, 50)) // Keep last 50
  return newAlert
}

export function markEmailRead(userId: string, alertId: string): void {
  const alerts = getEmailAlerts(userId)
  const updated = alerts.map(a => a.id === alertId ? { ...a, read: true } : a)
  saveEmailAlerts(userId, updated)
}

/**
 * Request browser notification permission
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  const result = await Notification.requestPermission()
  return result === 'granted'
}

/**
 * Show a browser push notification
 */
export function showPushNotification(title: string, body: string, icon?: string): void {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  new Notification(title, {
    body,
    icon: icon || '/vite.svg',
    badge: '/vite.svg',
    tag: 'deu-bank-' + Date.now(),
  })
}

/**
 * Trigger alerts for a transaction (call this after any transaction)
 */
export function triggerTransactionAlerts(
  userId: string,
  userEmail: string,
  type: 'credit' | 'debit',
  amount: number,
  description: string
): void {
  const settings = getAlertSettings(userId)

  // Push notification
  if (settings.pushEnabled && settings.transferAlerts) {
    const title = type === 'credit' ? '💰 Money Received' : '💸 Payment Sent'
    const body = `${type === 'credit' ? '+' : '-'}$${amount.toFixed(2)} — ${description}`
    showPushNotification(title, body)
  }

  // Email alert for large transactions
  if (settings.emailEnabled && amount >= settings.largeTransactionThreshold) {
    const subject = `⚠️ Large Transaction Alert — $${amount.toFixed(2)}`
    const body = [
      `Dear Customer,`,
      ``,
      `A ${type === 'credit' ? 'credit' : 'debit'} transaction of $${amount.toFixed(2)} has been processed on your account.`,
      ``,
      `Details: ${description}`,
      `Date: ${new Date().toLocaleString()}`,
      ``,
      `If you did not authorize this transaction, please contact DEU Bank support immediately.`,
      ``,
      `— DEU Bank Security Team`,
    ].join('\n')

    addEmailAlert(userId, userEmail, subject, body)
  }
}

/**
 * Trigger login alert
 */
export function triggerLoginAlert(userId: string, userEmail: string): void {
  const settings = getAlertSettings(userId)
  if (!settings.loginAlerts) return

  if (settings.pushEnabled) {
    showPushNotification('🔐 New Login', 'Your DEU Bank account was accessed just now.')
  }

  if (settings.emailEnabled) {
    const subject = '🔐 New Login to Your DEU Bank Account'
    const body = [
      `Dear Customer,`,
      ``,
      `A new login to your DEU Bank account was detected.`,
      ``,
      `Time: ${new Date().toLocaleString()}`,
      `Device: ${navigator.userAgent.includes('Mac') ? 'MacBook' : 'Desktop'}`,
      `Browser: ${navigator.userAgent.includes('Chrome') ? 'Chrome' : navigator.userAgent.includes('Safari') ? 'Safari' : 'Browser'}`,
      ``,
      `If this wasn't you, please change your password immediately.`,
      ``,
      `— DEU Bank Security Team`,
    ].join('\n')

    addEmailAlert(userId, userEmail, subject, body)
  }
}
