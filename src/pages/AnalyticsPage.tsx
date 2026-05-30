import { useCurrency } from '../contexts/CurrencyContext'
import { useState } from 'react'
import { BarChart3, TrendingUp, Target, PieChart, Plus, Check, Trash2, AlertTriangle, Download } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { UserProfile, formatCurrency, getTotalBalance } from '../utils/database'
import { getBudgets, saveBudgets, getGoals, saveGoals, addGoal, contributeToGoal, getMonthlySpending, getMonthlyIncome, getMonthlyExpenses, getLast6MonthsData, getBudgetUsage, Budget, FinancialGoal, recordNetWorth, getNetWorthHistory } from '../utils/analytics'
import { exportToCSV, downloadCSV } from '../utils/recurring'
import { useToast } from '../components/Toast'

interface AnalyticsPageProps {
  user: UserProfile
  refreshUser: () => void
}

export default function AnalyticsPage({ user, refreshUser }: AnalyticsPageProps) {
  const _t = useCurrency().tick
  const toast = useToast()
  const [activeTab, setActiveTab] = useState<'overview' | 'budget' | 'goals' | 'networth'>('overview')
  const [budgets, setBudgets] = useState<Budget[]>(getBudgets(user.id))
  const [goals, setGoals] = useState<FinancialGoal[]>(getGoals(user.id))

  // New goal form
  const [showNewGoal, setShowNewGoal] = useState(false)
  const [goalName, setGoalName] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalDeadline, setGoalDeadline] = useState('')
  const [goalIcon, setGoalIcon] = useState('🏠')

  // New budget
  const [showNewBudget, setShowNewBudget] = useState(false)
  const [budgetCategory, setBudgetCategory] = useState('')
  const [budgetLimit, setBudgetLimit] = useState('')

  // Contribute to goal
  const [contributeId, setContributeId] = useState<string | null>(null)
  const [contributeAmount, setContributeAmount] = useState('')

  const monthlyIncome = getMonthlyIncome(user.transactions)
  const monthlyExpenses = getMonthlyExpenses(user.transactions)
  const monthlyData = getLast6MonthsData(user.transactions)
  const budgetUsage = getBudgetUsage(user.transactions, budgets)
  const spending = getMonthlySpending(user.transactions)
  const totalBalance = getTotalBalance(user)

  // Record net worth
  const loans = JSON.parse(localStorage.getItem(`deu_loans_${user.id}`) || '[]')
  const totalLiabilities = loans.reduce((s: number, l: any) => s + (l.remaining || 0), 0)
  recordNetWorth(user.id, totalBalance, totalLiabilities)
  const netWorthHistory = getNetWorthHistory(user.id)

  const handleAddGoal = () => {
    if (!goalName || !goalTarget) return
    addGoal(user.id, { name: goalName, targetAmount: parseFloat(goalTarget), deadline: goalDeadline || '', icon: goalIcon })
    setGoals(getGoals(user.id))
    setShowNewGoal(false)
    setGoalName(''); setGoalTarget(''); setGoalDeadline('')
    toast.showToast('🎯 Goal created!', 'success')
  }

  const handleContribute = (goalId: string) => {
    const amt = parseFloat(contributeAmount)
    if (!amt || amt <= 0) return
    contributeToGoal(user.id, goalId, amt)
    setGoals(getGoals(user.id))
    setContributeId(null)
    setContributeAmount('')
    toast.showToast('💰 Contribution added!', 'success')
  }

  const handleDeleteGoal = (goalId: string) => {
    const updated = goals.filter(g => g.id !== goalId)
    saveGoals(user.id, updated)
    setGoals(updated)
  }

  const handleAddBudget = () => {
    if (!budgetCategory || !budgetLimit) return
    const colors = ['#1a5c2e', '#3b82f6', '#f97316', '#eab308', '#8b5cf6', '#ec4899', '#ef4444']
    const newBudget: Budget = { id: Date.now().toString(36), category: budgetCategory, monthlyLimit: parseFloat(budgetLimit), color: colors[budgets.length % colors.length] }
    const updated = [...budgets, newBudget]
    setBudgets(updated)
    saveBudgets(user.id, updated)
    setShowNewBudget(false)
    setBudgetCategory(''); setBudgetLimit('')
    toast.showToast('✅ Budget category added', 'success')
  }

  const handleExport = () => {
    const csv = exportToCSV(user.transactions)
    downloadCSV(csv, `DEU_Bank_Transactions_${new Date().toISOString().slice(0, 10)}.csv`)
    toast.showToast('📄 Transactions exported to CSV', 'success')
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'budget', label: 'Budget Planner' },
    { id: 'goals', label: 'Financial Goals' },
    { id: 'networth', label: 'Net Worth' },
  ]

  return (
    <div className="page-content">
      <div className="page-header-row">
        <div>
          <h1>Analytics & Planning</h1>
          <p>Track spending, set budgets, and plan your financial future</p>
        </div>
        <button className="primary-action-btn" onClick={handleExport}>
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="settings-tabs" style={{ marginBottom: 24 }}>
        {tabs.map(tab => (
          <button key={tab.id} className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id as any)}>{tab.label}</button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === 'overview' && (
        <>
          {/* Summary Cards */}
          <div className="invest-summary-grid">
            <div className="invest-summary-card">
              <span className="isc-label">Monthly Income</span>
              <span className="isc-value positive">{formatCurrency(monthlyIncome)}</span>
            </div>
            <div className="invest-summary-card">
              <span className="isc-label">Monthly Expenses</span>
              <span className="isc-value negative">{formatCurrency(monthlyExpenses)}</span>
            </div>
            <div className="invest-summary-card">
              <span className="isc-label">Net This Month</span>
              <span className={`isc-value ${monthlyIncome - monthlyExpenses >= 0 ? 'positive' : 'negative'}`}>
                {formatCurrency(monthlyIncome - monthlyExpenses)}
              </span>
            </div>
            <div className="invest-summary-card">
              <span className="isc-label">Savings Rate</span>
              <span className="isc-value">
                {monthlyIncome > 0 ? Math.round(((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100) : 0}%
              </span>
            </div>
          </div>

          {/* Income vs Expenses Chart */}
          <div className="analytics-chart-card">
            <h3>Income vs Expenses (Last 6 Months)</h3>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="income" fill="#16a34a" name="Income" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Spending Breakdown */}
          <div className="analytics-chart-card">
            <h3>Spending by Category (This Month)</h3>
            {Object.keys(spending).length === 0 ? (
              <p style={{ color: 'var(--text-light)', textAlign: 'center', padding: 20 }}>No spending data this month</p>
            ) : (
              <div className="spending-bars">
                {Object.entries(spending).sort((a, b) => b[1] - a[1]).map(([cat, amount]) => (
                  <div key={cat} className="spending-bar-item">
                    <div className="sbi-label">
                      <span>{cat}</span>
                      <span>{formatCurrency(amount)}</span>
                    </div>
                    <div className="sbi-bar">
                      <div className="sbi-fill" style={{ width: `${Math.min((amount / Math.max(...Object.values(spending))) * 100, 100)}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Budget Planner */}
      {activeTab === 'budget' && (
        <>
          <div className="analytics-chart-card">
            <div className="mls-header">
              <h3>Monthly Budgets</h3>
              <button className="lcv2-edit" onClick={() => setShowNewBudget(true)}>+ Add Category</button>
            </div>

            {showNewBudget && (
              <div className="inline-form" style={{ marginBottom: 16 }}>
                <input type="text" placeholder="Category name" value={budgetCategory} onChange={(e) => setBudgetCategory(e.target.value)} style={{ padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 13 }} />
                <input type="number" placeholder="Monthly limit" value={budgetLimit} onChange={(e) => setBudgetLimit(e.target.value)} style={{ padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 13, width: 120 }} />
                <button className="save-btn" style={{ padding: '8px 16px' }} onClick={handleAddBudget}>Add</button>
              </div>
            )}

            <div className="budget-list">
              {budgetUsage.map(b => (
                <div key={b.category} className="budget-item">
                  <div className="bi-header">
                    <span className="bi-category" style={{ color: b.color }}>● {b.category}</span>
                    <span className="bi-amounts">{formatCurrency(b.spent)} / {formatCurrency(b.limit)}</span>
                  </div>
                  <div className="bi-bar">
                    <div className="bi-fill" style={{ width: `${b.percent}%`, background: b.percent > 90 ? '#ef4444' : b.percent > 70 ? '#f97316' : b.color }}></div>
                  </div>
                  {b.percent > 90 && (
                    <span className="bi-warning"><AlertTriangle size={12} /> Near limit!</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Financial Goals */}
      {activeTab === 'goals' && (
        <>
          <div className="invest-actions">
            <button className="invest-action-btn" onClick={() => setShowNewGoal(true)}>
              <Target size={16} /> Create New Goal
            </button>
          </div>

          {showNewGoal && (
            <div className="analytics-chart-card" style={{ marginBottom: 16 }}>
              <h3>New Financial Goal</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                <div className="tf-field-group"><label>Goal Name</label><input type="text" value={goalName} onChange={(e) => setGoalName(e.target.value)} placeholder="e.g., Vacation Fund" /></div>
                <div className="tf-field-group"><label>Target Amount</label><input type="number" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} placeholder="0.00" /></div>
                <div className="tf-field-group"><label>Deadline (optional)</label><input type="date" value={goalDeadline} onChange={(e) => setGoalDeadline(e.target.value)} /></div>
                <div className="tf-field-group"><label>Icon</label>
                  <select value={goalIcon} onChange={(e) => setGoalIcon(e.target.value)} style={{ padding: '10px', border: '1.5px solid var(--border-color)', borderRadius: 8, fontSize: 16 }}>
                    <option value="🏠">🏠 House</option>
                    <option value="🚗">🚗 Car</option>
                    <option value="✈️">✈️ Travel</option>
                    <option value="🎓">🎓 Education</option>
                    <option value="💍">💍 Wedding</option>
                    <option value="🏖️">🏖️ Vacation</option>
                    <option value="💻">💻 Tech</option>
                    <option value="🎯">🎯 Other</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="tf-submit" style={{ width: 'auto', padding: '10px 20px' }} onClick={handleAddGoal}>Create Goal</button>
                <button className="ibf-cancel" onClick={() => setShowNewGoal(false)}>Cancel</button>
              </div>
            </div>
          )}

          {goals.length === 0 ? (
            <div className="empty-box"><p>No financial goals yet. Create one to start saving!</p></div>
          ) : (
            <div className="goals-grid">
              {goals.map(goal => {
                const percent = goal.targetAmount > 0 ? Math.round((goal.currentAmount / goal.targetAmount) * 100) : 0
                return (
                  <div key={goal.id} className="goal-card">
                    <div className="gc-header">
                      <span className="gc-icon">{goal.icon}</span>
                      <div className="gc-info">
                        <h4>{goal.name}</h4>
                        {goal.deadline && <span className="gc-deadline">Target: {new Date(goal.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>}
                      </div>
                      <button className="gc-delete" onClick={() => handleDeleteGoal(goal.id)}><Trash2 size={14} /></button>
                    </div>
                    <div className="gc-progress">
                      <div className="gc-progress-bar">
                        <div className="gc-progress-fill" style={{ width: `${percent}%` }}></div>
                      </div>
                      <div className="gc-progress-labels">
                        <span>{formatCurrency(goal.currentAmount)}</span>
                        <span>{percent}%</span>
                        <span>{formatCurrency(goal.targetAmount)}</span>
                      </div>
                    </div>
                    {contributeId === goal.id ? (
                      <div className="gc-contribute-form">
                        <input type="number" placeholder="Amount" value={contributeAmount} onChange={(e) => setContributeAmount(e.target.value)} />
                        <button onClick={() => handleContribute(goal.id)}>Add</button>
                        <button className="gc-cancel" onClick={() => setContributeId(null)}>✕</button>
                      </div>
                    ) : (
                      <button className="gc-contribute-btn" onClick={() => setContributeId(goal.id)}>
                        <Plus size={14} /> Add Funds
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* Net Worth */}
      {activeTab === 'networth' && (
        <>
          <div className="invest-summary-grid">
            <div className="invest-summary-card">
              <span className="isc-label">Total Assets</span>
              <span className="isc-value">{formatCurrency(totalBalance)}</span>
            </div>
            <div className="invest-summary-card">
              <span className="isc-label">Total Liabilities</span>
              <span className="isc-value negative">{formatCurrency(totalLiabilities)}</span>
            </div>
            <div className="invest-summary-card">
              <span className="isc-label">Net Worth</span>
              <span className={`isc-value ${totalBalance - totalLiabilities >= 0 ? 'positive' : 'negative'}`}>
                {formatCurrency(totalBalance - totalLiabilities)}
              </span>
            </div>
          </div>

          <div className="analytics-chart-card">
            <h3>Net Worth Over Time</h3>
            {netWorthHistory.length < 2 ? (
              <p style={{ color: 'var(--text-light)', textAlign: 'center', padding: 20 }}>Net worth history will build up over time as you use the app.</p>
            ) : (
              <div style={{ width: '100%', height: 250 }}>
                <ResponsiveContainer>
                  <BarChart data={netWorthHistory.slice(-30)} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="date" fontSize={10} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="netWorth" fill="#1a5c2e" name="Net Worth" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
