import { launchBrowser } from '../utils/browser.js';
import { handleLogin } from '../utils/auth.js';
import { takeScreenshot } from '../utils/screenshot.js';

export async function collectEvidence(projectName, projectKey, username, password) {
  const { browser, page } = await launchBrowser();

  try {
    console.log('Navigating to Jira Dashboard...');
    await page.goto('https://jira.intranet.qualys.com/secure/Dashboard.jspa', {
      waitUntil: 'networkidle',
      timeout: 120000
    });

    // handle login if needed
    await handleLogin(page, username, password);

    // navigate to projects
    console.log('Opening Projects dropdown...');
    await page.click('text=Projects', { timeout: 20000 });
    await page.waitForTimeout(3000);

    console.log('Clicking View All Projects...');
    await page.click('text=View All Projects', { timeout: 20000 });
    await page.waitForLoadState('networkidle', { timeout: 120000 });
    await page.waitForTimeout(5000);

    // search for project
    console.log(`Searching for project: ${projectName}...`);
    const searchBox = await page.locator('input[placeholder*="Search..."]').first();
    await searchBox.fill(projectName);
    await searchBox.press('Enter');
    await page.waitForTimeout(5000);

    // click project link
    console.log('Opening project...');
    const projectLink = await page.locator(`a[href="/browse/${projectKey}"][title="${projectName}"]`).first();
    await projectLink.click();
    await page.waitForLoadState('networkidle', { timeout: 120000 });
    await page.waitForTimeout(5000);

    // take success screenshot
    await takeScreenshot(page, 'jira-evidence');
    console.log('Jira automation completed successfully!');

  } catch (error) {
    console.error('Error during Jira automation:', error.message);
    await takeScreenshot(page, 'jira-error');
  } finally {
    await page.waitForTimeout(3000);
    await browser.close();
  }
}
