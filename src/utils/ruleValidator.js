import FilterEngine from '../services/FilterEngine.js';

export function validateRuleConfig(config) {
  if (!config) {
    throw new Error('Rule config is required');
  }

  const { isValid, errors } = FilterEngine.validateRule(config);

  if (!isValid) {
    throw new Error(`Invalid rule config: ${errors.join(', ')}`);
  }

  return true;
}
