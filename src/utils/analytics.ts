/**
 * Analytics & Financial Planning utilities.
 * Budget planner, goals tracker, spending reports, net worth.
 */

import { Transaction } from './database'

export interface Budget {
  id: string
  category: string
  monthlyLimit: number
  color: string
}

export interface FinancialGoal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  deadline: string
  icon: string
  createdAt: string
}

export interface NetWorthEntry {
  date: string
  assets: number
  liabilities: number
  netWorth: number
}

const BUDGETS_KEY = 'deu_budgets'
const GOALS_KEY = 'deu_goals'
const NETWORTH_KEY = 'deu_networth'

// Budgets
export function getBudgets(userId: string): Budget[] {
  const data = localStorage.getItem(`${BUDGETS_KEY}_${userId}`)
  if (data) return JSON.parse(data)
  // Default budgets
  return [
    { id: '1', category: 'Shopping', monthlyLimit: 500, color: '#1a5c2e' },
    { id: '2', category: 'Bills', monthlyLimit: 300, color: '#2d8a4e' },
    { id: '3', category: 'Transfer', monthlyLimit: 1000, color: '#3b82f6' },
    { id: '4', category: 'Entertainment', monthlyLimit: 200, color: '#f97316' },
    { id: '5', category: 'Food', monthlyLimit: 400, color: '#eab308' },
  ]
}

export function saveBudgets(userId: string, budgets: Budget[]): void {
  localStorage.setItem(`${BUDGETS_KEY}_${userId}`, JSON.stringify(budgets))
}

// Financial Goals
export function getGoals(userId: string): FinancialGoal[] {
  const data = localStorage.getItem(`${GOALS_KEY}_${userId}`)
  return data ? JSON.parse(data) : []
}

export function saveGoals(userId: string, goals: FinancialGoal[]): void {
  localStorage.setItem(`${GOALS_KEY}_${userId}`, JSON.stringify(goals))
}

export function addGoal(userId: string, goal: Omit<FinancialGoal, 'id' | 'currentAmount' | 'createdAt'>): FinancialGoal {
  const goals = getGoals(userId)
  const newGoal: FinancialGoal = { ...goal, id: Date.now().toString(36), currentAmount: 0, createdAt: new Date().toISOString() }
  goals.push(newGoal)
  saveGoals(userId, goals)
  return newGoal
}

export function contributeToGoal(userId: string, goalId: string, amount: number): void {
  const goals = getGoals(userId)
  const updated = goals.map(g => g.id === goalId ? { ...g, currentAmount: Math.min(g.currentAmount + amount, g.targetAmount) } : g)
  saveGoals(userId, updated)
}

// Net Worth
export function getNetWorthHistory(userId: string): NetWorthEntry[] {
  const data = localStorage.getItem(`${NETWORTH_KEY}_${userId}`)
  return data ? JSON.parse(data) : []
}

export function recordNetWorth(userId: string, assets: number, liabilities: number): void {
  const history = getNetWorthHistory(userId)
  const today = new Date().toISOString().slice(0, 10)
  // Only one entry per day
  const existing = history.findIndex(e => e.date === today)
  const entry: NetWorthEntry = { date: today, assets, liabilities, netWorth: assets - liabilities }
  if (existing >= 0) {
    history[existing] = entry
  } else {
    history.push(entry)
  }
  localStorage.setItem(`${NETWORTH_KEY}_${userId}`, JSON.stringify(history.slice(-90))) // Keep 90 days
}

// Spending Analytics
export function getMonthlySpending(transactions: Transaction[], month?: number, year?: number): Record<string, number> {
  const now = new Date()
  const targetMonth = month ?? now.getMonth()
  const targetYear = year ?? now.getFullYear()

  return transactions
    .filter(t => {
      const d = new Date(t.date)
      return t.type === 'debit' && d.getMonth() === targetMonth && d.getFullYear() === targetYear
    })
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount
      return acc
    }, {} as Record<string, number>)
}

export function getMonthlyIncome(transactions: Transaction[], month?: number, year?: number): number {
  const now = new Date()
  const targetMonth = month ?? now.getMonth()
  const targetYear = year ?? now.getFullYear()

  return transactions
    .filter(t => {
      const d = new Date(t.date)
      return t.type === 'credit' && d.getMonth() === targetMonth && d.getFullYear() === targetYear
    })
    .reduce((sum, t) => sum + t.amount, 0)
}

export function getMonthlyExpenses(transactions: Transaction[], month?: number, year?: number): number {
  const now = new Date()
  const targetMonth = month ?? now.getMonth()
  const targetYear = year ?? now.getFullYear()

  return transactions
    .filter(t => {
      const d = new Date(t.date)
      return t.type === 'debit' && d.getMonth() === targetMonth && d.getFullYear() === targetYear
    })
    .reduce((sum, t) => sum + t.amount, 0)
}

export function getLast6MonthsData(transactions: Transaction[]): { month: string; income: number; expenses: number }[] {
  const result = []
  const now = new Date()

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const month = d.toLocaleDateString('en-US', { month: 'short' })
    const income = getMonthlyIncome(transactions, d.getMonth(), d.getFullYear())
    const expenses = getMonthlyExpenses(transactions, d.getMonth(), d.getFullYear())
    result.push({ month, income, expenses })
  }

  return result
}

export function getBudgetUsage(transactions: Transaction[], budgets: Budget[]): { category: string; limit: number; spent: number; color: string; percent: number }[] {
  const spending = getMonthlySpending(transactions)
  return budgets.map(b => {
    const spent = spending[b.category] || 0
    return { category: b.category, limit: b.monthlyLimit, spent, color: b.color, percent: Math.min((spent / b.monthlyLimit) * 100, 100) }
  })
}
