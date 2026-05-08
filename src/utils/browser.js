import { firefox } from 'playwright';

export async function launchBrowser() {
  const browser = await firefox.launch({
    headless: false,
    slowMo: 500
  });

  const context = await browser.newContext({
    viewport: { width: 1310, height: 700 }
  });

  const page = await context.newPage();
  
  return { browser, page };
}
