import { useState } from 'react'
import {
  LayoutDashboard, CreditCard, ArrowLeftRight, Receipt,
  Landmark, TrendingUp, Headphones, Settings, LogOut,
  Search, Bell, MessageSquare, ChevronDown, Eye, EyeOff,
  Send, BarChart3, Zap, Droplets, Wifi, Smartphone,
  MoreVertical, Menu, Plus, DollarSign, ArrowDownLeft, ArrowUpRight, Gift, Shield
} from 'lucide-react'
import SpendingChart from '../components/SpendingChart'
import SettingsPage from './SettingsPage'
import AccountsPage from './AccountsPage'
import TransactionsPage from './TransactionsPage'
import TransfersPage from './TransfersPage'
import PaymentsPage from './PaymentsPage'
import CardsPage from './CardsPage'
import InvestmentsPage from './InvestmentsPage'
import LoansPage from './LoansPage'
import ServicesPage from './ServicesPage'
import HelpPage from './HelpPage'
import OpenBankingPage from './OpenBankingPage'
import MessagesPage from './MessagesPage'
import AnalyticsPage from './AnalyticsPage'
import AdminPage from './AdminPage'
import RewardsPage from './RewardsPage'
import { UserProfile, formatCurrency, getTotalBalance, depositMoney, addTransaction, transferBetweenAccounts, getCurrentUser, formatAccountNumber } from '../utils/database'
import { Theme } from '../utils/theme'
import { useCurrency } from '../contexts/CurrencyContext'
import { useToast } from '../components/Toast'
import Confetti from '../components/Confetti'
import { DashboardSkeleton } from '../components/Skeleton'
import Onboarding from '../components/Onboarding'
import ShortcutsModal from '../components/ShortcutsModal'
import WidgetCustomizer from '../components/WidgetCustomizer'
import AnimatedNumber from '../components/AnimatedNumber'
import { triggerTransactionAlerts, triggerLoginAlert } from '../utils/notifications'
import { getUnreadCount } from '../utils/messaging'
import { useLanguage } from '../contexts/LanguageContext'
import { setupKeyboardShortcuts } from '../utils/shortcuts'
import { playDepositSound, playPaymentSound, playSuccessSound } from '../utils/sounds'
import { getDashboardLayout, saveDashboardLayout, DashboardWidget } from '../utils/dashboardLayout'
import './Dashboard.css'
import '../pages/SettingsPage.css'
import '../pages/Pages.css'

interface DashboardProps {
  user: UserProfile
  onLogout: () => void
  refreshUser: () => void
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

const sidebarItems = [
  { icon: LayoutDashboard, label: 'Dashboard' },
  { icon: CreditCard, label: 'Accounts' },
  { icon: Receipt, label: 'Transactions' },
  { icon: ArrowLeftRight, label: 'Transfers' },
  { icon: Receipt, label: 'Payments' },
  { icon: CreditCard, label: 'Cards' },
  { icon: TrendingUp, label: 'Investments' },
  { icon: BarChart3, label: 'Analytics' },
  { icon: Landmark, label: 'Loans' },
  { icon: Landmark, label: 'Services' },
  { icon: ArrowLeftRight, label: 'Open Banking' },
  { icon: MessageSquare, label: 'Messages' },
  { icon: Gift, label: 'Rewards' },
  { icon: Headphones, label: 'Help & Support' },
  { icon: Settings, label: 'Settings' },
  { icon: Shield, label: 'Admin' },
]

export default function Dashboard({ user, onLogout, refreshUser, theme, onThemeChange }: DashboardProps) {
  const [balanceVisible, setBalanceVisible] = useState(true)
  const [activeSidebar, setActiveSidebar] = useState('Dashboard')
  const [showDepositModal, setShowDepositModal] = useState(false)
  const [showTransferModal, setShowTransferModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const currencyCtx = useCurrency()
  // Reading tick forces re-render when currency or rates change
  const _tick = currencyCtx.tick
  const toast = useToast()
  const { t, language, setLanguage, languageNames } = useLanguage()
  const [showConfetti, setShowConfetti] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const [showOnboarding, setShowOnboarding] = useState(() => {
    return !localStorage.getItem(`deu_onboarded_${user.id}`)
  })
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showWidgetCustomizer, setShowWidgetCustomizer] = useState(false)
  const [dashboardWidgets, setDashboardWidgets] = useState<DashboardWidget[]>(() => getDashboardLayout(user.id))

  // Simulate initial page load
  useState(() => {
    setTimeout(() => setPageLoading(false), 800)
  })

  // Keyboard shortcuts
  useState(() => {
    const cleanup = setupKeyboardShortcuts(
      (page) => setActiveSidebar(page),
      (action) => {
        if (action === 'shortcuts') setShowShortcuts(true)
        if (action === 'deposit') setShowDepositModal(true)
        if (action === 'search') {
          const searchInput = document.querySelector('.search-bar input') as HTMLInputElement
          searchInput?.focus()
        }
      }
    )
    return cleanup
  })

  const handleOnboardingComplete = () => {
    setShowOnboarding(false)
    localStorage.setItem(`deu_onboarded_${user.id}`, 'true')
  }

  // Notifications
  const [showNotifications, setShowNotifications] = useState(false)

  // Deposit form
  const [depositAmount, setDepositAmount] = useState('')
  const [depositDescription, setDepositDescription] = useState('')
  const [depositAccount, setDepositAccount] = useState(user.accounts[0]?.id || '')
  const [depositError, setDepositError] = useState('')
  const [depositSuccess, setDepositSuccess] = useState('')

  // Transfer form
  const [transferFrom, setTransferFrom] = useState(user.accounts[0]?.id || '')
  const [transferTo, setTransferTo] = useState(user.accounts[1]?.id || '')
  const [transferAmount, setTransferAmount] = useState('')
  const [transferDesc, setTransferDesc] = useState('')
  const [transferError, setTransferError] = useState('')
  const [transferSuccess, setTransferSuccess] = useState('')

  // Payment form
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentCategory, setPaymentCategory] = useState('Electricity')
  const [paymentError, setPaymentError] = useState('')
  const [paymentSuccess, setPaymentSuccess] = useState('')

  const totalBalance = getTotalBalance(user)
  const currentUser = getCurrentUser() || user

  const getTimeAgo = (date: Date): string => {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
    if (seconds < 60) return 'Just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  // Notifications
  const notifications = (() => {
    const notifs: { message: string; type: string; time: string; read: boolean }[] = []
    currentUser.transactions.slice(0, 10).forEach(tx => {
      const date = new Date(tx.date)
      const timeAgo = getTimeAgo(date)
      if (tx.type === 'credit') {
        notifs.push({ message: `Received ${formatCurrency(tx.amount)} — ${tx.description}`, type: 'credit', time: timeAgo, read: notifs.length > 3 })
      } else {
        notifs.push({ message: `Sent ${formatCurrency(tx.amount)} — ${tx.description}`, type: 'debit', time: timeAgo, read: notifs.length > 3 })
      }
    })
    if (notifs.length === 0) {
      notifs.push({ message: 'Welcome to DEU Bank! Start by depositing money.', type: 'info', time: 'Just now', read: false })
    }
    notifs.push({ message: 'Your account security is up to date', type: 'security', time: '1 day ago', read: true })
    return notifs
  })()
  const unreadCount = notifications.filter(n => !n.read).length
  const markAllRead = () => setShowNotifications(false)

  const handleDeposit = () => {
    setDepositError('')
    setDepositSuccess('')
    const amount = parseFloat(depositAmount)
    if (!amount || amount <= 0) {
      setDepositError('Enter a valid amount')
      return
    }
    const result = depositMoney(user.id, depositAccount, amount, depositDescription || 'Deposit')
    if (result) {
      setDepositSuccess(`Successfully deposited ${formatCurrency(amount)}`)
      setDepositAmount('')
      setDepositDescription('')
      refreshUser()
      triggerTransactionAlerts(user.id, user.email, 'credit', amount, depositDescription || 'Deposit')
      toast.showToast(`💰 Deposited ${formatCurrency(amount)} successfully!`, 'success')
      playDepositSound()

      // Confetti on first deposit
      const isFirstDeposit = currentUser.transactions.filter(t => t.type === 'credit').length === 0
      if (isFirstDeposit) {
        setShowConfetti(true)
      }

      setTimeout(() => { setShowDepositModal(false); setDepositSuccess('') }, 1500)
    } else {
      setDepositError('Deposit failed')
    }
  }

  const handleTransfer = () => {
    setTransferError('')
    setTransferSuccess('')
    const amount = parseFloat(transferAmount)
    if (!amount || amount <= 0) {
      setTransferError('Enter a valid amount')
      return
    }
    if (transferFrom === transferTo) {
      setTransferError('Select different accounts')
      return
    }
    const result = transferBetweenAccounts(user.id, transferFrom, transferTo, amount, transferDesc || 'Transfer')
    if (result) {
      setTransferSuccess(`Transferred ${formatCurrency(amount)}`)
      setTransferAmount('')
      setTransferDesc('')
      refreshUser()
      setTimeout(() => { setShowTransferModal(false); setTransferSuccess('') }, 1500)
    } else {
      setTransferError('Insufficient balance')
    }
  }

  const handlePayment = () => {
    setPaymentError('')
    setPaymentSuccess('')
    const amount = parseFloat(paymentAmount)
    if (!amount || amount <= 0) {
      setPaymentError('Enter a valid amount')
      return
    }
    const result = addTransaction(user.id, user.accounts[0]?.id, {
      type: 'debit',
      amount,
      description: `${paymentCategory} Bill Payment`,
      category: paymentCategory,
    })
    if (result) {
      setPaymentSuccess(`Paid ${formatCurrency(amount)} for ${paymentCategory}`)
      setPaymentAmount('')
      refreshUser()
      triggerTransactionAlerts(user.id, user.email, 'debit', amount, `${paymentCategory} Bill Payment`)
      toast.showToast(`💸 Paid ${formatCurrency(amount)} for ${paymentCategory}`, 'success')
      playPaymentSound()
      setTimeout(() => { setShowPaymentModal(false); setPaymentSuccess('') }, 1500)
    } else {
      setPaymentError('Insufficient balance')
    }
  }

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good Morning'
    if (hour < 17) return 'Good Afternoon'
    return 'Good Evening'
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    })
  }

  return (
    <div className="dashboard">
      <Confetti active={showConfetti} onComplete={() => setShowConfetti(false)} />
      {showOnboarding && <Onboarding userName={currentUser.firstName} onComplete={handleOnboardingComplete} />}
      {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}
      {showWidgetCustomizer && (
        <WidgetCustomizer
          userId={user.id}
          widgets={dashboardWidgets}
          onUpdate={setDashboardWidgets}
          onClose={() => setShowWidgetCustomizer(false)}
        />
      )}
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon-sm">
            <img src="/logo.svg" alt="DEU Bank" className="logo-img-sm" />
          </div>
          <div className="logo-text-sm">
            <h2>DEU BANK</h2>
            <p>Banking for a Better Tomorrow</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {sidebarItems.map((item) => (
            <button
              key={item.label}
              className={`sidebar-item ${activeSidebar === item.label ? 'active' : ''}`}
              onClick={() => setActiveSidebar(item.label)}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="refer-card">
          <h4>{t('referEarn')}</h4>
          <p>{t('referDesc')}</p>
          <button className="refer-btn">{t('referNow')}</button>
        </div>

        <button className="sidebar-item logout-btn" onClick={onLogout}>
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </aside>

      {/* Main Content */}
      <div className="dashboard-main">
        {/* Top Bar */}
        <header className="dashboard-header">
          <div className="header-left">
            <button className="menu-toggle" aria-label="Toggle menu">
              <Menu size={20} />
            </button>
            <div className="search-bar">
              <Search size={18} />
              <input type="text" placeholder="Search for transactions, services..." />
            </div>
          </div>
          <div className="header-right">
            <select
              className="currency-selector"
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              aria-label="Select language"
            >
              {Object.entries(languageNames).map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>
            <select
              className="currency-selector"
              value={currencyCtx.currency}
              onChange={(e) => currencyCtx.setCurrency(e.target.value)}
              aria-label="Select currency"
            >
              {currencyCtx.currencies.map(c => (
                <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>
              ))}
            </select>
            <div className="notification-wrapper">
              <button className="icon-btn notification-btn" aria-label="Notifications" onClick={() => setShowNotifications(!showNotifications)}>
                <Bell size={20} />
                {unreadCount > 0 && <span className="badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </button>
              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notif-header">
                    <h4>Notifications</h4>
                    {unreadCount > 0 && <button className="notif-mark-read" onClick={markAllRead}>Mark all read</button>}
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <p className="notif-empty">No notifications yet</p>
                    ) : (
                      notifications.slice(0, 8).map((notif, i) => (
                        <div key={i} className={`notif-item ${notif.read ? '' : 'unread'}`}>
                          <div className={`notif-icon ${notif.type}`}>
                            {notif.type === 'credit' ? '↓' : notif.type === 'debit' ? '↑' : notif.type === 'security' ? '🔒' : '🔔'}
                          </div>
                          <div className="notif-content">
                            <span className="notif-text">{notif.message}</span>
                            <span className="notif-time">{notif.time}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <button className="icon-btn" aria-label="Messages" onClick={() => setActiveSidebar('Messages')}>
              <MessageSquare size={20} />
              {getUnreadCount(currentUser.id) > 0 && <span className="badge">{getUnreadCount(currentUser.id)}</span>}
            </button>
            <div className="user-profile" onClick={onLogout} title="Click to logout">
              <div className="user-avatar">
                {(() => {
                  const photo = localStorage.getItem(`deu_photo_${currentUser.id}`)
                  return photo
                    ? <img src={photo} alt="Profile" className="avatar-img-sm" />
                    : <>{currentUser.firstName[0]}{currentUser.lastName[0]}</>
                })()}
              </div>
              <span>Hello, <strong>{currentUser.firstName}</strong></span>
              <LogOut size={16} className="header-logout-icon" />
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="dashboard-content">
          {activeSidebar === 'Settings' ? (
            <SettingsPage
              user={currentUser}
              refreshUser={refreshUser}
              theme={theme}
              onThemeChange={onThemeChange}
            />
          ) : activeSidebar === 'Admin' ? (
            <AdminPage />
          ) : activeSidebar === 'Accounts' ? (
            <AccountsPage user={currentUser} refreshUser={refreshUser} />
          ) : activeSidebar === 'Transactions' ? (
            <TransactionsPage user={currentUser} refreshUser={refreshUser} />
          ) : activeSidebar === 'Transfers' ? (
            <TransfersPage user={currentUser} refreshUser={refreshUser} />
          ) : activeSidebar === 'Payments' ? (
            <PaymentsPage user={currentUser} refreshUser={refreshUser} />
          ) : activeSidebar === 'Cards' ? (
            <CardsPage user={currentUser} />
          ) : activeSidebar === 'Investments' ? (
            <InvestmentsPage user={currentUser} refreshUser={refreshUser} />
          ) : activeSidebar === 'Analytics' ? (
            <AnalyticsPage user={currentUser} refreshUser={refreshUser} />
          ) : activeSidebar === 'Loans' ? (
            <LoansPage user={currentUser} refreshUser={refreshUser} />
          ) : activeSidebar === 'Services' ? (
            <ServicesPage user={currentUser} />
          ) : activeSidebar === 'Open Banking' ? (
            <OpenBankingPage user={currentUser} refreshUser={refreshUser} />
          ) : activeSidebar === 'Messages' ? (
            <MessagesPage user={currentUser} refreshUser={refreshUser} />
          ) : activeSidebar === 'Rewards' ? (
            <RewardsPage user={currentUser} />
          ) : activeSidebar === 'Help & Support' ? (
            <HelpPage />
          ) : (
          <>
          <div className="greeting">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h1>{getGreeting()}, {currentUser.firstName}! 👋</h1>
                <p>Here's what's happening with your accounts today.</p>
              </div>
              <button className="customize-btn" onClick={() => setShowWidgetCustomizer(true)}>
                ⚙️ Customize
              </button>
            </div>
          </div>

          <div className="content-grid">
            {/* Left Column */}
            <div className="main-column">
              {/* Balance Card */}
              <div className="balance-card">
                <div className="balance-header">
                  <div className="balance-info">
                    <div className="balance-label">
                      <span>Total Balance</span>
                      <button
                        className="eye-btn"
                        onClick={() => setBalanceVisible(!balanceVisible)}
                        aria-label={balanceVisible ? 'Hide balance' : 'Show balance'}
                      >
                        {balanceVisible ? <Eye size={16} /> : <EyeOff size={16} />}
                      </button>
                    </div>
                    <h2 className="balance-amount">
                      {balanceVisible ? <AnimatedNumber value={totalBalance} formatter={formatCurrency} /> : '••••••'}
                    </h2>
                    {totalBalance === 0 && (
                      <p className="balance-change">Deposit money to get started 💰</p>
                    )}
                    {totalBalance > 0 && (
                      <p className="balance-change">Account active ✓</p>
                    )}
                  </div>
                  <div className="balance-filter">
                    <span>All Accounts</span>
                    <ChevronDown size={14} />
                  </div>
                </div>
                <div className="balance-account-row full-width">
                  <span className="acc-label">Acc:</span>
                  <span className="acc-num">{formatAccountNumber(currentUser.accounts[0]?.rawNumber || currentUser.accounts[0]?.number || '')}</span>
                  <button
                    className="copy-btn-sm"
                    onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(currentUser.accounts[0]?.rawNumber || currentUser.accounts[0]?.number || ''); alert('Account number copied') }}
                  >
                    Copy
                  </button>
                </div>
                <div className="balance-actions">
                  <button className="action-btn green" onClick={() => setShowTransferModal(true)}>
                    <Send size={18} />
                    Transfer Money
                  </button>
                  <button className="action-btn primary" onClick={() => setShowDepositModal(true)}>
                    <ArrowDownLeft size={16} />
                    Deposit Money
                  </button>
                </div>
              </div>

              {/* My Accounts */}
              <div className="section-header">
                <h3>My Accounts</h3>
              </div>
              <div className="accounts-grid">
                {currentUser.accounts.map((account) => (
                  <div className="account-card" key={account.id}>
                    <div className="account-card-header">
                      <div className={`account-icon ${account.type}`}>
                        {account.type === 'checking' ? <CreditCard size={20} /> :
                         account.type === 'savings' ? <Landmark size={20} /> :
                         <CreditCard size={20} />}
                      </div>
                      <button className="more-btn" aria-label="More options">
                        <MoreVertical size={16} />
                      </button>
                    </div>
                    <h4>{account.name}</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <p className="account-number" style={{ margin: 0 }}>{formatAccountNumber(account.rawNumber || account.number)}</p>
                      <button
                        style={{ fontSize: 10, padding: '2px 6px', cursor: 'pointer', border: '1px solid var(--border-color)', borderRadius: 4, background: 'var(--bg-white)' }}
                        onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(account.rawNumber || account.number); alert('Account number copied') }}
                      >
                        Copy
                      </button>
                    </div>
                    <p className="account-balance">{balanceVisible ? formatCurrency(account.balance) : '••••••'}</p>
                  </div>
                ))}
              </div>

              {/* Recent Transactions */}
              <div className="section-header">
                <h3>Recent Transactions</h3>
                {currentUser.transactions.length > 5 && <a href="#" className="view-all">View All</a>}
              </div>
              {currentUser.transactions.length === 0 ? (
                <div className="empty-state">
                  <DollarSign size={40} />
                  <h4>No transactions yet</h4>
                  <p>Deposit money to start using your account</p>
                </div>
              ) : (
                <div className="transactions-list">
                  {currentUser.transactions.slice(0, 8).map((tx) => (
                    <div className="transaction-item" key={tx.id}>
                      <div className="tx-left">
                        <div className={`tx-icon ${tx.type === 'credit' ? 'tx-credit' : 'tx-debit'}`}>
                          {tx.type === 'credit' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                        </div>
                        <div>
                          <h4>{tx.description}</h4>
                          <p>{tx.category}</p>
                        </div>
                      </div>
                      <div className="tx-center">{formatDate(tx.date)}</div>
                      <div className="tx-status">{tx.status}</div>
                      <div className={`tx-amount ${tx.type === 'credit' ? 'positive' : 'negative'}`}>
                        {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column */}
            <div className="side-column">
              {/* Quick Actions */}
              <div className="widget-card">
                <div className="widget-header">
                  <h3>Quick Actions</h3>
                </div>
                <div className="quick-actions-grid">
                  <button className="quick-action-btn" onClick={() => setShowDepositModal(true)}>
                    <ArrowDownLeft size={20} />
                    <span>Deposit</span>
                  </button>
                  <button className="quick-action-btn" onClick={() => setShowTransferModal(true)}>
                    <Send size={20} />
                    <span>Transfer</span>
                  </button>
                  <button className="quick-action-btn" onClick={() => setShowPaymentModal(true)}>
                    <Receipt size={20} />
                    <span>Pay Bill</span>
                  </button>
                  <button className="quick-action-btn">
                    <Plus size={20} />
                    <span>More</span>
                  </button>
                </div>
              </div>

              {/* Bill Payments */}
              <div className="widget-card">
                <div className="widget-header">
                  <h3>Bill Payments</h3>
                  <a href="#" className="view-all">View All</a>
                </div>
                <div className="bill-icons">
                  <div className="bill-item" onClick={() => { setPaymentCategory('Electricity'); setShowPaymentModal(true) }}>
                    <div className="bill-icon"><Zap size={20} /></div>
                    <span>Electricity</span>
                  </div>
                  <div className="bill-item" onClick={() => { setPaymentCategory('Water'); setShowPaymentModal(true) }}>
                    <div className="bill-icon"><Droplets size={20} /></div>
                    <span>Water</span>
                  </div>
                  <div className="bill-item" onClick={() => { setPaymentCategory('Internet'); setShowPaymentModal(true) }}>
                    <div className="bill-icon"><Wifi size={20} /></div>
                    <span>Internet</span>
                  </div>
                  <div className="bill-item" onClick={() => { setPaymentCategory('Mobile'); setShowPaymentModal(true) }}>
                    <div className="bill-icon"><Smartphone size={20} /></div>
                    <span>Mobile</span>
                  </div>
                </div>
              </div>

              {/* Investment CTA */}
              <div className="invest-card">
                <h3>Grow your money with DEU Bank</h3>
                <p>Invest in smart options and secure your future.</p>
                <button className="invest-btn">Explore Investments</button>
              </div>

              {/* Spending Overview */}
              {currentUser.transactions.length > 0 && (
                <div className="widget-card">
                  <div className="widget-header">
                    <h3>Spending Overview</h3>
                    <span className="period-badge">This Month ▾</span>
                  </div>
                  <SpendingChart transactions={currentUser.transactions} />
                </div>
              )}
            </div>
          </div>
          </>
          )}
        </div>
      </div>

      {/* Deposit Modal */}
      {showDepositModal && (
        <div className="modal-overlay" onClick={() => setShowDepositModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Deposit Money</h3>
            <p className="modal-subtitle">Add funds to your account</p>

            <div className="modal-form">
              <label>Account</label>
              <select value={depositAccount} onChange={(e) => setDepositAccount(e.target.value)}>
                {currentUser.accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>{acc.name} ({formatCurrency(acc.balance)})</option>
                ))}
              </select>

              <label>Amount</label>
              <input
                type="number"
                placeholder="0.00"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                min="0"
                step="0.01"
              />

              <label>Description (optional)</label>
              <input
                type="text"
                placeholder="e.g., Salary, Gift, etc."
                value={depositDescription}
                onChange={(e) => setDepositDescription(e.target.value)}
              />

              {depositError && <p className="modal-error">{depositError}</p>}
              {depositSuccess && <p className="modal-success">{depositSuccess}</p>}

              <div className="modal-actions">
                <button className="modal-btn primary" onClick={handleDeposit}>Deposit</button>
                <button className="modal-btn secondary" onClick={() => setShowDepositModal(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {showTransferModal && (
        <div className="modal-overlay" onClick={() => setShowTransferModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Transfer Money</h3>
            <p className="modal-subtitle">Move funds between your accounts</p>

            <div className="modal-form">
              <label>From Account</label>
              <select value={transferFrom} onChange={(e) => setTransferFrom(e.target.value)}>
                {currentUser.accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>{acc.name} ({formatCurrency(acc.balance)})</option>
                ))}
              </select>

              <label>To Account</label>
              <select value={transferTo} onChange={(e) => setTransferTo(e.target.value)}>
                {currentUser.accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>{acc.name} ({formatCurrency(acc.balance)})</option>
                ))}
              </select>

              <label>Amount</label>
              <input
                type="number"
                placeholder="0.00"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                min="0"
                step="0.01"
              />

              <label>Note (optional)</label>
              <input
                type="text"
                placeholder="What's this for?"
                value={transferDesc}
                onChange={(e) => setTransferDesc(e.target.value)}
              />

              {transferError && <p className="modal-error">{transferError}</p>}
              {transferSuccess && <p className="modal-success">{transferSuccess}</p>}

              <div className="modal-actions">
                <button className="modal-btn primary" onClick={handleTransfer}>Transfer</button>
                <button className="modal-btn secondary" onClick={() => setShowTransferModal(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Pay {paymentCategory} Bill</h3>
            <p className="modal-subtitle">Pay from your checking account</p>

            <div className="modal-form">
              <label>Amount</label>
              <input
                type="number"
                placeholder="0.00"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                min="0"
                step="0.01"
              />

              {paymentError && <p className="modal-error">{paymentError}</p>}
              {paymentSuccess && <p className="modal-success">{paymentSuccess}</p>}

              <div className="modal-actions">
                <button className="modal-btn primary" onClick={handlePayment}>Pay Now</button>
                <button className="modal-btn secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
