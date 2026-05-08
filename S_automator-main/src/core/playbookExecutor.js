// Main executor that runs playbooks defined in YAML
// Loads config, handles auth, executes steps, captures evidence

import fs from 'fs';
import yaml from 'js-yaml';
import { launchBrowser } from '../utils/browser.js';
import { handleLogin } from '../utils/auth.js';
import { takeScreenshot } from '../utils/screenshot.js';
import { resolveSelector, checkElementExists } from './selectorResolver.js';
import { injectVariables, injectVariablesInObject } from './variableInjector.js';

export function loadPlaybook(yamlPath) {
  try {
    const fileContent = fs.readFileSync(yamlPath, 'utf8');
    // console.log("[LOGGER] ",fileContent); // entire file content
    
    const playbook = yaml.load(fileContent);
    // console.log("[LOGGER] ",playbook); // parsed YAML as JS object
    console.log(`[PLAYBOOK] Loaded: ${playbook.playbook.name} (${playbook.playbook.id})`);
    return playbook; // returning the parsed playbook as JS object
  } catch (error) {
    throw new Error(`Failed to load playbook from ${yamlPath}: ${error.message}`);
  }
}

export async function executePlaybook(playbook, inputs, credentials) {
  const { browser, page } = await launchBrowser();
  
  const context = { ...inputs }; // here we store variables for injection, we do the spreading to avoid mutating original inputs
  
  
  try {
    console.log(`\n[EXECUTION] Starting playbook: ${playbook.playbook.name}\n`);
    
    // Handle initial navigation and auth
    if (playbook.steps[0]?.action === 'navigate') {
      const target = injectVariables(playbook.steps[0].target, context);
      const url = target.startsWith('http') ? target : `${playbook.base_url}${target}`;
      
      console.log(`[STEP ${playbook.steps[0].id}] ${playbook.steps[0].name}`);
      await page.goto(url, {
        waitUntil: playbook.steps[0].wait_for || 'load',
        timeout: playbook.steps[0].timeout || 30000
      });
      
      if (playbook.authentication?.required) {
        await handleLogin(page, playbook.authentication, credentials);
      }
      
      if (playbook.steps[0].wait_after) {
        await page.waitForTimeout(playbook.steps[0].wait_after);
      }
      let consecutiveFailures = 0;
      let lastFailedStep = null;
      
      for (let i = 1; i < playbook.steps.length; i++) {
        try {
          await executeStep(page, playbook.steps[i], context);
          consecutiveFailures = 0;
        } catch (error) {
          consecutiveFailures++;
          lastFailedStep = playbook.steps[i];
          
          console.error(`\n[SKIP] Step ${playbook.steps[i].id} failed: ${error.message}`);
          console.log(`[SKIP] Attempting next step...\n`);
          
          if (consecutiveFailures >= 4) {
            console.error(`\n[ERROR] 4 consecutive steps failed. Last failed step: ${lastFailedStep.id}`);
            throw new Error(`Execution stopped after 4 consecutive failures. Failed at step: ${lastFailedStep.id} - ${error.message}`);
          }
        }
      }
    } else {
      let consecutiveFailures = 0;
      let lastFailedStep = null;
      
      for (const step of playbook.steps) {
        try {
          await executeStep(page, step, context);
          consecutiveFailures = 0;
        } catch (error) {
          consecutiveFailures++;
          lastFailedStep = step;
          
          console.error(`\n[SKIP] Step ${step.id} failed: ${error.message}`);
          console.log(`[SKIP] Attempting next step...\n`);
          
          if (consecutiveFailures >= 4) {
            console.error(`\n[ERROR] 4 consecutive steps failed. Last failed step: ${lastFailedStep.id}`);
            throw new Error(`Execution stopped after 4 consecutive failures. Failed at step: ${lastFailedStep.id} - ${error.message}`);
          }
        }
      }
    }
    
    console.log(`\n[SUCCESS] Playbook completed successfully\n`);
    
  } catch (error) {
    console.error(`\n[ERROR] Playbook execution failed: ${error.message}\n`);
    if (playbook.error_handling?.on_error) {
      for (const errorAction of playbook.error_handling.on_error) {
        if (errorAction.action === 'screenshot') {
          await takeScreenshot(page, errorAction.filename);
        }
      }
    }
    
    throw error;
  } finally {
    if (playbook.evidence?.types?.includes('screenshot')) {
      const filename = `evidence-${playbook.playbook.id}`;
      await takeScreenshot(page, filename);
    }
    
    await page.waitForTimeout(3000);
    await browser.close();
  }
}

async function executeStep(page, step, context) {
  console.log(`\n[STEP ${step.id}] ${step.name}`);
  
  const processedStep = injectVariablesInObject(step, context);
  
  switch (step.action) {
    case 'navigate':
      await handleNavigate(page, processedStep);
      break;
      
    case 'click':
      await handleClick(page, processedStep, context);
      break;
      
    case 'fill':
      await handleFill(page, processedStep, context);
      break;
      
    case 'screenshot':
      await handleScreenshot(page, processedStep);
      break;
      
    case 'check_exists':
      await handleCheckExists(page, processedStep, context);
      break;
      
    case 'wait':
      await handleWait(page, processedStep);
      break;
      
    case 'wait_for_selector':
      await handleWaitForSelector(page, processedStep, context);
      break;
      
    case 'hover':
      await handleHover(page, processedStep, context);
      break;
      
    case 'scroll':
      await handleScroll(page, processedStep, context);
      break;
      
    case 'extract':
      await handleExtract(page, processedStep, context);
      break;
      
    case 'upload_file':
      await handleUploadFile(page, processedStep, context);
      break;
      
    default:
      console.log(`[WARNING] Unknown action: ${step.action}`);
  }
}

async function handleNavigate(page, step) {
  const url = step.target.startsWith('http') ? step.target : `${step.base_url || ''}${step.target}`;
  console.log(`[NAVIGATE] ${url}`);
  
  const options = {
    waitUntil: step.wait_for || 'load',
    timeout: step.timeout || 30000
  };
  
  // Retry once if timeout error
  try {
    await page.goto(url, options);
  } catch (error) {
    if (error.message.includes('Timeout') && error.message.includes('exceeded')) {
      console.log(`[NAVIGATE] Timeout on first attempt, retrying...`);
      await page.goto(url, options); // Retry once, if fails will throw
    } else {
      throw error; // Non-timeout error, throw immediately
    }
  }
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
}

async function handleClick(page, step, context) {
  console.log(`[ACTION] Clicking element...`);
  
  const locator = await resolveSelector(page, step.selectors, context, step.use_first, step.timeout || 30000, step.frame?.selector);
  
  await locator.click({ timeout: step.timeout || 30000 });
  
  if (step.wait_for === 'networkidle') {
    await page.waitForLoadState('networkidle', { timeout: step.timeout || 30000 });
  }
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
  
  console.log(`[ACTION] Click successful`);
}

async function handleFill(page, step, context) {
  console.log(`[ACTION] Filling input with: ${step.value}`);
  
  const locator = await resolveSelector(page, step.selectors, context, step.use_first, step.timeout || 30000, step.frame?.selector);
  
  await locator.fill(step.value);
  
  if (step.press_enter) {
    await locator.press('Enter');
  }
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
  
  console.log(`[ACTION] Input filled successfully`);
}

async function handleScreenshot(page, step) {
  console.log(`[EVIDENCE] Capturing screenshot: ${step.filename}`);
  await takeScreenshot(page, step.filename);
  console.log(`[EVIDENCE] Screenshot saved`);
}

async function handleCheckExists(page, step, context) {
  console.log(`[CHECK] Verifying element existence...`);
  
  const exists = await checkElementExists(page, step.selectors, context, step.frame?.selector);
  
  if (exists && step.on_found) {
    console.log(`[CHECK] Element found - executing on_found actions`);
    
    for (const action of step.on_found) {
      if (action.action === 'screenshot') {
        await takeScreenshot(page, action.filename);
      } else if (action.action === 'stop') {
        throw new Error(action.message || 'Execution stopped by check_exists');
      }
    }
  } else if (!exists) {
    console.log(`[CHECK] Element not found - continuing`);
  }
}

async function handleWait(page, step) {
  if (step.duration) {
    console.log(`[WAIT] Pausing for ${step.duration}ms...`);
    await page.waitForTimeout(step.duration);
  } else if (step.wait_for === 'networkidle') {
    console.log(`[WAIT] Waiting for network idle...`);
    await page.waitForLoadState('networkidle', { timeout: step.timeout || 30000 });
  }
  
  console.log(`[WAIT] Wait completed`);
}

async function handleWaitForSelector(page, step, context) {
  console.log(`[WAIT] Waiting for element to appear...`);
  
  let locator;
  
  if (step.selector) {
    const selectorStr = injectVariables(step.selector, context);
    console.log(`[SELECTOR] ${selectorStr}`);
    
    if (step.frame?.selector) {
      const frameLocator = page.frameLocator(step.frame.selector);
      locator = frameLocator.locator(selectorStr);
    } else {
      locator = page.locator(selectorStr);
    }
    
    if (step.use_first) {
      locator = locator.first();
    }
  } else if (step.selectors) {
    locator = await resolveSelector(page, step.selectors, context, step.use_first, step.timeout || 30000, step.frame?.selector);
  } else {
    throw new Error('wait_for_selector requires either "selector" or "selectors" field');
  }
  
  // Wait for the element to be visible
  await locator.waitFor({ 
    state: 'visible', 
    timeout: step.timeout || 30000 
  });
  
  console.log(`[WAIT] Element appeared and is visible`);
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
}

async function handleHover(page, step, context) {
  console.log(`[ACTION] Hovering over element...`);
  
  const locator = await resolveSelector(page, step.selectors, context, step.use_first, step.timeout || 30000, step.frame?.selector);
  
  await locator.hover({ timeout: step.timeout || 30000 });
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
  
  console.log(`[ACTION] Hover successful`);
}

async function handleScroll(page, step, context) {
  console.log(`[ACTION] Scrolling to element...`);
  
  const locator = await resolveSelector(page, step.selectors, context, step.use_first, step.timeout || 30000, step.frame?.selector);
  
  await locator.scrollIntoViewIfNeeded({ timeout: step.timeout || 30000 });
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
  
  console.log(`[ACTION] Scroll successful`);
}

async function handleExtract(page, step, context) {
  console.log(`[ACTION] Extracting data from element...`);
  
  const locator = await resolveSelector(page, step.selectors, context, step.use_first, step.timeout || 30000, step.frame?.selector);
  
  let extractedValue;
  
  switch (step.extract_type) {
    case 'text':
      extractedValue = await locator.textContent({ timeout: step.timeout || 30000 });
      break;
    case 'value':
      extractedValue = await locator.inputValue({ timeout: step.timeout || 30000 });
      break;
    case 'attribute':
      extractedValue = await locator.getAttribute(step.attribute_name, { timeout: step.timeout || 30000 });
      break;
    default:
      extractedValue = await locator.textContent({ timeout: step.timeout || 30000 });
  }
  
  if (step.store_as) {
    context[step.store_as] = extractedValue;
    console.log(`[ACTION] Extracted and stored as {{${step.store_as}}}: ${extractedValue}`);
  } else {
    console.log(`[ACTION] Extracted value: ${extractedValue}`);
  }
}

async function handleUploadFile(page, step, context) {
  console.log(`[ACTION] Uploading file: ${step.file_path}`);
  
  const locator = await resolveSelector(page, step.selectors, context, step.use_first, step.timeout || 30000, step.frame?.selector);
  
  await locator.setInputFiles(step.file_path, { timeout: step.timeout || 30000 });
  
  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }
  
  console.log(`[ACTION] File upload successful`);
}
