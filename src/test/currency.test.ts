import { describe, it, expect, beforeEach } from 'vitest'
import { getStoredCurrency, setStoredCurrency, formatInCurrency, getRate, getCachedRates } from '../utils/currency'

describe('Currency - Storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should default to USD', () => {
    expect(getStoredCurrency()).toBe('USD')
  })

  it('should store and retrieve currency preference', () => {
    setStoredCurrency('EUR')
    expect(getStoredCurrency()).toBe('EUR')
  })
})

describe('Currency - Formatting', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should format USD correctly', () => {
    const formatted = formatInCurrency(100, 'USD')
    expect(formatted).toContain('100')
    expect(formatted).toContain('$')
  })

  it('should convert using rates', () => {
    // Set cached rates
    localStorage.setItem('deu_bank_rates', JSON.stringify({ USD: 1, EUR: 0.92, BDT: 122.73 }))

    const eurFormatted = formatInCurrency(100, 'EUR')
    expect(eurFormatted).toContain('92') // 100 * 0.92

    const bdtFormatted = formatInCurrency(100, 'BDT')
    expect(bdtFormatted).toContain('12,273') // 100 * 122.73, no decimals for high-rate currencies
  })

  it('should use fallback rates when no cache', () => {
    const rate = getRate('BDT')
    expect(rate).toBeGreaterThan(100) // BDT fallback is ~122
  })
})
