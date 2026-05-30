import { useCurrency } from '../contexts/CurrencyContext'
import { useState } from 'react'
import { CreditCard, Landmark, Plus, Eye, EyeOff, MoreVertical, ArrowRight, Send, FileText, Users, Download, Search, Filter } from 'lucide-react'
import { UserProfile, formatCurrency, getTotalBalance, formatAccountNumber } from '../utils/database'
import { downloadReceipt, exportToCSV, downloadCSV } from '../utils/recurring'
import SpendingChart from '../components/SpendingChart'

interface AccountsPageProps {
  user: UserProfile
  refreshUser: () => void
}

export default function AccountsPage({ user, refreshUser }: AccountsPageProps) {
  const _t = useCurrency().tick
  const [showBalances, setShowBalances] = useState(true)
  const [activeTab, setActiveTab] = useState<'transactions' | 'statements' | 'details'>('transactions')
  const [selectedAccount, setSelectedAccount] = useState(0)
  const [searchTx, setSearchTx] = useState('')

  const totalBalance = getTotalBalance(user)

  const filteredTx = user.transactions.filter(t =>
    t.description.toLowerCase().includes(searchTx.toLowerCase()) ||
    t.category.toLowerCase().includes(searchTx.toLowerCase())
  )

  return (
    <div className="page-content">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1>Accounts</h1>
          <p>View and manage all your bank accounts in one place.</p>
        </div>
        <button className="primary-action-btn">
          <Plus size={16} /> Open New Account
        </button>
      </div>

      {/* Total Balance */}
      <div className="total-balance-row">
        <div className="tb-left">
          <span className="tb-label">
            Total Balance
            <button className="eye-toggle-sm" onClick={() => setShowBalances(!showBalances)}>
              {showBalances ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
          </span>
          <h2 className="tb-amount">{showBalances ? formatCurrency(totalBalance) : '••••••••'}</h2>
          {totalBalance > 0 && <span className="tb-change">↑ Active account</span>}
        </div>
      </div>

      <div className="accounts-page-layout">
        {/* Main Column */}
        <div className="accounts-main">
          {/* Account Cards */}
          <div className="account-cards-row">
            {user.accounts.map((account, idx) => (
              <div
                key={account.id}
                className={`acc-card-v2 ${idx === selectedAccount ? 'selected' : ''} ${account.type}`}
                onClick={() => setSelectedAccount(idx)}
              >
                <div className="acv2-top">
                  <div className="acv2-icon">
                    {account.type === 'checking' ? <CreditCard size={18} /> : <Landmark size={18} />}
                  </div>
                  {idx === 0 && <span className="acv2-badge">Primary</span>}
                  <button className="acv2-more"><MoreVertical size={14} /></button>
                </div>
                <h4>{account.name}</h4>
                <p className="acv2-number">{formatAccountNumber(account.rawNumber || account.number)}</p>
                <button className="copy-btn-sm" onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(account.rawNumber || account.number); alert('Account number copied') }}>Copy</button>
                <div className="acv2-balance-section">
                  <span className="acv2-balance-label">Available Balance</span>
                  <span className="acv2-balance">{showBalances ? formatCurrency(account.balance) : '••••••'}</span>
                </div>
                <span className="acv2-link">View Details →</span>
              </div>
            ))}
            <div className="acc-card-v2 add-new-card">
              <Plus size={24} />
              <h4>Open New Account</h4>
              <p>Explore more account types and benefits.</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="acc-tabs">
            <button className={`acc-tab ${activeTab === 'transactions' ? 'active' : ''}`} onClick={() => setActiveTab('transactions')}>Transactions</button>
            <button className={`acc-tab ${activeTab === 'statements' ? 'active' : ''}`} onClick={() => setActiveTab('statements')}>Statements</button>
            <button className={`acc-tab ${activeTab === 'details' ? 'active' : ''}`} onClick={() => setActiveTab('details')}>Account Details</button>
          </div>

          {activeTab === 'transactions' && (
            <>
              {/* Search & Filter */}
              <div className="tx-filters">
                <div className="tx-search">
                  <Search size={16} />
                  <input type="text" placeholder="Search transactions" value={searchTx} onChange={(e) => setSearchTx(e.target.value)} />
                </div>
                <select className="tx-filter-select">
                  <option>All Types</option>
                  <option>Credits</option>
                  <option>Debits</option>
                </select>
                <select className="tx-filter-select">
                  <option>This Month</option>
                  <option>Last Month</option>
                  <option>Last 3 Months</option>
                </select>
                <button className="tx-filter-btn"><Filter size={14} /> Filter</button>
              </div>

              {/* Transaction List */}
              {filteredTx.length === 0 ? (
                <div className="empty-box">
                  <p>No transactions found</p>
                </div>
              ) : (
                <div className="tx-list-v2">
                  {filteredTx.slice(0, 10).map(tx => (
                    <div key={tx.id} className="tx-item-v2">
                      <div className="txv2-icon-wrap">
                        <div className={`txv2-icon ${tx.type}`}>
                          {tx.type === 'credit' ? '↓' : '↑'}
                        </div>
                      </div>
                      <div className="txv2-info">
                        <span className="txv2-name">{tx.description}</span>
                        <span className="txv2-cat">{tx.category}</span>
                      </div>
                      <div className="txv2-date">
                        {new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                      <div className="txv2-type">{tx.type === 'credit' ? 'Deposit' : 'Payment'}</div>
                      <div className={`txv2-amount ${tx.type}`}>
                        {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </div>
                    </div>
                  ))}
                  {filteredTx.length > 10 && (
                    <p className="view-all-link">View All Transactions →</p>
                  )}
                </div>
              )}
            </>
          )}

          {activeTab === 'statements' && (
            <div className="empty-box">
              <FileText size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
              <p>Monthly statements will appear here after your first month of activity.</p>
            </div>
          )}

          {activeTab === 'details' && (
            <div className="account-details-grid">
              {user.accounts.map(acc => (
                <div key={acc.id} className="acc-detail-card">
                  <h4>{acc.name}</h4>
                  <div className="adc-row"><span>Account Number</span><strong>{formatAccountNumber(acc.rawNumber || acc.number)}</strong><button className="copy-btn-sm" onClick={() => { navigator.clipboard.writeText(acc.rawNumber || acc.number); alert('Copied') }}>Copy</button></div>
                  <div className="adc-row"><span>Type</span><strong>{acc.type}</strong></div>
                  <div className="adc-row"><span>Currency</span><strong>{acc.currency}</strong></div>
                  <div className="adc-row"><span>Status</span><strong className="status-active">Active</strong></div>
                  <div className="adc-row"><span>Opened</span><strong>{new Date(acc.createdAt).toLocaleDateString()}</strong></div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="accounts-sidebar">
          {/* Account Summary */}
          <div className="aside-card">
            <h4>Account Summary</h4>
            <div className="summary-rows">
              <div className="summary-row">
                <span>Total Balance</span>
                <strong>{formatCurrency(totalBalance)}</strong>
              </div>
              <div className="summary-row">
                <span>Total Available</span>
                <strong>{formatCurrency(totalBalance)}</strong>
              </div>
              <div className="summary-row">
                <span>Accounts</span>
                <strong>{user.accounts.length}</strong>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="aside-card">
            <h4>Quick Actions</h4>
            <div className="quick-action-list">
              <div className="qa-item"><Send size={16} /><span>Transfer Money</span><ArrowRight size={14} /></div>
              <div className="qa-item"><FileText size={16} /><span>Account Statement</span><ArrowRight size={14} /></div>
              <div className="qa-item"><Users size={16} /><span>Manage Beneficiaries</span><ArrowRight size={14} /></div>
              <div className="qa-item"><Download size={16} /><span>Download Account Details</span><ArrowRight size={14} /></div>
            </div>
          </div>

          {/* Spending Overview */}
          {user.transactions.length > 0 && (
            <div className="aside-card">
              <h4>Spending Overview <span className="aside-sub">(This Month)</span></h4>
              <SpendingChart transactions={user.transactions} />
            </div>
          )}

          {/* Help Card */}
          <div className="aside-card aside-help">
            <h4>Need Help?</h4>
            <p>Our support team is here to help you with your banking needs.</p>
            <button className="aside-help-btn">Contact Support</button>
          </div>
        </div>
      </div>
    </div>
  )
}
