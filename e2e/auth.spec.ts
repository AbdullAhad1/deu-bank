import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    // Clear localStorage
    await page.evaluate(() => localStorage.clear())
    await page.reload()
  })

  test('should show login page', async ({ page }) => {
    await expect(page.locator('h2:has-text("Welcome Back")')).toBeVisible()
    await expect(page.locator('button:has-text("Sign In")')).toBeVisible()
  })

  test('should show error for empty credentials', async ({ page }) => {
    await page.click('button:has-text("Sign In")')
    await expect(page.locator('text=Please enter username and password')).toBeVisible()
  })

  test('should show error for wrong credentials', async ({ page }) => {
    await page.fill('input[placeholder="Enter your username or email"]', 'wronguser')
    await page.fill('input[placeholder="Enter your password"]', 'wrongpass')
    await page.click('button:has-text("Sign In")')
    await expect(page.locator('text=Invalid username or password')).toBeVisible()
  })

  test('should navigate to register page', async ({ page }) => {
    await page.click('text=Open an Account')
    await expect(page.locator('h2:has-text("Open an Account")')).toBeVisible()
  })

  test('should register a new account', async ({ page }) => {
    await page.click('text=Open an Account')

    await page.fill('input[placeholder="First name"]', 'Test')
    await page.fill('input[placeholder="Last name"]', 'User')
    await page.fill('input[placeholder="your@email.com"]', 'test@example.com')
    await page.fill('input[placeholder="Choose a username"]', 'testuser')
    await page.fill('input[placeholder="Min 6 characters"]', 'password123')
    await page.fill('input[placeholder="Re-enter password"]', 'password123')
    await page.fill('input[placeholder="4-digit PIN"]', '1234')

    await page.click('button:has-text("Create Account")')

    // Should redirect to dashboard
    await expect(page.locator('text=Good')).toBeVisible({ timeout: 5000 })
  })

  test('should login with registered account', async ({ page }) => {
    // First register
    await page.click('text=Open an Account')
    await page.fill('input[placeholder="First name"]', 'Login')
    await page.fill('input[placeholder="Last name"]', 'Test')
    await page.fill('input[placeholder="your@email.com"]', 'login@test.com')
    await page.fill('input[placeholder="Choose a username"]', 'logintest')
    await page.fill('input[placeholder="Min 6 characters"]', 'mypass123')
    await page.fill('input[placeholder="Re-enter password"]', 'mypass123')
    await page.fill('input[placeholder="4-digit PIN"]', '5678')
    await page.click('button:has-text("Create Account")')
    await page.waitForTimeout(1000)

    // Logout
    await page.evaluate(() => sessionStorage.clear())
    await page.goto('/')

    // Login
    await page.fill('input[placeholder="Enter your username or email"]', 'logintest')
    await page.fill('input[placeholder="Enter your password"]', 'mypass123')
    await page.click('button:has-text("Sign In")')

    await expect(page.locator('text=Login')).toBeVisible({ timeout: 5000 })
  })
})
