import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { getStoredCurrency, setStoredCurrency, fetchLiveRates, currencies, CurrencyInfo, formatInCurrency } from '../utils/currency'

interface CurrencyContextType {
  currency: string
  setCurrency: (code: string) => void
  currencies: CurrencyInfo[]
  ratesLoaded: boolean
  // tick increments on currency/rate changes to force child re-renders
  tick: number
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: 'USD',
  setCurrency: () => {},
  currencies: currencies,
  ratesLoaded: false,
  tick: 0,
})

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState(getStoredCurrency())
  const [ratesLoaded, setRatesLoaded] = useState(false)
  const [tick, setTick] = useState(0)

  // Always fetch live rates on app start
  useEffect(() => {
    fetchLiveRates(true).then(() => {
      setRatesLoaded(true)
      setTick(t => t + 1)
    })
  }, [])

  const setCurrency = useCallback((code: string) => {
    setCurrencyState(code)
    setStoredCurrency(code)
    // Bump tick to force all children using useCurrency() to re-render
    setTick(t => t + 1)
  }, [])

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, currencies, ratesLoaded, tick }}>
      {children}
    </CurrencyContext.Provider>
  )
}

export function useCurrency() {
  return useContext(CurrencyContext)
}
