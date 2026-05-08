import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import { filterUselessHovers, filterUselessClicks } from '../utils/hoverFilter.js';

const ATTRIBUTE_PRIORITY = {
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

function isStableId(id) {
  if (!id) return false;
  
  if (/[$@!~*]/.test(id)) return false;
  
  if (/^[a-f0-9]{16,}$/i.test(id)) return false;
  
  return true;
}

function getNextBestAttribute(element) {
  const attributes = [];
  
  if (element.dataAttributes) {
    for (const [key, value] of Object.entries(element.dataAttributes)) {
      const attrName = key;
      const priority = ATTRIBUTE_PRIORITY[attrName] || 0;
      if (priority > 0 && value) {
        attributes.push({ name: attrName, value, priority });
      }
    }
  }
  
  for (const [key, value] of Object.entries(element)) {
    if (key === 'id' || key === 'dataAttributes' || key === 'outerHTML' || key === 'className') continue;
    const priority = ATTRIBUTE_PRIORITY[key] || 0;
    if (priority > 0 && value) {
      attributes.push({ name: key, value, priority });
    }
  }
  
  attributes.sort((a, b) => b.priority - a.priority);
  
  return attributes[0] || null;
}

function sanitizeSelectors(action) {
  if (!action.element || !action.element.id || !action.selectors) {
    return action.selectors;
  }
  
  const elementId = action.element.id;
  
  if (isStableId(elementId)) {
    return action.selectors;
  }
  
  const nextAttr = getNextBestAttribute(action.element);
  if (!nextAttr) {
    return action.selectors;
  }
  
  const tagName = action.element.tagName?.toLowerCase() || 'div';
  const textContent = action.element.textContent?.trim() || '';
  const role = action.element.role;
  
  const sanitized = { ...action.selectors };
  
  if (nextAttr.name === 'data-automation-id') {
    sanitized.primary = `[data-automation-id="${nextAttr.value}"]`;
    if (textContent) {
      sanitized.primary = `[data-automation-id="${nextAttr.value}"]:has-text("${textContent}")`;
    }
    
    sanitized.fallback_1 = `${tagName}[data-automation-id="${nextAttr.value}"]`;
    if (textContent) {
      sanitized.fallback_1 += `:has-text("${textContent}")`;
    }
    
    let fallback2Parts = [`tagName: ${tagName}`, `data-automation-id="${nextAttr.value}"`];
    if (textContent) fallback2Parts.push(`text="${textContent}"`);
    if (role) fallback2Parts.push(`role="${role}"`);
    sanitized.fallback_2 = fallback2Parts.join(', ');
    
    if (textContent) {
      sanitized.fallback_3 = `${tagName}:has-text("${textContent}")`;
    }
    
    let xpathConditions = [`@data-automation-id="${nextAttr.value}"`];
    if (textContent) xpathConditions.push(`contains(text(), "${textContent}")`);
    if (role) xpathConditions.push(`@role="${role}"`);
    sanitized.fallback_xpath = `(//${tagName}[${xpathConditions.join(' and ')}])[1]`;
  } else {
    const attrSelector = `[${nextAttr.name}="${nextAttr.value}"]`;
    sanitized.primary = attrSelector;
    if (textContent) {
      sanitized.primary = `${attrSelector}:has-text("${textContent}")`;
    }
    
    sanitized.fallback_1 = `${tagName}${attrSelector}`;
    if (textContent) {
      sanitized.fallback_1 += `:has-text("${textContent}")`;
    }
    
    let fallback2Parts = [`tagName: ${tagName}`, `${nextAttr.name}="${nextAttr.value}"`];
    if (textContent) fallback2Parts.push(`text="${textContent}"`);
    sanitized.fallback_2 = fallback2Parts.join(', ');
    
    if (textContent) {
      sanitized.fallback_3 = `${tagName}:has-text("${textContent}")`;
    }
    
    let xpathConditions = [`@${nextAttr.name}="${nextAttr.value}"`];
    if (textContent) xpathConditions.push(`contains(text(), "${textContent}")`);
    sanitized.fallback_xpath = `(//${tagName}[${xpathConditions.join(' and ')}])[1]`;
  }
  
  return sanitized;
}

export function getCaptures(capturesDir) {
  if (!fs.existsSync(capturesDir)) {
    return [];
  }
  
  const folders = fs.readdirSync(capturesDir, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name)
    .sort((a, b) => b.localeCompare(a));
  
  return folders;
}

export function readCaptureMetadata(captureFolder) {
  const metadataPath = path.join(captureFolder, 'metadata.json');
  
  if (!fs.existsSync(metadataPath)) {
    throw new Error(`Metadata file not found: ${metadataPath}`);
  }
  
  return JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));
}

export function readCaptureActions(captureFolder) {
  const actionsPath = path.join(captureFolder, 'actions.json');
  
  if (!fs.existsSync(actionsPath)) {
    throw new Error(`Actions file not found: ${actionsPath}`);
  }
  
  return JSON.parse(fs.readFileSync(actionsPath, 'utf-8'));
}

export function extractBaseUrl(actions) {
  const firstNavigate = actions.steps.find(step => step.action === 'navigate' && step.url);
  
  if (!firstNavigate) {
    throw new Error('No navigate action found in capture');
  }
  
  const url = new URL(firstNavigate.url);
  const pathname = url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname;
  return `${url.protocol}//${url.host}${pathname}`;
}

export function generatePlaybookHeader(captureId, captureName, appName) {
  return {
    playbook: {
      id: captureId,
      name: captureName,
      app: appName,
      version: '1.0',
      description: `Automation for ${appName} with capture id ${captureId}`
    }
  };
}

export function extractInputFields(actions) {
  const inputFields = [];
  const seenFields = new Set();
  
  const fillActions = actions.steps.filter(step => step.action === 'fill');
  
  for (const action of fillActions) {
    const element = action.element;
    const inputType = element.type;
    const inputName = element.name || element.id;
    const inputId = element.id;
    
    if (!inputName || seenFields.has(inputName)) {
      continue;
    }
    
    seenFields.add(inputName);
    
    const fieldName = inputName.toUpperCase().replace(/[^A-Z0-9]/g, '_');
    
    let prompt = `Enter ${inputName}:`;
    let validation = { min_length: 1 };
    
    if (inputType === 'password' || inputName?.includes('password')) {
      prompt = `Enter password:`;
      validation = { min_length: 1 };
    } else if (inputType === 'email' || inputName?.includes('email')) {
      prompt = `Enter email address:`;
      validation = { pattern: '^[^@]+@[^@]+\\.[^@]+$' };
    } else if (inputType === 'text' && inputName?.includes('summary')) {
      prompt = `Enter summary:`;
      validation = { min_length: 1 };
    } else if (inputName?.includes('project')) {
      prompt = `Enter project key:`;
      validation = { pattern: '^[A-Z]+$' };
    }
    
    inputFields.push({
      name: fieldName,
      prompt: prompt,
      required: false,
      validation: validation
    });
  }
  
  return inputFields;
}

function findConsecutiveNavigateSequences(actions) {
  const sequences = [];
  let currentSequence = null;
  
  for (let i = 0; i < actions.steps.length; i++) {
    const step = actions.steps[i];
    
    if (step.action === 'navigate') {
      if (!currentSequence) {
        currentSequence = {
          startIndex: i,
          steps: [step],
          totalDuration: step.timeSincePrevious || 0
        };
      } else {
        currentSequence.steps.push(step);
        currentSequence.totalDuration += step.timeSincePrevious || 0;
      }
    } else {
      if (currentSequence && currentSequence.steps.length > 0) {
        currentSequence.endIndex = i - 1;
        sequences.push(currentSequence);
        currentSequence = null;
      }
    }
  }
  
  if (currentSequence && currentSequence.steps.length > 0) {
    currentSequence.endIndex = actions.steps.length - 1;
    sequences.push(currentSequence);
  }
  
  return sequences;
}

function createInputVariableMap(inputFields) {
  const map = {};
  
  for (const field of inputFields) {
    const originalName = field.name.toLowerCase();
    map[originalName] = field.name;
  }
  
  return map;
}

function convertActionToStep(action, inputVariableMap) {
  const step = {
    id: `step-${action.id}`,
    name: `${action.action.charAt(0).toUpperCase() + action.action.slice(1)} action`,
    action: action.action
  };
  
  if (action.frameContext && action.frameContext.isInFrame) {
    step.frame = {
      selector: action.frameContext.frameSelector
    };
  }
  
  if (action.selectors) {
    const sanitized = sanitizeSelectors(action);
    step.selectors = {
      primary: sanitized.primary || action.selectors.bestSelector,
      fallback_1: sanitized.fallback_1,
      fallback_2: sanitized.fallback_2,
      fallback_3: sanitized.fallback_3,
      fallback_xpath: sanitized.fallback_xpath
    };
  }
  
  if (action.action === 'fill' && action.element) {
    const inputName = (action.element.name || action.element.id || '').toLowerCase();
    
    const variableName = inputVariableMap[inputName] || 
                        inputVariableMap[inputName.replace(/[^a-z0-9]/g, '_')];
    
    if (variableName) {
      step.value = `{{${variableName}}}`;
    } else {
      step.value = action.value || '';
    }
    
    step.name = `Fill ${action.element.name || action.element.id || 'input field'}`;
  } else if (action.action === 'click') {
    const elementText = action.element?.textContent?.trim().substring(0, 30) || '';
    const elementTag = action.element?.tagName?.toLowerCase() || '';
    step.name = `Click ${elementText || elementTag || 'element'}`;
  } else if (action.action === 'hover') {
    const elementText = action.element?.textContent?.trim().substring(0, 30) || '';
    step.name = `Hover over ${elementText || 'element'}`;
  }
  
  step.timeout = Math.min(action.timeout || 15000, 15000);
  
  if (action.waitFor && action.waitFor !== 'null') {
    step.wait_for = action.waitFor;
  }
  
  return step;
}

export function generateSteps(actions, appName, inputFields) {
  // Apply hover and click filtering before generating steps
  let filteredSteps = filterUselessHovers(actions.steps);
  filteredSteps = filterUselessClicks(filteredSteps);
  
  const filteredActions = {
    ...actions,
    steps: filteredSteps
  };
  
  const steps = [];
  let stepCounter = 1;
  
  steps.push({
    id: "step-1",
    name: `Navigate to ${appName}`,
    action: "navigate",
    target: "/",
    wait_for: "networkidle",
    timeout: 15000
  });
  stepCounter++;
  
  const navigateSequences = findConsecutiveNavigateSequences(filteredActions);
  const inputVariableMap = createInputVariableMap(inputFields);
  
  const navigateIndexSet = new Set();
  for (const seq of navigateSequences) {
    for (const step of seq.steps) {
      navigateIndexSet.add(step.id);
    }
  }
  
  let i = 0;
  while (i < filteredActions.steps.length) {
    const action = filteredActions.steps[i];
    
    if (action.action === 'navigate') {
      const sequence = navigateSequences.find(seq => 
        seq.steps.some(s => s.id === action.id)
      );
      
      if (sequence && sequence.steps[0].id === action.id) {
        steps.push({
          id: `step-${stepCounter}`,
          name: `Wait for page to load (${sequence.totalDuration}ms)`,
          action: "wait",
          duration: sequence.totalDuration
        });
        stepCounter++;
        
        i = sequence.endIndex + 1;
        continue;
      }
      
      i++;
      continue;
    }
    
    if (action.action === 'click' || action.action === 'fill' || action.action === 'hover') {
      const yamlStep = convertActionToStep(action, inputVariableMap);
      yamlStep.id = `step-${stepCounter}`;
      steps.push(yamlStep);
      stepCounter++;
    }
    
    i++;
  }
  
  return steps;
}

export function generateYAML(captureFolder, appName) {
  const metadata = readCaptureMetadata(captureFolder);
  const actions = readCaptureActions(captureFolder);
  
  const captureId = metadata.captureId;
  const captureName = metadata.captureName;
  const baseUrl = extractBaseUrl(actions);
  const inputFields = extractInputFields(actions);
  const steps = generateSteps(actions, appName, inputFields);
  
  const yamlData = generatePlaybookHeader(captureId, captureName, appName);
  yamlData.base_url = baseUrl;
  
  if (inputFields.length > 0) {
    yamlData.inputs = inputFields;
  }
  
  yamlData.steps = steps;
  yamlData.evidence = {
    types: ['screenshot']
  };
  
  return {
    content: yaml.dump(yamlData, {
      indent: 2,
      lineWidth: -1,
      noRefs: true,
      quotingType: '"',
      forceQuotes: true
    }),
    captureId
  };
}

export function saveYAML(outputDir, captureId, yamlContent) {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  const outputFile = path.join(outputDir, `${captureId}.yaml`);
  fs.writeFileSync(outputFile, yamlContent, 'utf-8');
  
  return outputFile;
}
