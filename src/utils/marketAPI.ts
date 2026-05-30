/**
 * Real Market Data API
 * Uses CoinGecko (free, no API key) for crypto prices
 * and simulated stock data based on real market ranges.
 */

export interface MarketAsset {
  id: string
  symbol: string
  name: string
  type: 'crypto' | 'stock' | 'etf'
  price: number
  change24h: number
  marketCap?: number
  icon?: string
}

// Crypto assets fetched from CoinGecko
const CRYPTO_IDS = 'bitcoin,ethereum,solana,cardano,ripple,dogecoin,polkadot,avalanche-2,chainlink,litecoin,uniswap,stellar,monero,tron,cosmos'

// Stock/ETF data (we'll use real-ish prices that update)
const STOCK_BASE_PRICES: Record<string, { name: string; price: number; type: 'stock' | 'etf'; icon: string }> = {
  AAPL: { name: 'Apple Inc', price: 198.50, type: 'stock', icon: 'https://assets.parqet.com/logos/symbol/AAPL' },
  MSFT: { name: 'Microsoft Corp', price: 430.20, type: 'stock', icon: 'https://assets.parqet.com/logos/symbol/MSFT' },
  GOOGL: { name: 'Alphabet Inc', price: 176.80, type: 'stock', icon: 'https://assets.parqet.com/logos/symbol/GOOGL' },
  AMZN: { name: 'Amazon.com Inc', price: 186.40, type: 'stock', icon: 'https://assets.parqet.com/logos/symbol/AMZN' },
  TSLA: { name: 'Tesla Inc', price: 178.90, type: 'stock', icon: 'https://assets.parqet.com/logos/symbol/TSLA' },
  NVDA: { name: 'NVIDIA Corp', price: 131.50, type: 'stock', icon: 'https://assets.parqet.com/logos/symbol/NVDA' },
  META: { name: 'Meta Platforms', price: 505.60, type: 'stock', icon: 'https://assets.parqet.com/logos/symbol/META' },
  SPY: { name: 'S&P 500 ETF', price: 531.20, type: 'etf', icon: 'https://assets.parqet.com/logos/symbol/SPY' },
  QQQ: { name: 'Nasdaq 100 ETF', price: 454.80, type: 'etf', icon: 'https://assets.parqet.com/logos/symbol/QQQ' },
  VOO: { name: 'Vanguard S&P 500', price: 488.90, type: 'etf', icon: 'https://assets.parqet.com/logos/symbol/VOO' },
}

const MARKET_CACHE_KEY = 'deu_market_data'
const MARKET_CACHE_TS_KEY = 'deu_market_ts'

/**
 * Fetch real crypto prices from CoinGecko API
 */
async function fetchCryptoPrices(): Promise<MarketAsset[]> {
  try {
    const response = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${CRYPTO_IDS}&vs_currencies=usd&include_24hr_change=true&include_market_cap=true`
    )
    if (!response.ok) throw new Error('CoinGecko API failed')
    const data = await response.json()

    const symbolMap: Record<string, string> = {
      bitcoin: 'BTC', ethereum: 'ETH', solana: 'SOL',
      cardano: 'ADA', ripple: 'XRP', dogecoin: 'DOGE',
      polkadot: 'DOT', 'avalanche-2': 'AVAX',
      chainlink: 'LINK', litecoin: 'LTC', uniswap: 'UNI',
      stellar: 'XLM', monero: 'XMR', tron: 'TRX', cosmos: 'ATOM',
    }

    const nameMap: Record<string, string> = {
      bitcoin: 'Bitcoin', ethereum: 'Ethereum', solana: 'Solana',
      cardano: 'Cardano', ripple: 'XRP', dogecoin: 'Dogecoin',
      polkadot: 'Polkadot', 'avalanche-2': 'Avalanche',
      chainlink: 'Chainlink', litecoin: 'Litecoin', uniswap: 'Uniswap',
      stellar: 'Stellar', monero: 'Monero', tron: 'TRON', cosmos: 'Cosmos',
    }

    // CoinGecko image IDs for logos
    const coinImageIds: Record<string, string> = {
      bitcoin: 'https://coin-images.coingecko.com/coins/images/1/small/bitcoin.png',
      ethereum: 'https://coin-images.coingecko.com/coins/images/279/small/ethereum.png',
      solana: 'https://coin-images.coingecko.com/coins/images/4128/small/solana.png',
      cardano: 'https://coin-images.coingecko.com/coins/images/975/small/cardano.png',
      ripple: 'https://coin-images.coingecko.com/coins/images/44/small/xrp-symbol-white-128.png',
      dogecoin: 'https://coin-images.coingecko.com/coins/images/5/small/dogecoin.png',
      polkadot: 'https://coin-images.coingecko.com/coins/images/12171/small/polkadot.png',
      'avalanche-2': 'https://coin-images.coingecko.com/coins/images/12559/small/Avalanche_Circle_RedWhite_Trans.png',
      chainlink: 'https://coin-images.coingecko.com/coins/images/877/small/chainlink-new-logo.png',
      litecoin: 'https://coin-images.coingecko.com/coins/images/2/small/litecoin.png',
      uniswap: 'https://coin-images.coingecko.com/coins/images/12504/small/uni.png',
      stellar: 'https://coin-images.coingecko.com/coins/images/100/small/Stellar_symbol_black_RGB.png',
      monero: 'https://coin-images.coingecko.com/coins/images/69/small/monero_logo.png',
      tron: 'https://coin-images.coingecko.com/coins/images/1094/small/tron-logo.png',
      cosmos: 'https://coin-images.coingecko.com/coins/images/1481/small/cosmos_hub.png',
    }

    return Object.entries(data).map(([id, info]: [string, any]) => ({
      id,
      symbol: symbolMap[id] || id.toUpperCase(),
      name: nameMap[id] || id,
      type: 'crypto' as const,
      price: info.usd || 0,
      change24h: info.usd_24h_change || 0,
      marketCap: info.usd_market_cap || 0,
      icon: coinImageIds[id] || '',
    }))
  } catch (error) {
    console.warn('[market] CoinGecko fetch failed:', error)
    return []
  }
}

/**
 * Get stock prices with slight randomization to simulate real-time movement.
 * In a production app, you'd use a real stock API here.
 */
function getStockPrices(): MarketAsset[] {
  return Object.entries(STOCK_BASE_PRICES).map(([symbol, info]) => {
    const fluctuation = 1 + (Math.random() * 0.04 - 0.02)
    const price = Math.round(info.price * fluctuation * 100) / 100
    const change = Math.round((fluctuation - 1) * 10000) / 100

    return {
      id: symbol.toLowerCase(),
      symbol,
      name: info.name,
      type: info.type,
      price,
      change24h: change,
      icon: info.icon,
    }
  })
}

/**
 * Fetch all market data (crypto = real API, stocks = simulated real-time)
 */
export async function fetchMarketData(): Promise<MarketAsset[]> {
  // Check cache (5 min)
  const cached = localStorage.getItem(MARKET_CACHE_KEY)
  const ts = localStorage.getItem(MARKET_CACHE_TS_KEY)
  if (cached && ts && (Date.now() - parseInt(ts)) < 30 * 1000) {
    try { return JSON.parse(cached) } catch { /* fall through */ }
  }

  const [crypto, stocks] = await Promise.all([
    fetchCryptoPrices(),
    Promise.resolve(getStockPrices()),
  ])

  const allAssets = [...stocks, ...crypto]

  // Cache
  localStorage.setItem(MARKET_CACHE_KEY, JSON.stringify(allAssets))
  localStorage.setItem(MARKET_CACHE_TS_KEY, String(Date.now()))

  return allAssets
}

/**
 * Get cached market data (synchronous, for immediate display)
 */
export function getCachedMarketData(): MarketAsset[] {
  const cached = localStorage.getItem(MARKET_CACHE_KEY)
  if (cached) {
    try { return JSON.parse(cached) } catch { /* */ }
  }
  // Return stocks as fallback
  return getStockPrices()
}
