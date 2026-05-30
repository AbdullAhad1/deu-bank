/**
 * Local database layer simulating a real banking backend.
 * Uses localStorage for persistence across sessions.
 */

export interface Transaction {
  id: string
  type: 'credit' | 'debit'
  amount: number
  description: string
  category: string
  date: string
  status: 'completed' | 'pending' | 'failed'
  recipient?: string
}

export interface BankAccount {
  id: string
  type: 'checking' | 'savings' | 'premium'
  name: string
  number: string
  rawNumber: string
  balance: number
  currency: string
  createdAt: string
  frozen?: boolean
}

export interface UserProfile {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  address: string
  city: string
  postalCode: string
  nationality: string
  username: string
  password: string
  pin: string
  createdAt: string
  accounts: BankAccount[]
  transactions: Transaction[]
  contacts: TransferContact[]
  isAdmin?: boolean
}

export interface TransferContact {
  id: string
  name: string
  accountNumber: string
  bank: string
}

const DB_KEY = 'deu_bank_db'

// Get all users from the database
export function getAllUsers(): UserProfile[] {
  const data = localStorage.getItem(DB_KEY)
  if (!data) return []
  try {
    return JSON.parse(data)
  } catch {
    return []
  }
}

// Save all users to the database
function saveAllUsers(users: UserProfile[]): void {
  localStorage.setItem(DB_KEY, JSON.stringify(users))
}

// Find user by username or email
export function findUser(usernameOrEmail: string): UserProfile | null {
  const users = getAllUsers()
  return users.find(
    (u) => u.username === usernameOrEmail || u.email === usernameOrEmail
  ) || null
}

// Authenticate user with password
export function authenticateUser(usernameOrEmail: string, password: string): UserProfile | null {
  const user = findUser(usernameOrEmail)
  if (user && user.password === password) {
    return user
  }
  return null
}

// Authenticate user with PIN
export function authenticateWithPin(usernameOrEmail: string, pin: string): UserProfile | null {
  const user = findUser(usernameOrEmail)
  if (user && user.pin === pin) {
    return user
  }
  return null
}

// Register a new user - starts with $0 balance
export function registerUser(data: {
  firstName: string
  lastName: string
  email: string
  phone: string
  username: string
  password: string
  pin: string
}): UserProfile {
  const users = getAllUsers()

  // Check if username or email already exists
  if (users.find((u) => u.username === data.username)) {
    throw new Error('Username already exists')
  }
  if (users.find((u) => u.email === data.email)) {
    throw new Error('Email already registered')
  }

  const userId = generateId()
  const now = new Date().toISOString()

  const newUser: UserProfile = {
    id: userId,
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone,
    address: '',
    city: '',
    postalCode: '',
    nationality: '',
    username: data.username,
    password: data.password,
    pin: data.pin,
    createdAt: now,
    accounts: [
      {
        id: generateId(),
        type: 'checking',
        name: 'Checking Account',
        number: `••••${generateAccountNumber()}`,
        rawNumber: generateFullAccountNumber(),
        balance: 0,
        currency: 'USD',
        createdAt: now,
      },
      {
        id: generateId(),
        type: 'savings',
        name: 'Savings Account',
        number: `••••${generateAccountNumber()}`,
        rawNumber: generateFullAccountNumber(),
        balance: 0,
        currency: 'USD',
        createdAt: now,
      },
    ],
    transactions: [],
    contacts: [],
  }

  users.push(newUser)
  saveAllUsers(users)
  return newUser
}

// Update user profile
export function updateUser(userId: string, updates: Partial<UserProfile>): UserProfile | null {
  const users = getAllUsers()
  const index = users.findIndex((u) => u.id === userId)
  if (index === -1) return null

  users[index] = { ...users[index], ...updates }
  saveAllUsers(users)
  return users[index]
}

// Add a transaction and update balance
export function addTransaction(
  userId: string,
  accountId: string,
  transaction: Omit<Transaction, 'id' | 'date' | 'status'>
): { user: UserProfile; transaction: Transaction } | null {
  const users = getAllUsers()
  const userIndex = users.findIndex((u) => u.id === userId)
  if (userIndex === -1) return null

  const user = users[userIndex]
  const accountIndex = user.accounts.findIndex((a) => a.id === accountId)
  if (accountIndex === -1) return null

  // Check sufficient balance for debits
  if (transaction.type === 'debit' && user.accounts[accountIndex].balance < transaction.amount) {
    return null
  }

  const newTransaction: Transaction = {
    ...transaction,
    id: generateId(),
    date: new Date().toISOString(),
    status: 'completed',
  }

  // Update balance
  if (transaction.type === 'credit') {
    user.accounts[accountIndex].balance += transaction.amount
  } else {
    user.accounts[accountIndex].balance -= transaction.amount
  }

  user.transactions.unshift(newTransaction)
  saveAllUsers(users)

  return { user, transaction: newTransaction }
}

// Transfer between own accounts
export function transferBetweenAccounts(
  userId: string,
  fromAccountId: string,
  toAccountId: string,
  amount: number,
  description: string
): UserProfile | null {
  const users = getAllUsers()
  const userIndex = users.findIndex((u) => u.id === userId)
  if (userIndex === -1) return null

  const user = users[userIndex]
  const fromIndex = user.accounts.findIndex((a) => a.id === fromAccountId)
  const toIndex = user.accounts.findIndex((a) => a.id === toAccountId)
  if (fromIndex === -1 || toIndex === -1) return null

  if (user.accounts[fromIndex].balance < amount) return null

  user.accounts[fromIndex].balance -= amount
  user.accounts[toIndex].balance += amount

  const now = new Date().toISOString()
  user.transactions.unshift({
    id: generateId(),
    type: 'debit',
    amount,
    description: `Transfer to ${user.accounts[toIndex].name}: ${description}`,
    category: 'Transfer',
    date: now,
    status: 'completed',
  })

  saveAllUsers(users)
  return user
}

// Deposit money (simulates receiving money)
export function depositMoney(
  userId: string,
  accountId: string,
  amount: number,
  description: string
): UserProfile | null {
  const result = addTransaction(userId, accountId, {
    type: 'credit',
    amount,
    description,
    category: 'Deposit',
  })
  return result ? result.user : null
}

// Get current logged-in user from session
export function getCurrentSession(): string | null {
  return sessionStorage.getItem('deu_current_user')
}

export function setCurrentSession(userId: string): void {
  sessionStorage.setItem('deu_current_user', userId)
}

export function clearCurrentSession(): void {
  sessionStorage.removeItem('deu_current_user')
}

export function getCurrentUser(): UserProfile | null {
  const userId = getCurrentSession()
  if (!userId) return null
  const users = getAllUsers()
  return users.find((u) => u.id === userId) || null
}

// Helpers
function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36)
}

function generateAccountNumber(): string {
  return Math.floor(1000 + Math.random() * 9000).toString()
}

// Generate a realistic full account number (14 digits, like KB Bank format)
function generateFullAccountNumber(): string {
  // Format: 2 digit branch + 6 digit account + 6 digit suffix = 14 digits
  const branch = String(Math.floor(10 + Math.random() * 90)).padStart(2, '0')
  const account = String(Math.floor(100000 + Math.random() * 900000)).padStart(6, '0')
  const suffix = String(Math.floor(100000 + Math.random() * 900000)).padStart(6, '0')
  return `${branch}${account}${suffix}`
}

// Format a full account number for display: 0263-9147-2583-64
export function formatAccountNumber(raw: string): string {
  if (!raw || raw.length <= 4) return raw
  // If it's an old masked number like ••••1234, leave it alone
  if (raw.includes('•')) return raw
  // Insert dash every 4 chars
  return raw.replace(/(.{4})/g, '$1-').replace(/-$/, '')
}

// Mask a full account number for display (e.g., 12****345678)
export function maskAccountNumber(raw: string): string {
  if (raw.length <= 8) return `••••${raw.slice(-4)}`
  const visible = 4
  const masked = raw.length - visible * 2
  return `${raw.slice(0, visible)}${'•'.repeat(masked)}${raw.slice(-visible)}`
}

// Find any user by account number across the entire database
export function findUserByAccountNumber(accountNumber: string): { user: UserProfile; account: BankAccount } | null {
  const users = getAllUsers()
  for (const u of users) {
    const acc = u.accounts.find((a) => a.rawNumber === accountNumber || a.number === accountNumber)
    if (acc) return { user: u, account: acc }
  }
  return null
}

// Format currency - uses live rates from context/localStorage
export function formatCurrency(amount: number): string {
  const stored = localStorage.getItem('deu_bank_currency') || 'USD'
  if (stored === 'USD') {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
  }

  // Get rates - try cached live rates first, then fallback
  let rate = 1
  const cachedRates = localStorage.getItem('deu_bank_rates')
  if (cachedRates) {
    try {
      const rates = JSON.parse(cachedRates)
      rate = rates[stored] || 1
    } catch { /* use fallback */ }
  }

  // If no cached rate found, use hardcoded fallback
  if (rate === 1 && stored !== 'USD') {
    const fallback: Record<string, number> = { EUR: 0.92, KRW: 1506.66, AUD: 1.39, BDT: 122.73 }
    rate = fallback[stored] || 1
  }

  const converted = amount * rate
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: stored,
    minimumFractionDigits: rate > 100 ? 0 : 2,
    maximumFractionDigits: rate > 100 ? 0 : 2,
  }).format(converted)
}

// Get total balance across all accounts
export function getTotalBalance(user: UserProfile): number {
  return user.accounts.reduce((sum, acc) => sum + acc.balance, 0)
}

// Set a starting balance for an account (for manual balance tracking)
export function setStartingBalance(
  userId: string,
  accountId: string,
  amount: number
): UserProfile | null {
  const users = getAllUsers()
  const userIndex = users.findIndex((u) => u.id === userId)
  if (userIndex === -1) return null

  const user = users[userIndex]
  const accountIndex = user.accounts.findIndex((a) => a.id === accountId)
  if (accountIndex === -1) return null

  user.accounts[accountIndex].balance = amount

  // Add a "Starting Balance" transaction so history is clear
  user.transactions.unshift({
    id: generateId(),
    type: 'credit',
    amount,
    description: 'Starting balance set manually',
    category: 'Deposit',
    date: new Date().toISOString(),
    status: 'completed',
  })

  saveAllUsers(users)
  return user
}

// Transfer money to another DEU Bank user by account number
export function transferToUser(
  senderUserId: string,
  senderAccountId: string,
  recipientAccountNumber: string,
  amount: number,
  description: string
): { sender: UserProfile; recipient: UserProfile } | null {
  const users = getAllUsers()

  // Find sender
  const senderIndex = users.findIndex((u) => u.id === senderUserId)
  if (senderIndex === -1) return null
  const sender = users[senderIndex]

  const senderAccIndex = sender.accounts.findIndex((a) => a.id === senderAccountId)
  if (senderAccIndex === -1) return null

  // Check sufficient balance
  if (sender.accounts[senderAccIndex].balance < amount) return null

  // Find recipient by account number
  const recipientResult = findUserByAccountNumber(recipientAccountNumber)
  if (!recipientResult) return null
  const { user: recipient, account: recipientAcc } = recipientResult
  const recipientIndex = users.findIndex((u) => u.id === recipient.id)
  if (recipientIndex === -1) return null

  const now = new Date().toISOString()

  // Deduct from sender
  sender.accounts[senderAccIndex].balance -= amount
  sender.transactions.unshift({
    id: generateId(),
    type: 'debit',
    amount,
    description: `Transfer to ${recipient.firstName} ${recipient.lastName} (${maskAccountNumber(recipientAcc.rawNumber)}): ${description}`,
    category: 'Transfer',
    date: now,
    status: 'completed',
    recipient: `${recipient.firstName} ${recipient.lastName}`,
  })

  // Add to recipient
  const recipientAccIndex = recipient.accounts.findIndex((a) => a.id === recipientAcc.id)
  if (recipientAccIndex !== -1) {
    users[recipientIndex].accounts[recipientAccIndex].balance += amount
    users[recipientIndex].transactions.unshift({
      id: generateId(),
      type: 'credit',
      amount,
      description: `Received from ${sender.firstName} ${sender.lastName} (${maskAccountNumber(sender.accounts[senderAccIndex].rawNumber)}): ${description}`,
      category: 'Transfer',
      date: now,
      status: 'completed',
      recipient: `${sender.firstName} ${sender.lastName}`,
    })
  }

  saveAllUsers(users)
  return { sender: users[senderIndex], recipient: users[recipientIndex] }
}

// ── Admin helpers ────────────────────────────────────────
const ADMIN_KEY = 'deu_bank_admin_secret'

export function isAdminUser(user: UserProfile | null): boolean {
  return user?.isAdmin === true
}

export function verifyAdminPassword(password: string): boolean {
  const stored = localStorage.getItem(ADMIN_KEY)
  if (stored) return stored === hashStr(password)
  localStorage.setItem(ADMIN_KEY, hashStr('admin123'))
  return password === 'admin123'
}

export function changeAdminPassword(oldPass: string, newPass: string): boolean {
  const stored = localStorage.getItem(ADMIN_KEY)
  if (stored && stored !== hashStr(oldPass)) return false
  localStorage.setItem(ADMIN_KEY, hashStr(newPass))
  return true
}

function hashStr(s: string): string {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) & 0x7fffffff
  }
  return `h${h}`
}

export function setUserAdmin(userId: string): boolean {
  const users = getAllUsers()
  const idx = users.findIndex((u) => u.id === userId)
  if (idx === -1) return false
  users[idx] = { ...users[idx], isAdmin: true }
  saveAllUsers(users)
  return true
}

export function getAdminStats(): {
  totalUsers: number
  totalAccounts: number
  totalBalance: number
  totalTransactions: number
  allTransactions: (Transaction & { userName: string; userId: string })[]
  users: UserProfile[]
} {
  const users = getAllUsers()
  const totalUsers = users.length
  const totalAccounts = users.reduce((sum, u) => sum + u.accounts.length, 0)
  const totalBalance = users.reduce((sum, u) => sum + getTotalBalance(u), 0)
  const totalTransactions = users.reduce((sum, u) => sum + u.transactions.length, 0)
  const allTransactions = users.flatMap((u) =>
    u.transactions.map((t) => ({ ...t, userName: `${u.firstName} ${u.lastName}`, userId: u.id }))
  )
  return { totalUsers, totalAccounts, totalBalance, totalTransactions, allTransactions, users }
}

export function freezeAccount(userId: string, accountId: string): boolean {
  const users = getAllUsers()
  const user = users.find((u) => u.id === userId)
  if (!user) return false
  const acc = user.accounts.find((a) => a.id === accountId)
  if (!acc) return false
  acc.frozen = true
  saveAllUsers(users)
  return true
}

export function unfreezeAccount(userId: string, accountId: string): boolean {
  const users = getAllUsers()
  const user = users.find((u) => u.id === userId)
  if (!user) return false
  const acc = user.accounts.find((a) => a.id === accountId)
  if (!acc) return false
  delete acc.frozen
  saveAllUsers(users)
  return true
}

export function deleteUser(userId: string): boolean {
  let users = getAllUsers()
  const target = users.find((u) => u.id === userId)
  if (target?.isAdmin) return false
  users = users.filter((u) => u.id !== userId)
  saveAllUsers(users)
  return true
}

export function deleteUserAccount(userId: string, accountId: string): boolean {
  const users = getAllUsers()
  const user = users.find((u) => u.id === userId)
  if (!user) return false
  if (user.accounts.length <= 1) return false
  user.accounts = user.accounts.filter((a) => a.id !== accountId)
  saveAllUsers(users)
  return true
}

export function getAllTransactionsCrossUsers() {
  const users = getAllUsers()
  const txs: (Transaction & { userName: string; accountName?: string })[] = []
  for (const u of users) {
    for (const t of u.transactions) {
      const account = u.accounts.find((a) => t.description.includes(a.name))
      txs.push({
        ...t,
        userName: `${u.firstName} ${u.lastName}`,
        accountName: account?.name || 'Unknown',
      })
    }
  }
  return txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}
