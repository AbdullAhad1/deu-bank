import { test, expect } from '@playwright/test'

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
    await page.reload()

    // Register and login
    await page.click('text=Open an Account')
    await page.fill('input[placeholder="First name"]', 'Dashboard')
    await page.fill('input[placeholder="Last name"]', 'Test')
    await page.fill('input[placeholder="your@email.com"]', 'dash@test.com')
    await page.fill('input[placeholder="Choose a username"]', 'dashtest')
    await page.fill('input[placeholder="Min 6 characters"]', 'pass123')
    await page.fill('input[placeholder="Re-enter password"]', 'pass123')
    await page.fill('input[placeholder="4-digit PIN"]', '1234')
    await page.click('button:has-text("Create Account")')
    await page.waitForTimeout(1500)
  })

  test('should show dashboard with $0 balance', async ({ page }) => {
    await expect(page.locator('text=Dashboard, Test')).toBeVisible({ timeout: 5000 })
    await expect(page.locator('text=$0.00')).toBeVisible()
  })

  test('should deposit money', async ({ page }) => {
    // Click deposit
    await page.click('button:has-text("Deposit Money")')
    await page.waitForTimeout(500)

    // Fill amount
    await page.fill('input[placeholder="0.00"]', '1000')
    await page.fill('input[placeholder*="Salary"]', 'Test Deposit')

    // Submit
    await page.click('.modal-btn.primary')
    await page.waitForTimeout(2000)

    // Balance should update
    await expect(page.locator('text=$1,000.00')).toBeVisible({ timeout: 5000 })
  })

  test('should navigate between sidebar items', async ({ page }) => {
    // Click Accounts
    await page.click('button:has-text("Accounts")')
    await expect(page.locator('h1:has-text("Accounts")')).toBeVisible()

    // Click Transfers
    await page.click('button:has-text("Transfers")')
    await expect(page.locator('h1:has-text("Transfers")')).toBeVisible()

    // Click Settings
    await page.click('button:has-text("Settings")')
    await expect(page.locator('h1:has-text("Settings")')).toBeVisible()
  })

  test('should show empty transactions state', async ({ page }) => {
    await expect(page.locator('text=No transactions yet')).toBeVisible()
  })

  test('should logout', async ({ page }) => {
    await page.click('.logout-btn')
    await expect(page.locator('h2:has-text("Welcome Back")')).toBeVisible({ timeout: 5000 })
  })
})
