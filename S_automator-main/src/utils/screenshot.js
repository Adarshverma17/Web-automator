import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function ensureScreenshotDir() {
  const screenshotDir = path.join(__dirname, '../../screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }
  return screenshotDir;
}

export async function takeScreenshot(page, name = 'screenshot') {
  const screenshotDir = ensureScreenshotDir();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const screenshotPath = path.join(screenshotDir, `${name}-${timestamp}.png`);
  
  await page.screenshot({
    path: screenshotPath,
    fullPage: true
  });
  
  console.log(`Screenshot saved: ${screenshotPath}`);
  return screenshotPath;
}
