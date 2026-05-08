import { launchBrowser } from '../utils/browser.js';
import { extractSelectors } from './selectorExtractor.js';
import { analyzeTimings } from './timingAnalyzer.js';
import { filterUselessHovers } from '../utils/hoverFilter.js';

export async function startCapture(captureName, captureId) {
  const recordedActions = [];
  const startTime = new Date();
  let lastActionTime = startTime;
  let inactivityTimer = null;
  const INACTIVITY_TIMEOUT = 35000;

  const { browser, page } = await launchBrowser();
  const context = page.context();
  
  const resetInactivityTimer = () => {
    if (inactivityTimer) {
      clearTimeout(inactivityTimer);
    }
    
    inactivityTimer = setTimeout(async () => {
      console.log('\n[TIMEOUT] No activity detected for 35 seconds - closing browser automatically...');
      try {
        await browser.close();
      } catch (error) {
        console.log('[TIMEOUT] Browser already closed');
      }
    }, INACTIVITY_TIMEOUT);
  };
  
  console.log('[CAPTURE] Browser launched - Ready to record!\n');
  console.log('[CAPTURE] Auto-close: Browser will close after 35 seconds of inactivity\n');
  
  resetInactivityTimer();
  
  await page.exposeFunction('recordAction', (actionData) => {
    const now = new Date();
    const timeSincePrevious = now - lastActionTime;
    
    const action = {
      id: recordedActions.length + 1,
      timestamp: now.toISOString(),
      timeSincePrevious,
      ...actionData
    };
    
    recordedActions.push(action);
    lastActionTime = now;
    resetInactivityTimer();
    
    console.log(`[${action.id}] ${action.action.toUpperCase()}: ${actionData.summary || actionData.url || actionData.selector || ''}`);
  });
  await context.addInitScript(() => {
    if (window.__RECORDER_INITIALIZED__) return;
    window.__RECORDER_INITIALIZED__ = true;
    
    console.log('[RECORDER] Monitoring script injected into page');
    
    // Helper function to filter dynamic CSS classes
    function filterDynamicClasses(className) {
      if (!className || typeof className !== 'string') return null;
      const classes = className.trim().split(/\s+/);
      const filteredClasses = classes.filter(cls => {
        // Filter out dynamic hash-based classes
        return !cls.match(/^css-[a-z0-9]+$/i) && // css-k0zm2y, css-rmc03b
               !cls.match(/^mw[a-z0-9]+$/i) &&     // mw1f*, mw2g*
               !cls.match(/^m[a-z0-9]{5,}$/i);     // m[hash]
      });
      return filteredClasses.length > 0 ? filteredClasses.join(' ') : null;
    }
    
    // Helper function to filter data-uxi-* attributes
    function filterDataAttributes(element) {
      return Object.fromEntries(
        Array.from(element.attributes)
          .filter(attr => attr.name.startsWith('data-') && !attr.name.startsWith('data-uxi-'))
          .map(attr => [attr.name, attr.value])
      );
    }
    
    function detectFrameContext(element) {
      try {
        if (window.self === window.top) {
          return { isInFrame: false };
        }
        
        const frameElement = window.frameElement;
        if (!frameElement) {
          return { isInFrame: false };
        }
        
        const frameSrc = frameElement.getAttribute('src') || '';
        const frameId = frameElement.getAttribute('id') || null;
        const frameName = frameElement.getAttribute('name') || null;
        
        let frameSelector = null;
        if (frameId) {
          frameSelector = `iframe#${frameId}`;
        } else if (frameName) {
          frameSelector = `iframe[name="${frameName}"]`;
        } else if (frameSrc) {
          const srcPattern = frameSrc.split('?')[0].split('/').slice(0, 5).join('/');
          frameSelector = `iframe[src*="${srcPattern}"]`;
        } else {
          frameSelector = 'iframe';
        }
        
        return {
          isInFrame: true,
          frameSelector: frameSelector,
          frameSrc: frameSrc,
          frameId: frameId,
          frameName: frameName
        };
      } catch (error) {
        return { isInFrame: false };
      }
    }
    
    function extractElementInfo(element) {
      const attributesToExtract = [
        'id',
        'name',
        'type',
        'placeholder',
        'href',
        'title',
        'value',
        'aria-label',
        'aria-labelledby',
        'aria-describedby',
        'aria-controls',
        'aria-owns',
        'role'
      ];
      
      const elementInfo = {
        tagName: element.tagName.toLowerCase(),
        className: filterDynamicClasses(element.className),
        textContent: element.textContent?.trim().substring(0, 50) || null,
        outerHTML: element.outerHTML?.substring(0, 500) || null,
        dataAttributes: filterDataAttributes(element)
      };
      
      for (const attr of attributesToExtract) {
        if (attr === 'href' && element.tagName.toLowerCase() === 'a') {
          elementInfo.href = element.href || null;
        } else if (attr.startsWith('aria-') || attr === 'role') {
          elementInfo[attr] = element.getAttribute(attr) || null;
        } else {
          elementInfo[attr] = element[attr] || null;
        }
      }
      
      return elementInfo;
    }
    
    // Helper function to resolve clicks on non-interactive children to their interactive parents
    function resolveClickTarget(element) {
      // Use browser's native closest() to find interactive parent
      // Match actual interactive tags OR elements with interactive roles
      const interactiveParent = element.closest('button, a, input, select, textarea, label, [role="button"], [role="link"], [role="tab"], [role="menuitem"]');
      
      if (interactiveParent && interactiveParent !== element) {
        console.log(`[CAPTURE] Click on ${element.tagName} resolved to parent ${interactiveParent.tagName}`);
        return interactiveParent;
      }
      
      return element;
    }
    
    const inputTimers = new Map();
    document.addEventListener('click', (event) => {
      const clickTarget = resolveClickTarget(event.target);
      const elementInfo = extractElementInfo(clickTarget);
      const frameContext = detectFrameContext(clickTarget);
      
      window.recordAction({
        action: 'click',
        element: elementInfo,
        frameContext: frameContext,
        summary: `${clickTarget.tagName}${clickTarget.id ? '#' + clickTarget.id : ''}${clickTarget.textContent ? ' "' + clickTarget.textContent.trim().substring(0, 30) + '"' : ''}`
      });
    }, true);
    document.addEventListener('input', (event) => {
      const element = event.target;
      
      if (!['INPUT', 'TEXTAREA'].includes(element.tagName)) return;
      
      const elementKey = element.id || element.name || element.placeholder || Math.random().toString();
      
      if (inputTimers.has(elementKey)) {
        clearTimeout(inputTimers.get(elementKey));
      }
      
      inputTimers.set(elementKey, setTimeout(() => {
        const elementInfo = extractElementInfo(element);
        const frameContext = detectFrameContext(element);
        
        window.recordAction({
          action: 'fill',
          element: elementInfo,
          frameContext: frameContext,
          value: element.value,
          summary: `${element.tagName}${element.id ? '#' + element.id : ''}${element.name ? '[name="' + element.name + '"]' : ''}`
        });
        
        inputTimers.delete(elementKey);
      }, 800));
    }, true);
    
    // Helper function to find the closest interactive parent element
    function findInteractiveParent(element) {
      let current = element;
      let depth = 0;
      const maxDepth = 5; // Don't traverse too far up the DOM
      
      // Track original element's size for boundary checking
      const originalRect = element.getBoundingClientRect();
      
      // Generic child elements that should always traverse up
      const genericChildren = ['SPAN', 'SVG', 'I'];
      
      // Stop boundaries - don't traverse past these
      const stopBoundaries = ['BODY', 'HTML', 'MAIN', 'SECTION', 'ARTICLE', 'FORM'];
      
      while (current && depth < maxDepth) {
        // Safety: Stop at structural boundaries
        if (stopBoundaries.includes(current.tagName)) {
          break;
        }
        
        // Safety: Stop if parent is too large (likely a container, not the interactive element)
        const currentRect = current.getBoundingClientRect();
        const widthRatio = currentRect.width / originalRect.width;
        const heightRatio = currentRect.height / originalRect.height;
        if (widthRatio > 10 || heightRatio > 10) {
          // Parent is 10x larger - probably went too far
          break;
        }
        
        // Priority 1: Semantic interactive elements with unique identifiers
        if ((current.tagName === 'BUTTON' || current.tagName === 'A') &&
            (current.id || 
             current.hasAttribute('data-automation-id') || 
             current.hasAttribute('data-testid') ||
             current.hasAttribute('data-test-id'))) {
          return current; // Perfect match!
        }
        
        // Priority 2: Semantic interactive elements (even without unique id)
        if (current.tagName === 'BUTTON' || 
            current.tagName === 'A' || 
            current.getAttribute('role') === 'button' ||
            current.getAttribute('role') === 'menuitem') {
          return current;
        }
        
        // Priority 3: Elements with unique identifiers (but not too generic)
        if ((current.id || 
             current.hasAttribute('data-automation-id') ||
             current.hasAttribute('data-testid')) &&
            !['DIV', 'SECTION', 'MAIN'].includes(current.tagName)) {
          return current;
        }
        
        // If current is a generic child element, keep traversing
        if (genericChildren.includes(current.tagName)) {
          current = current.parentElement;
          depth++;
          continue;
        }
        
        // Found something with onclick or pointer cursor
        if (current.hasAttribute('onclick') || 
            window.getComputedStyle(current).cursor === 'pointer') {
          return current;
        }
        
        current = current.parentElement;
        depth++;
      }
      
      return element; // Fallback to original element if no interactive parent found
    }
    
    let lastHoverTarget = null;
    let hoverDebounceTimeout = null;
    
    document.addEventListener('mouseover', (event) => {
      const element = findInteractiveParent(event.target);
      
      if (element === lastHoverTarget) return;
      lastHoverTarget = element;
      
      // Expanded list of potentially interactive elements
      const significantTags = ['A', 'BUTTON', 'LI', 'DIV', 'SPAN', 'NAV', 'LABEL'];
      if (!significantTags.includes(element.tagName)) return;
      
      // Additional check if element is potentially interactive (broader detection)
      const isInteractive = 
        // JavaScript event handlers
        element.hasAttribute('onclick') ||
        element.hasAttribute('onmouseover') ||
        element.hasAttribute('onmouseenter') ||
        // Common interactive classes
        element.classList.contains('dropdown') ||
        element.classList.contains('menu') ||
        element.classList.contains('nav') ||
        element.classList.contains('hover') ||
        // ARIA roles
        element.getAttribute('role') === 'button' ||
        element.getAttribute('role') === 'menuitem' ||
        element.getAttribute('role') === 'menu' ||
        element.getAttribute('role') === 'navigation' ||
        // Has data attributes (often used for interactive elements)
        Array.from(element.attributes).some(attr => attr.name.startsWith('data-')) ||
        // Has children (potential dropdown/menu container)
        (element.children.length > 0 && element.tagName === 'DIV') ||
        // Computed style checks
        (() => {
          const style = window.getComputedStyle(element);
          return style.cursor === 'pointer' || 
                 style.cursor === 'help' ||
                 element.tagName === 'BUTTON' ||
                 element.tagName === 'A';
        })();
      
      if (!isInteractive) return;
      
      // Clear previous debounce timeout
      if (hoverDebounceTimeout) clearTimeout(hoverDebounceTimeout);
      
      hoverDebounceTimeout = setTimeout(() => {
        const elementInfo = extractElementInfo(element);
        const frameContext = detectFrameContext(element);
        
        window.recordAction({
          action: 'hover',
          element: elementInfo,
          frameContext: frameContext,
          summary: `${element.tagName}${element.id ? '#' + element.id : ''}${element.textContent ? ' "' + element.textContent.trim().substring(0, 30) + '"' : ''}`,
          revealsContent: false
        });
      }, 150);
    }, true);
  });
  
  page.on('framenavigated', async (frame) => {
    if (frame !== page.mainFrame()) return;
    
    const url = frame.url();
    if (!url.startsWith('http')) return;
    
    console.log(`[NAVIGATE] ${url}`);
    
    const now = new Date();
    const timeSincePrevious = now - lastActionTime;
    
    recordedActions.push({
      id: recordedActions.length + 1,
      timestamp: now.toISOString(),
      timeSincePrevious,
      action: 'navigate',
      url,
      summary: url
    });
    
    lastActionTime = now;
    resetInactivityTimer();
  });
  
  await page.goto('about:blank');
  
  console.log('═════════════════════════════════════════════');
  console.log('  Recording... (actions will appear below)');
  console.log('═════════════════════════════════════════════\n');
  
  await page.waitForEvent('close', { timeout: 0 });
  
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
  }
  
  const endTime = new Date();
  const duration = endTime - startTime;
  
  console.log('\n═════════════════════════════════════════════');
  console.log('  Recording stopped - Processing data...');
  console.log('═════════════════════════════════════════════\n');

  const processedSteps = recordedActions.map(action => {
    if (action.element) {
      const selectorData = extractSelectors(action.element);
      return {
        ...action,
        selectors: selectorData.selectors,
        elementHtml: action.element.outerHTML,
        bestSelector: selectorData.bestSelector,
        selectorReliability: selectorData.reliability
      };
    }
    return action;
  });
  
  // Apply post-processing filters
  const filteredSteps = applyPostProcessingFilters(processedSteps);
  
  const stepsWithTiming = analyzeTimings(filteredSteps);
  const metadata = {
    captureId,
    captureName,
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    duration,
    totalSteps: stepsWithTiming.length,
    baseUrl: extractBaseUrl(recordedActions),
    browser: 'firefox',
    viewport: { width: 1310, height: 700 }
  };
  
  return {
    steps: stepsWithTiming,
    metadata
  };
}

function applyPostProcessingFilters(steps) {
  console.log(`[FILTER] Starting post-processing filters on ${steps.length} actions`);
  
  // First, apply advanced hover filtering (Patterns 1-6)
  let filtered = filterUselessHovers(steps);
  
  // Then apply other filters (synthetic form submit, etc.)
  const finalFiltered = [];
  
  for (let i = 0; i < filtered.length; i++) {
    const current = filtered[i];
    let shouldInclude = true;
    
    // Filter: Remove duplicate clicks (synthetic form submit)
    if (current.action === 'click' && shouldInclude) {
      // Look ahead for another click within 50ms
      for (let j = i + 1; j < filtered.length; j++) {
        const next = filtered[j];
        const timeDiff = new Date(next.timestamp) - new Date(current.timestamp);
        
        if (timeDiff > 50) break; // Stop looking after 50ms
        
        if (next.action === 'click') {
          // Check if next click is a synthetic submit
          // (input[type=submit] with no className and no value)
          const isSyntheticSubmit = 
            next.element.tagName === 'input' &&
            next.element.type === 'submit' &&
            (!next.element.className || next.element.className.trim() === '') &&
            (!next.element.value || next.element.value.trim() === '');
          
          if (isSyntheticSubmit) {
            // Mark the next one for removal
            filtered[j]._shouldRemove = true;
            console.log(`[FILTER] Marked synthetic submit for removal: step ${next.id}`);
          }
        }
      }
    }
    
    // Check if this step was marked for removal
    if (current._shouldRemove) {
      shouldInclude = false;
    }
    
    if (shouldInclude) {
      finalFiltered.push(current);
    }
  }
  
  console.log(`[FILTER] Post-processing complete: ${steps.length} → ${finalFiltered.length} actions`);
  return finalFiltered;
}

function extractBaseUrl(actions) {
  const navigationActions = actions.filter(a => a.action === 'navigate' && a.url);
  
  if (navigationActions.length === 0) return null;
  
  const firstUrl = navigationActions[0].url;
  
  try {
    const url = new URL(firstUrl);
    return `${url.protocol}//${url.host}`;
  } catch (error) {
    return null;
  }
}
