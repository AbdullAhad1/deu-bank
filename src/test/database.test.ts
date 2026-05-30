import { describe, it, expect, beforeEach } from 'vitest'
import {
  registerUser, authenticateUser, authenticateWithPin,
  getAllUsers, findUser, depositMoney, addTransaction,
  transferBetweenAccounts, getTotalBalance, updateUser, formatCurrency
} from '../utils/database'

describe('Database - User Registration', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should register a new user with $0 balance', () => {
    const user = registerUser({
      firstName: 'John', lastName: 'Doe',
      email: 'john@test.com', phone: '1234567890',
      username: 'johndoe', password: 'pass123', pin: '1234'
    })

    expect(user.firstName).toBe('John')
    expect(user.lastName).toBe('Doe')
    expect(user.username).toBe('johndoe')
    expect(user.accounts.length).toBe(2)
    expect(user.accounts[0].balance).toBe(0)
    expect(user.accounts[1].balance).toBe(0)
    expect(user.transactions.length).toBe(0)
  })

  it('should not allow duplicate usernames', () => {
    registerUser({ firstName: 'A', lastName: 'B', email: 'a@b.com', phone: '', username: 'user1', password: 'pass', pin: '1111' })
    expect(() => {
      registerUser({ firstName: 'C', lastName: 'D', email: 'c@d.com', phone: '', username: 'user1', password: 'pass', pin: '2222' })
    }).toThrow('Username already exists')
  })

  it('should not allow duplicate emails', () => {
    registerUser({ firstName: 'A', lastName: 'B', email: 'same@email.com', phone: '', username: 'user1', password: 'pass', pin: '1111' })
    expect(() => {
      registerUser({ firstName: 'C', lastName: 'D', email: 'same@email.com', phone: '', username: 'user2', password: 'pass', pin: '2222' })
    }).toThrow('Email already registered')
  })
})

describe('Database - Authentication', () => {
  beforeEach(() => {
    localStorage.clear()
    registerUser({ firstName: 'Test', lastName: 'User', email: 'test@test.com', phone: '', username: 'testuser', password: 'mypass123', pin: '4567' })
  })

  it('should authenticate with correct password', () => {
    const user = authenticateUser('testuser', 'mypass123')
    expect(user).not.toBeNull()
    expect(user?.username).toBe('testuser')
  })

  it('should reject wrong password', () => {
    const user = authenticateUser('testuser', 'wrongpass')
    expect(user).toBeNull()
  })

  it('should authenticate with correct PIN', () => {
    const user = authenticateWithPin('testuser', '4567')
    expect(user).not.toBeNull()
  })

  it('should reject wrong PIN', () => {
    const user = authenticateWithPin('testuser', '0000')
    expect(user).toBeNull()
  })

  it('should find user by email', () => {
    const user = findUser('test@test.com')
    expect(user).not.toBeNull()
    expect(user?.username).toBe('testuser')
  })
})

describe('Database - Transactions', () => {
  let userId: string
  let accountId: string

  beforeEach(() => {
    localStorage.clear()
    const user = registerUser({ firstName: 'Test', lastName: 'User', email: 'test@test.com', phone: '', username: 'testuser', password: 'pass', pin: '1234' })
    userId = user.id
    accountId = user.accounts[0].id
  })

  it('should deposit money and increase balance', () => {
    const result = depositMoney(userId, accountId, 1000, 'Salary')
    expect(result).not.toBeNull()

    const users = getAllUsers()
    const user = users.find(u => u.id === userId)!
    expect(user.accounts[0].balance).toBe(1000)
    expect(user.transactions.length).toBe(1)
    expect(user.transactions[0].type).toBe('credit')
    expect(user.transactions[0].amount).toBe(1000)
  })

  it('should not allow debit with insufficient balance', () => {
    const result = addTransaction(userId, accountId, {
      type: 'debit', amount: 500, description: 'Payment', category: 'Shopping'
    })
    expect(result).toBeNull()
  })

  it('should allow debit with sufficient balance', () => {
    depositMoney(userId, accountId, 1000, 'Deposit')
    const result = addTransaction(userId, accountId, {
      type: 'debit', amount: 300, description: 'Shopping', category: 'Shopping'
    })
    expect(result).not.toBeNull()

    const users = getAllUsers()
    const user = users.find(u => u.id === userId)!
    expect(user.accounts[0].balance).toBe(700)
  })

  it('should transfer between own accounts', () => {
    const users = getAllUsers()
    const user = users.find(u => u.id === userId)!
    const fromId = user.accounts[0].id
    const toId = user.accounts[1].id

    depositMoney(userId, fromId, 2000, 'Deposit')
    const result = transferBetweenAccounts(userId, fromId, toId, 500, 'Savings')

    expect(result).not.toBeNull()
    const updated = getAllUsers().find(u => u.id === userId)!
    expect(updated.accounts[0].balance).toBe(1500)
    expect(updated.accounts[1].balance).toBe(500)
  })

  it('should not transfer more than available', () => {
    depositMoney(userId, accountId, 100, 'Deposit')
    const users = getAllUsers()
    const user = users.find(u => u.id === userId)!
    const result = transferBetweenAccounts(userId, user.accounts[0].id, user.accounts[1].id, 500, 'Too much')
    expect(result).toBeNull()
  })
})

describe('Database - Balance Calculations', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should calculate total balance across accounts', () => {
    const user = registerUser({ firstName: 'A', lastName: 'B', email: 'a@b.com', phone: '', username: 'user1', password: 'pass', pin: '1111' })
    depositMoney(user.id, user.accounts[0].id, 5000, 'Deposit 1')
    depositMoney(user.id, user.accounts[1].id, 3000, 'Deposit 2')

    const updated = getAllUsers().find(u => u.id === user.id)!
    expect(getTotalBalance(updated)).toBe(8000)
  })
})

describe('Database - User Updates', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should update user profile', () => {
    const user = registerUser({ firstName: 'Old', lastName: 'Name', email: 'a@b.com', phone: '', username: 'user1', password: 'pass', pin: '1111' })
    const updated = updateUser(user.id, { firstName: 'New', lastName: 'Updated' })

    expect(updated?.firstName).toBe('New')
    expect(updated?.lastName).toBe('Updated')
  })
})
