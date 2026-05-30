import { describe, it, expect } from 'vitest'
import { getMonthlySpending, getMonthlyIncome, getMonthlyExpenses, getBudgetUsage, Budget } from '../utils/analytics'
import { Transaction } from '../utils/database'

const now = new Date()
const thisMonth = now.getMonth()
const thisYear = now.getFullYear()

const mockTransactions: Transaction[] = [
  { id: '1', type: 'credit', amount: 5000, description: 'Salary', category: 'Deposit', date: new Date(thisYear, thisMonth, 1).toISOString(), status: 'completed' },
  { id: '2', type: 'debit', amount: 200, description: 'Groceries', category: 'Shopping', date: new Date(thisYear, thisMonth, 5).toISOString(), status: 'completed' },
  { id: '3', type: 'debit', amount: 100, description: 'Electric bill', category: 'Bills', date: new Date(thisYear, thisMonth, 10).toISOString(), status: 'completed' },
  { id: '4', type: 'debit', amount: 50, description: 'Netflix', category: 'Entertainment', date: new Date(thisYear, thisMonth, 12).toISOString(), status: 'completed' },
  { id: '5', type: 'credit', amount: 1000, description: 'Freelance', category: 'Deposit', date: new Date(thisYear, thisMonth, 15).toISOString(), status: 'completed' },
  { id: '6', type: 'debit', amount: 300, description: 'Transfer', category: 'Transfer', date: new Date(thisYear, thisMonth, 18).toISOString(), status: 'completed' },
]

describe('Analytics - Monthly Spending', () => {
  it('should calculate spending by category', () => {
    const spending = getMonthlySpending(mockTransactions, thisMonth, thisYear)
    expect(spending['Shopping']).toBe(200)
    expect(spending['Bills']).toBe(100)
    expect(spending['Entertainment']).toBe(50)
    expect(spending['Transfer']).toBe(300)
    expect(spending['Deposit']).toBeUndefined() // Credits not included
  })

  it('should calculate monthly income', () => {
    const income = getMonthlyIncome(mockTransactions, thisMonth, thisYear)
    expect(income).toBe(6000) // 5000 + 1000
  })

  it('should calculate monthly expenses', () => {
    const expenses = getMonthlyExpenses(mockTransactions, thisMonth, thisYear)
    expect(expenses).toBe(650) // 200 + 100 + 50 + 300
  })
})

describe('Analytics - Budget Usage', () => {
  const budgets: Budget[] = [
    { id: '1', category: 'Shopping', monthlyLimit: 500, color: '#1a5c2e' },
    { id: '2', category: 'Bills', monthlyLimit: 200, color: '#3b82f6' },
    { id: '3', category: 'Entertainment', monthlyLimit: 100, color: '#f97316' },
  ]

  it('should calculate budget usage percentages', () => {
    const usage = getBudgetUsage(mockTransactions, budgets)

    const shopping = usage.find(u => u.category === 'Shopping')!
    expect(shopping.spent).toBe(200)
    expect(shopping.limit).toBe(500)
    expect(shopping.percent).toBe(40)

    const bills = usage.find(u => u.category === 'Bills')!
    expect(bills.spent).toBe(100)
    expect(bills.percent).toBe(50)

    const entertainment = usage.find(u => u.category === 'Entertainment')!
    expect(entertainment.spent).toBe(50)
    expect(entertainment.percent).toBe(50)
  })

  it('should cap percentage at 100', () => {
    const overBudget: Transaction[] = [
      { id: '1', type: 'debit', amount: 600, description: 'Big purchase', category: 'Shopping', date: new Date(thisYear, thisMonth, 5).toISOString(), status: 'completed' },
    ]
    const usage = getBudgetUsage(overBudget, budgets)
    const shopping = usage.find(u => u.category === 'Shopping')!
    expect(shopping.percent).toBe(100) // Capped
  })
})
