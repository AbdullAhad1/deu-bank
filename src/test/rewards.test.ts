import { describe, it, expect, beforeEach } from 'vitest'
import { getRewardData, addPoints, calculateCashback, processCashback, checkAchievements, processReferral, getPointsValue, UserStats } from '../utils/rewards'

describe('Rewards - Points System', () => {
  const userId = 'test-user-123'

  beforeEach(() => {
    localStorage.clear()
  })

  it('should start with 0 points', () => {
    const data = getRewardData(userId)
    expect(data.points).toBe(0)
    expect(data.cashbackEarned).toBe(0)
    expect(data.unlockedAchievements.length).toBe(0)
  })

  it('should add points correctly', () => {
    addPoints(userId, 100, 'Test bonus')
    const data = getRewardData(userId)
    expect(data.points).toBe(100)
    expect(data.pointsHistory.length).toBe(1)
    expect(data.pointsHistory[0].reason).toBe('Test bonus')
  })

  it('should accumulate points', () => {
    addPoints(userId, 50, 'First')
    addPoints(userId, 75, 'Second')
    const data = getRewardData(userId)
    expect(data.points).toBe(125)
    expect(data.pointsHistory.length).toBe(2)
  })

  it('should calculate points value correctly', () => {
    expect(getPointsValue(100)).toBe(1) // 100 pts = $1
    expect(getPointsValue(500)).toBe(5)
    expect(getPointsValue(0)).toBe(0)
  })
})

describe('Rewards - Cashback', () => {
  const userId = 'test-user-123'

  beforeEach(() => {
    localStorage.clear()
  })

  it('should calculate cashback for bills', () => {
    expect(calculateCashback(100, 'Electricity')).toBe(2) // 2%
    expect(calculateCashback(100, 'Internet')).toBe(3) // 3%
    expect(calculateCashback(100, 'Mobile')).toBe(3) // 3%
  })

  it('should not give cashback on transfers and deposits', () => {
    expect(calculateCashback(1000, 'Transfer')).toBe(0)
    expect(calculateCashback(1000, 'Deposit')).toBe(0)
    expect(calculateCashback(1000, 'Investment')).toBe(0)
  })

  it('should process and store cashback', () => {
    const cashback = processCashback(userId, 100, 'Electricity')
    expect(cashback).toBe(2)

    const data = getRewardData(userId)
    expect(data.cashbackEarned).toBe(2)
    expect(data.points).toBe(20) // 10 pts per $1 cashback
  })
})

describe('Rewards - Achievements', () => {
  const userId = 'test-user-123'

  beforeEach(() => {
    localStorage.clear()
  })

  it('should unlock first deposit achievement', () => {
    const stats: UserStats = {
      totalDeposits: 1, totalTransfers: 0, totalPayments: 0,
      totalInvested: 0, accountAge: 0, loginCount: 1, totalTransactions: 1
    }
    const unlocked = checkAchievements(userId, stats)
    expect(unlocked).toContain('first_deposit')

    const data = getRewardData(userId)
    expect(data.unlockedAchievements).toContain('first_deposit')
    expect(data.points).toBe(50) // first_deposit reward
  })

  it('should not unlock same achievement twice', () => {
    const stats: UserStats = {
      totalDeposits: 1, totalTransfers: 0, totalPayments: 0,
      totalInvested: 0, accountAge: 0, loginCount: 1, totalTransactions: 1
    }
    checkAchievements(userId, stats)
    const secondCheck = checkAchievements(userId, stats)
    expect(secondCheck.length).toBe(0)

    const data = getRewardData(userId)
    expect(data.points).toBe(50) // Still 50, not doubled
  })

  it('should unlock multiple achievements at once', () => {
    const stats: UserStats = {
      totalDeposits: 1, totalTransfers: 1, totalPayments: 1,
      totalInvested: 0, accountAge: 0, loginCount: 1, totalTransactions: 3
    }
    const unlocked = checkAchievements(userId, stats)
    expect(unlocked).toContain('first_deposit')
    expect(unlocked).toContain('transfer_1')
    expect(unlocked).toContain('bill_1')
  })
})

describe('Rewards - Referrals', () => {
  const userId = 'referrer-123'

  beforeEach(() => {
    localStorage.clear()
  })

  it('should process referral and award points', () => {
    processReferral(userId)
    const data = getRewardData(userId)
    expect(data.referralCount).toBe(1)
    expect(data.points).toBeGreaterThanOrEqual(500)
    expect(data.unlockedAchievements).toContain('referral_1')
  })
})
