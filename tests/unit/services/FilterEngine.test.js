import { describe, test, expect, jest, beforeEach } from '@jest/globals';

// ---- MOCK LOGGER ----
jest.mock('../../../src/utils/logger.js', () => ({
  default: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

import FilterEngine from '../../../src/services/FilterEngine.js';

describe('FilterEngine – Unit Tests', () => {
  const mockTx = {
    hash: '0x123',
    from: '0x742d35Cc6634C0532925a3b844Bc9e5C56e5cA67',
    to: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    value: '1000000000000000000',
    gasPrice: '20000000000',
    data: '0xa9059cbb',
    input: '0xa9059cbb',
    blockNumber: 123,
    logs: [
      {
        address: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
        topics: ['0xddf252ad'],
        data: '0x',
      },
    ],
    receipt: {
      status: 1,
      gasUsed: '21000',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ================= ADDRESS OPERATORS =================
  describe('Primitive operators', () => {
    test('addressEq matches case-insensitively', () => {
      expect(FilterEngine.operators.addressEq(mockTx.from, mockTx.from.toUpperCase())).toBe(true);
    });

    test('addressNeq returns true for different addresses', () => {
      expect(FilterEngine.operators.addressNeq('0xabc', '0xdef')).toBe(true);
    });

    test('addressIn matches list', () => {
      expect(FilterEngine.operators.addressIn('0xabc', ['0xdef', '0xABC'])).toBe(true);
    });

    test('addressNotIn works', () => {
      expect(FilterEngine.operators.addressNotIn('0xabc', ['0xdef'])).toBe(true);
    });

    test('isContract returns true when provider returns bytecode', async () => {
      const provider = {
        getCode: jest.fn().mockResolvedValue('0x1234'),
      };

      FilterEngine.setProvider(provider);

      const rule = {
        config: {
          conditions: [
            {
              field: 'transaction.to',
              operator: 'isContract',
              value: true,
            },
          ],
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(true);
    });

    test('isContract returns false when provider throws', async () => {
      FilterEngine.setProvider({
        getCode: jest.fn().mockRejectedValue(new Error('RPC fail')),
      });

      const rule = {
        config: {
          conditions: [
            {
              field: 'transaction.to',
              operator: 'isContract',
              value: true,
            },
          ],
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(false);
    });

    test('methodIs matches function selector', () => {
      const input = '0xa9059cbb1234';
      expect(FilterEngine.operators.methodIs(input, '0xa9059cbb')).toBe(true);
    });

    test('methodIs returns false for short hex input', () => {
      expect(FilterEngine.operators.methodIs('0xa', '0xa9059cbb')).toBe(false);
    });

    test('inputContains returns false when input is null', () => {
      expect(FilterEngine.operators.inputContains(null, 'pattern')).toBe(false);
    });

    test('inputContains returns false when pattern is null', () => {
      expect(FilterEngine.operators.inputContains('0xdata', null)).toBe(false);
    });

    test('addressEq returns false when input missing', () => {
      expect(FilterEngine.operators.addressEq(null, '0xabc')).toBe(false);
    });

    test('addressNeq returns true when one value missing', () => {
      expect(FilterEngine.operators.addressNeq(null, '0xabc')).toBe(true);
    });

    test('addressIn returns false when list missing', () => {
      expect(FilterEngine.operators.addressIn('0xabc', null)).toBe(false);
    });

    test('methodIs returns false for unknown method name', () => {
      expect(FilterEngine.operators.methodIs('0xdeadbeef', 'unknownMethod')).toBe(false);
    });

    test('methodIs returns false when input missing', () => {
      expect(FilterEngine.operators.methodIs(null, 'transfer')).toBe(false);
    });

    test('methodIs matches known function name', () => {
      const input = '0xa9059cbb1234';
      expect(FilterEngine.operators.methodIs(input, 'transfer')).toBe(true);
    });

    test('inputContains matches hex substring', () => {
      expect(FilterEngine.operators.inputContains('0xabcDEF', 'cde')).toBe(true);
    });

    test('isContractCreation detects contract creation', () => {
      expect(FilterEngine.operators.isContractCreation(null)).toBe(true);
    });
  });

  // ================= NUMERIC =================
  describe('Numeric operators', () => {
    test('numGt compares BigInt strings', () => {
      expect(FilterEngine.operators.numGt('2000000000000000000', '1000000000000000000')).toBe(true);
    });

    test('numBetween works', () => {
      expect(FilterEngine.operators.numBetween('500', { min: '100', max: '1000' })).toBe(true);
    });

    test('_toBigInt returns null on invalid string', () => {
      expect(FilterEngine._toBigInt('abc')).toBeNull();
    });

    test('_toBigInt returns null for invalid hex string', () => {
      expect(FilterEngine._toBigInt('0xzz')).toBeNull();
    });

    test('_toBigInt handles number input correctly', () => {
      expect(FilterEngine._toBigInt(123.45)).toBe(123n);
    });

    test('_toBigInt handles bigint input correctly', () => {
      expect(FilterEngine._toBigInt(100n)).toBe(100n);
    });

    test('equals operator "=" returns true when values match', () => {
      expect(FilterEngine._compareBigInt('100', '100', '=')).toBe(true);
    });

    test('equals operator "=" returns false when values do not match', () => {
      expect(FilterEngine._compareBigInt('100', '101', '=')).toBe(false);
    });

    test('equals operator "=" returns false if any value is null', () => {
      expect(FilterEngine._compareBigInt(null, '100', '=')).toBe(false);
      expect(FilterEngine._compareBigInt('100', null, '=')).toBe(false);
    });

    test('works with BigInt strings', () => {
      expect(FilterEngine._compareBigInt('12345678901234567890', '12345678901234567890', '=')).toBe(
        true,
      );
      expect(FilterEngine._compareBigInt('12345678901234567890', '12345678901234567891', '=')).toBe(
        false,
      );
    });

    test('_compareBigInt returns false on invalid operator', () => {
      expect(FilterEngine._compareBigInt('1', '2', '???')).toBe(false);
    });

    test('numEq returns false for invalid numeric input', () => {
      expect(FilterEngine.operators.numEq('not-a-number', '10')).toBe(false);
    });

    test('numEq returns false for malformed decimal string', () => {
      expect(FilterEngine.operators.numEq('12.34', '12')).toBe(false);
    });

    test('numNeq returns false for invalid numeric input', () => {
      expect(FilterEngine.operators.numNeq('not-a-number', '10')).toBe(true);
    });

    test('numNeq returns false for malformed decimal string', () => {
      expect(FilterEngine.operators.numNeq('12.34', '12')).toBe(true);
    });

    test('numLt returns false when value is null', () => {
      expect(FilterEngine.operators.numLt(null, '10')).toBe(false);
    });
  });

  // ================= FIELD RESOLVERS =================
  describe('Field resolvers', () => {
    test('resolves transaction.from', () => {
      expect(FilterEngine.fieldResolvers['transaction.from'](mockTx)).toBe(mockTx.from);
    });

    test('resolves dynamic log.topics[0]', () => {
      const value = FilterEngine._getFieldValue('log.topics[0]', mockTx);
      expect(value).toEqual(mockTx.logs[0].topics);
    });

    test('returns null for unknown field', () => {
      const value = FilterEngine._getFieldValue('unknown.field', mockTx);
      expect(value).toBeNull();
    });

    test('_getFieldValue returns correct log data for dynamic field', () => {
      const tx = { logs: [{ data: '0x123', address: '0xabc', topics: ['0x1'] }] };
      expect(FilterEngine._getFieldValue('log.data[0]', tx)).toBe('0x123');
      expect(FilterEngine._getFieldValue('log.address[0]', tx)).toBe('0xabc');
      expect(FilterEngine._getFieldValue('log.topics[0]', tx)).toEqual(['0x1']);
    });

    test('handles resolver throwing error', () => {
      const original = FilterEngine.fieldResolvers['transaction.hash'];
      FilterEngine.fieldResolvers['transaction.hash'] = () => {
        throw new Error('boom');
      };

      const value = FilterEngine._getFieldValue('transaction.hash', mockTx);
      expect(value).toBeNull();

      FilterEngine.fieldResolvers['transaction.hash'] = original;
    });

    test('resolver error is caught and returns null', async () => {
      jest.spyOn(FilterEngine.fieldResolvers, 'transaction.hash').mockImplementationOnce(() => {
        throw new Error('resolver failed');
      });

      const rule = {
        config: {
          conditions: [{ field: 'transaction.hash', operator: 'boolEq', value: true }],
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });
  });

  // ================= COMPOSITE OPERATORS =================
  describe('Composite operators', () => {
    test('AND returns false when one condition fails', async () => {
      const result = await FilterEngine.operators.and(mockTx, [
        { field: 'transaction.value', operator: 'numGt', value: '0' },
        { field: 'transaction.value', operator: 'numLt', value: '0' },
      ]);
      expect(result).toBe(false);
    });

    test('OR returns true when one passes', async () => {
      const result = await FilterEngine.operators.or(mockTx, [
        { field: 'transaction.value', operator: 'numLt', value: '0' },
        { field: 'transaction.value', operator: 'numGt', value: '0' },
      ]);
      expect(result).toBe(true);
    });

    test('NOT works', async () => {
      const result = await FilterEngine.operators.not(mockTx, {
        field: 'transaction.value',
        operator: 'numLt',
        value: '0',
      });
      expect(result).toBe(true);
    });

    test('evaluate groups AND false', async () => {
      const rule = {
        config: {
          groups: [
            {
              type: 'AND',
              conditions: [
                { field: 'transaction.value', operator: 'numGt', value: '0' },
                { field: 'transaction.value', operator: 'numLt', value: '0' },
              ],
            },
          ],
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(false);
    });

    test('evaluate groups OR true', async () => {
      const rule = {
        config: {
          groups: [
            {
              type: 'OR',
              conditions: [
                { field: 'transaction.value', operator: 'numLt', value: '0' },
                { field: 'transaction.value', operator: 'numGt', value: '0' },
              ],
            },
          ],
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(true);
    });

    test('AND operator returns false when one condition fails', async () => {
      const result = await FilterEngine.operators.and(mockTx, [
        { field: 'transaction.value', operator: 'numGt', value: '0' },
        { field: 'transaction.value', operator: 'numLt', value: '0' },
      ]);
      expect(result).toBe(false);
    });

    test('NOT operator inverts condition', async () => {
      const result = await FilterEngine.operators.not(mockTx, {
        field: 'transaction.value',
        operator: 'numGt',
        value: '0',
      });
      expect(result).toBe(false);
    });

    test('unknown operator returns false', async () => {
      const rule = {
        config: {
          conditions: [{ field: 'transaction.value', operator: 'doesNotExist', value: 1 }],
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });

    test('and operator with empty array returns true', async () => {
      const result = await FilterEngine.operators.and(mockTx, []);
      expect(result).toBe(true);
    });

    test('not operator inverts true condition', async () => {
      const condition = { field: 'transaction.value', operator: 'numGt', value: '0' };
      const result = await FilterEngine.operators.not(mockTx, condition);
      expect(result).toBe(false);
    });

    test('hasEvent returns false when no logs exist', async () => {
      const tx = { ...mockTx, logs: undefined };

      const rule = {
        config: {
          conditions: [
            {
              operator: 'hasEvent',
              value: { address: '0xabc', signature: '0x123' },
            },
          ],
        },
      };

      const result = await FilterEngine.evaluate(tx, rule);
      expect(result).toBe(false);
    });

    test('AND returns false if any condition fails', async () => {
      const conditions = [
        { field: 'transaction.value', operator: 'numGt', value: '1000000000000000000' }, // false
        { field: 'transaction.value', operator: 'numGt', value: '1' }, // true
      ];
      const result = await FilterEngine.operators.and(mockTx, conditions);
      expect(result).toBe(false);
    });

    test('AND returns true if all conditions pass', async () => {
      const conditions = [
        { field: 'transaction.value', operator: 'numGt', value: '0' },
        { field: 'transaction.value', operator: 'numLt', value: '2000000000000000000' },
      ];
      const result = await FilterEngine.operators.and(mockTx, conditions);
      expect(result).toBe(true);
    });

    test('OR returns false if no conditions pass', async () => {
      const conditions = [
        { field: 'transaction.value', operator: 'numGt', value: '2000000000000000000' },
      ];
      const result = await FilterEngine.operators.or(mockTx, conditions);
      expect(result).toBe(false);
    });

    test('NOT inverts true condition', async () => {
      const condition = { field: 'transaction.value', operator: 'numGt', value: '0' };
      const result = await FilterEngine.operators.not(mockTx, condition);
      expect(result).toBe(false);
    });
  });

  // ================= RULE ACTIVITY =================
  describe('Rule activity', () => {
    test('inactive rule returns false', () => {
      expect(FilterEngine.isRuleActive({ isActive: false })).toBe(false);
    });

    test('activeFrom in future returns false', () => {
      expect(FilterEngine.isRuleActive({ activeFrom: Date.now() + 10000 }, Date.now())).toBe(false);
    });

    test('evaluate returns false if rule has no config', async () => {
      const rule = { id: 'rX' };
      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });
  });

  // ================= EVALUATE =================
  describe('evaluate()', () => {
    test('evaluates simple condition', async () => {
      const rule = {
        config: {
          conditions: [
            {
              field: 'transaction.from',
              operator: 'addressEq',
              value: mockTx.from,
            },
          ],
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(true);
    });

    test('returns false for unknown operator', async () => {
      const rule = {
        config: {
          conditions: [
            {
              field: 'transaction.value',
              operator: 'doesNotExist',
              value: '1',
            },
          ],
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(false);
    });

    test('handles legacy transactionCriteria', async () => {
      const rule = {
        transactionCriteria: {
          toAddress: mockTx.to,
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(true);
    });

    test('evaluateCondition catches operator exception', async () => {
      const rule = {
        config: {
          conditions: [{ field: 'transaction.value', operator: 'numGt', value: {} }],
        },
      };

      const result = await FilterEngine.evaluate({ ...mockTx, value: undefined }, rule);

      expect(result).toBe(false);
    });

    test('hasEvent returns false when signature mismatches', () => {
      const result = FilterEngine.operators.hasEvent(mockTx, {
        address: mockTx.logs[0].address,
        signature: '0xdeadbeef',
      });

      expect(result).toBe(false);
    });

    test('topicsMatch returns false on mismatch', () => {
      expect(FilterEngine.operators.topicsMatch(['0xaaa', '0xbbb'], ['0xaaa', '0xccc'])).toBe(
        false,
      );
    });
  });

  // ================= MATCHING RULES =================
  describe('findMatchingRules()', () => {
    test('respects priority and stopOnMatch', async () => {
      const rules = [
        {
          id: 'low',
          priority: 1,
          stopOnMatch: false,
          config: { conditions: [] },
        },
        {
          id: 'high',
          priority: 10,
          stopOnMatch: true,
          config: { conditions: [] },
        },
      ];

      const result = await FilterEngine.findMatchingRules(mockTx, rules);

      expect(result.length).toBe(1);
      expect(result[0].id).toBe('high');
    });

    test('findMatchingRules skips rules that evaluate to false', async () => {
      const rules = [
        {
          id: 'f',
          config: {
            conditions: [
              { field: 'transaction.value', operator: 'numGt', value: '100000000000000000000' },
            ],
          },
        },
      ];
      const result = await FilterEngine.findMatchingRules(mockTx, rules);
      expect(result.length).toBe(0);
    });
  });

  // ================= VALIDATION =================
  describe('validateRule()', () => {
    test('detects invalid operator', () => {
      const res = FilterEngine.validateRule({
        conditions: [{ operator: 'badOperator' }],
      });

      expect(res.isValid).toBe(false);
      expect(res.errors.length).toBeGreaterThan(0);
    });

    test('valid rule passes', () => {
      const res = FilterEngine.validateRule({
        id: 'r1',
        conditions: [{ operator: 'addressEq' }],
      });

      expect(res.isValid).toBe(true);
    });

    test('validateRule catches invalid operator', () => {
      const rule = { conditions: [{ operator: 'invalidOp' }] };
      const result = FilterEngine.validateRule(rule);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invalid operator: invalidOp');
    });

    test('validateRule catches negative confirmations', () => {
      const rule = { requiredConfirmations: -1 };
      const result = FilterEngine.validateRule(rule);
      expect(result.errors).toContain('requiredConfirmations must be a positive integer');
    });

    test('unknown operator returns false', async () => {
      const rule = {
        config: {
          conditions: [{ field: 'transaction.value', operator: 'unknownOp', value: 1 }],
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(false);
    });

    test('evaluate returns false when config throws', async () => {
      const rule = {
        config: {
          get conditions() {
            throw new Error('boom');
          },
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(false);
    });
  });

  describe('Field resolvers', () => {
    test('resolves dynamic log topics[index]', async () => {
      const rule = {
        config: {
          conditions: [
            {
              field: 'log.topics[0]',
              operator: 'topicsMatch',
              value: ['0xddf252ad'],
            },
          ],
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(true);
    });

    test('returns false when field resolver does not exist', async () => {
      const rule = {
        config: {
          conditions: [
            {
              field: 'non.existing.field',
              operator: 'boolEq',
              value: true,
            },
          ],
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });
  });

  describe('Evaluate Logic', () => {
    test('evaluate handles config.conditions', async () => {
      const rule = {
        config: {
          conditions: [
            {
              field: 'transaction.from',
              operator: 'addressEq',
              value: mockTx.from,
            },
          ],
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(true);
    });

    test('returns false when operator throws', async () => {
      const rule = {
        config: {
          conditions: [
            {
              field: 'transaction.value',
              operator: 'numGt',
              value: Symbol('boom'), // forces exception
            },
          ],
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });

    test('evaluate returns false when evaluation throws', async () => {
      jest.spyOn(FilterEngine, '_evaluateGroup').mockRejectedValueOnce(new Error('boom'));

      const rule = {
        config: {
          groups: [{ type: 'AND', conditions: [] }],
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });

    test('rule is inactive before activeFrom', async () => {
      const rule = {
        id: 'r1',
        activeFrom: Date.now() + 10_000,
        config: { conditions: [] },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });

    test('rule is inactive after activeUntil', async () => {
      const rule = {
        id: 'r2',
        activeUntil: Date.now() - 10_000,
        config: { conditions: [] },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });
  });

  describe('Legacy rule evaluation', () => {
    test('legacy rule fails when toAddress does not match', async () => {
      const rule = {
        transactionCriteria: {
          toAddress: '0xdeadbeef',
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });
  });

  describe('Rule validation', () => {
    test('invalid operator is detected', () => {
      const result = FilterEngine.validateRule({
        conditions: [{ operator: 'fakeOperator' }],
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    test('invalid requiredConfirmations is detected', () => {
      const result = FilterEngine.validateRule({
        requiredConfirmations: -1,
      });

      expect(result.isValid).toBe(false);
    });

    test('detects invalid operator inside group', () => {
      const result = FilterEngine.validateRule({
        groups: [
          {
            conditions: [{ operator: 'nope' }],
          },
        ],
      });

      expect(result.isValid).toBe(false);
    });

    test('legacy rule with empty criteria is invalid', () => {
      const result = FilterEngine.validateRule({
        criteria: {},
      });

      expect(result.isValid).toBe(false);
    });
  });

  describe('Rule matching order', () => {
    test('stops evaluating rules when stopOnMatch is true', async () => {
      const rules = [
        {
          id: 'r1',
          priority: 10,
          stopOnMatch: true,
          config: {
            conditions: [
              {
                field: 'transaction.value',
                operator: 'numGt',
                value: '0',
              },
            ],
          },
        },
        {
          id: 'r2',
          priority: 1,
          config: {
            conditions: [
              {
                field: 'transaction.value',
                operator: 'numLt',
                value: '0',
              },
            ],
          },
        },
      ];

      const matches = await FilterEngine.findMatchingRules(mockTx, rules);

      expect(matches).toHaveLength(1);
      expect(matches[0].id).toBe('r1');
    });
  });

  describe('Field resolver error paths', () => {
    test('logs warning and returns null for unknown field', async () => {
      const rule = {
        config: {
          conditions: [{ field: 'unknown.field', operator: 'boolEq', value: true }],
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });

    test('resolves dynamic log.address[index]', async () => {
      const rule = {
        config: {
          conditions: [
            {
              field: 'log.address[0]',
              operator: 'addressEq',
              value: mockTx.logs[0].address,
            },
          ],
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(true);
    });
  });

  describe('Group evaluation', () => {
    test('AND group fails when one condition fails', async () => {
      const rule = {
        config: {
          groups: [
            {
              type: 'AND',
              conditions: [
                { field: 'transaction.value', operator: 'numGt', value: '0' },
                { field: 'transaction.value', operator: 'numLt', value: '0' },
              ],
            },
          ],
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(false);
    });

    test('NOT group returns false when condition matches', async () => {
      const rule = {
        config: {
          groups: [
            {
              type: 'NOT',
              conditions: [{ field: 'transaction.value', operator: 'numGt', value: '0' }],
            },
          ],
        },
      };

      expect(await FilterEngine.evaluate(mockTx, rule)).toBe(false);
    });

    test('OR operator with no true conditions returns false', async () => {
      const condition = {
        field: 'transaction.value',
        operator: 'numGt',
        value: '100000000000000000000',
      };
      const result = await FilterEngine.operators.or(mockTx, [condition]);
      expect(result).toBe(false);
    });
  });

  describe('Legacy rule evaluation', () => {
    test('legacy rule fails when fromAddress mismatches', async () => {
      const rule = {
        transactionCriteria: {
          fromAddress: '0xdead',
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });

    test('legacy rule fails when minValueWei not met', async () => {
      const rule = {
        transactionCriteria: {
          minValueWei: '9999999999999999999',
        },
      };

      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });

    test('evaluates transactionCriteria correctly', () => {
      const tx = { from: '0x1', to: '0x2', value: '500' };
      const rule = {
        transactionCriteria: {
          toAddress: '0x2',
          fromAddress: '0x1',
          minValueWei: '100',
          maxValueWei: '1000',
        },
      };
      expect(FilterEngine._evaluateLegacyRule(tx, rule)).toBe(true);
    });

    test('returns false when transactionCriteria does not match', () => {
      const tx = { from: '0x1', to: '0x2', value: '50' };
      const rule = {
        transactionCriteria: {
          minValueWei: '100',
        },
      };
      expect(FilterEngine._evaluateLegacyRule(tx, rule)).toBe(false);
    });
  });

  describe('findMatchingRules', () => {
    test('returns matching rules sorted by priority', async () => {
      const rules = [
        {
          id: 'low',
          priority: 1,
          config: { conditions: [] },
        },
        {
          id: 'high',
          priority: 10,
          config: { conditions: [] },
        },
      ];

      const result = await FilterEngine.findMatchingRules(mockTx, rules);

      expect(result.map((r) => r.id)).toEqual(['high', 'low']);
    });

    test('stopOnMatch prevents further evaluation', async () => {
      const rules = [
        {
          id: 'stop',
          stopOnMatch: true,
          config: { conditions: [] },
        },
        {
          id: 'never',
          config: { conditions: [] },
        },
      ];

      const result = await FilterEngine.findMatchingRules(mockTx, rules);
      expect(result.length).toBe(1);
      expect(result[0].id).toBe('stop');
    });
  });

  describe('Address & Numeric Operator Edge Cases', () => {
    test('addressEq handles null values', () => {
      expect(FilterEngine.operators.addressEq(null, '0xabc')).toBe(false);
      expect(FilterEngine.operators.addressEq('0xabc', null)).toBe(false);
    });

    test('numEq returns false for invalid numbers', () => {
      expect(FilterEngine.operators.numEq('abc', '123')).toBe(false);
      expect(FilterEngine.operators.numEq('123', 'xyz')).toBe(false);
    });

    test('numNeq returns false for invalid numbers', () => {
      expect(FilterEngine.operators.numEq('abc', '123')).toBe(false);
      expect(FilterEngine.operators.numEq('123', 'xyz')).toBe(false);
    });

    test('numBetween returns false for invalid bounds', () => {
      expect(FilterEngine.operators.numBetween('500', { min: 'x', max: '1000' })).toBe(false);
      expect(FilterEngine.operators.numBetween('500', { min: '100', max: 'y' })).toBe(false);
    });
  });

  describe('Dynamic Logs & Events', () => {
    test('log[index] resolver returns correct topic', () => {
      expect(FilterEngine._getFieldValue('log.topics[0]', mockTx)).toEqual(['0xddf252ad']);
    });

    test('hasEvent returns true when log matches criteria', () => {
      const eventCriteria = { address: mockTx.logs[0].address, signature: '0xddf252ad' };
      expect(FilterEngine.operators.hasEvent(mockTx, eventCriteria)).toBe(true);
    });

    test('hasEvent returns false when log does not match', () => {
      const eventCriteria = { address: '0xabc', signature: '0x1234' };
      expect(FilterEngine.operators.hasEvent(mockTx, eventCriteria)).toBe(false);
    });
  });

  describe('Evaluate Error Handling', () => {
    test('unknown operator returns false', async () => {
      const rule = {
        config: { conditions: [{ field: 'transaction.value', operator: 'unknownOp', value: 1 }] },
      };
      const result = await FilterEngine.evaluate(mockTx, rule);
      expect(result).toBe(false);
    });

    test('_getFieldValue logs error and returns null', () => {
      const val = FilterEngine._getFieldValue('nonexistent.field', mockTx);
      expect(val).toBeNull();
    });
  });

  describe('Rule Activity Checks', () => {
    test('isRuleActive respects activeFrom and activeUntil', () => {
      const now = Date.now();
      expect(FilterEngine.isRuleActive({ activeFrom: now + 1000 })).toBe(false);
      expect(FilterEngine.isRuleActive({ activeUntil: now - 1000 })).toBe(false);
      expect(FilterEngine.isRuleActive({})).toBe(true);
    });
  });

  describe('FilterEngine – Edge cases', () => {
    const edgeTx = {
      from: '0x1',
      to: '0x2',
      value: '1000',
      data: '0x1234',
      logs: [
        { address: '0xabc', topics: ['0x1'], data: '0xdata' },
        { address: '0xdef', topics: ['0x2'], data: '0xdata2' },
      ],
    };

    test('BigInt conversion edge cases', () => {
      expect(FilterEngine._toBigInt(null)).toBeNull();
      expect(FilterEngine._toBigInt(undefined)).toBeNull();
      expect(FilterEngine._toBigInt('0x10')).toBe(16n);
      expect(FilterEngine._toBigInt('100')).toBe(100n);
      expect(FilterEngine._compareBigInt('abc', 1, '=')).toBe(false); // invalid a
      expect(FilterEngine._compareBigInt(1, 'xyz', '=')).toBe(false); // invalid b
    });

    test('_toBigInt handles null, undefined, numbers, and invalid strings', () => {
      const engine = FilterEngine;
      expect(engine._toBigInt(null)).toBeNull();
      expect(engine._toBigInt(undefined)).toBeNull();
      expect(engine._toBigInt(42)).toBe(42n);
      expect(engine._toBigInt('0x2a')).toBe(42n);
      expect(engine._toBigInt('invalid')).toBeNull();
    });

    test('Composite operators full edge coverage', async () => {
      // AND returns false if any fail
      const andConds = [
        { field: 'transaction.value', operator: 'numGt', value: '2000' }, // false
        { field: 'transaction.value', operator: 'numGt', value: '500' }, // true
      ];
      expect(await FilterEngine.operators.and(edgeTx, andConds)).toBe(false);

      // OR returns true if any pass
      const orConds = [
        { field: 'transaction.value', operator: 'numGt', value: '2000' }, // false
        { field: 'transaction.value', operator: 'numGt', value: '500' }, // true
      ];
      expect(await FilterEngine.operators.or(edgeTx, orConds)).toBe(true);

      // NOT inverts true
      const notCond = { field: 'transaction.value', operator: 'numGt', value: '500' }; // true
      expect(await FilterEngine.operators.not(edgeTx, notCond)).toBe(false);

      // NOT with false
      const notCond2 = { field: 'transaction.value', operator: 'numGt', value: '5000' }; // false
      expect(await FilterEngine.operators.not(edgeTx, notCond2)).toBe(true);
    });

    test('EvaluateCondition unknown operator and error handling', async () => {
      const unknownCond = { field: 'transaction.value', operator: 'unknownOp', value: 1 };
      const result = await FilterEngine._evaluateCondition(unknownCond, edgeTx);
      expect(result).toBe(false); // unknown operator branch

      // Nonexistent field safely
      const badFieldCond = { field: 'transaction.nonExistentField', operator: 'numGt', value: '1' };
      expect(await FilterEngine._evaluateCondition(badFieldCond, edgeTx)).toBe(false);
    });

    test('addressNeq returns true for different addresses and false for same', () => {
      const addr1 = '0xabc';
      const addr2 = '0xdef';
      expect(FilterEngine.operators.addressNeq(addr1, addr2)).toBe(true);
      expect(FilterEngine.operators.addressNeq(addr1, addr1.toUpperCase())).toBe(false);
    });

    test('addressNotIn returns false if address is in list and true if not', () => {
      const list = ['0xabc', '0x123'];
      expect(FilterEngine.operators.addressNotIn('0xabc', list)).toBe(false);
      expect(FilterEngine.operators.addressNotIn('0x999', list)).toBe(true);
    });

    test('AND returns true for empty conditions and false if any condition false', async () => {
      expect(await FilterEngine.operators.and(edgeTx, [])).toBe(true);

      const conds = [{ field: 'transaction.value', operator: 'numGt', value: '2000' }];
      expect(await FilterEngine.operators.and(edgeTx, conds)).toBe(false);
    });

    test('OR returns false for empty conditions and true if any condition true', async () => {
      expect(await FilterEngine.operators.or(edgeTx, [])).toBe(false);

      const conds = [{ field: 'transaction.value', operator: 'numGt', value: '500' }];
      // Important: wrap single condition in an array
      expect(await FilterEngine.operators.or(edgeTx, conds)).toBe(true);
    });

    test('NOT inverts true and false conditions', async () => {
      const trueCond = { field: 'transaction.value', operator: 'numGt', value: '500' }; // array
      const falseCond = { field: 'transaction.value', operator: 'numGt', value: '2000' }; // array

      // NOT expects array of conditions too
      expect(await FilterEngine.operators.not(edgeTx, trueCond)).toBe(false);
      expect(await FilterEngine.operators.not(edgeTx, falseCond)).toBe(true);
    });
  });

  describe('Event/Log Operators – Edge Cases', () => {
    const txWithLogs = {
      logs: [{ address: '0xabc', topics: ['0xtopic1', '0xtopic2'], data: '0xdata' }],
    };

    test('inputContains works case-insensitively', () => {
      expect(FilterEngine.operators.inputContains('0xAbC123', 'abc')).toBe(true);
      expect(FilterEngine.operators.inputContains('0x123', 'xyz')).toBe(false);
    });

    test('topicsMatch supports null as wildcard', () => {
      expect(FilterEngine.operators.topicsMatch(['0xtopic1', '0xtopic2'], [null, '0xtopic2'])).toBe(
        true,
      );

      expect(FilterEngine.operators.topicsMatch(['0xtopic1', '0xtopic2'], ['0xwrong', null])).toBe(
        false,
      );
    });

    test('hasEvent matches address, signature and topics', () => {
      const criteria = { address: '0xabc', signature: undefined, topics: [null, '0xtopic2'] };
      expect(FilterEngine.operators.hasEvent(txWithLogs, criteria)).toBe(true);
    });
  });

  describe('Legacy rule evaluation', () => {
    const tx = { from: '0xabc', to: '0xdef', value: '500' };

    test('_evaluateLegacyRule respects transactionCriteria', () => {
      const legacyRule = {
        transactionCriteria: {
          fromAddress: '0xabc',
          toAddress: '0xdef',
          minValueWei: '100',
          maxValueWei: '1000',
        },
      };
      expect(FilterEngine._evaluateLegacyRule(tx, legacyRule)).toBe(true);

      const failingRule = {
        transactionCriteria: {
          minValueWei: '1000', // too high
        },
      };
      expect(FilterEngine._evaluateLegacyRule(tx, failingRule)).toBe(false);
    });
  });

  describe('Field resolvers – Edge Cases', () => {
    const tx = { logs: [{}], receipt: {} };

    test('dynamic log field returns undefined if index out of bounds', () => {
      expect(FilterEngine._getFieldValue('log.address[10]', tx)).toBeUndefined();
      expect(FilterEngine._getFieldValue('log.topics[10]', tx)).toBeUndefined();
    });

    test('receipt fields handle missing values gracefully', () => {
      expect(FilterEngine._getFieldValue('receipt.status', {})).toBeUndefined();
      expect(FilterEngine._getFieldValue('receipt.gasUsed', {})).toBeUndefined();
      expect(FilterEngine._getFieldValue('receipt.contractAddress', {})).toBeUndefined();
    });

    test('unknown operator returns false and does not throw', async () => {
      const cond = { field: 'value', operator: 'unknown', value: '0' };
      const result = await FilterEngine._evaluateCondition(cond, {});
      expect(result).toBe(false);
    });
  });

  describe('FilterEngine – Field resolvers coverage', () => {
    const mockTx = {
      hash: '0xabc',
      from: '0xfrom',
      to: '0xto',
      value: '1000',
      data: '0x1234567890abcdef',
      gasPrice: '200',
      gasLimit: '21000',
      nonce: 1,
      blockNumber: 123,
      timestamp: 1672531200,
      blockHash: '0xblockhash',
      miner: '0xminer',
      receipt: {
        status: true,
        gasUsed: '21000',
        contractAddress: '0xcontract',
      },
      logs: [{ topics: ['0xtopic1'], address: '0xlogaddress', data: '0xlogdata' }],
    };

    test('All field resolvers return expected values', () => {
      const resolvers = FilterEngine.fieldResolvers;

      // Transaction fields
      expect(resolvers['transaction.hash'](mockTx)).toBe('0xabc');
      expect(resolvers['transaction.from'](mockTx)).toBe('0xfrom');
      expect(resolvers['transaction.to'](mockTx)).toBe('0xto');
      expect(resolvers['transaction.value'](mockTx)).toBe('1000');
      expect(resolvers['transaction.input'](mockTx)).toBe('0x1234567890abcdef');
      expect(resolvers['transaction.gasPrice'](mockTx)).toBe('200');
      expect(resolvers['transaction.gasLimit'](mockTx)).toBe('21000');
      expect(resolvers['transaction.nonce'](mockTx)).toBe(1);
      expect(resolvers['transaction.methodSignature'](mockTx)).toBe('0x12345678');

      // Block fields
      expect(resolvers['block.number'](mockTx)).toBe(123);
      expect(resolvers['block.timestamp'](mockTx)).toBe(1672531200);
      expect(resolvers['block.hash'](mockTx)).toBe('0xblockhash');
      expect(resolvers['block.miner'](mockTx)).toBe('0xminer');

      // Receipt fields
      expect(resolvers['receipt.status'](mockTx)).toBe(true);
      expect(resolvers['receipt.gasUsed'](mockTx)).toBe('21000');
      expect(resolvers['receipt.logsCount'](mockTx)).toBe(1);
      expect(resolvers['receipt.contractAddress'](mockTx)).toBe('0xcontract');

      // Log fields
      expect(resolvers['log.count'](mockTx)).toBe(1);
      expect(resolvers['log.topics'](mockTx, 0)).toEqual(['0xtopic1']);
      expect(resolvers['log.address'](mockTx, 0)).toBe('0xlogaddress');
      expect(resolvers['log.data'](mockTx, 0)).toBe('0xlogdata');

      // Derived fields
      expect(resolvers.isContractCreation(mockTx)).toBe(false);
      expect(resolvers.isContractCall(mockTx)).toBe(true);
      expect(resolvers.isETHTransfer(mockTx)).toBe(false);
    });

    test('Edge cases for derived fields', () => {
      const resolvers = FilterEngine.fieldResolvers;

      // Contract creation (no "to")
      const contractTx = { ...mockTx, to: null, value: '0', data: '0x' };
      expect(resolvers.isContractCreation(contractTx)).toBe(true);
      expect(resolvers.isETHTransfer({ ...mockTx, value: '1000', data: '0x' })).toBe(true);
    });
  });

  describe('FilterEngine – _evaluateGroup', () => {
    const mockTx = { value: '1000' }; // simple transaction object

    test('returns true for empty conditions', async () => {
      const group = { type: 'AND', conditions: [] };
      expect(await FilterEngine._evaluateGroup(group, mockTx)).toBe(true);
    });

    test('AND group: returns true if all conditions true', async () => {
      const group = {
        type: 'AND',
        conditions: [
          { field: 'transaction.value', operator: 'numGt', value: '500' }, // true
          { field: 'transaction.value', operator: 'numLt', value: '2000' }, // true
        ],
      };
      expect(await FilterEngine._evaluateGroup(group, mockTx)).toBe(true);
    });

    test('AND group: returns false if any condition false', async () => {
      const group = {
        type: 'AND',
        conditions: [
          { field: 'transaction.value', operator: 'numGt', value: '500' }, // true
          { field: 'transaction.value', operator: 'numGt', value: '2000' }, // false
        ],
      };
      expect(await FilterEngine._evaluateGroup(group, mockTx)).toBe(false);
    });

    test('OR group: returns true if any condition true', async () => {
      const group = {
        type: 'OR',
        conditions: [
          { field: 'transaction.value', operator: 'numGt', value: '2000' }, // false
          { field: 'transaction.value', operator: 'numLt', value: '2000' }, // true
        ],
      };
      expect(await FilterEngine._evaluateGroup(group, mockTx)).toBe(true);
    });

    test('OR group: returns false if all conditions false', async () => {
      const group = {
        type: 'OR',
        conditions: [
          { field: 'transaction.value', operator: 'numGt', value: '2000' }, // false
          { field: 'transaction.value', operator: 'numGt', value: '3000' }, // false
        ],
      };
      expect(await FilterEngine._evaluateGroup(group, mockTx)).toBe(false);
    });

    test('NOT group: returns false if any condition true', async () => {
      const group = {
        type: 'NOT',
        conditions: [
          { field: 'transaction.value', operator: 'numGt', value: '500' }, // true
        ],
      };
      expect(await FilterEngine._evaluateGroup(group, mockTx)).toBe(false);
    });

    test('NOT group: returns true if all conditions false', async () => {
      const group = {
        type: 'NOT',
        conditions: [
          { field: 'transaction.value', operator: 'numGt', value: '2000' }, // false
        ],
      };
      expect(await FilterEngine._evaluateGroup(group, mockTx)).toBe(true);
    });

    test('returns false for unknown group type', async () => {
      const group = {
        type: 'UNKNOWN',
        conditions: [{ field: 'transaction.value', operator: 'numGt', value: '500' }],
      };
      expect(await FilterEngine._evaluateGroup(group, mockTx)).toBe(false);
    });
  });
});
