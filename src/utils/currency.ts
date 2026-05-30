export interface CurrencyInfo {
  code: string
  symbol: string
  name: string
}

export const currencies: CurrencyInfo[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka' },
]

const CURRENCY_KEY = 'deu_bank_currency'
const RATES_KEY = 'deu_bank_rates'
const RATES_TIMESTAMP_KEY = 'deu_bank_rates_ts'

// Fallback rates in case API is unreachable
const FALLBACK_RATES: Record<string, number> = {
  USD: 1, EUR: 0.92, KRW: 1506.66, AUD: 1.39, BDT: 122.73,
}

export function getStoredCurrency(): string {
  return localStorage.getItem(CURRENCY_KEY) || 'USD'
}

export function setStoredCurrency(code: string): void {
  localStorage.setItem(CURRENCY_KEY, code)
}

/**
 * Get cached exchange rates from localStorage.
 */
export function getCachedRates(): Record<string, number> {
  const data = localStorage.getItem(RATES_KEY)
  if (data) {
    try { return JSON.parse(data) } catch { /* fall through */ }
  }
  return FALLBACK_RATES
}

/**
 * Check if rates are stale (older than 1 hour).
 */
function ratesAreStale(): boolean {
  const ts = localStorage.getItem(RATES_TIMESTAMP_KEY)
  if (!ts) return true
  const age = Date.now() - parseInt(ts)
  return age > 60 * 60 * 1000 // 1 hour
}

/**
 * Fetch live exchange rates from Open Exchange Rates API (free, no key needed).
 * Rates are relative to USD. Caches for 1 hour.
 */
export async function fetchLiveRates(force = false): Promise<Record<string, number>> {
  // Return cached if fresh (unless forced)
  if (!force && !ratesAreStale()) {
    return getCachedRates()
  }

  try {
    const response = await fetch('https://open.er-api.com/v6/latest/USD')

    if (!response.ok) throw new Error(`API request failed: ${response.status}`)

    const data = await response.json()
    if (data.result !== 'success') throw new Error('API returned error')

    // Extract only the currencies we support
    const allRates = data.rates as Record<string, number>
    const rates: Record<string, number> = { USD: 1 }
    for (const c of currencies) {
      if (allRates[c.code]) {
        rates[c.code] = allRates[c.code]
      }
    }

    // Cache the rates
    localStorage.setItem(RATES_KEY, JSON.stringify(rates))
    localStorage.setItem(RATES_TIMESTAMP_KEY, String(Date.now()))

    console.log('[currency] Live rates fetched:', rates)
    return rates
  } catch (error) {
    console.warn('[currency] Failed to fetch live rates, using fallback:', error)
    // Store fallback so formatCurrency can use it
    localStorage.setItem(RATES_KEY, JSON.stringify(FALLBACK_RATES))
    return FALLBACK_RATES
  }
}

/**
 * Get the current rate for a currency (from cache).
 */
export function getRate(code: string): number {
  const rates = getCachedRates()
  return rates[code] || 1
}

/**
 * Format an amount (stored in USD) into the target currency using live rates.
 */
export function formatInCurrency(amountUSD: number, currencyCode: string): string {
  const rate = getRate(currencyCode)
  const converted = amountUSD * rate

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: rate > 100 ? 0 : 2,
    maximumFractionDigits: rate > 100 ? 0 : 2,
  }).format(converted)
}
