import { useCurrency } from '../contexts/CurrencyContext'
import { useState } from 'react'
import { Link2, Unlink, ArrowLeftRight, Shield, Check, ChevronRight, Building2, RefreshCw, AlertCircle } from 'lucide-react'
import { UserProfile, formatCurrency, addTransaction } from '../utils/database'

interface OpenBankingPageProps {
  user: UserProfile
  refreshUser: () => void
}

interface LinkedBank {
  id: string
  bankCode: string
  bankName: string
  bankNameKr: string
  logo: string
  color: string
  accountNumber: string
  accountType: string
  balance: number
  holderName: string
  connected: boolean
  connectedAt: string
}

const KOREAN_BANKS = [
  {
    code: 'kb', name: 'KB Kookmin', nameKr: 'KB국민은행',
    logo: 'https://logo.clearbit.com/kbstar.com',
    color: '#FFB300',
  },
  {
    code: 'shinhan', name: 'Shinhan Bank', nameKr: '신한은행',
    logo: 'https://logo.clearbit.com/shinhan.com',
    color: '#0046FF',
  },
  {
    code: 'hana', name: 'Hana Bank', nameKr: '하나은행',
    logo: 'https://logo.clearbit.com/hanabank.com',
    color: '#009775',
  },
  {
    code: 'woori', name: 'Woori Bank', nameKr: '우리은행',
    logo: 'https://logo.clearbit.com/wooribank.com',
    color: '#0066B3',
  },
  {
    code: 'nh', name: 'NH NongHyup', nameKr: 'NH농협은행',
    logo: 'https://logo.clearbit.com/nonghyup.com',
    color: '#00A651',
  },
  {
    code: 'kakao', name: 'Kakao Bank', nameKr: '카카오뱅크',
    logo: 'https://logo.clearbit.com/kakaobank.com',
    color: '#FFCD00',
  },
  {
    code: 'toss', name: 'Toss Bank', nameKr: '토스뱅크',
    logo: 'https://logo.clearbit.com/toss.im',
    color: '#0064FF',
  },
]

export default function OpenBankingPage({ user, refreshUser }: OpenBankingPageProps) {
  const _t = useCurrency().tick
  const [activeTab, setActiveTab] = useState<'linked' | 'connect' | 'transfer' | 'history'>('linked')
  const [linkedBanks, setLinkedBanks] = useState<LinkedBank[]>(() => {
    const stored = localStorage.getItem(`deu_openbanking_${user.id}`)
    return stored ? JSON.parse(stored) : []
  })
  const [connecting, setConnecting] = useState<string | null>(null)
  const [connectStep, setConnectStep] = useState(0)

  // Transfer form
  const [transferDirection, setTransferDirection] = useState<'to_external' | 'from_external'>('to_external')
  const [selectedLinkedBank, setSelectedLinkedBank] = useState('')
  const [transferAmount, setTransferAmount] = useState('')
  const [transferNote, setTransferNote] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const saveLinkedBanks = (banks: LinkedBank[]) => {
    setLinkedBanks(banks)
    localStorage.setItem(`deu_openbanking_${user.id}`, JSON.stringify(banks))
  }

  const handleConnect = (bankCode: string) => {
    setConnecting(bankCode)
    setConnectStep(1)

    // Simulate connection flow
    setTimeout(() => setConnectStep(2), 1500)
    setTimeout(() => setConnectStep(3), 3000)
    setTimeout(() => {
      const bank = KOREAN_BANKS.find(b => b.code === bankCode)
      if (!bank) return

      const newLinked: LinkedBank = {
        id: Date.now().toString(36),
        bankCode: bank.code,
        bankName: bank.name,
        bankNameKr: bank.nameKr,
        logo: bank.logo,
        color: bank.color,
        accountNumber: `${Math.floor(100 + Math.random() * 900)}-${Math.floor(10 + Math.random() * 90)}-${Math.floor(100000 + Math.random() * 900000)}`,
        accountType: Math.random() > 0.5 ? 'Savings' : 'Checking',
        balance: Math.round((Math.random() * 50000 + 5000) * 100) / 100,
        holderName: `${user.firstName} ${user.lastName}`,
        connected: true,
        connectedAt: new Date().toISOString(),
      }

      saveLinkedBanks([...linkedBanks, newLinked])
      setConnecting(null)
      setConnectStep(0)
      setActiveTab('linked')
    }, 4500)
  }

  const handleDisconnect = (bankId: string) => {
    const updated = linkedBanks.filter(b => b.id !== bankId)
    saveLinkedBanks(updated)
  }

  const handleTransfer = () => {
    setError(''); setSuccess('')
    const amt = parseFloat(transferAmount)
    if (!amt || amt <= 0) { setError('Enter a valid amount'); return }
    if (!selectedLinkedBank) { setError('Select a linked bank account'); return }

    const linkedBank = linkedBanks.find(b => b.id === selectedLinkedBank)
    if (!linkedBank) { setError('Bank not found'); return }

    if (transferDirection === 'to_external') {
      // Send from DEU to external
      const result = addTransaction(user.id, user.accounts[0]?.id, {
        type: 'debit', amount: amt,
        description: `Transfer to ${linkedBank.bankName} (${linkedBank.accountNumber})`,
        category: 'Open Banking Transfer',
      })
      if (!result) { setError('Insufficient balance in DEU Bank'); return }

      // Update linked bank balance
      const updated = linkedBanks.map(b => b.id === selectedLinkedBank ? { ...b, balance: b.balance + amt } : b)
      saveLinkedBanks(updated)
      setSuccess(`Sent ${formatCurrency(amt)} to ${linkedBank.bankName}`)
    } else {
      // Receive from external to DEU
      if (linkedBank.balance < amt) { setError(`Insufficient balance in ${linkedBank.bankName}`); return }

      addTransaction(user.id, user.accounts[0]?.id, {
        type: 'credit', amount: amt,
        description: `Received from ${linkedBank.bankName} (${linkedBank.accountNumber})`,
        category: 'Open Banking Transfer',
      })

      const updated = linkedBanks.map(b => b.id === selectedLinkedBank ? { ...b, balance: b.balance - amt } : b)
      saveLinkedBanks(updated)
      setSuccess(`Received ${formatCurrency(amt)} from ${linkedBank.bankName}`)
    }

    setTransferAmount('')
    setTransferNote('')
    refreshUser()
    setTimeout(() => setSuccess(''), 4000)
  }

  const tabs = [
    { id: 'linked', label: 'Linked Accounts' },
    { id: 'connect', label: 'Connect Bank' },
    { id: 'transfer', label: 'Transfer' },
    { id: 'history', label: 'Transfer History' },
  ]

  const connectedCodes = linkedBanks.map(b => b.bankCode)
  const availableBanks = KOREAN_BANKS.filter(b => !connectedCodes.includes(b.code))

  return (
    <div className="page-content">
      <div className="page-header-row">
        <div>
          <h1>Open Banking</h1>
          <p>Connect and manage your accounts from other banks securely.</p>
        </div>
        <button className="primary-action-btn" onClick={() => setActiveTab('connect')}>
          <Link2 size={16} /> Connect New Bank
        </button>
      </div>

      <div className="settings-tabs" style={{ marginBottom: 24 }}>
        {tabs.map(tab => (
          <button key={tab.id} className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id as any)}>{tab.label}</button>
        ))}
      </div>

      {success && <p className="page-success"><Check size={14} /> {success}</p>}
      {error && <p className="page-error">{error}</p>}

      <div className="ob-layout">
        <div className="ob-main">
          {/* Linked Accounts */}
          {activeTab === 'linked' && (
            <>
              {linkedBanks.length === 0 ? (
                <div className="ob-empty">
                  <Building2 size={40} />
                  <h3>No Linked Accounts</h3>
                  <p>Connect your accounts from KB, Shinhan, Hana, Woori and other Korean banks to view balances and make transfers.</p>
                  <button className="primary-action-btn" onClick={() => setActiveTab('connect')}>
                    <Link2 size={16} /> Connect a Bank
                  </button>
                </div>
              ) : (
                <div className="ob-linked-list">
                  {linkedBanks.map(bank => (
                    <div key={bank.id} className="ob-bank-card">
                      <div className="obc-header">
                        <div className="obc-bank-info">
                          <div className="obc-logo" style={{ background: bank.color + '15' }}>
                            <img src={bank.logo} alt={bank.bankName} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                          </div>
                          <div>
                            <h4>{bank.bankName}</h4>
                            <span className="obc-name-kr">{bank.bankNameKr}</span>
                          </div>
                        </div>
                        <div className="obc-status">
                          <span className="obc-connected-badge"><Check size={10} /> Connected</span>
                        </div>
                      </div>
                      <div className="obc-details">
                        <div className="obc-detail">
                          <span>Account Number</span>
                          <strong>{bank.accountNumber}</strong>
                        </div>
                        <div className="obc-detail">
                          <span>Account Type</span>
                          <strong>{bank.accountType}</strong>
                        </div>
                        <div className="obc-detail">
                          <span>Account Holder</span>
                          <strong>{bank.holderName}</strong>
                        </div>
                        <div className="obc-detail">
                          <span>Balance</span>
                          <strong className="obc-balance">{formatCurrency(bank.balance)}</strong>
                        </div>
                      </div>
                      <div className="obc-actions">
                        <button className="obc-transfer-btn" onClick={() => { setSelectedLinkedBank(bank.id); setActiveTab('transfer') }}>
                          <ArrowLeftRight size={14} /> Transfer
                        </button>
                        <button className="obc-refresh-btn"><RefreshCw size={14} /> Refresh</button>
                        <button className="obc-disconnect-btn" onClick={() => handleDisconnect(bank.id)}>
                          <Unlink size={14} /> Disconnect
                        </button>
                      </div>
                      <div className="obc-footer">
                        <span>Connected on {new Date(bank.connectedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Connect Bank */}
          {activeTab === 'connect' && (
            <>
              {connecting ? (
                <div className="ob-connecting">
                  <div className="ob-connect-progress">
                    <div className={`ob-step ${connectStep >= 1 ? 'active' : ''}`}>
                      <div className="ob-step-dot">{connectStep > 1 ? <Check size={12} /> : '1'}</div>
                      <span>Verifying identity...</span>
                    </div>
                    <div className={`ob-step ${connectStep >= 2 ? 'active' : ''}`}>
                      <div className="ob-step-dot">{connectStep > 2 ? <Check size={12} /> : '2'}</div>
                      <span>Connecting to bank...</span>
                    </div>
                    <div className={`ob-step ${connectStep >= 3 ? 'active' : ''}`}>
                      <div className="ob-step-dot">{connectStep > 3 ? <Check size={12} /> : '3'}</div>
                      <span>Fetching account data...</span>
                    </div>
                  </div>
                  <div className="ob-connect-spinner"></div>
                  <p>Securely connecting to {KOREAN_BANKS.find(b => b.code === connecting)?.name}...</p>
                </div>
              ) : (
                <>
                  <h3 className="ob-section-title">Available Banks</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-gray)', marginBottom: 20 }}>
                    Connect your accounts via Korea Open Banking API (오픈뱅킹). Your data is encrypted and secure.
                  </p>
                  {availableBanks.length === 0 ? (
                    <div className="ob-empty" style={{ padding: 30 }}>
                      <Check size={32} />
                      <p>All available banks are connected!</p>
                    </div>
                  ) : (
                    <div className="ob-banks-grid">
                      {availableBanks.map(bank => (
                        <div key={bank.code} className="ob-bank-connect-card">
                          <div className="obcc-logo" style={{ background: bank.color + '15' }}>
                            <img src={bank.logo} alt={bank.name} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                          </div>
                          <h4>{bank.name}</h4>
                          <span className="obcc-kr">{bank.nameKr}</span>
                          <button className="obcc-connect-btn" onClick={() => handleConnect(bank.code)}>
                            <Link2 size={14} /> Connect
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* Transfer */}
          {activeTab === 'transfer' && (
            <div className="ob-transfer-form">
              <h3>Open Banking Transfer</h3>
              <p style={{ fontSize: 13, color: 'var(--text-gray)', marginBottom: 20 }}>
                Transfer money between your DEU Bank account and linked external bank accounts.
              </p>

              {linkedBanks.length === 0 ? (
                <div className="ob-empty" style={{ padding: 30 }}>
                  <AlertCircle size={32} />
                  <p>Connect a bank first to make transfers.</p>
                  <button className="primary-action-btn" onClick={() => setActiveTab('connect')}>Connect Bank</button>
                </div>
              ) : (
                <>
                  {/* Direction */}
                  <div className="ob-direction-toggle">
                    <button className={`ob-dir-btn ${transferDirection === 'to_external' ? 'active' : ''}`}
                      onClick={() => setTransferDirection('to_external')}>
                      DEU Bank → External Bank
                    </button>
                    <button className={`ob-dir-btn ${transferDirection === 'from_external' ? 'active' : ''}`}
                      onClick={() => setTransferDirection('from_external')}>
                      External Bank → DEU Bank
                    </button>
                  </div>

                  {/* From/To */}
                  <div className="ob-transfer-accounts">
                    <div className="ob-ta-box">
                      <span className="ob-ta-label">{transferDirection === 'to_external' ? 'From' : 'To'}</span>
                      <div className="ob-ta-bank">
                        <div className="ob-ta-logo deu"><span>D</span></div>
                        <div>
                          <strong>DEU Bank</strong>
                          <span>Checking • {formatCurrency(user.accounts[0]?.balance || 0)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="ob-ta-arrow">⇄</div>
                    <div className="ob-ta-box">
                      <span className="ob-ta-label">{transferDirection === 'to_external' ? 'To' : 'From'}</span>
                      <select value={selectedLinkedBank} onChange={(e) => setSelectedLinkedBank(e.target.value)} className="ob-ta-select">
                        <option value="">Select linked bank...</option>
                        {linkedBanks.map(b => (
                          <option key={b.id} value={b.id}>{b.bankName} - {b.accountNumber} ({formatCurrency(b.balance)})</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="tf-field-group">
                    <label>Amount</label>
                    <div className="tf-amount-input">
                      <input type="number" placeholder="0" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} min="0" step="0.01" />
                      <span className="tf-currency">USD</span>
                    </div>
                  </div>

                  <div className="tf-field-group">
                    <label>Note (optional)</label>
                    <input type="text" placeholder="Transfer purpose" value={transferNote} onChange={(e) => setTransferNote(e.target.value)} />
                  </div>

                  <button className="tf-review-btn" onClick={handleTransfer}>
                    Confirm Transfer
                  </button>

                  <div className="tf-info-banner" style={{ marginTop: 16 }}>
                    <Shield size={18} />
                    <div>
                      <strong>Secure Open Banking Transfer</strong>
                      <p>✓ Transfers are processed via Korea Open Banking API</p>
                      <p>✓ 256-bit encryption • Real-time processing</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* History */}
          {activeTab === 'history' && (
            <div className="portfolio-section">
              <h3>Open Banking Transfer History</h3>
              {user.transactions.filter(t => t.category === 'Open Banking Transfer').length === 0 ? (
                <div className="empty-box"><p>No open banking transfers yet.</p></div>
              ) : (
                <div className="tx-list-v2">
                  {user.transactions.filter(t => t.category === 'Open Banking Transfer').map(tx => (
                    <div key={tx.id} className="tx-item-v2">
                      <div className="txv2-icon-wrap">
                        <div className={`txv2-icon ${tx.type}`}>{tx.type === 'credit' ? '↓' : '↑'}</div>
                      </div>
                      <div className="txv2-info">
                        <span className="txv2-name">{tx.description}</span>
                        <span className="txv2-cat">{new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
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
        </div>

        {/* Right Sidebar */}
        <div className="ob-sidebar">
          {/* Connected Banks Summary */}
          <div className="aside-card">
            <h4>Connected Banks</h4>
            {linkedBanks.length === 0 ? (
              <p style={{ fontSize: 12, color: 'var(--text-light)', textAlign: 'center', padding: '12px 0' }}>No banks connected</p>
            ) : (
              <div className="ob-sidebar-banks">
                {linkedBanks.map(bank => (
                  <div key={bank.id} className="ob-sb-item">
                    <div className="ob-sb-logo" style={{ background: bank.color + '15' }}>
                      <img src={bank.logo} alt={bank.bankName} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                    </div>
                    <div className="ob-sb-info">
                      <span className="ob-sb-name">{bank.bankName}</span>
                      <span className="ob-sb-balance">{formatCurrency(bank.balance)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="ob-sb-total">
              <span>Total External Balance</span>
              <strong>{formatCurrency(linkedBanks.reduce((s, b) => s + b.balance, 0))}</strong>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="aside-card">
            <h4>Quick Actions</h4>
            <div className="quick-action-list">
              <div className="qa-item" onClick={() => setActiveTab('connect')}><Link2 size={16} /><span>Connect New Bank</span><ChevronRight size={14} /></div>
              <div className="qa-item" onClick={() => setActiveTab('transfer')}><ArrowLeftRight size={16} /><span>Make Transfer</span><ChevronRight size={14} /></div>
              <div className="qa-item"><RefreshCw size={16} /><span>Refresh All Balances</span><ChevronRight size={14} /></div>
            </div>
          </div>

          {/* Security Info */}
          <div className="aside-card aside-security">
            <Shield size={20} />
            <div>
              <strong>Open Banking Security</strong>
              <p>All connections use OAuth 2.0 authentication and are encrypted end-to-end. Your credentials are never stored.</p>
            </div>
          </div>

          {/* API Info */}
          <div className="aside-card">
            <h4>About Open Banking</h4>
            <p style={{ fontSize: 12, color: 'var(--text-gray)', lineHeight: 1.5 }}>
              Korea Open Banking (오픈뱅킹) is managed by KFTC and connects 18+ financial institutions. DEU Bank uses this API to securely access your external accounts.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
