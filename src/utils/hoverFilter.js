/**
 * Advanced hover filtering to remove useless hover actions from captured steps
 * Applies 6 filtering patterns to clean up generated YAML playbooks
 */

/**
 * Pattern 1: Generic Selector Filter
 * Remove hover if ALL selectors (primary, fallback_1, fallback_2) contain ONLY "div", "span", or "path" tags
 */
function isGenericSelector(action) {
  if (!action.selectors) return false;
  
  const { primary, fallback_1, fallback_2 } = action.selectors;
  
  // Check if selector is just "div", "span", or "path" (no classes, IDs, attributes)
  const isGeneric = (selector) => {
    if (!selector) return true;
    let normalized = selector.trim().toLowerCase();
    
    // Strip "tagName: " prefix if present (handles composite format like "tagName: span")
    if (normalized.startsWith('tagname:')) {
      normalized = normalized.replace(/^tagname:\s*/i, '').split(',')[0].trim();
    }
    
    return normalized === 'div' || normalized === 'span' || normalized === 'path';
  };
  
  // ALL selectors must be generic to filter out
  return isGeneric(primary) && isGeneric(fallback_1) && isGeneric(fallback_2);
}

/**
 * Pattern 2: Hover Before Click (Same Element)
 * Remove hover if next action is click with same primary selector
 * Already partially implemented in captureEngine, but we'll do a more robust version
 */
function isHoverBeforeClick(action, nextAction) {
  if (!nextAction || nextAction.action !== 'click') return false;
  
  // Compare primary selectors
  if (action.selectors?.primary && nextAction.selectors?.primary) {
    return action.selectors.primary === nextAction.selectors.primary;
  }
  
  return false;
}

/**
 * Pattern 3: Loading State Filter
 * Remove if element text contains loading indicators OR primary selector is a loading element
 */
function isLoadingStateHover(action) {
  // Check primary selector for known loading elements
  const loadingSelectors = ['#loader-wrap', '#spinner', '#loading', '[data-loading]'];
  const primary = action.selectors?.primary?.toLowerCase() || '';
  
  if (loadingSelectors.some(loader => primary.includes(loader.toLowerCase()))) {
    return true;
  }
  
  // Check text content for loading phrases
  const loadingPhrases = ['verifying', 'loading', 'signing in', 'please wait', 'processing'];
  const textContent = action.element?.textContent?.toLowerCase() || '';
  
  return loadingPhrases.some(phrase => textContent.includes(phrase));
}

/**
 * Pattern 5: Consecutive Duplicate Hovers
 * For consecutive hovers, keep only the LAST occurrence of each unique primary selector
 * Example: hover(A) → hover(B) → hover(B) → hover(C) becomes hover(A) → hover(B) → hover(C)
 */
function filterConsecutiveDuplicateHovers(steps) {
  const filtered = [];
  let i = 0;
  
  while (i < steps.length) {
    const current = steps[i];
    
    if (current.action !== 'hover') {
      filtered.push(current);
      i++;
      continue;
    }
    
    // Found a hover - collect consecutive hover sequence
    const hoverSequence = [current];
    let j = i + 1;
    
    while (j < steps.length && steps[j].action === 'hover') {
      hoverSequence.push(steps[j]);
      j++;
    }
    
    // Now filter the sequence: keep only LAST occurrence of each unique primary selector
    const selectorLastIndex = new Map();
    
    hoverSequence.forEach((hover, index) => {
      const primary = hover.selectors?.primary || `__no_selector_${index}`;
      selectorLastIndex.set(primary, index);
    });
    
    // Only add hovers that are the last occurrence of their selector
    hoverSequence.forEach((hover, index) => {
      const primary = hover.selectors?.primary || `__no_selector_${index}`;
      if (selectorLastIndex.get(primary) === index) {
        filtered.push(hover);
      }
    });
    
    i = j;
  }
  
  return filtered;
}

/**
 * Pattern 6: Non-Interactive Text Elements
 * Remove hover on div/span that contain only text without interactive attributes
 * Interactive attributes: href, role=button, onclick, id, data-testid, aria-label (for actions)
 */
function isNonInteractiveTextElement(action) {
  const element = action.element;
  if (!element) return false;
  
  // Only filter div/span elements
  const tagName = element.tagName?.toLowerCase();
  if (tagName !== 'div' && tagName !== 'span') return false;
  
  // Must have text content
  if (!element.textContent || element.textContent.trim().length === 0) return false;
  
  // Check for interactive attributes
  const hasInteractiveAttributes = 
    element.href ||
    element.role === 'button' ||
    element.role === 'link' ||
    element.role === 'tab' ||
    element.id ||
    (element['aria-label'] && element['aria-label'].toLowerCase().includes('button')) ||
    (element['aria-label'] && element['aria-label'].toLowerCase().includes('click')) ||
    Object.keys(element.dataAttributes || {}).length > 0;
  
  // If no interactive attributes, it's just a text container
  return !hasInteractiveAttributes;
}

/**
 * Main filter function: Applies all hover filtering patterns
 * Returns filtered array with useless hovers removed
 */
export function filterUselessHovers(steps) {
  console.log(`[HOVER FILTER] Starting advanced hover filtering on ${steps.length} steps`);
  
  let filtered = [...steps];
  let removedCount = 0;
  
  // Pattern 5: First apply consecutive duplicate hover filtering (operates on sequences)
  const beforePattern5 = filtered.length;
  filtered = filterConsecutiveDuplicateHovers(filtered);
  const pattern5Removed = beforePattern5 - filtered.length;
  if (pattern5Removed > 0) {
    console.log(`[HOVER FILTER] Pattern 5 (Consecutive Duplicates): Removed ${pattern5Removed} hovers`);
    removedCount += pattern5Removed;
  }
  
  // Patterns 1, 2, 3, 6: Apply individual hover filters
  const finalFiltered = [];
  
  for (let i = 0; i < filtered.length; i++) {
    const current = filtered[i];
    
    if (current.action !== 'hover') {
      finalFiltered.push(current);
      continue;
    }
    
    let shouldRemove = false;
    let removeReason = '';
    
    // Pattern 1: Generic Selector Filter
    if (isGenericSelector(current)) {
      shouldRemove = true;
      removeReason = 'Pattern 1 (Generic div/span selector)';
    }
    
    // Pattern 2: Hover Before Click (Same Element)
    if (!shouldRemove) {
      const nextAction = filtered[i + 1];
      if (isHoverBeforeClick(current, nextAction)) {
        shouldRemove = true;
        removeReason = 'Pattern 2 (Hover before click on same element)';
      }
    }
    
    // Pattern 3: Loading State Filter
    if (!shouldRemove && isLoadingStateHover(current)) {
      shouldRemove = true;
      removeReason = 'Pattern 3 (Loading state hover)';
    }
    
    // Pattern 6: Non-Interactive Text Element
    if (!shouldRemove && isNonInteractiveTextElement(current)) {
      shouldRemove = true;
      removeReason = 'Pattern 6 (Non-interactive text element)';
    }
    
    if (shouldRemove) {
      console.log(`[HOVER FILTER] ${removeReason}: ${current.summary || 'Unknown'}`);
      removedCount++;
    } else {
      finalFiltered.push(current);
    }
  }
  
  console.log(`[HOVER FILTER] Complete: Removed ${removedCount} useless hovers (${steps.length} → ${finalFiltered.length})`);
  
  return finalFiltered;
}

/**
 * Filter useless clicks on generic elements (div, span, path, etc.)
 * Removes clicks where ALL selectors are generic with no unique identifiers
 */
export function filterUselessClicks(steps) {
  console.log(`[CLICK FILTER] Starting click filtering on ${steps.length} steps`);
  
  const filtered = [];
  let removedCount = 0;
  
  for (const step of steps) {
    // Only filter click actions
    if (step.action !== 'click') {
      filtered.push(step);
      continue;
    }
    
    // Check if click has generic selectors (reuse isGenericSelector logic)
    if (isGenericSelector(step)) {
      console.log(`[CLICK FILTER] Removed generic click: ${step.summary || 'Unknown'}`);
      removedCount++;
      continue;
    }
    
    filtered.push(step);
  }
  
  console.log(`[CLICK FILTER] Complete: Removed ${removedCount} useless clicks (${steps.length} → ${filtered.length})`);
  
  return filtered;
}
