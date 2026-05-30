/**
 * Interest auto-credit system for savings accounts.
 * Calculates and credits daily interest automatically.
 */

const INTEREST_KEY = 'deu_interest_last'
const ANNUAL_RATE = 0.045 // 4.5% annual interest on savings

export function getLastInterestDate(userId: string): string | null {
  return localStorage.getItem(`${INTEREST_KEY}_${userId}`)
}

export function setLastInterestDate(userId: string, date: string): void {
  localStorage.setItem(`${INTEREST_KEY}_${userId}`, date)
}

/**
 * Calculate and apply daily interest to savings accounts.
 * Should be called on each login/app load.
 * Returns the total interest credited.
 */
export function applyDailyInterest(userId: string, accounts: { id: string; type: string; balance: number }[]): { accountId: string; interest: number }[] {
  const lastDate = getLastInterestDate(userId)
  const today = new Date().toISOString().slice(0, 10)

  if (lastDate === today) return [] // Already applied today

  const daysSinceLastCredit = lastDate
    ? Math.floor((Date.now() - new Date(lastDate).getTime()) / 86400000)
    : 1

  if (daysSinceLastCredit <= 0) return []

  const results: { accountId: string; interest: number }[] = []

  accounts.forEach(account => {
    if (account.type === 'savings' && account.balance > 0) {
      // Daily interest = balance * (annual_rate / 365) * days
      const dailyRate = ANNUAL_RATE / 365
      const interest = Math.round(account.balance * dailyRate * daysSinceLastCredit * 100) / 100
      if (interest > 0) {
        results.push({ accountId: account.id, interest })
      }
    }
  })

  setLastInterestDate(userId, today)
  return results
}
