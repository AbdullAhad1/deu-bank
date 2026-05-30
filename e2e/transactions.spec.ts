import { test, expect } from '@playwright/test'

test.describe('Transactions', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
    await page.reload()

    // Register, login, and deposit money
    await page.click('text=Open an Account')
    await page.fill('input[placeholder="First name"]', 'Tx')
    await page.fill('input[placeholder="Last name"]', 'Test')
    await page.fill('input[placeholder="your@email.com"]', 'tx@test.com')
    await page.fill('input[placeholder="Choose a username"]', 'txtest')
    await page.fill('input[placeholder="Min 6 characters"]', 'pass123')
    await page.fill('input[placeholder="Re-enter password"]', 'pass123')
    await page.fill('input[placeholder="4-digit PIN"]', '1234')
    await page.click('button:has-text("Create Account")')
    await page.waitForTimeout(1500)

    // Deposit $5000
    await page.click('button:has-text("Deposit Money")')
    await page.waitForTimeout(500)
    await page.fill('input[placeholder="0.00"]', '5000')
    await page.click('.modal-btn.primary')
    await page.waitForTimeout(2000)
  })

  test('should show transaction after deposit', async ({ page }) => {
    await expect(page.locator('text=Deposit')).toBeVisible()
    await expect(page.locator('text=$5,000.00')).toBeVisible()
  })

  test('should make a bill payment', async ({ page }) => {
    // Navigate to Payments
    await page.click('button:has-text("Payments")')
    await page.waitForTimeout(500)

    // Select Electricity
    await page.click('text=Electricity')
    await page.waitForTimeout(300)

    // Fill amount
    await page.fill('input[placeholder="0.00"]', '150')
    await page.click('button:has-text("Pay Now")')
    await page.waitForTimeout(1500)

    // Should show success
    await expect(page.locator('text=Paid')).toBeVisible()
  })

  test('should transfer between accounts', async ({ page }) => {
    await page.click('button:has-text("Transfers")')
    await page.waitForTimeout(500)

    // Click Own Accounts tab
    await page.click('button:has-text("Own Accounts")')
    await page.waitForTimeout(300)

    // Fill amount
    await page.fill('input[placeholder="0.00"]', '1000')
    await page.click('button:has-text("Transfer Now")')
    await page.waitForTimeout(1500)

    await expect(page.locator('text=Transferred')).toBeVisible()
  })
})
