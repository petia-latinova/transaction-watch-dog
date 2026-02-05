import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// Mock FilterEngine
jest.unstable_mockModule('../../../src/services/FilterEngine.js', () => ({
  default: {
    validateRule: jest.fn(),
  },
}));

// Import mocked module + file under test
const FilterEngine = (await import('../../../src/services/FilterEngine.js')).default;
const { validateRuleConfig } = await import('../../../src/utils/ruleValidator.js');

describe('validateRuleConfig', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('throws error when config is missing', () => {
    expect(() => validateRuleConfig()).toThrow('Rule config is required');
  });

  test('throws error when rule config is invalid', () => {
    FilterEngine.validateRule.mockReturnValue({
      isValid: false,
      errors: ['Missing field', 'Invalid operator'],
    });

    const config = { foo: 'bar' };

    expect(() => validateRuleConfig(config)).toThrow(
      'Invalid rule config: Missing field, Invalid operator',
    );

    expect(FilterEngine.validateRule).toHaveBeenCalledWith(config);
  });

  test('throws error when rule config is invalid with single error', () => {
    FilterEngine.validateRule.mockReturnValue({
      isValid: false,
      errors: ['Invalid value'],
    });

    const config = { foo: 'bar' };

    expect(() => validateRuleConfig(config)).toThrow('Invalid rule config: Invalid value');
  });

  test('returns true when rule config is valid', () => {
    FilterEngine.validateRule.mockReturnValue({
      isValid: true,
      errors: [],
    });

    const config = { foo: 'bar' };

    const result = validateRuleConfig(config);

    expect(result).toBe(true);
    expect(FilterEngine.validateRule).toHaveBeenCalledWith(config);
  });
});
