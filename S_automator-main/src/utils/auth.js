import { injectVariablesInObject } from '../core/variableInjector.js';

export async function handleLogin(page, authConfig, credentials) {
  await page.waitForTimeout(5000);
  
  // If no auth config provided or no steps, skip login
  if (!authConfig) {
    console.log('[AUTH] No authentication configuration provided, skipping login...');
    return;
  }
  
  if (!authConfig.required) {
    console.log('[AUTH] Authentication not required, skipping login...');
    return;
  }
  
  if (!authConfig.steps || authConfig.steps.length === 0) {
    console.log('[AUTH] No authentication steps defined, skipping login...');
    return;
  }
  
  console.log('[AUTH] Starting authentication process...\n');
  
  // Prepare context for variable injection
  const authContext = {
    EMAIL: credentials.email || '',
    USERNAME: credentials.username || '',
    PASSWORD: credentials.password || ''
  };
  
  // Execute each authentication step
  for (let i = 0; i < authConfig.steps.length; i++) {
    const step = authConfig.steps[i];
    const processedStep = injectVariablesInObject(step, authContext);
    
    try {
      await executeAuthStep(page, processedStep, i + 1);
    } catch (error) {
      if (processedStep.optional) {
        console.log(`[AUTH STEP ${processedStep.id || i + 1}] Optional step failed, continuing...`);
      } else {
        console.error(`[AUTH STEP ${processedStep.id || i + 1}] Failed: ${error.message}`);
        throw error;
      }
    }
  }
  
  // Wait for login to complete
  console.log('\n[AUTH] Waiting for authentication to complete...');
  await page.waitForLoadState('networkidle', { timeout: 120000 });
  await page.waitForTimeout(3000);
  
  console.log('[AUTH] Authentication successful!\n');
}

async function executeAuthStep(page, step, stepNumber) {
  const stepId = step.id || `auth-${stepNumber}`;
  const stepName = step.name || step.action;
  
  console.log(`[AUTH STEP ${stepId}] ${stepName || 'Executing step'}...`);
  
  switch (step.action) {
    case 'fill':
      await handleAuthFill(page, step);
      break;
      
    case 'click':
      await handleAuthClick(page, step);
      break;
      
    case 'wait':
    case 'wait_for_selector':
      await handleAuthWait(page, step);
      break;
      
    case 'press':
      await handleAuthPress(page, step);
      break;
      
    case 'navigate':
      await handleAuthNavigate(page, step);
      break;
      
    default:
      console.log(`[AUTH STEP ${stepId}] Unknown action: ${step.action}, skipping...`);
  }
}

async function handleAuthFill(page, step) {
  const selector = step.selector || step.selectors?.primary;
  
  if (!selector) {
    throw new Error('No selector provided for fill action');
  }
  
  if (!step.value) {
    throw new Error('No value provided for fill action');
  }
  
  console.log(`[AUTH] Filling field with selector: ${selector}`);
  await page.fill(selector, step.value, { timeout: step.timeout || 30000 });
  
  if (step.press_enter) {
    console.log(`[AUTH] Pressing Enter...`);
    await page.locator(selector).press('Enter');
  }
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
}

async function handleAuthClick(page, step) {
  const selector = step.selector || step.selectors?.primary;
  
  if (!selector) {
    throw new Error('No selector provided for click action');
  }
  
  console.log(`[AUTH] Clicking element: ${selector}`);
  const locator = page.locator(selector).first();
  await locator.click({ timeout: step.timeout || 10000 });
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
  
  if (step.wait_for === 'networkidle') {
    await page.waitForLoadState('networkidle', { timeout: step.timeout || 30000 });
  }
}

async function handleAuthWait(page, step) {
  if (step.selector) {
    console.log(`[AUTH] Waiting for selector: ${step.selector}`);
    await page.waitForSelector(step.selector, { 
      timeout: step.timeout || 10000, 
      state: step.state || 'visible' 
    });
  } else if (step.duration) {
    console.log(`[AUTH] Waiting for ${step.duration}ms...`);
    await page.waitForTimeout(step.duration);
  } else if (step.wait_for === 'networkidle') {
    console.log(`[AUTH] Waiting for network idle...`);
    await page.waitForLoadState('networkidle', { timeout: step.timeout || 30000 });
  }
}

async function handleAuthPress(page, step) {
  const selector = step.selector || step.selectors?.primary;
  
  if (!selector) {
    throw new Error('No selector provided for press action');
  }
  
  if (!step.key) {
    throw new Error('No key provided for press action');
  }
  
  console.log(`[AUTH] Pressing key '${step.key}' on element: ${selector}`);
  await page.locator(selector).press(step.key);
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
}

async function handleAuthNavigate(page, step) {
  if (!step.url) {
    throw new Error('No URL provided for navigate action');
  }
  
  console.log(`[AUTH] Navigating to: ${step.url}`);
  await page.goto(step.url, {
    waitUntil: step.wait_for || 'load',
    timeout: step.timeout || 30000
  });
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
}
