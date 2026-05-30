import { useCurrency } from '../contexts/CurrencyContext'
import { useState, useEffect } from 'react'
import { TrendingUp, TrendingDown, RefreshCw, Check, ChevronRight, PieChart, Target, Shield } from 'lucide-react'
import { UserProfile, formatCurrency, addTransaction } from '../utils/database'
import { fetchMarketData, getCachedMarketData, MarketAsset } from '../utils/marketAPI'

interface InvestmentsPageProps {
  user: UserProfile
  refreshUser: () => void
}

interface HeldAsset {
  id: string
  symbol: string
  name: string
  type: string
  units: number
  avgBuyPrice: number
  totalInvested: number
  icon?: string
}

export default function InvestmentsPage({ user, refreshUser }: InvestmentsPageProps) {
  const _t = useCurrency().tick
  const [activeTab, setActiveTab] = useState<'overview' | 'portfolio' | 'market' | 'history'>('overview')
  const [marketData, setMarketData] = useState<MarketAsset[]>(getCachedMarketData())
  const [loading, setLoading] = useState(false)
  const [holdings, setHoldings] = useState<HeldAsset[]>(() => {
    const stored = localStorage.getItem(`deu_holdings_${user.id}`)
    return stored ? JSON.parse(stored) : []
  })

  // Buy form
  const [showBuy, setShowBuy] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState<MarketAsset | null>(null)
  const [buyAmount, setBuyAmount] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    loadMarketData()
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      loadMarketData()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadMarketData = async () => {
    setLoading(true)
    const data = await fetchMarketData()
    setMarketData(data)
    setLoading(false)
  }

  const saveHoldings = (updated: HeldAsset[]) => {
    setHoldings(updated)
    localStorage.setItem(`deu_holdings_${user.id}`, JSON.stringify(updated))
  }

  // Calculate portfolio value using live prices
  const getAssetPrice = (symbol: string): number => {
    const asset = marketData.find(a => a.symbol === symbol)
    return asset?.price || 0
  }

  const totalInvested = holdings.reduce((s, h) => s + h.totalInvested, 0)
  const totalCurrentValue = holdings.reduce((s, h) => s + (h.units * getAssetPrice(h.symbol)), 0)
  const totalReturn = totalCurrentValue - totalInvested
  const returnPercent = totalInvested > 0 ? ((totalReturn / totalInvested) * 100).toFixed(2) : '0.00'

  const handleBuy = () => {
    setError(''); setSuccess('')
    if (!selectedAsset) { setError('Select an asset'); return }
    const amt = parseFloat(buyAmount)
    if (!amt || amt <= 0) { setError('Enter a valid amount'); return }

    // Deduct from checking
    const result = addTransaction(user.id, user.accounts[0]?.id, {
      type: 'debit', amount: amt,
      description: `Buy ${selectedAsset.symbol} @ ${formatCurrency(selectedAsset.price)}`,
      category: 'Investment',
    })
    if (!result) { setError('Insufficient balance'); return }

    // Add to holdings
    const units = amt / selectedAsset.price
    const existing = holdings.find(h => h.symbol === selectedAsset.symbol)
    let updated: HeldAsset[]

    if (existing) {
      updated = holdings.map(h => h.symbol === selectedAsset.symbol ? {
        ...h,
        units: h.units + units,
        totalInvested: h.totalInvested + amt,
        avgBuyPrice: (h.totalInvested + amt) / (h.units + units),
      } : h)
    } else {
      updated = [...holdings, {
        id: Date.now().toString(36),
        symbol: selectedAsset.symbol,
        name: selectedAsset.name,
        type: selectedAsset.type,
        units,
        avgBuyPrice: selectedAsset.price,
        totalInvested: amt,
        icon: selectedAsset.icon,
      }]
    }

    saveHoldings(updated)
    setSuccess(`Bought ${units.toFixed(4)} ${selectedAsset.symbol} for ${formatCurrency(amt)}`)
    setBuyAmount('')
    setShowBuy(false)
    setSelectedAsset(null)
    refreshUser()
    setTimeout(() => setSuccess(''), 4000)
  }

  const handleSell = (holding: HeldAsset) => {
    const currentPrice = getAssetPrice(holding.symbol)
    const sellValue = holding.units * currentPrice

    addTransaction(user.id, user.accounts[0]?.id, {
      type: 'credit', amount: Math.round(sellValue * 100) / 100,
      description: `Sell ${holding.symbol} (${holding.units.toFixed(4)} units)`,
      category: 'Investment',
    })

    const updated = holdings.filter(h => h.symbol !== holding.symbol)
    saveHoldings(updated)
    refreshUser()
    setSuccess(`Sold ${holding.symbol} for ${formatCurrency(sellValue)}`)
    setTimeout(() => setSuccess(''), 4000)
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'portfolio', label: 'My Portfolio' },
    { id: 'market', label: 'Market' },
    { id: 'history', label: 'Investment History' },
  ]

  return (
    <div className="page-content">
      <div className="page-header-row">
        <div>
          <h1>Investments</h1>
          <p>Manage your investments, track performance and build your wealth.</p>
        </div>
        <button className="primary-action-btn" onClick={() => { setShowBuy(true); setActiveTab('market') }}>
          <TrendingUp size={16} /> Buy Asset
        </button>
      </div>

      <div className="settings-tabs" style={{ marginBottom: 24 }}>
        {tabs.map(tab => (
          <button key={tab.id} className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id as any)}>{tab.label}</button>
        ))}
      </div>

      {success && <p className="page-success"><Check size={14} /> {success}</p>}
      {error && <p className="page-error">{error}</p>}

      <div className="invest-page-layout">
        <div className="invest-main">
          {/* Overview */}
          {activeTab === 'overview' && (
            <>
              <div className="invest-summary-grid">
                <div className="invest-summary-card">
                  <span className="isc-label">Total Invested</span>
                  <span className="isc-value">{formatCurrency(totalInvested)}</span>
                </div>
                <div className="invest-summary-card">
                  <span className="isc-label">Current Value</span>
                  <span className="isc-value">{formatCurrency(totalCurrentValue)}</span>
                </div>
                <div className="invest-summary-card">
                  <span className="isc-label">Total Returns</span>
                  <span className={`isc-value ${totalReturn >= 0 ? 'positive' : 'negative'}`}>
                    {totalReturn >= 0 ? '+' : ''}{formatCurrency(totalReturn)} ({returnPercent}%)
                  </span>
                </div>
                <div className="invest-summary-card">
                  <span className="isc-label">Holdings</span>
                  <span className="isc-value">{holdings.length} assets</span>
                </div>
              </div>

              {/* Portfolio Holdings */}
              <div className="portfolio-section">
                <h3>My Holdings</h3>
                {holdings.length === 0 ? (
                  <div className="empty-box"><p>No investments yet. Browse the market to buy assets.</p></div>
                ) : (
                  <div className="portfolio-table">
                    <div className="pt-header">
                      <span>Asset</span>
                      <span>Units</span>
                      <span>Avg Price</span>
                      <span>Current Price</span>
                      <span>P&L</span>
                      <span>Action</span>
                    </div>
                    {holdings.map(h => {
                      const currentPrice = getAssetPrice(h.symbol)
                      const currentValue = h.units * currentPrice
                      const pl = currentValue - h.totalInvested
                      const plPercent = h.totalInvested > 0 ? ((pl / h.totalInvested) * 100).toFixed(1) : '0'
                      const assetData = marketData.find(a => a.symbol === h.symbol)
                      const icon = assetData?.icon || h.icon
                      return (
                        <div key={h.symbol} className="pt-row">
                          <span className="pt-name">
                            {icon && <img src={icon} alt={h.symbol} className="asset-logo" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />}
                            <span>{h.symbol}<br /><small style={{ color: 'var(--text-light)', fontWeight: 400 }}>{h.name}</small></span>
                          </span>
                          <span>{h.units.toFixed(4)}</span>
                          <span>{formatCurrency(h.avgBuyPrice)}</span>
                          <span>{formatCurrency(currentPrice)}</span>
                          <span className={pl >= 0 ? 'positive' : 'negative'}>
                            {pl >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                            {pl >= 0 ? '+' : ''}{plPercent}%
                          </span>
                          <button className="sell-btn" onClick={() => handleSell(h)}>Sell All</button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Top Market Movers */}
              <div className="portfolio-section" style={{ marginTop: 24 }}>
                <div className="mls-header">
                  <h3>Market Overview (Live)</h3>
                  <button className="refresh-btn" onClick={loadMarketData} disabled={loading}>
                    <RefreshCw size={14} className={loading ? 'spinning' : ''} /> Refresh
                  </button>
                </div>
                <div className="market-grid-preview">
                  {marketData.slice(0, 6).map(asset => (
                    <div key={asset.id} className="market-card-sm" onClick={() => { setSelectedAsset(asset); setShowBuy(true) }}>
                      <div className="mcs-top">
                        <div className="mcs-left">
                          {asset.icon && <img src={asset.icon} alt={asset.symbol} className="asset-logo" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />}
                          <span className="mcs-symbol">{asset.symbol}</span>
                        </div>
                        <span className={`mcs-change ${asset.change24h >= 0 ? 'up' : 'down'}`}>
                          {asset.change24h >= 0 ? '↑' : '↓'} {Math.abs(asset.change24h).toFixed(2)}%
                        </span>
                      </div>
                      <span className="mcs-name">{asset.name}</span>
                      <span className="mcs-price">{formatCurrency(asset.price)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Portfolio Tab */}
          {activeTab === 'portfolio' && (
            <div className="portfolio-section">
              <h3>Portfolio Details</h3>
              {holdings.length === 0 ? (
                <div className="empty-box"><p>No holdings. Buy assets from the Market tab.</p></div>
              ) : (
                <div className="holdings-detail-list">
                  {holdings.map(h => {
                    const currentPrice = getAssetPrice(h.symbol)
                    const currentValue = h.units * currentPrice
                    const pl = currentValue - h.totalInvested
                    return (
                      <div key={h.symbol} className="holding-detail-card">
                        <div className="hdc-header">
                          <div>
                            <h4>{h.symbol} <span className="hdc-type">{h.type}</span></h4>
                            <p>{h.name}</p>
                          </div>
                          <button className="sell-btn" onClick={() => handleSell(h)}>Sell</button>
                        </div>
                        <div className="hdc-stats">
                          <div><span>Units Held</span><strong>{h.units.toFixed(4)}</strong></div>
                          <div><span>Avg Buy Price</span><strong>{formatCurrency(h.avgBuyPrice)}</strong></div>
                          <div><span>Current Price</span><strong>{formatCurrency(currentPrice)}</strong></div>
                          <div><span>Invested</span><strong>{formatCurrency(h.totalInvested)}</strong></div>
                          <div><span>Current Value</span><strong>{formatCurrency(currentValue)}</strong></div>
                          <div><span>P&L</span><strong className={pl >= 0 ? 'positive' : 'negative'}>{pl >= 0 ? '+' : ''}{formatCurrency(pl)}</strong></div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Market Tab */}
          {activeTab === 'market' && (
            <div className="portfolio-section">
              <div className="mls-header">
                <h3>Live Market Prices</h3>
                <button className="refresh-btn" onClick={loadMarketData} disabled={loading}>
                  <RefreshCw size={14} className={loading ? 'spinning' : ''} /> {loading ? 'Loading...' : 'Refresh Prices'}
                </button>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 16 }}>
                Crypto prices are live from CoinGecko API. Click any asset to buy.
              </p>
              <div className="market-full-list">
                <div className="mfl-header">
                  <span>Asset</span>
                  <span>Type</span>
                  <span>Price (USD)</span>
                  <span>24h Change</span>
                  <span>Action</span>
                </div>
                {marketData.map(asset => (
                  <div key={asset.id} className="mfl-row">
                    <span className="mfl-name">
                      {asset.icon && <img src={asset.icon} alt={asset.symbol} className="asset-logo" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />}
                      <span>
                        <strong>{asset.symbol}</strong>
                        <small>{asset.name}</small>
                      </span>
                    </span>
                    <span className="mfl-type">{asset.type}</span>
                    <span className="mfl-price">{formatCurrency(asset.price)}</span>
                    <span className={`mfl-change ${asset.change24h >= 0 ? 'up' : 'down'}`}>
                      {asset.change24h >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {asset.change24h >= 0 ? '+' : ''}{asset.change24h.toFixed(2)}%
                    </span>
                    <button className="mfl-buy-btn" onClick={() => { setSelectedAsset(asset); setShowBuy(true) }}>Buy</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* History Tab */}
          {activeTab === 'history' && (
            <div className="portfolio-section">
              <h3>Investment History</h3>
              {user.transactions.filter(t => t.category === 'Investment').length === 0 ? (
                <div className="empty-box"><p>No investment transactions yet.</p></div>
              ) : (
                <div className="tx-list-v2">
                  {user.transactions.filter(t => t.category === 'Investment').map(tx => (
                    <div key={tx.id} className="tx-item-v2">
                      <div className="txv2-icon-wrap">
                        <div className={`txv2-icon ${tx.type}`}>{tx.type === 'credit' ? '↓' : '↑'}</div>
                      </div>
                      <div className="txv2-info">
                        <span className="txv2-name">{tx.description}</span>
                        <span className="txv2-cat">{new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                      <div className={`txv2-amount ${tx.type}`}>
                        {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="invest-sidebar">
          <div className="aside-card">
            <h4>Quick Invest</h4>
            <div className="quick-invest-grid">
              {marketData.slice(0, 4).map(asset => (
                <div key={asset.id} className="qi-item" onClick={() => { setSelectedAsset(asset); setShowBuy(true) }}>
                  <span className="qi-symbol">{asset.symbol}</span>
                  <span className="qi-price">{formatCurrency(asset.price)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="aside-card">
            <div className="aside-card-header"><h4>Market Overview</h4><span className="view-all-sm">View All</span></div>
            <div className="market-overview-list">
              {marketData.filter(a => a.type === 'stock').slice(0, 5).map(asset => (
                <div key={asset.id} className="mol-item">
                  <span className="mol-symbol">{asset.symbol}</span>
                  <span className="mol-price">{formatCurrency(asset.price)}</span>
                  <span className={`mol-change ${asset.change24h >= 0 ? 'up' : 'down'}`}>
                    {asset.change24h >= 0 ? '↑' : '↓'} {Math.abs(asset.change24h).toFixed(2)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="aside-card aside-security">
            <Shield size={20} />
            <div>
              <strong>Your security is our priority</strong>
              <p>All investments are tracked securely. Crypto prices are live from CoinGecko.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Buy Modal */}
      {showBuy && (
        <div className="modal-overlay" onClick={() => setShowBuy(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Buy {selectedAsset ? selectedAsset.symbol : 'Asset'}</h3>
            <p className="modal-subtitle">
              {selectedAsset ? `${selectedAsset.name} • Current price: ${formatCurrency(selectedAsset.price)}` : 'Select an asset from the market'}
            </p>

            {!selectedAsset ? (
              <div className="modal-form">
                <label>Select Asset</label>
                <div className="modal-asset-list">
                  {marketData.slice(0, 10).map(asset => (
                    <div key={asset.id} className="modal-asset-item" onClick={() => setSelectedAsset(asset)}>
                      <strong>{asset.symbol}</strong>
                      <span>{asset.name}</span>
                      <span>{formatCurrency(asset.price)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="modal-form">
                <div className="buy-asset-info">
                  <span>{selectedAsset.symbol} — {selectedAsset.name}</span>
                  <span className={selectedAsset.change24h >= 0 ? 'positive' : 'negative'}>
                    {selectedAsset.change24h >= 0 ? '+' : ''}{selectedAsset.change24h.toFixed(2)}% today
                  </span>
                </div>

                <label>Amount to Invest (USD)</label>
                <input
                  type="number" placeholder="0.00" value={buyAmount}
                  onChange={(e) => setBuyAmount(e.target.value)} min="0" step="0.01"
                />
                {parseFloat(buyAmount) > 0 && (
                  <p className="buy-preview">
                    You'll receive ~<strong>{(parseFloat(buyAmount) / selectedAsset.price).toFixed(4)} {selectedAsset.symbol}</strong>
                  </p>
                )}
                <p style={{ fontSize: 11, color: 'var(--text-light)' }}>
                  From Checking Account ({formatCurrency(user.accounts[0]?.balance || 0)} available)
                </p>

                {error && <p className="modal-error">{error}</p>}

                <div className="modal-actions">
                  <button className="modal-btn primary" onClick={handleBuy}>Confirm Purchase</button>
                  <button className="modal-btn secondary" onClick={() => { setShowBuy(false); setSelectedAsset(null) }}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
