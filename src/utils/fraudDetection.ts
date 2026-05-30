/**
 * Fraud detection - alerts on unusual spending patterns.
 */

import { Transaction } from './database'

export interface FraudAlert {
  id: string
  type: 'large_transaction' | 'rapid_spending' | 'unusual_location' | 'new_recipient'
  message: string
  severity: 'low' | 'medium' | 'high'
  transactionId?: string
  timestamp: string
  dismissed: boolean
}

const FRAUD_KEY = 'deu_fraud_alerts'

export function getFraudAlerts(userId: string): FraudAlert[] {
  const data = localStorage.getItem(`${FRAUD_KEY}_${userId}`)
  return data ? JSON.parse(data) : []
}

export function saveFraudAlerts(userId: string, alerts: FraudAlert[]): void {
  localStorage.setItem(`${FRAUD_KEY}_${userId}`, JSON.stringify(alerts))
}

export function dismissAlert(userId: string, alertId: string): void {
  const alerts = getFraudAlerts(userId)
  const updated = alerts.map(a => a.id === alertId ? { ...a, dismissed: true } : a)
  saveFraudAlerts(userId, updated)
}

/**
 * Analyze a new transaction for fraud patterns.
 * Returns any new alerts generated.
 */
export function analyzeTransaction(
  userId: string,
  transaction: { amount: number; type: string; description: string; category: string },
  recentTransactions: Transaction[]
): FraudAlert[] {
  const newAlerts: FraudAlert[] = []
  const alerts = getFraudAlerts(userId)

  // 1. Large transaction (> $2000 single transaction)
  if (transaction.amount > 2000 && transaction.type === 'debit') {
    newAlerts.push({
      id: Date.now().toString(36) + 'a',
      type: 'large_transaction',
      message: `Large transaction detected: $${transaction.amount.toFixed(2)} — ${transaction.description}`,
      severity: transaction.amount > 5000 ? 'high' : 'medium',
      timestamp: new Date().toISOString(),
      dismissed: false,
    })
  }

  // 2. Rapid spending (> 5 transactions in last hour)
  const lastHour = recentTransactions.filter(t => {
    const diff = Date.now() - new Date(t.date).getTime()
    return diff < 3600000 && t.type === 'debit'
  })
  if (lastHour.length >= 5) {
    const existing = alerts.find(a => a.type === 'rapid_spending' && !a.dismissed && (Date.now() - new Date(a.timestamp).getTime()) < 3600000)
    if (!existing) {
      newAlerts.push({
        id: Date.now().toString(36) + 'b',
        type: 'rapid_spending',
        message: `Unusual activity: ${lastHour.length} transactions in the last hour`,
        severity: 'medium',
        timestamp: new Date().toISOString(),
        dismissed: false,
      })
    }
  }

  // 3. New recipient (first time sending to this description)
  if (transaction.type === 'debit' && transaction.category === 'Transfer') {
    const previousRecipients = recentTransactions
      .filter(t => t.category === 'Transfer')
      .map(t => t.description)
    if (!previousRecipients.includes(transaction.description) && recentTransactions.length > 5) {
      newAlerts.push({
        id: Date.now().toString(36) + 'c',
        type: 'new_recipient',
        message: `First-time transfer: ${transaction.description}`,
        severity: 'low',
        timestamp: new Date().toISOString(),
        dismissed: false,
      })
    }
  }

  if (newAlerts.length > 0) {
    saveFraudAlerts(userId, [...newAlerts, ...alerts].slice(0, 50))
  }

  return newAlerts
}
