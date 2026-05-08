// Handles variable substitution in templates
// Replaces {{variableName}} patterns with actual values from context

export function injectVariables(template, context) {
  if (typeof template !== 'string') {
    return template;
  }

  let result = template;
  
  for (const [key, value] of Object.entries(context)) {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
    result = result.replace(regex, value);
  }

  return result;
}

export function injectVariablesInObject(obj, context) {
  if (typeof obj === 'string') {
    return injectVariables(obj, context);
  }

  if (Array.isArray(obj)) {
    return obj.map(item => injectVariablesInObject(item, context));
  }

  if (obj !== null && typeof obj === 'object') {
    const result = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key] = injectVariablesInObject(value, context);
    }
    return result;
  }

  return obj;
}
