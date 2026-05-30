import { test } from '@playwright/test'

/**
 * Automated screenshot capture for the README.
 * Run with: npx playwright test e2e/screenshots.spec.ts
 * Screenshots are saved to the /screenshots folder.
 */

test.describe('Capture Screenshots', () => {
  test('capture all pages', async ({ page }) => {
    // Use a larger viewport for nicer screenshots
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await page.waitForTimeout(2800) // wait for loading screen

    // 1. LOGIN PAGE
    await page.screenshot({ path: 'screenshots/login.png', fullPage: false })

    // Register an account to access the dashboard
    await page.click('text=Open an Account')
    await page.waitForTimeout(500)
    await page.fill('input[placeholder="First name"]', 'Ahmed')
    await page.fill('input[placeholder="Last name"]', 'Raza')
    await page.fill('input[placeholder="your@email.com"]', 'ahmed@deubank.com')
    await page.fill('input[placeholder="Choose a username"]', 'ahmed')
    await page.fill('input[placeholder="Min 6 characters"]', 'password123')
    await page.fill('input[placeholder="Re-enter password"]', 'password123')
    await page.fill('input[placeholder="4-digit PIN"]', '1234')
    await page.click('button:has-text("Create Account")')
    await page.waitForTimeout(2000)

    // Skip onboarding if it appears
    const skipButton = page.locator('.onboarding-skip')
    if (await skipButton.isVisible().catch(() => false)) {
      await skipButton.click()
      await page.waitForTimeout(500)
    }

    // Deposit some money so the dashboard looks populated
    await page.click('button:has-text("Deposit Money")')
    await page.waitForTimeout(500)
    await page.fill('input[placeholder="0.00"]', '24650')
    await page.fill('input[placeholder*="Salary"]', 'Salary Deposit')
    await page.click('.modal-btn.primary')
    await page.waitForTimeout(2000)

    // Make a few transactions for richer data
    await page.click('button:has-text("Payments")')
    await page.waitForTimeout(500)
    await page.click('text=Electricity')
    await page.waitForTimeout(300)
    await page.fill('input[placeholder="0.00"]', '120')
    await page.click('button:has-text("Pay Now")')
    await page.waitForTimeout(1500)

    // 2. DASHBOARD
    await page.click('button:has-text("Dashboard")')
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'screenshots/dashboard.png', fullPage: false })

    // 3. INVESTMENTS
    await page.click('button:has-text("Investments")')
    await page.waitForTimeout(3000) // wait for live market data
    await page.screenshot({ path: 'screenshots/investments.png', fullPage: false })

    // 4. ANALYTICS
    await page.click('button:has-text("Analytics")')
    await page.waitForTimeout(1500)
    await page.screenshot({ path: 'screenshots/analytics.png', fullPage: false })

    // 5. CARDS (bonus)
    await page.click('button:has-text("Cards")')
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'screenshots/cards.png', fullPage: false })

    // 6. DARK MODE DASHBOARD (bonus)
    await page.click('button:has-text("Settings")')
    await page.waitForTimeout(800)
    const darkBtn = page.locator('.theme-btn:has-text("Dark")').first()
    if (await darkBtn.isVisible().catch(() => false)) {
      await darkBtn.click()
      await page.waitForTimeout(500)
      await page.click('button:has-text("Dashboard")')
      await page.waitForTimeout(1000)
      await page.screenshot({ path: 'screenshots/dashboard-dark.png', fullPage: false })
    }
  })
})
