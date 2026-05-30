/**
 * Recurring payments & scheduled transfers system.
 */

export interface RecurringPayment {
  id: string
  userId: string
  type: 'bill' | 'transfer'
  description: string
  amount: number
  category: string
  frequency: 'weekly' | 'monthly' | 'quarterly'
  nextDate: string
  accountId: string
  recipient?: string
  active: boolean
  createdAt: string
  lastPaid?: string
}

export interface ScheduledTransfer {
  id: string
  userId: string
  fromAccountId: string
  toAccountId?: string
  recipientName?: string
  recipientAccount?: string
  amount: number
  description: string
  scheduledDate: string
  status: 'pending' | 'completed' | 'cancelled'
  createdAt: string
}

export interface MoneyRequest {
  id: string
  fromUserId: string
  fromName: string
  toUserId: string
  toName: string
  amount: number
  description: string
  status: 'pending' | 'paid' | 'declined'
  createdAt: string
}

export interface SplitBill {
  id: string
  creatorId: string
  creatorName: string
  title: string
  totalAmount: number
  participants: { userId: string; name: string; amount: number; paid: boolean }[]
  createdAt: string
}

const RECURRING_KEY = 'deu_recurring'
const SCHEDULED_KEY = 'deu_scheduled'
const REQUESTS_KEY = 'deu_money_requests'
const SPLITS_KEY = 'deu_split_bills'

// Recurring Payments
export function getRecurringPayments(userId: string): RecurringPayment[] {
  const data = localStorage.getItem(`${RECURRING_KEY}_${userId}`)
  return data ? JSON.parse(data) : []
}

export function saveRecurringPayments(userId: string, payments: RecurringPayment[]): void {
  localStorage.setItem(`${RECURRING_KEY}_${userId}`, JSON.stringify(payments))
}

export function addRecurringPayment(userId: string, payment: Omit<RecurringPayment, 'id' | 'userId' | 'createdAt' | 'active'>): RecurringPayment {
  const payments = getRecurringPayments(userId)
  const newPayment: RecurringPayment = {
    ...payment, id: Date.now().toString(36), userId, active: true, createdAt: new Date().toISOString()
  }
  payments.push(newPayment)
  saveRecurringPayments(userId, payments)
  return newPayment
}

// Scheduled Transfers
export function getScheduledTransfers(userId: string): ScheduledTransfer[] {
  const data = localStorage.getItem(`${SCHEDULED_KEY}_${userId}`)
  return data ? JSON.parse(data) : []
}

export function saveScheduledTransfers(userId: string, transfers: ScheduledTransfer[]): void {
  localStorage.setItem(`${SCHEDULED_KEY}_${userId}`, JSON.stringify(transfers))
}

export function addScheduledTransfer(userId: string, transfer: Omit<ScheduledTransfer, 'id' | 'userId' | 'status' | 'createdAt'>): ScheduledTransfer {
  const transfers = getScheduledTransfers(userId)
  const newTransfer: ScheduledTransfer = {
    ...transfer, id: Date.now().toString(36), userId, status: 'pending', createdAt: new Date().toISOString()
  }
  transfers.push(newTransfer)
  saveScheduledTransfers(userId, transfers)
  return newTransfer
}

// Money Requests
export function getMoneyRequests(userId: string): MoneyRequest[] {
  const data = localStorage.getItem(REQUESTS_KEY)
  if (!data) return []
  const all: MoneyRequest[] = JSON.parse(data)
  return all.filter(r => r.fromUserId === userId || r.toUserId === userId)
}

export function addMoneyRequest(request: Omit<MoneyRequest, 'id' | 'status' | 'createdAt'>): MoneyRequest {
  const all = JSON.parse(localStorage.getItem(REQUESTS_KEY) || '[]')
  const newReq: MoneyRequest = { ...request, id: Date.now().toString(36), status: 'pending', createdAt: new Date().toISOString() }
  all.push(newReq)
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(all))
  return newReq
}

export function updateMoneyRequest(requestId: string, status: 'paid' | 'declined'): void {
  const all: MoneyRequest[] = JSON.parse(localStorage.getItem(REQUESTS_KEY) || '[]')
  const updated = all.map(r => r.id === requestId ? { ...r, status } : r)
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(updated))
}

// Split Bills
export function getSplitBills(userId: string): SplitBill[] {
  const data = localStorage.getItem(SPLITS_KEY)
  if (!data) return []
  const all: SplitBill[] = JSON.parse(data)
  return all.filter(s => s.creatorId === userId || s.participants.some(p => p.userId === userId))
}

export function addSplitBill(bill: Omit<SplitBill, 'id' | 'createdAt'>): SplitBill {
  const all = JSON.parse(localStorage.getItem(SPLITS_KEY) || '[]')
  const newBill: SplitBill = { ...bill, id: Date.now().toString(36), createdAt: new Date().toISOString() }
  all.push(newBill)
  localStorage.setItem(SPLITS_KEY, JSON.stringify(all))
  return newBill
}

// Export transactions
export function exportToCSV(transactions: { date: string; description: string; category: string; type: string; amount: number }[]): string {
  const header = 'Date,Description,Category,Type,Amount\n'
  const rows = transactions.map(t =>
    `${new Date(t.date).toLocaleDateString()},${t.description.replace(/,/g, ';')},${t.category},${t.type},${t.type === 'credit' ? '+' : '-'}${t.amount.toFixed(2)}`
  ).join('\n')
  return header + rows
}

export function downloadCSV(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function downloadReceipt(tx: { date: string; description: string; amount: number; type: string; category: string; id: string }): void {
  const receipt = [
    '═══════════════════════════════════════',
    '           DEU BANK - RECEIPT          ',
    '═══════════════════════════════════════',
    '',
    `Transaction ID: ${tx.id}`,
    `Date: ${new Date(tx.date).toLocaleString()}`,
    `Description: ${tx.description}`,
    `Category: ${tx.category}`,
    `Type: ${tx.type === 'credit' ? 'Credit (Received)' : 'Debit (Sent)'}`,
    `Amount: ${tx.type === 'credit' ? '+' : '-'}$${tx.amount.toFixed(2)}`,
    '',
    '───────────────────────────────────────',
    'Thank you for banking with DEU Bank.',
    'For support: support@deubank.com',
    '═══════════════════════════════════════',
  ].join('\n')

  const blob = new Blob([receipt], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `DEU_Receipt_${tx.id}.txt`
  a.click()
  URL.revokeObjectURL(url)
}
