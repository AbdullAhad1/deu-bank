import { useCurrency } from '../contexts/CurrencyContext'
import { useState } from 'react'
import { CreditCard, Lock, Unlock, Eye, EyeOff, Snowflake, Copy, Check, Plus, Shield, Wifi, WifiOff, Key, RefreshCw, ChevronRight, Smartphone } from 'lucide-react'
import { UserProfile, formatCurrency } from '../utils/database'
import { useToast } from '../components/Toast'

interface CardsPageProps {
  user: UserProfile
}

interface VirtualCard {
  id: string
  type: 'visa' | 'mastercard'
  number: string
  fullNumber: string // Full 16-digit number
  expiry: string
  cvv: string
  name: string
  frozen: boolean
  dailyLimit: number
  monthlyLimit: number
  dailySpent: number
  monthlySpent: number
  pin: string
  contactless: boolean
  isVirtual: boolean
}

export default function CardsPage({ user }: CardsPageProps) {
  const _t = useCurrency().tick
  const toast = useToast()
  const [activeTab, setActiveTab] = useState<'cards' | 'virtual' | 'limits' | 'settings'>('cards')
  const [cards, setCards] = useState<VirtualCard[]>(() => {
    const stored = localStorage.getItem(`deu_cards_${user.id}`)
    if (stored) {
      const parsed = JSON.parse(stored)
      // Migrate old cards
      return parsed.map((c: any) => ({
        ...c,
        fullNumber: c.fullNumber || generateFullCardNumber(c.type === 'visa' ? '4' : '5'),
        dailyLimit: c.dailyLimit || c.limit || 5000,
        monthlyLimit: c.monthlyLimit || (c.limit || 5000) * 10,
        dailySpent: c.dailySpent || c.spent || 0,
        monthlySpent: c.monthlySpent || 0,
        pin: c.pin || '1234',
        contactless: c.contactless !== undefined ? c.contactless : true,
        isVirtual: c.isVirtual || false,
      }))
    }
    const defaultCard: VirtualCard = {
      id: '1',
      type: 'visa',
      number: `4532 •••• •••• ${Math.floor(1000 + Math.random() * 9000)}`,
      fullNumber: generateFullCardNumber('4'),
      expiry: '12/27',
      cvv: String(Math.floor(100 + Math.random() * 900)),
      name: `${user.firstName} ${user.lastName}`.toUpperCase(),
      frozen: false,
      dailyLimit: 5000,
      monthlyLimit: 50000,
      dailySpent: 0,
      monthlySpent: 0,
      pin: '1234',
      contactless: true,
      isVirtual: false,
    }
    localStorage.setItem(`deu_cards_${user.id}`, JSON.stringify([defaultCard]))
    return [defaultCard]
  })

  const [showCvv, setShowCvv] = useState<string | null>(null)
  const [showFullNumber, setShowFullNumber] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [selectedCard, setSelectedCard] = useState<string>(cards[0]?.id || '')

  // PIN change
  const [showPinChange, setShowPinChange] = useState(false)
  const [currentPin, setCurrentPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [pinError, setPinError] = useState('')

  // Limit change
  const [editingLimit, setEditingLimit] = useState<string | null>(null)
  const [newDailyLimit, setNewDailyLimit] = useState('')
  const [newMonthlyLimit, setNewMonthlyLimit] = useState('')

  const saveCards = (updated: VirtualCard[]) => {
    setCards(updated)
    localStorage.setItem(`deu_cards_${user.id}`, JSON.stringify(updated))
  }

  const toggleFreeze = (cardId: string) => {
    const updated = cards.map(c => c.id === cardId ? { ...c, frozen: !c.frozen } : c)
    saveCards(updated)
    const card = cards.find(c => c.id === cardId)
    toast.showToast(card?.frozen ? '✅ Card unfrozen' : '❄️ Card frozen', 'success')
  }

  const toggleContactless = (cardId: string) => {
    const updated = cards.map(c => c.id === cardId ? { ...c, contactless: !c.contactless } : c)
    saveCards(updated)
    const card = updated.find(c => c.id === cardId)
    toast.showToast(card?.contactless ? '📶 Contactless enabled' : '📶 Contactless disabled', 'info')
  }

  const generateVirtualCard = () => {
    const newCard: VirtualCard = {
      id: Date.now().toString(36),
      type: Math.random() > 0.5 ? 'visa' : 'mastercard',
      number: `${Math.random() > 0.5 ? '4' : '5'}${Math.floor(100 + Math.random() * 900)} •••• •••• ${Math.floor(1000 + Math.random() * 9000)}`,
      fullNumber: generateFullCardNumber(Math.random() > 0.5 ? '4' : '5'),
      expiry: `${String(Math.floor(1 + Math.random() * 12)).padStart(2, '0')}/${Math.floor(26 + Math.random() * 4)}`,
      cvv: String(Math.floor(100 + Math.random() * 900)),
      name: `${user.firstName} ${user.lastName}`.toUpperCase(),
      frozen: false,
      dailyLimit: 2000,
      monthlyLimit: 10000,
      dailySpent: 0,
      monthlySpent: 0,
      pin: String(Math.floor(1000 + Math.random() * 9000)),
      contactless: true,
      isVirtual: true,
    }
    saveCards([...cards, newCard])
    toast.showToast('🎉 Virtual card generated for online shopping!', 'success')
  }

  const addPhysicalCard = () => {
    const newCard: VirtualCard = {
      id: Date.now().toString(36),
      type: cards.length % 2 === 0 ? 'mastercard' : 'visa',
      number: `${cards.length % 2 === 0 ? '5' : '4'}${Math.floor(100 + Math.random() * 900)} •••• •••• ${Math.floor(1000 + Math.random() * 9000)}`,
      fullNumber: generateFullCardNumber(cards.length % 2 === 0 ? '5' : '4'),
      expiry: `${String(Math.floor(1 + Math.random() * 12)).padStart(2, '0')}/${Math.floor(27 + Math.random() * 3)}`,
      cvv: String(Math.floor(100 + Math.random() * 900)),
      name: `${user.firstName} ${user.lastName}`.toUpperCase(),
      frozen: false,
      dailyLimit: 5000,
      monthlyLimit: 50000,
      dailySpent: 0,
      monthlySpent: 0,
      pin: '0000',
      contactless: true,
      isVirtual: false,
    }
    saveCards([...cards, newCard])
    toast.showToast('💳 New card requested! Will arrive in 3-5 business days.', 'success')
  }

  const copyNumber = (card: VirtualCard) => {
    navigator.clipboard.writeText(card.fullNumber.replace(/\s/g, ''))
    setCopiedId(card.id)
    toast.showToast('Card number copied to clipboard', 'info')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handlePinChange = () => {
    setPinError('')
    const card = cards.find(c => c.id === selectedCard)
    if (!card) return
    if (currentPin !== card.pin) { setPinError('Current PIN is incorrect'); return }
    if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) { setPinError('New PIN must be 4 digits'); return }

    const updated = cards.map(c => c.id === selectedCard ? { ...c, pin: newPin } : c)
    saveCards(updated)
    setShowPinChange(false)
    setCurrentPin('')
    setNewPin('')
    toast.showToast('🔐 PIN changed successfully', 'success')
  }

  const handleLimitSave = (cardId: string) => {
    const daily = parseFloat(newDailyLimit)
    const monthly = parseFloat(newMonthlyLimit)
    if (!daily || !monthly || daily <= 0 || monthly <= 0) return

    const updated = cards.map(c => c.id === cardId ? { ...c, dailyLimit: daily, monthlyLimit: monthly } : c)
    saveCards(updated)
    setEditingLimit(null)
    toast.showToast('✅ Spending limits updated', 'success')
  }

  const deleteCard = (cardId: string) => {
    if (cards.length <= 1) { toast.showToast('Cannot delete your only card', 'error'); return }
    const updated = cards.filter(c => c.id !== cardId)
    saveCards(updated)
    if (selectedCard === cardId) setSelectedCard(updated[0]?.id || '')
    toast.showToast('Card deleted', 'info')
  }

  const selected = cards.find(c => c.id === selectedCard)
  const physicalCards = cards.filter(c => !c.isVirtual)
  const virtualCards = cards.filter(c => c.isVirtual)

  const tabs = [
    { id: 'cards', label: 'My Cards' },
    { id: 'virtual', label: 'Virtual Cards' },
    { id: 'limits', label: 'Spending Limits' },
    { id: 'settings', label: 'Card Settings' },
  ]

  return (
    <div className="page-content">
      <div className="page-header-row">
        <div>
          <h1>Cards</h1>
          <p>Manage your physical and virtual cards</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="primary-action-btn" onClick={generateVirtualCard}>
            <Smartphone size={16} /> Generate Virtual Card
          </button>
        </div>
      </div>

      <div className="settings-tabs" style={{ marginBottom: 24 }}>
        {tabs.map(tab => (
          <button key={tab.id} className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id as any)}>{tab.label}</button>
        ))}
      </div>

      {/* My Cards Tab */}
      {activeTab === 'cards' && (
        <>
          <div className="cards-grid">
            {physicalCards.map(card => (
              <div key={card.id} className={`bank-card ${card.type} ${card.frozen ? 'frozen' : ''}`} onClick={() => setSelectedCard(card.id)}>
                <div className="bc-top">
                  <span className="bc-bank">DEU BANK</span>
                  <span className="bc-type">{card.type === 'visa' ? 'VISA' : 'MASTERCARD'}</span>
                </div>
                <div className="bc-number">
                  {showFullNumber === card.id ? card.fullNumber : card.number}
                </div>
                <div className="bc-bottom">
                  <div>
                    <span className="bc-label">CARD HOLDER</span>
                    <span className="bc-value">{card.name}</span>
                  </div>
                  <div>
                    <span className="bc-label">EXPIRES</span>
                    <span className="bc-value">{card.expiry}</span>
                  </div>
                  <div>
                    <span className="bc-label">CVV</span>
                    <span className="bc-value">
                      {showCvv === card.id ? card.cvv : '***'}
                    </span>
                  </div>
                </div>
                {card.contactless && <div className="contactless-icon">📶</div>}
                {card.frozen && <div className="frozen-overlay"><Snowflake size={24} /> Frozen</div>}
              </div>
            ))}
          </div>

          {/* Card Quick Actions */}
          {selected && (
            <div className="card-actions-section">
              <h3>Card Actions — {selected.type.toUpperCase()} •••• {selected.number.slice(-4)}</h3>
              <div className="card-quick-actions">
                <button className="cqa-btn" onClick={() => setShowFullNumber(showFullNumber === selected.id ? null : selected.id)}>
                  <Eye size={16} /> {showFullNumber === selected.id ? 'Hide' : 'Show'} Number
                </button>
                <button className="cqa-btn" onClick={() => setShowCvv(showCvv === selected.id ? null : selected.id)}>
                  <Lock size={16} /> {showCvv === selected.id ? 'Hide' : 'Show'} CVV
                </button>
                <button className="cqa-btn" onClick={() => copyNumber(selected)}>
                  {copiedId === selected.id ? <Check size={16} /> : <Copy size={16} />} Copy Number
                </button>
                <button className="cqa-btn" onClick={() => toggleFreeze(selected.id)}>
                  {selected.frozen ? <Unlock size={16} /> : <Snowflake size={16} />}
                  {selected.frozen ? 'Unfreeze' : 'Freeze'}
                </button>
                <button className="cqa-btn" onClick={() => toggleContactless(selected.id)}>
                  {selected.contactless ? <Wifi size={16} /> : <WifiOff size={16} />}
                  Contactless {selected.contactless ? 'On' : 'Off'}
                </button>
                <button className="cqa-btn" onClick={() => { setShowPinChange(true); setSelectedCard(selected.id) }}>
                  <Key size={16} /> Change PIN
                </button>
              </div>
            </div>
          )}

          <button className="add-card-btn" onClick={addPhysicalCard} style={{ marginTop: 16 }}>
            <Plus size={16} /> Request New Physical Card
          </button>
        </>
      )}

      {/* Virtual Cards Tab */}
      {activeTab === 'virtual' && (
        <>
          <div className="virtual-info-banner">
            <Smartphone size={20} />
            <div>
              <strong>Virtual Cards for Online Shopping</strong>
              <p>Generate disposable card numbers for secure online purchases. Each virtual card has its own number, CVV, and spending limit.</p>
            </div>
          </div>

          {virtualCards.length === 0 ? (
            <div className="empty-box" style={{ marginTop: 16 }}>
              <p>No virtual cards yet. Generate one for secure online shopping.</p>
            </div>
          ) : (
            <div className="virtual-cards-list">
              {virtualCards.map(card => (
                <div key={card.id} className="virtual-card-item">
                  <div className="vci-header">
                    <div className="vci-type">
                      <CreditCard size={18} />
                      <span>{card.type.toUpperCase()} Virtual</span>
                    </div>
                    <span className={`vci-status ${card.frozen ? 'frozen' : 'active'}`}>
                      {card.frozen ? 'Frozen' : 'Active'}
                    </span>
                  </div>
                  <div className="vci-number-row">
                    <span className="vci-number">
                      {showFullNumber === card.id ? card.fullNumber : card.number}
                    </span>
                    <button className="vci-action" onClick={() => setShowFullNumber(showFullNumber === card.id ? null : card.id)}>
                      {showFullNumber === card.id ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button className="vci-action" onClick={() => copyNumber(card)}>
                      {copiedId === card.id ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <div className="vci-details">
                    <div><span>Expiry</span><strong>{card.expiry}</strong></div>
                    <div><span>CVV</span><strong>{showCvv === card.id ? card.cvv : '***'} <button className="vci-action-inline" onClick={() => setShowCvv(showCvv === card.id ? null : card.id)}>{showCvv === card.id ? <EyeOff size={10} /> : <Eye size={10} />}</button></strong></div>
                    <div><span>Daily Limit</span><strong>{formatCurrency(card.dailyLimit)}</strong></div>
                  </div>
                  <div className="vci-actions">
                    <button className="vci-btn" onClick={() => toggleFreeze(card.id)}>
                      {card.frozen ? <Unlock size={12} /> : <Snowflake size={12} />}
                      {card.frozen ? 'Unfreeze' : 'Freeze'}
                    </button>
                    <button className="vci-btn delete" onClick={() => deleteCard(card.id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button className="primary-action-btn" style={{ marginTop: 16 }} onClick={generateVirtualCard}>
            <Plus size={16} /> Generate New Virtual Card
          </button>
        </>
      )}

      {/* Spending Limits Tab */}
      {activeTab === 'limits' && (
        <div className="card-limits-section" style={{ border: 'none', padding: 0 }}>
          <h3>Spending Limits</h3>
          <p style={{ fontSize: 13, color: 'var(--text-gray)', marginBottom: 20 }}>Set daily and monthly spending limits for each card.</p>

          {cards.map(card => (
            <div key={card.id} className="limit-card-v2">
              <div className="lcv2-header">
                <div className="lcv2-info">
                  <CreditCard size={18} />
                  <span>{card.type.toUpperCase()} •••• {card.number.slice(-4)} {card.isVirtual ? '(Virtual)' : ''}</span>
                </div>
                <button className="lcv2-edit" onClick={() => { setEditingLimit(card.id); setNewDailyLimit(String(card.dailyLimit)); setNewMonthlyLimit(String(card.monthlyLimit)) }}>
                  Edit
                </button>
              </div>

              <div className="lcv2-bars">
                <div className="lcv2-bar-row">
                  <div className="lcv2-bar-label">
                    <span>Daily</span>
                    <span>{formatCurrency(card.dailySpent)} / {formatCurrency(card.dailyLimit)}</span>
                  </div>
                  <div className="limit-bar"><div className="limit-fill" style={{ width: `${Math.min((card.dailySpent / card.dailyLimit) * 100, 100)}%` }}></div></div>
                </div>
                <div className="lcv2-bar-row">
                  <div className="lcv2-bar-label">
                    <span>Monthly</span>
                    <span>{formatCurrency(card.monthlySpent)} / {formatCurrency(card.monthlyLimit)}</span>
                  </div>
                  <div className="limit-bar"><div className="limit-fill" style={{ width: `${Math.min((card.monthlySpent / card.monthlyLimit) * 100, 100)}%` }}></div></div>
                </div>
              </div>

              {editingLimit === card.id && (
                <div className="lcv2-edit-form">
                  <div className="lcv2-edit-row">
                    <label>Daily Limit ($)</label>
                    <input type="number" value={newDailyLimit} onChange={(e) => setNewDailyLimit(e.target.value)} />
                  </div>
                  <div className="lcv2-edit-row">
                    <label>Monthly Limit ($)</label>
                    <input type="number" value={newMonthlyLimit} onChange={(e) => setNewMonthlyLimit(e.target.value)} />
                  </div>
                  <div className="lcv2-edit-actions">
                    <button className="lcv2-save" onClick={() => handleLimitSave(card.id)}>Save</button>
                    <button className="lcv2-cancel" onClick={() => setEditingLimit(null)}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Card Settings Tab */}
      {activeTab === 'settings' && (
        <div className="card-settings-section">
          <h3>Card Settings</h3>

          {cards.map(card => (
            <div key={card.id} className="cs-card">
              <div className="cs-card-header">
                <CreditCard size={18} />
                <span>{card.type.toUpperCase()} •••• {card.number.slice(-4)} {card.isVirtual ? '(Virtual)' : ''}</span>
              </div>

              <div className="cs-settings-list">
                <div className="cs-setting-row">
                  <div className="cs-setting-info">
                    <Snowflake size={16} />
                    <div>
                      <span className="cs-setting-label">Card Status</span>
                      <span className="cs-setting-desc">{card.frozen ? 'Card is frozen' : 'Card is active'}</span>
                    </div>
                  </div>
                  <button className={`cs-toggle-btn ${card.frozen ? 'frozen' : 'active'}`} onClick={() => toggleFreeze(card.id)}>
                    {card.frozen ? 'Unfreeze' : 'Freeze'}
                  </button>
                </div>

                <div className="cs-setting-row">
                  <div className="cs-setting-info">
                    <Wifi size={16} />
                    <div>
                      <span className="cs-setting-label">Contactless Payments</span>
                      <span className="cs-setting-desc">Tap to pay at terminals</span>
                    </div>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" checked={card.contactless} onChange={() => toggleContactless(card.id)} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="cs-setting-row">
                  <div className="cs-setting-info">
                    <Key size={16} />
                    <div>
                      <span className="cs-setting-label">Card PIN</span>
                      <span className="cs-setting-desc">Change your 4-digit PIN</span>
                    </div>
                  </div>
                  <button className="cs-action-btn" onClick={() => { setSelectedCard(card.id); setShowPinChange(true) }}>
                    Change <ChevronRight size={14} />
                  </button>
                </div>

                <div className="cs-setting-row">
                  <div className="cs-setting-info">
                    <Shield size={16} />
                    <div>
                      <span className="cs-setting-label">Online Transactions</span>
                      <span className="cs-setting-desc">Allow online purchases</span>
                    </div>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PIN Change Modal */}
      {showPinChange && (
        <div className="modal-overlay" onClick={() => setShowPinChange(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Change Card PIN</h3>
            <p className="modal-subtitle">Enter your current PIN and choose a new 4-digit PIN</p>
            <div className="modal-form">
              <label>Current PIN</label>
              <input type="password" maxLength={4} value={currentPin} onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))} placeholder="••••" />
              <label>New PIN</label>
              <input type="password" maxLength={4} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} placeholder="••••" />
              {pinError && <p className="modal-error">{pinError}</p>}
              <div className="modal-actions">
                <button className="modal-btn primary" onClick={handlePinChange}>Change PIN</button>
                <button className="modal-btn secondary" onClick={() => setShowPinChange(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function generateFullCardNumber(prefix: string): string {
  let num = prefix
  for (let i = 1; i < 16; i++) {
    num += String(Math.floor(Math.random() * 10))
  }
  return num.replace(/(.{4})/g, '$1 ').trim()
}
