import { useState, useMemo } from 'react'
import {
  Plus, Search, Filter, ArrowDownLeft, ArrowUpRight,
  Wallet, TrendingDown, TrendingUp, Calendar, X
} from 'lucide-react'
import {
  UserProfile, Transaction, addTransaction, formatCurrency
} from '../utils/database'

interface TransactionsPageProps {
  user: UserProfile
  refreshUser: () => void
}

const EXPENSE_CATEGORIES = [
  'Food','Transport','Rent','Utilities','Shopping',
  'Entertainment','Healthcare','Education','Bills','Other'
]
const INCOME_CATEGORIES = [
  'Salary','Part-time','Gift','Refund','Deposit','Other'
]

export default function TransactionsPage({ user, refreshUser }: TransactionsPageProps) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [filterType, setFilterType] = useState<'all'|'credit'|'debit'>('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateRange, setDateRange] = useState<'all'|'week'|'month'>('all')

  // Form state
  const [formType, setFormType] = useState<'debit'|'credit'>('debit')
  const [formAmount, setFormAmount] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formCategory, setFormCategory] = useState('Food')
  const [formAccount, setFormAccount] = useState(user.accounts[0]?.id || '')
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')

  const allTx = user.transactions

  const filtered = useMemo(() => {
    let list = [...allTx]
    if (filterType !== 'all') list = list.filter(t => t.type === filterType)
    if (filterCategory !== 'all') list = list.filter(t => t.category === filterCategory)
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      list = list.filter(t =>
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      )
    }
    if (dateRange !== 'all') {
      const now = new Date()
      const cutoff = new Date()
      if (dateRange === 'week') cutoff.setDate(now.getDate() - 7)
      if (dateRange === 'month') cutoff.setMonth(now.getMonth() - 1)
      list = list.filter(t => new Date(t.date) >= cutoff)
    }
    return list
  }, [allTx, filterType, filterCategory, searchQuery, dateRange])

  const totals = useMemo(() => {
    const income = filtered.filter(t => t.type === 'credit').reduce((s, t) => s + t.amount, 0)
    const expense = filtered.filter(t => t.type === 'debit').reduce((s, t) => s + t.amount, 0)
    return { income, expense, net: income - expense }
  }, [filtered])

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.filter(t => t.type === 'debit').forEach(t => {
      map[t.category] = (map[t.category] || 0) + t.amount
    })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [filtered])

  const handleAdd = () => {
    setFormError('')
    setFormSuccess('')
    const amount = parseFloat(formAmount)
    if (!amount || amount <= 0) {
      setFormError('Enter a valid amount')
      return
    }
    if (!formDesc.trim()) {
      setFormError('Enter a description')
      return
    }
    const result = addTransaction(user.id, formAccount, {
      type: formType,
      amount,
      description: formDesc.trim(),
      category: formCategory,
    })
    if (result) {
      setFormSuccess(`${formType === 'credit' ? 'Added' : 'Deducted'} ${formatCurrency(amount)}`)
      setFormAmount('')
      setFormDesc('')
      refreshUser()
      setTimeout(() => {
        setShowAddModal(false)
        setFormSuccess('')
      }, 1200)
    } else {
      setFormError('Failed to add transaction (insufficient balance?)')
    }
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  const uniqueCategories = Array.from(new Set(allTx.map(t => t.category)))

  return (
    <div className="page-content">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1>Transactions</h1>
          <p>Track every won. Manually log your KB Bank notifications here.</p>
        </div>
        <button className="primary-action-btn" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> Add Transaction
        </button>
      </div>

      {/* Summary Cards */}
      <div className="summary-cards-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <div className="summary-card" style={{ background: 'var(--bg-white)', border: '1px solid var(--border-color)', borderRadius: 12, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a' }}>
              <TrendingUp size={18} />
            </div>
            <span style={{ fontSize: 13, color: 'var(--text-gray)' }}>Total Income</span>
          </div>
          <h3 style={{ fontSize: 22, fontWeight: 800, color: '#16a34a' }}>{formatCurrency(totals.income)}</h3>
        </div>
        <div className="summary-card" style={{ background: 'var(--bg-white)', border: '1px solid var(--border-color)', borderRadius: 12, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626' }}>
              <TrendingDown size={18} />
            </div>
            <span style={{ fontSize: 13, color: 'var(--text-gray)' }}>Total Expenses</span>
          </div>
          <h3 style={{ fontSize: 22, fontWeight: 800, color: '#dc2626' }}>{formatCurrency(totals.expense)}</h3>
        </div>
        <div className="summary-card" style={{ background: 'var(--bg-white)', border: '1px solid var(--border-color)', borderRadius: 12, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
              <Wallet size={18} />
            </div>
            <span style={{ fontSize: 13, color: 'var(--text-gray)' }}>Net Balance</span>
          </div>
          <h3 style={{ fontSize: 22, fontWeight: 800, color: totals.net >= 0 ? '#16a34a' : '#dc2626' }}>{formatCurrency(totals.net)}</h3>
        </div>
      </div>

      <div className="transactions-page-layout" style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 24 }}>
        {/* Main */}
        <div className="transactions-main">
          {/* Filters */}
          <div className="tx-filters">
            <div className="tx-search">
              <Search size={14} />
              <input
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <select className="tx-filter-select" value={filterType} onChange={e => setFilterType(e.target.value as any)}>
              <option value="all">All Types</option>
              <option value="credit">Income</option>
              <option value="debit">Expense</option>
            </select>
            <select className="tx-filter-select" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
              <option value="all">All Categories</option>
              {uniqueCategories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="tx-filter-select" value={dateRange} onChange={e => setDateRange(e.target.value as any)}>
              <option value="all">All Time</option>
              <option value="week">Last 7 Days</option>
              <option value="month">Last 30 Days</option>
            </select>
          </div>

          {/* List */}
          <div className="tx-list-v2">
            {filtered.length === 0 ? (
              <div className="empty-box">
                <p>No transactions yet.</p>
                <p style={{ fontSize: 12, marginTop: 4 }}>Tap "Add Transaction" to log your first KB Bank notification.</p>
              </div>
            ) : (
              filtered.map(tx => (
                <div className="tx-item-v2" key={tx.id}>
                  <div className="txv2-icon-wrap">
                    <div className={`txv2-icon ${tx.type}`}>
                      {tx.type === 'credit' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                    </div>
                  </div>
                  <div className="txv2-info">
                    <span className="txv2-name">{tx.description}</span>
                    <span className="txv2-cat">{tx.category}</span>
                  </div>
                  <span className="txv2-date">{formatDate(tx.date)}</span>
                  <span className="txv2-type" style={{ textTransform: 'capitalize' }}>{tx.type}</span>
                  <span className={`txv2-amount ${tx.type}`}>
                    {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="transactions-sidebar" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Top Categories */}
          <div className="aside-card">
            <h4>Top Spending Categories</h4>
            {categoryTotals.length === 0 ? (
              <p style={{ fontSize: 12, color: 'var(--text-light)' }}>No expense data yet.</p>
            ) : (
              <div className="summary-rows" style={{ marginTop: 8 }}>
                {categoryTotals.slice(0, 5).map(([cat, amt]) => (
                  <div className="summary-row" key={cat}>
                    <span>{cat}</span>
                    <strong>{formatCurrency(amt)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tip */}
          <div className="aside-card" style={{ background: 'var(--bg-light)' }}>
            <h4 style={{ marginBottom: 6 }}>How to use</h4>
            <p style={{ fontSize: 12, color: 'var(--text-gray)', lineHeight: 1.5 }}>
              1. Check your KB Star Banking app<br/>
              2. Tap "Add Transaction" here<br/>
              3. Enter amount & category<br/>
              4. Watch your spending trends
            </p>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3>Add Transaction</h3>
              <button className="icon-btn" onClick={() => setShowAddModal(false)}><X size={18} /></button>
            </div>
            <p className="modal-subtitle">Log a KB Bank notification manually</p>

            <div className="modal-form">
              {/* Type toggle */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <button
                  className={`tf-to-btn ${formType === 'debit' ? 'active' : ''}`}
                  onClick={() => { setFormType('debit'); setFormCategory('Food') }}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <ArrowUpRight size={14} /> Expense
                </button>
                <button
                  className={`tf-to-btn ${formType === 'credit' ? 'active' : ''}`}
                  onClick={() => { setFormType('credit'); setFormCategory('Salary') }}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <ArrowDownLeft size={14} /> Income
                </button>
              </div>

              <label>Account</label>
              <select value={formAccount} onChange={e => setFormAccount(e.target.value)}>
                {user.accounts.map(a => (
                  <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.balance)})</option>
                ))}
              </select>

              <label>Amount</label>
              <div className="tf-amount-input">
                <input
                  type="number"
                  placeholder="0.00"
                  value={formAmount}
                  onChange={e => setFormAmount(e.target.value)}
                  min="0"
                  step="0.01"
                />
                <span className="tf-currency">USD</span>
              </div>

              <label>Description</label>
              <input
                type="text"
                placeholder="e.g., GS25, Part-time pay, etc."
                value={formDesc}
                onChange={e => setFormDesc(e.target.value)}
              />

              <label>Category</label>
              <select value={formCategory} onChange={e => setFormCategory(e.target.value)}>
                {(formType === 'debit' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              {formError && <p className="page-error">{formError}</p>}
              {formSuccess && <p className="page-success">{formSuccess}</p>}

              <div className="modal-actions" style={{ marginTop: 8 }}>
                <button className="modal-btn primary" onClick={handleAdd}>
                  <Plus size={14} /> Add Entry
                </button>
                <button className="modal-btn secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
