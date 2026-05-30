/**
 * Social & Rewards system: achievements, loyalty points, cashback, referrals.
 */

export interface Achievement {
  id: string
  name: string
  description: string
  icon: string
  condition: (stats: UserStats) => boolean
  reward: number // loyalty points
}

export interface UserStats {
  totalDeposits: number
  totalTransfers: number
  totalPayments: number
  totalInvested: number
  accountAge: number // days
  loginCount: number
  totalTransactions: number
}

export interface RewardData {
  points: number
  cashbackEarned: number
  referralCode: string
  referralCount: number
  unlockedAchievements: string[]
  pointsHistory: { date: string; amount: number; reason: string }[]
}

const REWARDS_KEY = 'deu_rewards'

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_deposit', name: 'First Steps', description: 'Make your first deposit', icon: '🎉', condition: (s) => s.totalDeposits >= 1, reward: 50 },
  { id: 'deposit_10', name: 'Regular Saver', description: 'Make 10 deposits', icon: '💰', condition: (s) => s.totalDeposits >= 10, reward: 200 },
  { id: 'transfer_1', name: 'Money Mover', description: 'Make your first transfer', icon: '📤', condition: (s) => s.totalTransfers >= 1, reward: 50 },
  { id: 'transfer_10', name: 'Transfer Pro', description: 'Complete 10 transfers', icon: '🚀', condition: (s) => s.totalTransfers >= 10, reward: 200 },
  { id: 'bill_1', name: 'Bill Payer', description: 'Pay your first bill', icon: '📋', condition: (s) => s.totalPayments >= 1, reward: 50 },
  { id: 'bill_10', name: 'Bill Master', description: 'Pay 10 bills', icon: '⚡', condition: (s) => s.totalPayments >= 10, reward: 200 },
  { id: 'investor', name: 'Investor', description: 'Make your first investment', icon: '📈', condition: (s) => s.totalInvested >= 1, reward: 100 },
  { id: 'tx_50', name: 'Active Banker', description: 'Complete 50 transactions', icon: '🏆', condition: (s) => s.totalTransactions >= 50, reward: 500 },
  { id: 'tx_100', name: 'Power User', description: 'Complete 100 transactions', icon: '👑', condition: (s) => s.totalTransactions >= 100, reward: 1000 },
  { id: 'week_old', name: 'One Week', description: 'Account is 7 days old', icon: '📅', condition: (s) => s.accountAge >= 7, reward: 100 },
  { id: 'month_old', name: 'One Month', description: 'Account is 30 days old', icon: '🗓️', condition: (s) => s.accountAge >= 30, reward: 300 },
  { id: 'referral_1', name: 'Networker', description: 'Refer your first friend', icon: '🤝', condition: () => false, reward: 500 }, // Special handling
]

export function getRewardData(userId: string): RewardData {
  const data = localStorage.getItem(`${REWARDS_KEY}_${userId}`)
  if (data) {
    try { return JSON.parse(data) } catch { /* */ }
  }
  return {
    points: 0,
    cashbackEarned: 0,
    referralCode: generateReferralCode(userId),
    referralCount: 0,
    unlockedAchievements: [],
    pointsHistory: [],
  }
}

export function saveRewardData(userId: string, data: RewardData): void {
  localStorage.setItem(`${REWARDS_KEY}_${userId}`, JSON.stringify(data))
}

export function addPoints(userId: string, amount: number, reason: string): void {
  const data = getRewardData(userId)
  data.points += amount
  data.pointsHistory.unshift({ date: new Date().toISOString(), amount, reason })
  if (data.pointsHistory.length > 100) data.pointsHistory = data.pointsHistory.slice(0, 100)
  saveRewardData(userId, data)
}

export function calculateCashback(amount: number, category: string): number {
  // Cashback rates by category
  const rates: Record<string, number> = {
    'Electricity': 0.02, 'Water': 0.02, 'Internet': 0.03, 'Mobile': 0.03,
    'Shopping': 0.01, 'Transfer': 0, 'Deposit': 0, 'Investment': 0,
    'Loan': 0, 'Loan Payment': 0, 'Open Banking Transfer': 0,
    'default': 0.01,
  }
  const rate = category in rates ? rates[category] : rates['default']
  return Math.round(amount * rate * 100) / 100
}

export function processCashback(userId: string, amount: number, category: string): number {
  const cashback = calculateCashback(amount, category)
  if (cashback > 0) {
    const data = getRewardData(userId)
    data.cashbackEarned += cashback
    data.points += Math.round(cashback * 10) // 10 points per dollar cashback
    data.pointsHistory.unshift({ date: new Date().toISOString(), amount: Math.round(cashback * 10), reason: `Cashback: ${category}` })
    saveRewardData(userId, data)
  }
  return cashback
}

export function checkAchievements(userId: string, stats: UserStats): string[] {
  const data = getRewardData(userId)
  const newlyUnlocked: string[] = []

  ACHIEVEMENTS.forEach(achievement => {
    if (!data.unlockedAchievements.includes(achievement.id) && achievement.condition(stats)) {
      data.unlockedAchievements.push(achievement.id)
      data.points += achievement.reward
      data.pointsHistory.unshift({ date: new Date().toISOString(), amount: achievement.reward, reason: `Achievement: ${achievement.name}` })
      newlyUnlocked.push(achievement.id)
    }
  })

  if (newlyUnlocked.length > 0) {
    saveRewardData(userId, data)
  }
  return newlyUnlocked
}

export function processReferral(referrerId: string): void {
  const data = getRewardData(referrerId)
  data.referralCount += 1
  data.points += 500
  data.pointsHistory.unshift({ date: new Date().toISOString(), amount: 500, reason: 'Referral bonus' })
  // Unlock referral achievement
  if (!data.unlockedAchievements.includes('referral_1')) {
    data.unlockedAchievements.push('referral_1')
    data.points += 500
    data.pointsHistory.unshift({ date: new Date().toISOString(), amount: 500, reason: 'Achievement: Networker' })
  }
  saveRewardData(referrerId, data)
}

function generateReferralCode(userId: string): string {
  return 'DEU' + userId.slice(0, 6).toUpperCase()
}

export function getPointsValue(points: number): number {
  return points * 0.01 // 100 points = $1
}
