import { recordFailure } from '../src/utils/failureRecorder';
import { test, expect } from '@playwright/test';

test('valid login should redirect to inventory page', async ({ page }) => {
    await page.goto('https://www.saucedemo.com/');

    // Fill username and password
    await page.fill('#user-name', 'standard_user');
    await page.fill('#password', 'secret_sauce');

    // Click login
    await page.click('#login-button');

    // Verify we are on inventory page
    await expect(page).toHaveURL(/inventory/);
});

test('invalid login should show error message', async ({ page }) => {
    await page.goto('https://www.saucedemo.com/');

    await page.fill('#user-name', 'wrong_user');
    await page.fill('#password', 'wrong_password');

    await page.click('#login-button');

    // This assertion is intentionally WRONG to force failure
    await expect(page).toHaveURL(/inventory/);
});

test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status !== testInfo.expectedStatus) {
        recordFailure({
            testName: testInfo.title,
            browser: testInfo.project.name,
            errorMessage: testInfo.error?.message || "Unknown error",
            url: page.url(),
            timestamp: new Date().toISOString(),
        });
    }
});