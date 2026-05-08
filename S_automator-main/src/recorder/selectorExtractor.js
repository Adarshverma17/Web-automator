// Attribute priority ranking (higher score = higher priority)
const ATTRIBUTE_PRIORITY = {
  'id': 108,
  'data-testid': 100,
  'data-test-id': 100,
  'data-automation-id': 99,
  'textContent': 98,
  'name': 97,
  'aria-label': 94,
  'ariaLabel': 94,
  'aria-labelledby': 93,
  'ariaLabelledby': 93,
  'aria-describedby': 92,
  'ariaDescribedby': 92,
  'role': 91,
  'aria-controls': 90,
  'ariaControls': 90,
  'aria-owns': 89,
  'ariaOwns': 89,
  'type': 88,
  'placeholder': 82,
  'href': 78,
  'title': 72,
  'value': 70,
  'tagName': 60
};

export function extractSelectors(element) {
  // Extract all available attributes with their priority scores
  const availableAttributes = extractAvailableAttributes(element);
  
  // Find the best primary selector
  const { primary, reliability } = findBestPrimarySelector(availableAttributes, element);
  
  // Generate fallback selectors
  const fallback_1 = generateFallback1(availableAttributes, element);
  const fallback_2 = generateFallback2(availableAttributes, element);
  const fallback_3 = generateFallback3(availableAttributes, element);
  const fallback_xpath = generateFallbackXPath(availableAttributes, element);
  
  return {
    selectors: {
      primary,
      fallback_1,
      fallback_2,
      fallback_3,
      fallback_xpath
    },
    bestSelector: primary,
    reliability
  };
}

function extractAvailableAttributes(element) {
  const attrs = [];
  
  // Tier 1: Highest priority attributes
  if (element.id) {
    attrs.push({ name: 'id', value: element.id, score: ATTRIBUTE_PRIORITY['id'] });
  }
  if (element.name) {
    attrs.push({ name: 'name', value: element.name, score: ATTRIBUTE_PRIORITY['name'] });
  }
  
  // Check data attributes
  if (element.dataAttributes) {
    for (const [key, value] of Object.entries(element.dataAttributes)) {
      if (key === 'data-testid' || key === 'data-test-id') {
        attrs.push({ name: key, value, score: 100 });
      } else if (key === 'data-automation-id') {
        attrs.push({ name: key, value, score: 99 });
      }
    }
  }
  
  // Tier 2: ARIA and semantic attributes
  if (element.role) {
    attrs.push({ name: 'role', value: element.role, score: ATTRIBUTE_PRIORITY['role'] });
  }
  
  // Check for aria-label (could be ariaLabel or aria-label)
  const ariaLabel = element.ariaLabel || element['aria-label'];
  if (ariaLabel) {
    attrs.push({ name: 'aria-label', value: ariaLabel, score: ATTRIBUTE_PRIORITY['aria-label'] });
  }
  
  if (element.type) {
    attrs.push({ name: 'type', value: element.type, score: ATTRIBUTE_PRIORITY['type'] });
  }
  
  // Tier 3: Functional attributes
  if (element.placeholder) {
    attrs.push({ name: 'placeholder', value: element.placeholder, score: ATTRIBUTE_PRIORITY['placeholder'] });
  }
  if (element.href && element.tagName === 'a') {
    try {
      const url = new URL(element.href);
      const pathname = url.pathname;
      attrs.push({ name: 'href', value: pathname, score: ATTRIBUTE_PRIORITY['href'] });
    } catch (error) {
      // Invalid URL, skip
    }
  }
  if (element.title) {
    attrs.push({ name: 'title', value: element.title, score: ATTRIBUTE_PRIORITY['title'] });
  }
  if (element.textContent && ['a', 'button', 'span', 'div', 'li', 'label'].includes(element.tagName)) {
    const text = element.textContent.trim();
    if (text.length > 0) {
      const truncatedText = text.length > 100 ? text.substring(0, 100) : text;
      attrs.push({ name: 'textContent', value: truncatedText, score: ATTRIBUTE_PRIORITY['textContent'] });
    }
  }
  
  // Always include tagName
  attrs.push({ name: 'tagName', value: element.tagName.toLowerCase(), score: ATTRIBUTE_PRIORITY['tagName'] });
  
  // Sort by priority score (highest first)
  return attrs.sort((a, b) => b.score - a.score);
}

function findBestPrimarySelector(attributes, element) {
  // Try to find the highest-priority unique attribute
  for (const attr of attributes) {
    if (attr.name === 'tagName') continue; // Skip tagName for primary
    
    let selector = '';
    let reliability = attr.score;
    
    if (attr.name === 'id') {
      selector = `#${attr.value}`;
      reliability = 99;
    } else if (attr.name.startsWith('data-')) {
      selector = `[${attr.name}="${attr.value}"]`;
      reliability = attr.score;
    } else if (attr.name === 'name') {
      selector = `[name="${attr.value}"]`;
      reliability = 97;
    } else if (attr.name === 'aria-label') {
      selector = `[aria-label="${attr.value}"]`;
      reliability = 94;
    } else if (attr.name === 'role') {
      selector = `[role="${attr.value}"]`;
      reliability = 91;
    } else if (attr.name === 'type' && element.tagName === 'input') {
      selector = `input[type="${attr.value}"]`;
      reliability = 88;
    } else if (attr.name === 'placeholder') {
      selector = `[placeholder="${attr.value}"]`;
      reliability = 82;
    } else if (attr.name === 'href') {
      selector = `a[href^="${attr.value}"]`;
      reliability = 78;
    } else if (attr.name === 'textContent') {
      selector = `text=${attr.value}`;
      reliability = 75;
    } else if (attr.name === 'title') {
      selector = `[title="${attr.value}"]`;
      reliability = 72;
    }
    
    if (selector) {
      return { primary: selector, reliability };
    }
  }
  
  // Fallback to tagName only
  const tagName = attributes.find(a => a.name === 'tagName');
  return { primary: tagName ? tagName.value : 'div', reliability: 40 };
}

function generateFallback1(attributes, element) {
  // Rule: 2nd highest priority attribute + primary attribute
  const tagName = element.tagName.toLowerCase();
  
  // Get attributes sorted by score (already sorted in extractAvailableAttributes)
  const nonTagAttrs = attributes.filter(a => a.name !== 'tagName');
  
  if (nonTagAttrs.length === 0) {
    return tagName;
  }
  
  // Get highest (primary) and 2nd highest attributes
  const primary = nonTagAttrs[0];
  const secondary = nonTagAttrs.length > 1 ? nonTagAttrs[1] : null;
  
  let selector = tagName;
  
  // Add primary attribute
  if (primary.name === 'id') {
    selector += `[id="${primary.value}"]`;
  } else if (primary.name.startsWith('data-')) {
    selector += `[${primary.name}="${primary.value}"]`;
  } else if (primary.name === 'name') {
    selector += `[name="${primary.value}"]`;
  } else if (primary.name === 'type') {
    selector += `[type="${primary.value}"]`;
  } else if (primary.name === 'aria-label') {
    selector += `[aria-label="${primary.value}"]`;
  } else if (primary.name === 'role') {
    selector += `[role="${primary.value}"]`;
  } else if (primary.name === 'placeholder') {
    selector += `[placeholder="${primary.value}"]`;
  } else if (primary.name === 'textContent') {
    selector += `:has-text("${primary.value}")`;
  } else if (primary.name === 'href') {
    selector += `[href^="${primary.value}"]`;
  } else if (primary.name === 'title') {
    selector += `[title="${primary.value}"]`;
  }
  
  // Add 2nd highest attribute if exists
  if (secondary) {
    if (secondary.name === 'id') {
      selector += `[id="${secondary.value}"]`;
    } else if (secondary.name.startsWith('data-')) {
      selector += `[${secondary.name}="${secondary.value}"]`;
    } else if (secondary.name === 'name') {
      selector += `[name="${secondary.value}"]`;
    } else if (secondary.name === 'type') {
      selector += `[type="${secondary.value}"]`;
    } else if (secondary.name === 'aria-label') {
      selector += `[aria-label="${secondary.value}"]`;
    } else if (secondary.name === 'role') {
      selector += `[role="${secondary.value}"]`;
    } else if (secondary.name === 'placeholder') {
      selector += `[placeholder="${secondary.value}"]`;
    } else if (secondary.name === 'textContent') {
      selector += `:has-text("${secondary.value}")`;
    } else if (secondary.name === 'href') {
      selector += `[href^="${secondary.value}"]`;
    } else if (secondary.name === 'title') {
      selector += `[title="${secondary.value}"]`;
    }
  }
  
  return selector;
}

function generateFallback2(attributes, element) {
  // Multiple stable attributes as descriptive group
  const parts = [];
  const tagName = element.tagName.toLowerCase();
  
  parts.push(`tagName: ${tagName}`);
  
  for (const attr of attributes) {
    if (attr.name === 'tagName') continue;
    
    if (attr.name === 'id') {
      parts.push(`id="${attr.value}"`);
    } else if (attr.name.startsWith('data-')) {
      parts.push(`${attr.name}="${attr.value}"`);
    } else if (attr.name === 'name') {
      parts.push(`name="${attr.value}"`);
    } else if (attr.name === 'type') {
      parts.push(`type="${attr.value}"`);
    } else if (attr.name === 'aria-label') {
      parts.push(`aria-label="${attr.value}"`);
    } else if (attr.name === 'role') {
      parts.push(`role="${attr.value}"`);
    } else if (attr.name === 'placeholder') {
      parts.push(`placeholder="${attr.value}"`);
    } else if (attr.name === 'href') {
      parts.push(`href^="${attr.value}"`);
    } else if (attr.name === 'textContent') {
      parts.push(`text="${attr.value}"`);
    } else if (attr.name === 'title') {
      parts.push(`title="${attr.value}"`);
    }
  }
  
  return parts.join(', ');
}

function generateFallback3(attributes, element) {
  // Only textContent or name attribute (whichever is present)
  const textContentAttr = attributes.find(a => a.name === 'textContent');
  const nameAttr = attributes.find(a => a.name === 'name');
  const tagName = element.tagName.toLowerCase();
  
  if (textContentAttr) {
    return `${tagName}:has-text("${textContentAttr.value}")`;
  } else if (nameAttr) {
    return `${tagName}[name="${nameAttr.value}"]`;
  }
  
  // Fallback to just tagName if neither present
  return tagName;
}

function generateFallbackXPath(attributes, element) {
  // Full HTML with only stable attributes, use [1] if multiple matches
  const tagName = element.tagName.toLowerCase();
  const conditions = [];
  
  for (const attr of attributes) {
    if (attr.name === 'tagName') continue;
    
    if (attr.name === 'id') {
      conditions.push(`@id="${attr.value}"`);
    } else if (attr.name.startsWith('data-')) {
      conditions.push(`@${attr.name}="${attr.value}"`);
    } else if (attr.name === 'name') {
      conditions.push(`@name="${attr.value}"`);
    } else if (attr.name === 'type') {
      conditions.push(`@type="${attr.value}"`);
    } else if (attr.name === 'aria-label') {
      conditions.push(`@aria-label="${attr.value}"`);
    } else if (attr.name === 'role') {
      conditions.push(`@role="${attr.value}"`);
    } else if (attr.name === 'placeholder') {
      conditions.push(`@placeholder="${attr.value}"`);
    } else if (attr.name === 'href') {
      conditions.push(`starts-with(@href, "${attr.value}")`);
    } else if (attr.name === 'title') {
      conditions.push(`@title="${attr.value}"`);
    } else if (attr.name === 'textContent') {
      conditions.push(`contains(text(), "${attr.value}")`);
    }
  }
  
  let xpath = `//${tagName}`;
  if (conditions.length > 0) {
    xpath += `[${conditions.join(' and ')}]`;
  }
  
  // Always use [1] to get first element if multiple matches
  xpath = `(${xpath})[1]`;
  
  return xpath;
}

export function needsUseFirst(selector, reliability) {
  if (reliability < 80) return true;
  if (selector.startsWith('text=')) return true;
  if (selector.match(/^\.[a-z-]+$/)) return true; // Single class only
  if (selector === 'button' || selector === 'a' || selector === 'div') return true;
  
  return false;
}
