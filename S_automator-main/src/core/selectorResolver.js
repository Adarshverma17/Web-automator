// Tries multiple selector strategies until one works
// Falls back through primary -> CSS -> XPath if elements aren't found

import { injectVariables } from './variableInjector.js';

export async function resolveSelector(page, selectors, context = {}, useFirst = false, timeout = null, frameSelector = null) {
  if (!selectors) {
    throw new Error('No selectors provided');
  }

  if (typeof selectors === 'string') {
    selectors = { primary: selectors };
  }

  if (frameSelector) {
    return await resolveSelectorInFrame(page, frameSelector, selectors, context, useFirst, timeout);
  }

  const result = await trySelectorResolution(page, selectors, context, useFirst);
  
  // If all selectors found 0 elements AND timeout is provided, retry after waiting
  if (result.foundZeroElements && timeout && timeout > 0) {
    console.log(`[SELECTOR] All selectors found 0 elements - waiting ${timeout}ms before retry...`);
    await page.waitForTimeout(timeout);
    
    console.log(`[SELECTOR] Retrying selector resolution after timeout...`);
    const retryResult = await trySelectorResolution(page, selectors, context, useFirst);
    
    if (retryResult.foundZeroElements) {
      throw new Error(`Could not find element with any selector (retried after ${timeout}ms): ${JSON.stringify(selectors)}`);
    }
    
    return retryResult.locator;
  }
  
  // If no timeout provided or elements were found, return result
  if (result.foundZeroElements) {
    throw new Error(`Could not find element with any selector: ${JSON.stringify(selectors)}`);
  }
  
  return result.locator;
}

async function resolveSelectorInFrame(page, frameSelector, selectors, context = {}, useFirst = false, timeout = null) {
  console.log(`[FRAME] Switching to iframe: ${frameSelector}`);
  
  const frameLocator = page.frameLocator(frameSelector);
  const result = await trySelectorResolutionInFrame(frameLocator, selectors, context, useFirst);
  
  if (result.foundZeroElements && timeout && timeout > 0) {
    console.log(`[SELECTOR] All selectors found 0 elements in iframe - waiting ${timeout}ms before retry...`);
    await page.waitForTimeout(timeout);
    
    console.log(`[SELECTOR] Retrying selector resolution in iframe after timeout...`);
    const retryResult = await trySelectorResolutionInFrame(frameLocator, selectors, context, useFirst);
    
    if (retryResult.foundZeroElements) {
      throw new Error(`Could not find element in iframe with any selector (retried after ${timeout}ms): ${JSON.stringify(selectors)}`);
    }
    
    return retryResult.locator;
  }
  
  if (result.foundZeroElements) {
    throw new Error(`Could not find element in iframe with any selector: ${JSON.stringify(selectors)}`);
  }
  
  return result.locator;
}

async function trySelectorResolution(page, selectors, context = {}, useFirst = false) {
  const selectorTypes = ['primary', 'fallback_1', 'fallback_2', 'fallback_3', 'fallback_xpath'];
  const results = [];
  let allFoundZero = true;
  
  for (const type of selectorTypes) {
    if (!selectors[type]) continue;

    const selector = injectVariables(selectors[type], context);
    
    try {
      console.log(`[SELECTOR] Trying ${type}: ${selector}`);
      
      const locator = page.locator(selector);
      const count = await locator.count();
      
      console.log(`[SELECTOR] ${type} found ${count} element(s)`);
      
      if (count === 0) {
        continue;
      }
      
      allFoundZero = false;
      
      // Filter to visible elements only
      const visibleIndices = [];
      for (let i = 0; i < count; i++) {
        const isVisible = await locator.nth(i).isVisible();
        if (isVisible) {
          visibleIndices.push(i);
        }
      }
      
      const visibleCount = visibleIndices.length;
      console.log(`[SELECTOR] ${type} has ${visibleCount} visible element(s) out of ${count}`);
      
      if (visibleCount === 0) {
        // All elements hidden, skip this selector
        console.log(`[SELECTOR] ${type} skipped - all elements are hidden`);
        continue;
      }
      
      if (visibleCount === 1) {
        // Perfect match - single visible element
        console.log(`[SELECTOR] ✓ Using ${type} - single visible element match`);
        return { locator: locator.nth(visibleIndices[0]), foundZeroElements: false };
      }
      
      // Multiple visible elements - add to results for comparison
      results.push({
        type,
        selector,
        locator: locator.nth(visibleIndices[0]), // Use first visible
        count: visibleCount
      });
      
    } catch (error) {
      console.log(`[SELECTOR] ${type} failed: ${error.message}`);
    }
  }
  
  // If we found at least one visible element, use the most specific selector (minimum visible matches)
  if (results.length > 0) {
    results.sort((a, b) => a.count - b.count);
    const best = results[0];
    console.log(`[SELECTOR] ✓ Using ${best.type} - most specific with ${best.count} visible match(es)`);
    return { locator: best.locator, foundZeroElements: false };
  }
  
  // All selectors found 0 visible elements
  return { locator: null, foundZeroElements: true };
}

async function trySelectorResolutionInFrame(frameLocator, selectors, context = {}, useFirst = false) {
  const selectorTypes = ['primary', 'fallback_1', 'fallback_2', 'fallback_3', 'fallback_xpath'];
  const results = [];
  let allFoundZero = true;
  
  for (const type of selectorTypes) {
    if (!selectors[type]) continue;

    const selector = injectVariables(selectors[type], context);
    
    try {
      console.log(`[SELECTOR] Trying ${type}: ${selector}`);
      
      const locator = frameLocator.locator(selector);
      const count = await locator.count();
      
      console.log(`[SELECTOR] ${type} found ${count} element(s)`);
      
      if (count === 0) {
        continue;
      }
      
      allFoundZero = false;
      
      // Filter to visible elements only
      const visibleIndices = [];
      for (let i = 0; i < count; i++) {
        const isVisible = await locator.nth(i).isVisible();
        if (isVisible) {
          visibleIndices.push(i);
        }
      }
      
      const visibleCount = visibleIndices.length;
      console.log(`[SELECTOR] ${type} has ${visibleCount} visible element(s) out of ${count}`);
      
      if (visibleCount === 0) {
        // All elements hidden, skip this selector
        console.log(`[SELECTOR] ${type} skipped - all elements are hidden`);
        continue;
      }
      
      if (visibleCount === 1) {
        // Perfect match - single visible element
        console.log(`[SELECTOR] ✓ Using ${type} - single visible element match`);
        return { locator: locator.nth(visibleIndices[0]), foundZeroElements: false };
      }
      
      // Multiple visible elements - add to results for comparison
      results.push({
        type,
        selector,
        locator: locator.nth(visibleIndices[0]), // Use first visible
        count: visibleCount
      });
      
    } catch (error) {
      console.log(`[SELECTOR] ${type} failed: ${error.message}`);
    }
  }
  
  if (results.length > 0) {
    results.sort((a, b) => a.count - b.count);
    const best = results[0];
    console.log(`[SELECTOR] ✓ Using ${best.type} - most specific with ${best.count} visible match(es)`);
    return { locator: best.locator, foundZeroElements: false };
  }
  
  return { locator: null, foundZeroElements: true };
}

export async function checkElementExists(page, selectors, context = {}, frameSelector = null) {
  try {
    const locator = await resolveSelector(page, selectors, context, true, null, frameSelector);
    const count = await locator.count();
    return count > 0;
  } catch (error) {
    return false;
  }
}
