/**
 * Crypto staking simulator.
 */

export interface StakedAsset {
  id: string
  symbol: string
  name: string
  amount: number
  apy: number
  stakedAt: string
  lockDays: number
  earned: number
}

const STAKING_KEY = 'deu_staking'

export const STAKING_OPTIONS = [
  { symbol: 'ETH', name: 'Ethereum', apy: 4.2, minLock: 30 },
  { symbol: 'SOL', name: 'Solana', apy: 6.8, minLock: 14 },
  { symbol: 'ADA', name: 'Cardano', apy: 5.1, minLock: 21 },
  { symbol: 'DOT', name: 'Polkadot', apy: 12.0, minLock: 28 },
  { symbol: 'ATOM', name: 'Cosmos', apy: 18.5, minLock: 21 },
]

export function getStakedAssets(userId: string): StakedAsset[] {
  const data = localStorage.getItem(`${STAKING_KEY}_${userId}`)
  if (!data) return []
  const assets: StakedAsset[] = JSON.parse(data)
  // Calculate earned based on time
  return assets.map(a => {
    const daysPassed = Math.floor((Date.now() - new Date(a.stakedAt).getTime()) / 86400000)
    const dailyRate = a.apy / 100 / 365
    const earned = Math.round(a.amount * dailyRate * daysPassed * 10000) / 10000
    return { ...a, earned }
  })
}

export function stakeAsset(userId: string, symbol: string, name: string, amount: number, apy: number, lockDays: number): StakedAsset {
  const assets = getStakedAssets(userId)
  const newStake: StakedAsset = {
    id: Date.now().toString(36),
    symbol, name, amount, apy, lockDays,
    stakedAt: new Date().toISOString(),
    earned: 0,
  }
  assets.push(newStake)
  localStorage.setItem(`${STAKING_KEY}_${userId}`, JSON.stringify(assets))
  return newStake
}

export function unstake(userId: string, stakeId: string): StakedAsset | null {
  const assets = getStakedAssets(userId)
  const asset = assets.find(a => a.id === stakeId)
  if (!asset) return null
  const updated = assets.filter(a => a.id !== stakeId)
  localStorage.setItem(`${STAKING_KEY}_${userId}`, JSON.stringify(updated))
  return asset
}
