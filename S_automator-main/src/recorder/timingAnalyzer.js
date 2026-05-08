export function analyzeTimings(steps) {
  return steps.map((step, index) => {
    const timeSincePrevious = step.timeSincePrevious || 0;
    
    const waitAfter = calculateWaitAfter(timeSincePrevious, step.action);
    const actionConsequence = detectActionConsequence(step);
    const timeout = calculateTimeout(step.action, actionConsequence);
    const waitFor = needsNetworkIdle(step, actionConsequence) ? 'networkidle' : null;
    const prevStep = index > 0 ? steps[index - 1] : null;
    const relationship = analyzeStepRelationship(prevStep, step);
    
    return {
      ...step,
      waitAfter,
      timeout,
      waitFor,
      actionConsequence,
      relationship
    };
  });
}

function calculateWaitAfter(timeSincePrevious, action) {
  const time = timeSincePrevious;
  if (action === 'navigate') {
    return Math.min(5000, Math.max(3000, Math.round(time / 1000) * 1000));
  }
  
  if (action === 'fill') {
    return Math.min(2000, Math.max(500, Math.round(time / 500) * 500));
  }
  if (time < 1500) return 1000;
  if (time < 2500) return 2000;
  if (time < 4000) return 3000;
  if (time < 6000) return 5000;
  
  return 5000;
}

function detectActionConsequence(step) {
  if (!step.elementHtml) return 'SIMPLE_ACTION';
  
  const html = step.elementHtml.toLowerCase();
  
  // Detect form submission
  if (
    html.includes('type="submit"') ||
    html.includes('<form') ||
    html.includes('onsubmit')
  ) {
    return 'SUBMITS_FORM';
  }
  
  // Detect dropdown
  if (
    html.includes('aria-haspopup="true"') ||
    html.includes('aria-haspopup="menu"') ||
    html.includes('class="dropdown"') ||
    html.includes('data-toggle="dropdown"')
  ) {
    return 'OPENS_DROPDOWN';
  }
  
  // Detect modal
  if (
    html.includes('data-toggle="modal"') ||
    html.includes('class="modal"') ||
    html.includes('aria-modal="true"')
  ) {
    return 'OPENS_MODAL';
  }
  
  // Detect navigation
  if (
    step.action === 'click' &&
    (html.includes('<a') && html.includes('href="http')) ||
    html.includes('onclick') && html.includes('location')
  ) {
    return 'TRIGGERS_NAVIGATION';
  }
  
  // Detect network activity
  if (
    html.includes('onclick') && (
      html.includes('api') ||
      html.includes('ajax') ||
      html.includes('fetch') ||
      html.includes('load') ||
      html.includes('search')
    ) ||
    html.includes('data-remote="true"') ||
    html.includes('class="ajax"')
  ) {
    return 'NETWORK_ACTIVITY';
  }
  
  return 'SIMPLE_CLICK';
}

function calculateTimeout(action, consequence) {
  const baseTimeouts = {
    navigate: 120000,
    click: 20000,
    fill: 10000,
    hover: 10000,
    wait: 30000
  };
  
  let timeout = baseTimeouts[action] || 20000;
  if (consequence === 'SUBMITS_FORM' || consequence === 'TRIGGERS_NAVIGATION') {
    timeout = 60000;
  } else if (consequence === 'NETWORK_ACTIVITY') {
    timeout = 30000;
  }
  
  return timeout;
}

function needsNetworkIdle(step, consequence) {
  if (step.action === 'navigate') return true;
  
  if (
    consequence === 'SUBMITS_FORM' ||
    consequence === 'TRIGGERS_NAVIGATION' ||
    consequence === 'NETWORK_ACTIVITY'
  ) {
    return true;
  }
  
  return false;
}

function analyzeStepRelationship(prevStep, currentStep) {
  if (!prevStep) return null;
  
  const prevConsequence = prevStep.actionConsequence;
  const currentAction = currentStep.action;
  if (prevConsequence === 'OPENS_DROPDOWN' && currentAction === 'click') {
    return 'DROPDOWN_TO_CLICK';
  }
  
  // Modal -> Interact
  if (prevConsequence === 'OPENS_MODAL') {
    return 'MODAL_TO_INTERACT';
  }
  
  // Submit -> Navigate
  if (prevConsequence === 'SUBMITS_FORM' && currentAction === 'navigate') {
    return 'SUBMIT_TO_NAVIGATE';
  }
  
  // Network activity -> Action
  if (prevConsequence === 'NETWORK_ACTIVITY') {
    return 'NETWORK_TO_ACTION';
  }
  
  return 'SEQUENTIAL';
}
