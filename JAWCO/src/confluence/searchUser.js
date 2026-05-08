import { launchBrowser } from '../utils/browser.js';
import { handleLogin } from '../utils/auth.js';
import { takeScreenshot } from '../utils/screenshot.js';

export async function searchUser(username, credentials) {
  const { browser, page } = await launchBrowser();

  try {
    console.log('Navigating to Confluence...');
    await page.goto('https://qwiki.intranet.qualys.com/', {
      waitUntil: 'networkidle',
      timeout: 120000
    });

    // handle login if needed
    await handleLogin(page, credentials.username, credentials.password);

    // click People link in navbar
    console.log('Navigating to People directory...');
    await page.click('a#people-directory-link, a[title="People"]', { timeout: 20000 });
    await page.waitForLoadState('networkidle', { timeout: 120000 });
    await page.waitForTimeout(5000);

    // search for user
    console.log(`Searching for user: ${username}...`);
    const searchInput = await page.locator('input#queryString').first();
    await searchInput.fill(username);
    
    const searchButton = await page.locator('input[type="submit"][name="search"]').first();
    await searchButton.click();
    await page.waitForLoadState('networkidle', { timeout: 120000 });
    await page.waitForTimeout(5000);

    // check if user found
    const noUsersText = await page.locator('text=No users found').count();
    
    if (noUsersText > 0) {
      console.log('No users found for the given username.');
      await takeScreenshot(page, 'confluence-no-user');
      return;
    }

    // click first user profile link
    console.log('Opening user profile...');
    const userLink = await page.locator(`a.confluence-userlink[data-username="${username}"]`).first();
    await userLink.click();
    await page.waitForLoadState('networkidle', { timeout: 120000 });
    await page.waitForTimeout(5000);

    // take success screenshot
    await takeScreenshot(page, 'confluence-user-profile');
    console.log('Confluence automation completed successfully!');

  } catch (error) {
    console.error('Error during Confluence automation:', error.message);
    await takeScreenshot(page, 'confluence-error');
  } finally {
    await page.waitForTimeout(3000);
    await browser.close();
  }
}
