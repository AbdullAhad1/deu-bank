/**
 * Transaction dispute system.
 */

export interface Dispute {
  id: string
  userId: string
  transactionId: string
  transactionDesc: string
  transactionAmount: number
  reason: string
  details: string
  status: 'open' | 'reviewing' | 'resolved' | 'rejected'
  createdAt: string
  resolvedAt?: string
  resolution?: string
}

const DISPUTES_KEY = 'deu_disputes'

export function getDisputes(userId: string): Dispute[] {
  const data = localStorage.getItem(`${DISPUTES_KEY}_${userId}`)
  return data ? JSON.parse(data) : []
}

export function saveDisputes(userId: string, disputes: Dispute[]): void {
  localStorage.setItem(`${DISPUTES_KEY}_${userId}`, JSON.stringify(disputes))
}

export function createDispute(userId: string, transactionId: string, transactionDesc: string, transactionAmount: number, reason: string, details: string): Dispute {
  const disputes = getDisputes(userId)
  const newDispute: Dispute = {
    id: Date.now().toString(36),
    userId,
    transactionId,
    transactionDesc,
    transactionAmount,
    reason,
    details,
    status: 'open',
    createdAt: new Date().toISOString(),
  }
  disputes.unshift(newDispute)
  saveDisputes(userId, disputes)

  // Auto-resolve after simulated review (5 seconds for demo)
  setTimeout(() => {
    const current = getDisputes(userId)
    const updated = current.map(d => d.id === newDispute.id ? { ...d, status: 'reviewing' as const } : d)
    saveDisputes(userId, updated)
  }, 5000)

  return newDispute
}

export function resolveDispute(userId: string, disputeId: string, resolution: string, status: 'resolved' | 'rejected'): void {
  const disputes = getDisputes(userId)
  const updated = disputes.map(d => d.id === disputeId ? {
    ...d, status, resolution, resolvedAt: new Date().toISOString()
  } : d)
  saveDisputes(userId, updated)
}
