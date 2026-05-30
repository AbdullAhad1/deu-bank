import { useCurrency } from '../contexts/CurrencyContext'
import { useState } from 'react'
import { Landmark, Calculator, Check, Clock, Eye, EyeOff, Plus, ChevronRight, MoreVertical, Shield, FileText, CreditCard, Download, ArrowRight } from 'lucide-react'
import { UserProfile, formatCurrency, addTransaction } from '../utils/database'

interface LoansPageProps {
  user: UserProfile
  refreshUser: () => void
}

interface Loan {
  id: string
  type: string
  accountNo: string
  amount: number
  remaining: number
  interestRate: number
  monthlyPayment: number
  term: number
  startDate: string
  status: 'active' | 'paid'
}

export default function LoansPage({ user, refreshUser }: LoansPageProps) {
  const _t = useCurrency().tick
  const [loans, setLoans] = useState<Loan[]>(() => {
    const stored = localStorage.getItem(`deu_loans_${user.id}`)
    return stored ? JSON.parse(stored) : []
  })
  const [activeTab, setActiveTab] = useState<'overview' | 'myloans' | 'apply' | 'offers' | 'calculator' | 'history'>('overview')
  const [showApply, setShowApply] = useState(false)
  const [loanType, setLoanType] = useState('Personal Loan')
  const [loanAmount, setLoanAmount] = useState('')
  const [loanTerm, setLoanTerm] = useState('12')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Calculator
  const [calcAmount, setCalcAmount] = useState('')
  const [calcRate, setCalcRate] = useState('8.5')
  const [calcTerm, setCalcTerm] = useState('12')

  const interestRates: Record<string, number> = {
    'Personal Loan': 5.99,
    'Home Loan': 3.15,
    'Car Loan': 4.25,
    'Business Loan': 6.25,
    'Education Loan': 4.50,
  }

  const calculateMonthly = (principal: number, rate: number, months: number) => {
    const monthlyRate = rate / 100 / 12
    if (monthlyRate === 0) return principal / months
    return (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1)
  }

  const totalOutstanding = loans.filter(l => l.status === 'active').reduce((s, l) => s + l.remaining, 0)
  const totalEmi = loans.filter(l => l.status === 'active').reduce((s, l) => s + l.monthlyPayment, 0)
  const activeLoans = loans.filter(l => l.status === 'active')

  const generateLoanAccountNo = (type: string) => {
    const prefix = type === 'Home Loan' ? 'HL' : type === 'Car Loan' ? 'CL' : type === 'Business Loan' ? 'BL' : 'PL'
    return `${prefix}${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(1000 + Math.random() * 9000)}`
  }

  const handleApply = () => {
    setError(''); setSuccess('')
    const amt = parseFloat(loanAmount)
    const term = parseInt(loanTerm)
    if (!amt || amt <= 0) { setError('Enter a valid loan amount'); return }
    if (amt > 100000) { setError('Maximum loan amount is $100,000'); return }

    const rate = interestRates[loanType] || 5.99
    const monthly = calculateMonthly(amt, rate, term)

    const newLoan: Loan = {
      id: Date.now().toString(36),
      type: loanType,
      accountNo: generateLoanAccountNo(loanType),
      amount: amt,
      remaining: amt,
      interestRate: rate,
      monthlyPayment: Math.round(monthly * 100) / 100,
      term,
      startDate: new Date().toISOString(),
      status: 'active',
    }

    addTransaction(user.id, user.accounts[0]?.id, {
      type: 'credit', amount: amt,
      description: `${loanType} Disbursement`,
      category: 'Loan',
    })

    const updated = [...loans, newLoan]
    setLoans(updated)
    localStorage.setItem(`deu_loans_${user.id}`, JSON.stringify(updated))
    setSuccess(`${loanType} of ${formatCurrency(amt)} approved! Funds deposited.`)
    setLoanAmount('')
    setShowApply(false)
    refreshUser()
    setTimeout(() => setSuccess(''), 5000)
  }

  const handlePayment = (loan: Loan) => {
    const payment = Math.min(loan.monthlyPayment, loan.remaining)
    const result = addTransaction(user.id, user.accounts[0]?.id, {
      type: 'debit', amount: payment,
      description: `${loan.type} EMI Payment`,
      category: 'Loan Payment',
    })
    if (!result) { setError('Insufficient balance'); return }

    const updatedLoans = loans.map(l => {
      if (l.id === loan.id) {
        const newRemaining = Math.max(0, l.remaining - payment)
        return { ...l, remaining: newRemaining, status: newRemaining === 0 ? 'paid' as const : 'active' as const }
      }
      return l
    })
    setLoans(updatedLoans)
    localStorage.setItem(`deu_loans_${user.id}`, JSON.stringify(updatedLoans))
    refreshUser()
    setSuccess(`EMI payment of ${formatCurrency(payment)} successful`)
    setTimeout(() => setSuccess(''), 3000)
  }

  const calcMonthly = parseFloat(calcAmount) > 0 ? calculateMonthly(parseFloat(calcAmount), parseFloat(calcRate), parseInt(calcTerm)) : 0
  const calcTotal = calcMonthly * parseInt(calcTerm || '1')

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'myloans', label: 'My Loans' },
    { id: 'apply', label: 'Apply for Loan' },
    { id: 'offers', label: 'Loan Offers' },
    { id: 'calculator', label: 'EMI Calculator' },
    { id: 'history', label: 'Payment History' },
  ]

  const loanOffers = [
    { type: 'Personal Loan', max: '$50,000', rate: '5.99% p.a.' },
    { type: 'Home Loan', max: '$1,000,000', rate: '3.15% p.a.' },
    { type: 'Car Loan', max: '$80,000', rate: '4.25% p.a.' },
    { type: 'Business Loan', max: '$500,000', rate: '6.25% p.a.' },
  ]

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Loans</h1>
        <p>Manage your loans, check eligibility and apply for new loans.</p>
      </div>

      {/* Tabs */}
      <div className="settings-tabs" style={{ marginBottom: 24 }}>
        {tabs.map(tab => (
          <button key={tab.id} className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id as any)}>{tab.label}</button>
        ))}
      </div>

      {success && <p className="page-success"><Check size={14} /> {success}</p>}
      {error && <p className="page-error">{error}</p>}

      <div className="loans-page-layout">
        {/* Main */}
        <div className="loans-main">
          {(activeTab === 'overview' || activeTab === 'myloans') && (
            <>
              {/* Loan Summary Card */}
              <div className="loan-summary-card">
                <div className="lsc-left">
                  <div className="lsc-header">
                    <h3>Loan Summary <Eye size={14} style={{ opacity: 0.5 }} /></h3>
                  </div>
                  <span className="lsc-label">Total Outstanding</span>
                  <h2 className="lsc-amount">{formatCurrency(totalOutstanding)}</h2>
                  <span className="lsc-sub">Across {activeLoans.length} Loan{activeLoans.length !== 1 ? 's' : ''}</span>

                  <div className="lsc-stats">
                    <div className="lsc-stat">
                      <span>Total EMI (Monthly)</span>
                      <strong>{formatCurrency(totalEmi)}</strong>
                    </div>
                    <div className="lsc-stat">
                      <span>Next EMI Due</span>
                      <strong>{activeLoans.length > 0 ? new Date(Date.now() + 30*24*60*60*1000).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : 'N/A'}</strong>
                    </div>
                  </div>
                  <a className="lsc-link">View Loan Details →</a>
                </div>
                <div className="lsc-right">
                  {/* Simple donut visualization */}
                  <div className="lsc-donut">
                    <div className="lsc-donut-center">
                      <span className="lsc-donut-value">{formatCurrency(totalOutstanding)}</span>
                    </div>
                  </div>
                  {activeLoans.length > 0 && (
                    <div className="lsc-legend">
                      {activeLoans.map((loan, i) => (
                        <div key={loan.id} className="lsc-legend-item">
                          <span className="lsc-dot" style={{ background: i === 0 ? '#1a5c2e' : i === 1 ? '#2d8a4e' : '#4ade80' }}></span>
                          <span>{loan.type}</span>
                          <span className="lsc-legend-pct">{totalOutstanding > 0 ? Math.round((loan.remaining / totalOutstanding) * 100) : 0}%</span>
                          <span className="lsc-legend-amt">{formatCurrency(loan.remaining)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* My Loans */}
              <div className="my-loans-section">
                <div className="mls-header">
                  <h3>My Loans</h3>
                  <button className="mls-more"><MoreVertical size={16} /></button>
                </div>

                {activeLoans.length === 0 ? (
                  <div className="empty-box" style={{ marginBottom: 16 }}>
                    <p>No active loans. Apply for a loan to get started.</p>
                  </div>
                ) : (
                  <div className="loans-list-v2">
                    {activeLoans.map(loan => {
                      const paidPercent = Math.round(((loan.amount - loan.remaining) / loan.amount) * 100)
                      return (
                        <div key={loan.id} className="loan-item-v2">
                          <div className="liv2-header">
                            <div className="liv2-icon"><Landmark size={18} /></div>
                            <div className="liv2-title">
                              <h4>{loan.type} <span className="loan-badge-active">Active</span></h4>
                              <p>Loan Account No: {loan.accountNo}</p>
                            </div>
                          </div>
                          <div className="liv2-details">
                            <div className="liv2-detail">
                              <span>Outstanding Amount</span>
                              <strong>{formatCurrency(loan.remaining)}</strong>
                            </div>
                            <div className="liv2-detail">
                              <span>Interest Rate</span>
                              <strong>{loan.interestRate}% p.a.</strong>
                            </div>
                            <div className="liv2-detail">
                              <span>Next EMI</span>
                              <strong>{formatCurrency(loan.monthlyPayment)}</strong>
                              <small>{new Date(Date.now() + 30*24*60*60*1000).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}</small>
                            </div>
                          </div>
                          <div className="liv2-progress">
                            <span className="liv2-prog-label">Loan Amount: {formatCurrency(loan.amount)}</span>
                            <div className="liv2-prog-bar">
                              <div className="liv2-prog-fill" style={{ width: `${paidPercent}%` }}></div>
                            </div>
                            <div className="liv2-prog-footer">
                              <span>Disbursed on: {new Date(loan.startDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}</span>
                              <span className="liv2-prog-pct">{paidPercent}% Paid</span>
                            </div>
                          </div>
                          <button className="loan-emi-btn" onClick={() => handlePayment(loan)}>
                            Pay EMI ({formatCurrency(Math.min(loan.monthlyPayment, loan.remaining))})
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}

                <button className="apply-new-loan-btn" onClick={() => setActiveTab('apply')}>
                  <Plus size={16} /> Apply for New Loan
                </button>
              </div>

              {/* Loan Offers */}
              <div className="loan-offers-section">
                <div className="mls-header">
                  <h3>Loan Offers for You</h3>
                  <a className="lsc-link">View All Offers →</a>
                </div>
                <div className="loan-offers-grid">
                  {loanOffers.map(offer => (
                    <div key={offer.type} className="loan-offer-card">
                      <div className="loc-icon"><Landmark size={20} /></div>
                      <h4>{offer.type}</h4>
                      <p>Up to {offer.max}</p>
                      <div className="loc-rate">
                        <span>Interest Rate</span>
                        <strong>{offer.rate}</strong>
                      </div>
                      <button className="loc-apply-btn" onClick={() => { setActiveTab('apply'); setLoanType(offer.type) }}>Apply Now</button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'apply' && (
            <div className="transfer-form-v2">
              <h3 style={{ marginBottom: 16 }}>Apply for a Loan</h3>
              <div className="tf-field-group">
                <label>Loan Type</label>
                <select value={loanType} onChange={(e) => setLoanType(e.target.value)}>
                  {Object.keys(interestRates).map(type => (
                    <option key={type} value={type}>{type} ({interestRates[type]}% p.a.)</option>
                  ))}
                </select>
              </div>
              <div className="tf-field-group">
                <label>Loan Amount</label>
                <input type="number" placeholder="Enter amount" value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} min="0" max="100000" />
              </div>
              <div className="tf-field-group">
                <label>Term (months)</label>
                <select value={loanTerm} onChange={(e) => setLoanTerm(e.target.value)}>
                  <option value="6">6 months</option>
                  <option value="12">12 months</option>
                  <option value="24">24 months</option>
                  <option value="36">36 months</option>
                  <option value="60">60 months</option>
                  <option value="120">120 months</option>
                </select>
              </div>
              {parseFloat(loanAmount) > 0 && (
                <div className="loan-preview-v2">
                  <Calculator size={16} />
                  <div>
                    <p>Monthly EMI: <strong>{formatCurrency(calculateMonthly(parseFloat(loanAmount), interestRates[loanType], parseInt(loanTerm)))}</strong></p>
                    <p>Total Repayment: <strong>{formatCurrency(calculateMonthly(parseFloat(loanAmount), interestRates[loanType], parseInt(loanTerm)) * parseInt(loanTerm))}</strong></p>
                  </div>
                </div>
              )}
              <button className="tf-review-btn" onClick={handleApply}>Submit Application</button>
            </div>
          )}

          {activeTab === 'calculator' && (
            <div className="transfer-form-v2">
              <h3 style={{ marginBottom: 16 }}>EMI Calculator</h3>
              <div className="tf-field-group">
                <label>Loan Amount</label>
                <input type="number" placeholder="Enter amount" value={calcAmount} onChange={(e) => setCalcAmount(e.target.value)} />
              </div>
              <div className="tf-field-group">
                <label>Interest Rate (% per annum)</label>
                <input type="number" placeholder="8.5" value={calcRate} onChange={(e) => setCalcRate(e.target.value)} step="0.1" />
              </div>
              <div className="tf-field-group">
                <label>Term (months)</label>
                <input type="number" placeholder="12" value={calcTerm} onChange={(e) => setCalcTerm(e.target.value)} />
              </div>
              {calcMonthly > 0 && (
                <div className="calc-results">
                  <div className="calc-result-item"><span>Monthly EMI</span><strong>{formatCurrency(calcMonthly)}</strong></div>
                  <div className="calc-result-item"><span>Total Payment</span><strong>{formatCurrency(calcTotal)}</strong></div>
                  <div className="calc-result-item"><span>Total Interest</span><strong>{formatCurrency(calcTotal - parseFloat(calcAmount))}</strong></div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'offers' && (
            <div className="loan-offers-grid" style={{ marginTop: 0 }}>
              {loanOffers.map(offer => (
                <div key={offer.type} className="loan-offer-card">
                  <div className="loc-icon"><Landmark size={20} /></div>
                  <h4>{offer.type}</h4>
                  <p>Up to {offer.max}</p>
                  <div className="loc-rate"><span>Interest Rate</span><strong>{offer.rate}</strong></div>
                  <button className="loc-apply-btn" onClick={() => { setActiveTab('apply'); setLoanType(offer.type) }}>Apply Now</button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="transfer-form-v2">
              <h3 style={{ marginBottom: 16 }}>Payment History</h3>
              {user.transactions.filter(t => t.category === 'Loan Payment').length === 0 ? (
                <div className="empty-box"><p>No loan payments made yet.</p></div>
              ) : (
                <div className="tx-list-v2">
                  {user.transactions.filter(t => t.category === 'Loan Payment').map(tx => (
                    <div key={tx.id} className="tx-item-v2">
                      <div className="txv2-icon-wrap"><div className="txv2-icon debit">↑</div></div>
                      <div className="txv2-info">
                        <span className="txv2-name">{tx.description}</span>
                        <span className="txv2-cat">{new Date(tx.date).toLocaleDateString()}</span>
                      </div>
                      <div className="txv2-amount debit">-{formatCurrency(tx.amount)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="loans-sidebar">
          {/* EMI Payment Overview */}
          <div className="aside-card">
            <div className="aside-card-header">
              <h4>EMI Payment Overview</h4>
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-gray)' }}>Total EMI Payable</span>
            <h3 style={{ fontSize: 22, fontWeight: 700, color: 'var(--primary-green)', margin: '4px 0 14px' }}>{formatCurrency(totalEmi)}</h3>
            {activeLoans.length > 0 && (
              <>
                <div className="emi-due-box">
                  <span>Due on</span>
                  <strong>{new Date(Date.now() + 30*24*60*60*1000).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}</strong>
                </div>
                <button className="emi-pay-now-btn" onClick={() => activeLoans[0] && handlePayment(activeLoans[0])}>Pay EMI Now</button>
              </>
            )}
          </div>

          {/* Loan Eligibility */}
          <div className="aside-card">
            <h4>Loan Eligibility</h4>
            <p style={{ fontSize: 12, color: 'var(--text-gray)', marginBottom: 8 }}>You are eligible for a loan up to</p>
            <h3 style={{ fontSize: 22, fontWeight: 700, color: 'var(--primary-green)', marginBottom: 4 }}>$60,000.00</h3>
            <p style={{ fontSize: 11, color: 'var(--text-light)', marginBottom: 14 }}>based on your profile.</p>
            <button className="check-elig-btn" onClick={() => setActiveTab('apply')}>Check Eligibility</button>
          </div>

          {/* Quick Actions */}
          <div className="aside-card">
            <h4>Quick Actions</h4>
            <div className="quick-action-list">
              <div className="qa-item" onClick={() => setActiveTab('calculator')}><Calculator size={16} /><span>EMI Calculator</span><ChevronRight size={14} /></div>
              <div className="qa-item"><FileText size={16} /><span>Loan Statement</span><ChevronRight size={14} /></div>
              <div className="qa-item"><CreditCard size={16} /><span>Prepay Loan</span><ChevronRight size={14} /></div>
              <div className="qa-item"><Download size={16} /><span>Download Loan Certificate</span><ChevronRight size={14} /></div>
            </div>
          </div>

          {/* Security */}
          <div className="aside-card aside-security">
            <Shield size={20} />
            <div>
              <strong>Your security is our priority</strong>
              <p>All loan transactions are secure and encrypted for your protection.</p>
              <a className="lsc-link" style={{ fontSize: 12 }}>Learn More →</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
