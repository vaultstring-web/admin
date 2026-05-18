import { test, expect } from '@playwright/test';

test.describe('Admin Dashboard Features Audit', () => {
  test.beforeEach(async ({ page }) => {
    // Login as admin
    await page.goto('/login');
    await page.fill('input[id="email"]', 'admin@kyd.com');
    await page.fill('input[id="password"]', 'password123');
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle', timeout: 60000 }),
      page.click('button[type="submit"]')
    ]);
  });

  test('should verify all sidebar navigation links', async ({ page }) => {
    const navItems = [
      { title: 'Dashboard', href: '/' },
      { title: 'Threat Monitor', href: '/security' },
      { title: 'Cases', href: '/cases' },
      { title: 'Compliance', href: '/compliance' },
      { title: 'Customers', href: '/users' },
      { title: 'Merchants', href: '/merchants' },
      { title: 'Active Wallets', href: '/wallets' },
      { title: 'Transactions', href: '/transactions' },
      { title: 'Forex Rates', href: '/forex' },
      { title: 'Banking', href: '/banking' },
      { title: 'Blockchain', href: '/blockchain' }
    ];

    for (const item of navItems) {
      console.log(`Checking sidebar link: ${item.title}`);
      const locator = page.locator('aside').getByRole('link', { name: new RegExp(item.title, 'i') });
      await expect(locator).toBeVisible({ timeout: 10000 });
      await locator.click();
      await page.waitForURL(url => url.pathname === item.href, { timeout: 30000 });
      console.log(`Successfully navigated to ${item.href}`);
    }
  });

  test('should verify customer list and search functionality', async ({ page }) => {
    await page.goto('/users');
    await expect(page.getByText('Customers', { exact: true }).first()).toBeVisible({ timeout: 30000 });
    
    // Check for search input
    const searchInput = page.locator('input[placeholder*="search" i]').first();
    await expect(searchInput).toBeVisible();
    
    // Check if table has data (assuming seeded users)
    const tableRows = page.locator('table tr');
    await expect(tableRows.count()).resolves.toBeGreaterThan(1);
  });

  test('should verify transaction monitoring visibility', async ({ page }) => {
    await page.goto('/transactions');
    // The MonitoringLayout uses h2 for title, but let's be more robust
    // Check for "Transactions" text which should appear in the heading or sidebar
    await expect(page.getByRole('heading', { name: /transactions/i })).toBeVisible({ timeout: 30000 });
    // Check if the table or a "No transactions" message is visible
    // Using a simpler locator for empty/loading states
    await expect(page.locator('table').or(page.getByText(/no transactions|loading/i))).toBeVisible({ timeout: 15000 });
  });

  test('should verify user detail view and actions', async ({ page }) => {
    await page.goto('/users');
    
    // Wait for data or empty state - using or() for multiple locators
    await expect(page.locator('table').or(page.getByText(/no users|loading/i))).toBeVisible({ timeout: 30000 });
    
    // The first row might be hidden if there are no users, or it might be the admin user
    // Let's find any row that is not the header and contains text
    const userRow = page.locator('table tbody tr').first();
    
    if (await userRow.isVisible()) {
      console.log('Clicking a user row to open detail drawer');
      await userRow.click();
      
      // Detail drawer should open - wait for the redesigned header text
      await expect(page.getByText('Entity Identity', { exact: true })).toBeVisible({ timeout: 15000 });
      
      // Verify detail tabs
      await expect(page.getByRole('button', { name: /kyc/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /history/i })).toBeVisible();
      
      // Verify "Block Account" and "Delete User" buttons
      // Note: Admin might not be able to block themselves, so we check for any of the buttons
      await expect(page.getByRole('button', { name: /account/i }).or(page.getByRole('button', { name: /delete user/i }))).toBeVisible();
    } else {
      console.log('No users found in the table to test detail view');
    }
  });
});
