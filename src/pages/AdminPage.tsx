import { useCurrency } from '../contexts/CurrencyContext'
import { useState } from 'react'
import { Users, CreditCard, TrendingUp, Shield, Lock, Unlock, Trash2, Search, BarChart3 } from 'lucide-react'
import { getAllUsers, formatCurrency, UserProfile, updateUser, getTotalBalance } from '../utils/database'

export default function AdminPage() {
  const _t = useCurrency().tick
  const [users, setUsers] = useState<UserProfile[]>(getAllUsers())
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null)

  const totalUsers = users.length
  const totalDeposits = users.reduce((s, u) => s + getTotalBalance(u), 0)
  const totalTransactions = users.reduce((s, u) => s + u.transactions.length, 0)
  const totalAccounts = users.reduce((s, u) => s + u.accounts.length, 0)

  const filteredUsers = users.filter(u =>
    `${u.firstName} ${u.lastName} ${u.username} ${u.email}`.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleFreezeUser = (userId: string) => {
    // Toggle a "frozen" flag (we'll add it to the user)
    const user = users.find(u => u.id === userId)
    if (!user) return
    const frozen = !(user as any).frozen
    updateUser(userId, { frozen } as any)
    setUsers(getAllUsers())
  }

  const handleDeleteUser = (userId: string) => {
    const allUsers = getAllUsers()
    const updated = allUsers.filter(u => u.id !== userId)
    localStorage.setItem('deu_bank_db', JSON.stringify(updated))
    setUsers(updated)
    if (selectedUser?.id === userId) setSelectedUser(null)
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>🛡️ Admin Panel</h1>
        <p>System administration — manage users and view platform statistics</p>
      </div>

      {/* Stats */}
      <div className="invest-summary-grid">
        <div className="invest-summary-card">
          <span className="isc-label">Total Users</span>
          <span className="isc-value">{totalUsers}</span>
        </div>
        <div className="invest-summary-card">
          <span className="isc-label">Total Deposits</span>
          <span className="isc-value">{formatCurrency(totalDeposits)}</span>
        </div>
        <div className="invest-summary-card">
          <span className="isc-label">Total Transactions</span>
          <span className="isc-value">{totalTransactions}</span>
        </div>
        <div className="invest-summary-card">
          <span className="isc-label">Total Accounts</span>
          <span className="isc-value">{totalAccounts}</span>
        </div>
      </div>

      {/* User Search */}
      <div className="analytics-chart-card">
        <div className="mls-header">
          <h3>All Users ({totalUsers})</h3>
        </div>
        <div className="tx-search" style={{ marginBottom: 16 }}>
          <Search size={16} />
          <input type="text" placeholder="Search users..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        </div>

        {filteredUsers.length === 0 ? (
          <p style={{ color: 'var(--text-light)', textAlign: 'center', padding: 20 }}>No users found</p>
        ) : (
          <div className="admin-user-list">
            {filteredUsers.map(u => (
              <div key={u.id} className={`admin-user-row ${selectedUser?.id === u.id ? 'selected' : ''} ${(u as any).frozen ? 'frozen' : ''}`}>
                <div className="aur-avatar">{u.firstName[0]}{u.lastName[0]}</div>
                <div className="aur-info" onClick={() => setSelectedUser(u)}>
                  <span className="aur-name">{u.firstName} {u.lastName}</span>
                  <span className="aur-meta">@{u.username} • {u.email}</span>
                </div>
                <div className="aur-balance">{formatCurrency(getTotalBalance(u))}</div>
                <div className="aur-stats">
                  <span>{u.transactions.length} tx</span>
                  <span>{u.accounts.length} acc</span>
                </div>
                <div className="aur-actions">
                  <button className="aur-btn freeze" onClick={() => handleFreezeUser(u.id)} title={(u as any).frozen ? 'Unfreeze' : 'Freeze'}>
                    {(u as any).frozen ? <Unlock size={14} /> : <Lock size={14} />}
                  </button>
                  <button className="aur-btn delete" onClick={() => handleDeleteUser(u.id)} title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Selected User Detail */}
      {selectedUser && (
        <div className="analytics-chart-card">
          <h3>User Details — {selectedUser.firstName} {selectedUser.lastName}</h3>
          <div className="admin-detail-grid">
            <div className="admin-detail-item"><span>Username</span><strong>@{selectedUser.username}</strong></div>
            <div className="admin-detail-item"><span>Email</span><strong>{selectedUser.email}</strong></div>
            <div className="admin-detail-item"><span>Phone</span><strong>{selectedUser.phone || 'N/A'}</strong></div>
            <div className="admin-detail-item"><span>Joined</span><strong>{new Date(selectedUser.createdAt).toLocaleDateString()}</strong></div>
            <div className="admin-detail-item"><span>Total Balance</span><strong>{formatCurrency(getTotalBalance(selectedUser))}</strong></div>
            <div className="admin-detail-item"><span>Transactions</span><strong>{selectedUser.transactions.length}</strong></div>
            <div className="admin-detail-item"><span>Accounts</span><strong>{selectedUser.accounts.length}</strong></div>
            <div className="admin-detail-item"><span>Status</span><strong className={(selectedUser as any).frozen ? 'negative' : 'positive'}>{(selectedUser as any).frozen ? 'Frozen' : 'Active'}</strong></div>
          </div>

          <h4 style={{ marginTop: 16, marginBottom: 8, fontSize: 14 }}>Accounts</h4>
          <div className="admin-accounts-list">
            {selectedUser.accounts.map(acc => (
              <div key={acc.id} className="admin-acc-item">
                <span>{acc.name} ({acc.number})</span>
                <strong>{formatCurrency(acc.balance)}</strong>
              </div>
            ))}
          </div>

          <h4 style={{ marginTop: 16, marginBottom: 8, fontSize: 14 }}>Recent Transactions</h4>
          <div className="admin-tx-list">
            {selectedUser.transactions.slice(0, 10).map(tx => (
              <div key={tx.id} className="admin-tx-item">
                <span className={tx.type === 'credit' ? 'positive' : 'negative'}>{tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}</span>
                <span>{tx.description}</span>
                <span style={{ color: 'var(--text-light)', fontSize: 11 }}>{new Date(tx.date).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
