import { useCurrency } from '../contexts/CurrencyContext'
import { useState, useEffect } from 'react'
import { Trophy, Gift, Star, Copy, Check, Coins, TrendingUp } from 'lucide-react'
import { UserProfile, formatCurrency } from '../utils/database'
import { getRewardData, ACHIEVEMENTS, checkAchievements, getPointsValue, UserStats, RewardData } from '../utils/rewards'
import { useToast } from '../components/Toast'

interface RewardsPageProps {
  user: UserProfile
}

export default function RewardsPage({ user }: RewardsPageProps) {
  const _t = useCurrency().tick
  const toast = useToast()
  const [rewardData, setRewardData] = useState<RewardData>(getRewardData(user.id))
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'achievements' | 'history'>('overview')

  // Calculate user stats and check for new achievements
  useEffect(() => {
    const stats: UserStats = {
      totalDeposits: user.transactions.filter(t => t.category === 'Deposit').length,
      totalTransfers: user.transactions.filter(t => t.category === 'Transfer').length,
      totalPayments: user.transactions.filter(t => t.type === 'debit' && t.category !== 'Transfer' && t.category !== 'Deposit' && t.category !== 'Investment').length,
      totalInvested: user.transactions.filter(t => t.category === 'Investment' && t.type === 'debit').length,
      accountAge: Math.floor((Date.now() - new Date(user.createdAt).getTime()) / 86400000),
      loginCount: JSON.parse(localStorage.getItem(`deu_login_history_${user.id}`) || '[]').length,
      totalTransactions: user.transactions.length,
    }

    const newAchievements = checkAchievements(user.id, stats)
    if (newAchievements.length > 0) {
      setRewardData(getRewardData(user.id))
      newAchievements.forEach(id => {
        const ach = ACHIEVEMENTS.find(a => a.id === id)
        if (ach) toast.showToast(`🏆 Achievement Unlocked: ${ach.name}!`, 'success')
      })
    }
  }, [user.transactions.length])

  const copyReferralCode = () => {
    navigator.clipboard.writeText(rewardData.referralCode)
    setCopied(true)
    toast.showToast('Referral code copied!', 'info')
    setTimeout(() => setCopied(false), 2000)
  }

  const pointsValue = getPointsValue(rewardData.points)
  const unlockedCount = rewardData.unlockedAchievements.length
  const totalAchievements = ACHIEVEMENTS.length

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'achievements', label: 'Achievements' },
    { id: 'history', label: 'Points History' },
  ]

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Rewards & Achievements</h1>
        <p>Earn points, unlock badges, and get cashback on transactions</p>
      </div>

      <div className="settings-tabs" style={{ marginBottom: 24 }}>
        {tabs.map(tab => (
          <button key={tab.id} className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id as any)}>{tab.label}</button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <>
          {/* Points Summary */}
          <div className="invest-summary-grid">
            <div className="invest-summary-card">
              <span className="isc-label">Loyalty Points</span>
              <span className="isc-value">{rewardData.points.toLocaleString()} pts</span>
            </div>
            <div className="invest-summary-card">
              <span className="isc-label">Points Value</span>
              <span className="isc-value">{formatCurrency(pointsValue)}</span>
            </div>
            <div className="invest-summary-card">
              <span className="isc-label">Cashback Earned</span>
              <span className="isc-value positive">{formatCurrency(rewardData.cashbackEarned)}</span>
            </div>
            <div className="invest-summary-card">
              <span className="isc-label">Achievements</span>
              <span className="isc-value">{unlockedCount}/{totalAchievements}</span>
            </div>
          </div>

          {/* Referral Card */}
          <div className="rewards-referral-card">
            <div className="rrc-left">
              <Gift size={28} />
              <div>
                <h3>Refer Friends & Earn 500 Points</h3>
                <p>Share your referral code. When a friend signs up, you both earn 500 loyalty points!</p>
              </div>
            </div>
            <div className="rrc-right">
              <div className="rrc-code">
                <span>{rewardData.referralCode}</span>
                <button onClick={copyReferralCode}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              <span className="rrc-count">{rewardData.referralCount} referral{rewardData.referralCount !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* How Points Work */}
          <div className="analytics-chart-card">
            <h3>How to Earn Points</h3>
            <div className="points-info-grid">
              <div className="pig-item"><Coins size={18} /><div><strong>Transactions</strong><p>Earn 1 point per $1 spent</p></div></div>
              <div className="pig-item"><Star size={18} /><div><strong>Cashback</strong><p>2-3% cashback on bill payments</p></div></div>
              <div className="pig-item"><Trophy size={18} /><div><strong>Achievements</strong><p>50-1000 points per badge</p></div></div>
              <div className="pig-item"><Gift size={18} /><div><strong>Referrals</strong><p>500 points per friend</p></div></div>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 12 }}>100 points = $1.00 value. Redeem points for account credit.</p>
          </div>

          {/* Recent Achievements */}
          <div className="analytics-chart-card">
            <h3>Recent Achievements</h3>
            <div className="achievements-preview">
              {ACHIEVEMENTS.filter(a => rewardData.unlockedAchievements.includes(a.id)).slice(0, 4).map(a => (
                <div key={a.id} className="achievement-badge unlocked">
                  <span className="ab-icon">{a.icon}</span>
                  <span className="ab-name">{a.name}</span>
                </div>
              ))}
              {unlockedCount === 0 && <p style={{ color: 'var(--text-light)', fontSize: 13 }}>No achievements yet. Start banking to earn badges!</p>}
            </div>
          </div>
        </>
      )}

      {activeTab === 'achievements' && (
        <div className="achievements-grid">
          {ACHIEVEMENTS.map(a => {
            const unlocked = rewardData.unlockedAchievements.includes(a.id)
            return (
              <div key={a.id} className={`achievement-card ${unlocked ? 'unlocked' : 'locked'}`}>
                <span className="ac-icon">{a.icon}</span>
                <h4>{a.name}</h4>
                <p>{a.description}</p>
                <span className="ac-reward">+{a.reward} pts</span>
                {unlocked && <span className="ac-unlocked"><Check size={12} /> Unlocked</span>}
              </div>
            )
          })}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="analytics-chart-card">
          <h3>Points History</h3>
          {rewardData.pointsHistory.length === 0 ? (
            <p style={{ color: 'var(--text-light)', textAlign: 'center', padding: 20 }}>No points earned yet</p>
          ) : (
            <div className="points-history-list">
              {rewardData.pointsHistory.slice(0, 20).map((entry, i) => (
                <div key={i} className="ph-row">
                  <div className="ph-row-info">
                    <span className="ph-row-reason">{entry.reason}</span>
                    <span className="ph-row-date">{new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                  </div>
                  <span className="ph-row-amount">+{entry.amount} pts</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
