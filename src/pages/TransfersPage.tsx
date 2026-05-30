import { useState } from 'react'
import {
  Send, ArrowLeftRight, Plus, Building2, User, Smartphone,
  Clock, RotateCcw, Check, Zap, Shield, CreditCard, ArrowDownLeft
} from 'lucide-react'
import {
  UserProfile, formatCurrency, transferBetweenAccounts,
  addTransaction, updateUser, getCurrentUser,
  transferToUser, maskAccountNumber, findUserByAccountNumber, formatAccountNumber
} from '../utils/database'

interface TransfersPageProps {
  user: UserProfile
  refreshUser: () => void
}

export default function TransfersPage({ user, refreshUser }: TransfersPageProps) {
  const [activeTab, setActiveTab] = useState<'transfer' | 'own' | 'beneficiaries' | 'scheduled' | 'history'>('transfer')
  const [transferTo, setTransferTo] = useState<'bank' | 'deu' | 'own' | 'mobile'>('deu')

  // Transfer form
  const [fromAccount, setFromAccount] = useState(user.accounts[0]?.id || '')
  const [recipientName, setRecipientName] = useState('')
  const [recipientAccount, setRecipientAccount] = useState('')
  const [recipientBank, setRecipientBank] = useState('')
  const [amount, setAmount] = useState('')
  const [when, setWhen] = useState<'now' | 'later' | 'recurring'>('now')
  const [purpose, setPurpose] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [foundRecipient, setFoundRecipient] = useState<UserProfile | null>(null)

  // Own transfer
  const [ownFrom, setOwnFrom] = useState(user.accounts[0]?.id || '')
  const [ownTo, setOwnTo] = useState(user.accounts[1]?.id || '')
  const [ownAmount, setOwnAmount] = useState('')
  const [ownError, setOwnError] = useState('')
  const [ownSuccess, setOwnSuccess] = useState('')

  const currentUser = getCurrentUser() || user
  const fromAcc = currentUser.accounts.find(a => a.id === fromAccount)
  const transferHistory = currentUser.transactions.filter(t => t.category === 'Transfer')

  // Look up recipient by account number
  const lookupRecipient = (acctNum: string) => {
    const trimmed = acctNum.trim().replace(/\s/g, '')
    if (trimmed.length < 6) { setFoundRecipient(null); return }
    const result = findUserByAccountNumber(trimmed)
    if (result) {
      setFoundRecipient(result.user)
      setRecipientName(`${result.user.firstName} ${result.user.lastName}`)
    } else {
      setFoundRecipient(null)
      setRecipientName('')
    }
  }

  const handleTransfer = () => {
    setError(''); setSuccess('')
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) { setError('Enter a valid amount'); return }
    if (!recipientName.trim()) { setError('Enter recipient name'); return }
    if (!recipientAccount.trim()) { setError('Enter recipient account number'); return }

    const trimmedAcct = recipientAccount.trim().replace(/\s/g, '')

    // DEU Bank internal transfer
    if (transferTo === 'deu') {
      const result = transferToUser(
        user.id,
        fromAccount,
        trimmedAcct,
        amt,
        purpose || 'DEU Bank Transfer'
      )
      if (result) {
        setSuccess(`Sent ${formatCurrency(amt)} to ${recipientName}`)
        setAmount(''); setRecipientName(''); setRecipientAccount(''); setFoundRecipient(null)
        refreshUser()
        setTimeout(() => setSuccess(''), 4000)
      } else {
        setError('Transfer failed. Check account number and balance.')
      }
      return
    }

    // External / simulated bank transfer
    const result = addTransaction(user.id, fromAccount, {
      type: 'debit', amount: amt,
      description: `Transfer to ${recipientName} (${transferTo === 'bank' ? 'External Bank' : 'Mobile'})`,
      category: 'Transfer', recipient: recipientName,
    })
    if (result) {
      setSuccess(`Sent ${formatCurrency(amt)} to ${recipientName}`)
      setAmount(''); setRecipientName(''); setRecipientAccount('')
      refreshUser()
      setTimeout(() => setSuccess(''), 4000)
    } else { setError('Insufficient balance') }
  }

  const handleOwnTransfer = () => {
    setOwnError(''); setOwnSuccess('')
    const amt = parseFloat(ownAmount)
    if (!amt || amt <= 0) { setOwnError('Enter a valid amount'); return }
    if (ownFrom === ownTo) { setOwnError('Select different accounts'); return }
    const result = transferBetweenAccounts(user.id, ownFrom, ownTo, amt, 'Own transfer')
    if (result) {
      setOwnSuccess(`Transferred ${formatCurrency(amt)}`)
      setOwnAmount('')
      refreshUser()
      setTimeout(() => setOwnSuccess(''), 3000)
    } else { setOwnError('Insufficient balance') }
  }

  const handleAddBeneficiary = () => {
    if (!recipientName || !recipientAccount) return
    const contacts = [...(currentUser.contacts || []), {
      id: Date.now().toString(36), name: recipientName,
      accountNumber: recipientAccount, bank: recipientBank || 'DEU Bank',
    }]
    updateUser(user.id, { contacts })
    refreshUser()
    setRecipientName(''); setRecipientAccount(''); setRecipientBank('')
  }

  const tabs = [
    { id: 'transfer', label: 'Transfer Money' },
    { id: 'own', label: 'Own Accounts' },
    { id: 'beneficiaries', label: 'Beneficiaries' },
    { id: 'scheduled', label: 'Scheduled' },
    { id: 'history', label: 'History' },
  ]

  const myAccountNumbers = currentUser.accounts.map(a => ({
    name: a.name,
    number: a.rawNumber || a.number
  }))

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Transfers</h1>
        <p>Send money to other DEU Bank users, external accounts, or between your own accounts.</p>
      </div>

      {/* My Account Numbers Banner */}
      <div style={{
        background: 'var(--bg-white)', border: '1px solid var(--border-color)',
        borderRadius: 12, padding: '14px 18px', marginBottom: 20,
        display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center'
      }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-dark)' }}>
          My Account Numbers:
        </span>
        {myAccountNumbers.map((item, idx) => (
          <span key={idx} style={{
            fontSize: 12, fontFamily: 'monospace', background: 'var(--bg-light)',
            padding: '4px 10px', borderRadius: 6, color: 'var(--text-dark)',
            display: 'flex', alignItems: 'center', gap: 8
          }}>
            <strong>{item.name}:</strong> {formatAccountNumber(item.number)}
            <button
              style={{ fontSize: 10, padding: '2px 6px', cursor: 'pointer', border: '1px solid var(--border-color)', borderRadius: 4, background: 'var(--bg-white)' }}
              onClick={() => { navigator.clipboard.writeText(item.number); alert(item.name + ' number copied') }}
            >
              Copy
            </button>
          </span>
        ))}
      </div>

      {/* Tabs */}
      <div className="settings-tabs" style={{ marginBottom: 24 }}>
        {tabs.map(tab => (
          <button key={tab.id} className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id as any)}>{tab.label}</button>
        ))}
      </div>

      <div className="transfer-page-layout">
        {/* Main */}
        <div className="transfer-main">
          {activeTab === 'transfer' && (
            <div className="transfer-form-v2">
              {/* Step 1: From */}
              <div className="tf-step">
                <span className="tf-step-num">1. From Account</span>
                <div className="tf-account-select">
                  <div className="tf-acc-icon"><CreditCard size={18} /></div>
                  <select value={fromAccount} onChange={(e) => setFromAccount(e.target.value)} className="tf-acc-dropdown">
                    {currentUser.accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} {formatAccountNumber(acc.rawNumber || acc.number)} — {formatCurrency(acc.balance)}
                      </option>
                    ))}
                  </select>
                  <div className="tf-acc-balance">
                    <span>{fromAcc ? formatCurrency(fromAcc.balance) : '$0.00'}</span>
                    <small>Available Balance</small>
                  </div>
                </div>
              </div>

              {/* Step 2: To */}
              <div className="tf-step">
                <span className="tf-step-num">2. To</span>
                <div className="tf-to-options">
                  <button className={`tf-to-btn ${transferTo === 'deu' ? 'active' : ''}`} onClick={() => setTransferTo('deu')}>
                    <Building2 size={14} /> DEU Bank User
                  </button>
                  <button className={`tf-to-btn ${transferTo === 'bank' ? 'active' : ''}`} onClick={() => setTransferTo('bank')}>
                    <Building2 size={14} /> External Bank
                  </button>
                  <button className={`tf-to-btn ${transferTo === 'own' ? 'active' : ''}`} onClick={() => { setTransferTo('own'); setActiveTab('own') }}>
                    <ArrowLeftRight size={14} /> Own Account
                  </button>
                  <button className={`tf-to-btn ${transferTo === 'mobile' ? 'active' : ''}`} onClick={() => setTransferTo('mobile')}>
                    <Smartphone size={14} /> Mobile Number
                  </button>
                </div>

                {transferTo === 'deu' && (
                  <>
                    <div className="tf-field-group">
                      <label>Recipient Account Number</label>
                      <input
                        type="text"
                        placeholder="Enter 14-digit DEU Bank account number"
                        value={recipientAccount}
                        onChange={(e) => { setRecipientAccount(e.target.value); lookupRecipient(e.target.value) }}
                      />
                      {foundRecipient ? (
                        <p style={{ fontSize: 12, color: '#16a34a', marginTop: 4 }}>
                          <Check size={12} style={{ display: 'inline', verticalAlign: 'middle' }} /> Found: {foundRecipient.firstName} {foundRecipient.lastName}
                        </p>
                      ) : recipientAccount.length > 6 ? (
                        <p style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>
                          Account not found in DEU Bank
                        </p>
                      ) : null}
                    </div>
                    <div className="tf-field-group">
                      <label>Recipient Name</label>
                      <input type="text" placeholder="Auto-filled or enter name" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
                    </div>
                  </>
                )}

                {(transferTo === 'bank' || transferTo === 'mobile') && (
                  <>
                    <div className="tf-field-group">
                      <label>Beneficiary</label>
                      <input type="text" placeholder="Recipient name" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
                    </div>
                    <div className="tf-field-group">
                      <label>Account Number</label>
                      <input type="text" placeholder="Enter account number" value={recipientAccount} onChange={(e) => setRecipientAccount(e.target.value)} />
                    </div>
                    {transferTo === 'bank' && (
                      <div className="tf-field-group">
                        <label>Bank Name</label>
                        <input type="text" placeholder="e.g., KB Bank, Shinhan Bank" value={recipientBank} onChange={(e) => setRecipientBank(e.target.value)} />
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Step 3: Amount */}
              <div className="tf-step">
                <span className="tf-step-num">3. Amount</span>
                <div className="tf-amount-input">
                  <input type="number" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} min="0" step="0.01" />
                  <span className="tf-currency">USD</span>
                  <button className="tf-max-btn" onClick={() => setAmount(String(fromAcc?.balance || 0))}>Max</button>
                </div>
                <p className="tf-available">Available Balance: {fromAcc ? formatCurrency(fromAcc.balance) : '$0.00'}</p>
              </div>

              {/* Step 4: When */}
              <div className="tf-step">
                <span className="tf-step-num">4. When</span>
                <div className="tf-when-options">
                  <button className={`tf-when-btn ${when === 'now' ? 'active' : ''}`} onClick={() => setWhen('now')}>
                    <Zap size={14} /> Now
                  </button>
                  <button className={`tf-when-btn ${when === 'later' ? 'active' : ''}`} onClick={() => setWhen('later')}>
                    <Clock size={14} /> Schedule Later
                  </button>
                  <button className={`tf-when-btn ${when === 'recurring' ? 'active' : ''}`} onClick={() => setWhen('recurring')}>
                    <RotateCcw size={14} /> Recurring
                  </button>
                </div>
              </div>

              {/* Step 5: Purpose */}
              <div className="tf-step">
                <span className="tf-step-num">5. Transfer Purpose <small>(Optional)</small></span>
                <select className="tf-purpose-select" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                  <option value="">Choose purpose</option>
                  <option>Family Support</option>
                  <option>Rent Payment</option>
                  <option>Business</option>
                  <option>Education</option>
                  <option>Other</option>
                </select>
              </div>

              {error && <p className="tf-error">{error}</p>}
              {success && <p className="tf-success"><Check size={14} /> {success}</p>}

              <button className="tf-review-btn" onClick={handleTransfer}>
                {transferTo === 'deu' ? 'Send to DEU Bank User' : 'Review Transfer'}
              </button>

              <div className="tf-info-banner">
                <Shield size={18} />
                <div>
                  <strong>Important Information</strong>
                  <p>✓ DEU Bank transfers are instant and free between users.</p>
                  <p>✓ External bank transfers are simulated and deducted from your balance.</p>
                  <p>✓ Transfers cannot be reversed. Double-check account numbers.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'own' && (
            <div className="transfer-form-v2">
              <h3 style={{ marginBottom: 16 }}>Transfer Between Own Accounts</h3>
              <div className="tf-field-group">
                <label>From</label>
                <select value={ownFrom} onChange={(e) => setOwnFrom(e.target.value)}>
                  {currentUser.accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} {formatAccountNumber(acc.rawNumber || acc.number)} — {formatCurrency(acc.balance)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="tf-field-group">
                <label>To</label>
                <select value={ownTo} onChange={(e) => setOwnTo(e.target.value)}>
                  {currentUser.accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} {formatAccountNumber(acc.rawNumber || acc.number)} — {formatCurrency(acc.balance)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="tf-field-group">
                <label>Amount</label>
                <input type="number" placeholder="0.00" value={ownAmount} onChange={(e) => setOwnAmount(e.target.value)} />
              </div>
              {ownError && <p className="tf-error">{ownError}</p>}
              {ownSuccess && <p className="tf-success"><Check size={14} /> {ownSuccess}</p>}
              <button className="tf-review-btn" onClick={handleOwnTransfer}>Transfer Now</button>
            </div>
          )}

          {activeTab === 'beneficiaries' && (
            <div className="transfer-form-v2">
              <h3 style={{ marginBottom: 16 }}>Manage Beneficiaries</h3>
              {(currentUser.contacts || []).length === 0 ? (
                <p style={{ color: 'var(--text-light)', marginBottom: 16 }}>No saved beneficiaries yet.</p>
              ) : (
                <div className="beneficiary-list">
                  {currentUser.contacts.map(c => (
                    <div key={c.id} className="beneficiary-row">
                      <div className="ben-avatar">{c.name.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
                      <div className="ben-info">
                        <span className="ben-name">{c.name}</span>
                        <span className="ben-detail">{c.bank} • {c.accountNumber}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <h4 style={{ marginTop: 20, marginBottom: 12, fontSize: 14 }}>Add New Beneficiary</h4>
              <div className="tf-field-group"><label>Name</label><input type="text" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Full name" /></div>
              <div className="tf-field-group"><label>Account Number</label><input type="text" value={recipientAccount} onChange={(e) => setRecipientAccount(e.target.value)} placeholder="Account number" /></div>
              <div className="tf-field-group"><label>Bank</label><input type="text" value={recipientBank} onChange={(e) => setRecipientBank(e.target.value)} placeholder="Bank name" /></div>
              <button className="tf-review-btn" style={{ marginTop: 12 }} onClick={handleAddBeneficiary}>Save Beneficiary</button>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="transfer-form-v2">
              <h3 style={{ marginBottom: 16 }}>Transfer History</h3>
              {transferHistory.length === 0 ? (
                <div className="empty-box"><p>No transfers yet</p></div>
              ) : (
                <div className="tx-list-v2">
                  {transferHistory.map(tx => (
                    <div key={tx.id} className="tx-item-v2">
                      <div className="txv2-icon-wrap">
                        <div className={`txv2-icon ${tx.type}`}>
                          {tx.type === 'credit' ? <ArrowDownLeft size={16} /> : <Send size={16} />}
                        </div>
                      </div>
                      <div className="txv2-info">
                        <span className="txv2-name">{tx.description}</span>
                        <span className="txv2-cat">{new Date(tx.date).toLocaleDateString()}</span>
                      </div>
                      <div className={`txv2-amount ${tx.type}`}>
                        {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'scheduled' && (
            <div className="transfer-form-v2">
              <div className="empty-box"><p>No scheduled transfers. Use "Schedule Later" when making a transfer.</p></div>
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="transfer-right-sidebar">
          {/* Quick Transfer */}
          <div className="aside-card">
            <div className="aside-card-header"><h4>Quick Transfer</h4></div>
            <div className="quick-transfer-avatars">
              {(currentUser.contacts || []).slice(0, 3).map(c => (
                <div key={c.id} className="qt-avatar-item" onClick={() => { setActiveTab('transfer'); setTransferTo('deu'); setRecipientAccount(c.accountNumber); setRecipientName(c.name); lookupRecipient(c.accountNumber) }}>
                  <div className="qt-avatar">{c.name.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
                  <span>{c.name.split(' ')[0]}</span>
                </div>
              ))}
              <div className="qt-avatar-item" onClick={() => setActiveTab('beneficiaries')}>
                <div className="qt-avatar add"><Plus size={16} /></div>
                <span>Add New</span>
              </div>
            </div>
          </div>

          {/* Recent Transfers */}
          <div className="aside-card">
            <div className="aside-card-header"><h4>Recent Transfers</h4></div>
            {transferHistory.length === 0 ? (
              <p style={{ fontSize: 12, color: 'var(--text-light)', textAlign: 'center', padding: '12px 0' }}>No transfers yet</p>
            ) : (
              <div className="recent-list">
                {transferHistory.slice(0, 5).map(tx => (
                  <div key={tx.id} className="recent-item">
                    <div className="ri-avatar">{tx.description.slice(12, 14).toUpperCase()}</div>
                    <div className="ri-info">
                      <span className="ri-name">{tx.recipient || tx.description.replace('Transfer to ', '').split(':')[0]}</span>
                      <span className="ri-date">{new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                    <span className="ri-amount">{tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Daily Limit */}
          <div className="aside-card">
            <div className="aside-card-header"><h4>Daily Transfer Limit</h4></div>
            <div className="limit-display">
              <div className="limit-labels"><span>Used</span><span>Limit</span></div>
              <div className="limit-values-row">
                <span>{formatCurrency(transferHistory.filter(t => new Date(t.date).toDateString() === new Date().toDateString()).reduce((s, t) => s + t.amount, 0))}</span>
                <span>{formatCurrency(50000)}</span>
              </div>
              <div className="limit-bar"><div className="limit-fill" style={{ width: '12%' }}></div></div>
              <span className="limit-percent">12% Used</span>
            </div>
          </div>

          {/* Security */}
          <div className="aside-card aside-security">
            <Shield size={20} />
            <div>
              <strong>Your security is our priority</strong>
              <p>All transfers are encrypted and monitored 24/7 to keep your money safe.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
