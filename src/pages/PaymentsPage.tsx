import { useCurrency } from '../contexts/CurrencyContext'
import { useState } from 'react'
import { Zap, Droplets, Wifi, Smartphone, Tv, Car, GraduationCap, Heart, Check } from 'lucide-react'
import { UserProfile, formatCurrency, addTransaction, getCurrentUser } from '../utils/database'

interface PaymentsPageProps {
  user: UserProfile
  refreshUser: () => void
}

const billCategories = [
  { icon: Zap, label: 'Electricity', color: '#f59e0b' },
  { icon: Droplets, label: 'Water', color: '#3b82f6' },
  { icon: Wifi, label: 'Internet', color: '#8b5cf6' },
  { icon: Smartphone, label: 'Mobile', color: '#10b981' },
  { icon: Tv, label: 'Cable TV', color: '#ef4444' },
  { icon: Car, label: 'Insurance', color: '#6366f1' },
  { icon: GraduationCap, label: 'Education', color: '#f97316' },
  { icon: Heart, label: 'Healthcare', color: '#ec4899' },
]

export default function PaymentsPage({ user, refreshUser }: PaymentsPageProps) {
  const _t = useCurrency().tick
  const [selectedBill, setSelectedBill] = useState<string | null>(null)
  const [amount, setAmount] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [paymentAccount, setPaymentAccount] = useState(user.accounts[0]?.id || '')

  const currentUser = getCurrentUser() || user
  const paymentHistory = currentUser.transactions.filter(t =>
    t.type === 'debit' && t.category !== 'Transfer' && t.category !== 'Shopping'
  )

  const handlePayment = () => {
    setError('')
    setSuccess('')
    if (!selectedBill) { setError('Select a bill category'); return }
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) { setError('Enter a valid amount'); return }

    const result = addTransaction(user.id, paymentAccount, {
      type: 'debit',
      amount: amt,
      description: `${selectedBill} Bill Payment${accountNumber ? ` - ${accountNumber}` : ''}`,
      category: selectedBill,
    })

    if (result) {
      setSuccess(`Paid ${formatCurrency(amt)} for ${selectedBill}`)
      setAmount('')
      setAccountNumber('')
      setSelectedBill(null)
      refreshUser()
      setTimeout(() => setSuccess(''), 3000)
    } else {
      setError('Insufficient balance')
    }
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Bill Payments</h1>
        <p>Pay your bills quickly and securely</p>
      </div>

      {/* Bill Categories */}
      <div className="bill-categories-grid">
        {billCategories.map(bill => (
          <div
            key={bill.label}
            className={`bill-category-card ${selectedBill === bill.label ? 'selected' : ''}`}
            onClick={() => setSelectedBill(bill.label)}
          >
            <div className="bcc-icon" style={{ background: `${bill.color}15`, color: bill.color }}>
              <bill.icon size={22} />
            </div>
            <span>{bill.label}</span>
            {selectedBill === bill.label && <Check size={14} className="bcc-check" />}
          </div>
        ))}
      </div>

      <div className="payment-layout">
        {/* Payment Form */}
        <div className="payment-form-card">
          <h3>Make Payment</h3>
          {selectedBill ? (
            <div className="pf-form">
              <div className="pf-selected">
                Paying: <strong>{selectedBill}</strong>
              </div>
              <div className="pf-field">
                <label>From Account</label>
                <select value={paymentAccount} onChange={(e) => setPaymentAccount(e.target.value)}>
                  {currentUser.accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.name} ({formatCurrency(acc.balance)})</option>
                  ))}
                </select>
              </div>
              <div className="pf-field">
                <label>Bill Account / Reference Number</label>
                <input type="text" placeholder="Enter account or reference number" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
              </div>
              <div className="pf-field">
                <label>Amount</label>
                <input type="number" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} min="0" step="0.01" />
              </div>
              {error && <p className="pf-error">{error}</p>}
              {success && <p className="pf-success"><Check size={14} /> {success}</p>}
              <button className="pf-submit" onClick={handlePayment}>Pay Now</button>
            </div>
          ) : (
            <p className="pf-hint">Select a bill category above to make a payment</p>
          )}
        </div>

        {/* Payment History */}
        <div className="payment-history-card">
          <h3>Payment History</h3>
          {paymentHistory.length === 0 ? (
            <p className="no-payments">No payments made yet</p>
          ) : (
            <div className="payment-history-list">
              {paymentHistory.slice(0, 10).map(tx => (
                <div key={tx.id} className="ph-item">
                  <div className="ph-info">
                    <span className="ph-desc">{tx.description}</span>
                    <span className="ph-date">{new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  </div>
                  <span className="ph-amount">-{formatCurrency(tx.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
