import logger from '../utils/logger.js';

class FilterEngine {
  constructor(provider = null) {
    this.provider = provider;

    // Domain-specific operators for blockchain data
    this.operators = {
      // ========== ADDRESS OPERATORS ==========

      /**
       * Exact address match (case-insensitive)
       * @example {field: "transaction.from", operator: "addressEq", value: "0xabc..."}
       */
      addressEq: (a, b) => {
        if (!a || !b) return false;
        return a.toLowerCase() === b.toLowerCase();
      },

      /**
       * Address not equal (case-insensitive)
       */
      addressNeq: (a, b) => {
        if (!a || !b) return true;
        return a.toLowerCase() !== b.toLowerCase();
      },

      /**
       * Address in list (whitelist/blacklist)
       * @example {field: "transaction.to", operator: "addressIn", value: ["0xabc...", "0xdef..."]}
       */
      addressIn: (a, b) => {
        if (!a || !Array.isArray(b)) return false;
        const addrLower = a.toLowerCase();
        return b.some((addr) => addr.toLowerCase() === addrLower);
      },

      /**
       * Address not in list
       */
      addressNotIn: (a, b) => {
        if (!a || !Array.isArray(b)) return true;
        const addrLower = a.toLowerCase();
        return !b.some((addr) => addr.toLowerCase() === addrLower);
      },

      // ========== NUMERIC OPERATORS (BigInt safe) ==========

      /**
       * Numeric equality (handles hex and decimal strings)
       * @example {field: "transaction.value", operator: "numEq", value: "1000000000000000000"}
       */
      numEq: (a, b) => this._compareBigInt(a, b, '='),

      /**
       * Numeric not equal
       */
      numNeq: (a, b) => !this._compareBigInt(a, b, '='),

      /**
       * Greater than
       * @example {field: "transaction.value", operator: "numGt", value: "1000000000000000000"}
       */
      numGt: (a, b) => this._compareBigInt(a, b, '>'),

      /**
       * Greater than or equal
       */
      numGte: (a, b) => this._compareBigInt(a, b, '>='),

      /**
       * Less than
       */
      numLt: (a, b) => this._compareBigInt(a, b, '<'),

      /**
       * Less than or equal
       */
      numLte: (a, b) => this._compareBigInt(a, b, '<='),

      /**
       * Between inclusive
       * @example {field: "transaction.value", operator: "numBetween", value: {min: "1000", max: "1000000"}}
       */
      numBetween: (a, b) => {
        const val = this._toBigInt(a);
        const min = this._toBigInt(b.min);
        const max = this._toBigInt(b.max);
        return val !== null && min !== null && max !== null && val >= min && val <= max;
      },

      // ========== METHOD/INPUT OPERATORS ==========

      /**
       * Check if transaction calls a specific method
       * @example {field: "transaction.input", operator: "methodIs", value: "0xa9059cbb"}
       * @example {field: "transaction.input", operator: "methodIs", value: "transfer"}
       */
      methodIs: (input, method) => {
        if (!input || !method) return false;

        // If method is a function signature (0x...)
        if (method.startsWith('0x') && method.length >= 10) {
          return input.toLowerCase().startsWith(method.toLowerCase());
        }

        // If method is a function name, we need to compute selector
        // This is simplified - in production you'd have a mapping
        const commonMethods = {
          transfer: '0xa9059cbb',
          transferFrom: '0x23b872dd',
          approve: '0x095ea7b3',
          swapExactTokensForETH: '0x18cbafe5',
          addLiquidity: '0xe8e33700',
        };

        const selector = commonMethods[method];
        return selector ? input.toLowerCase().startsWith(selector) : false;
      },

      /**
       * Check if input contains specific data (for parameter matching)
       * @example {field: "transaction.input", operator: "inputContains", value: "a0b1c2d3"}
       */
      inputContains: (input, pattern) => {
        if (!input || !pattern) return false;
        return input.toLowerCase().includes(pattern.toLowerCase());
      },

      // ========== EVENT/LOG OPERATORS ==========

      /**
       * Check if transaction has a specific event
       * @example {operator: "hasEvent", value: {address: "0x...", signature: "0x..."}}
       */
      hasEvent: (transaction, eventCriteria) => {
        if (!transaction.logs) return false;

        const { address, signature, topics = [] } = eventCriteria;

        return transaction.logs.some((log) => {
          // Check address
          if (address && !this.operators.addressEq(log.address, address)) {
            return false;
          }

          // Check event signature (topic[0])
          if (signature && log.topics[0] !== signature) {
            return false;
          }

          // Check topics (null = wildcard)
          for (let i = 0; i < topics.length; i++) {
            const expectedTopic = topics[i];
            if (
              expectedTopic !== null &&
              expectedTopic !== undefined &&
              log.topics[i] !== expectedTopic
            ) {
              return false;
            }
          }

          return true;
        });
      },

      /**
       * Check if log topics match pattern
       * @example {field: "log.topics", operator: "topicsMatch", value: [null, "0x...", null]}
       */
      topicsMatch: (topics, pattern) => {
        if (!topics || !pattern) return false;

        for (let i = 0; i < pattern.length; i++) {
          const expected = pattern[i];
          if (expected !== null && expected !== undefined) {
            if (!topics[i] || topics[i].toLowerCase() !== expected.toLowerCase()) {
              return false;
            }
          }
        }

        return true;
      },

      // ========== BLOCKCHAIN-SPECIFIC OPERATORS ==========

      /**
       * Check if transaction is contract creation
       * @example {field: "transaction.to", operator: "isContractCreation"}
       */
      isContractCreation: (toAddress) => {
        return toAddress === null || toAddress === undefined || toAddress === '0x';
      },

      /**
       * Check if transaction is to a contract (requires provider)
       * @example {field: "transaction.to", operator: "isContract", value: true}
       */
      isContract: async (address, shouldBeContract) => {
        if (!this.provider || !address) return false;

        try {
          const code = await this.provider.getCode(address);
          const isContract = code !== '0x' && code !== '0x0';
          return shouldBeContract ? isContract : !isContract;
        } catch {
          return false;
        }
      },

      // ========== COMPOSITE OPERATORS ==========

      /**
       * Logical AND between multiple conditions
       * @example {operator: "and", value: [{field: "...", operator: "..."}, {...}]}
       */
      and: async (transaction, conditions) => {
        for (const condition of conditions) {
          if (!(await this._evaluateCondition(condition, transaction))) {
            return false;
          }
        }
        return true;
      },

      /**
       * Logical OR between multiple conditions
       */
      or: async (transaction, conditions) => {
        for (const condition of conditions) {
          if (await this._evaluateCondition(condition, transaction)) {
            return true;
          }
        }
        return false;
      },

      /**
       * Boolean equality
       */
      boolEq: (a, b) => {
        return !!a === !!b;
      },

      /**
       * Logical NOT
       */
      not: async (transaction, condition) => {
        return !(await this._evaluateCondition(condition, transaction));
      },
    };

    // Field resolvers
    this.fieldResolvers = {
      // Transaction fields
      'transaction.hash': (tx) => tx.hash,
      'transaction.from': (tx) => tx.from,
      'transaction.to': (tx) => tx.to,
      'transaction.value': (tx) => tx.value,
      'transaction.input': (tx) => tx.data || tx.input,
      'transaction.gasPrice': (tx) => tx.gasPrice,
      'transaction.gasLimit': (tx) => tx.gasLimit,
      'transaction.nonce': (tx) => tx.nonce,
      'transaction.methodSignature': (tx) => {
        const input = tx.data || tx.input;
        return input && input.length >= 10 ? input.slice(0, 10) : null;
      },

      // Block fields
      'block.number': (tx) => tx.blockNumber,
      'block.timestamp': (tx) => tx.timestamp,
      'block.hash': (tx) => tx.blockHash,
      'block.miner': (tx) => tx.miner,

      // Receipt fields
      'receipt.status': (tx) => tx.receipt?.status,
      'receipt.gasUsed': (tx) => tx.receipt?.gasUsed,
      'receipt.logsCount': (tx) => tx.logs?.length || 0,
      'receipt.contractAddress': (tx) => tx.receipt?.contractAddress,

      // Log fields
      'log.count': (tx) => tx.logs?.length || 0,
      'log.topics': (tx, logIndex = 0) => tx.logs?.[logIndex]?.topics,
      'log.address': (tx, logIndex = 0) => tx.logs?.[logIndex]?.address,
      'log.data': (tx, logIndex = 0) => tx.logs?.[logIndex]?.data || tx.logs?.[logIndex]?.input,

      // Derived fields
      isContractCreation: (tx) => !tx.to,
      isContractCall: (tx) => tx.to && (tx.data || tx.input)?.length > 2,
      isETHTransfer: (tx) => {
        const val = this._toBigInt(tx.value);
        const hasNoData = !tx.data || tx.data === '0x' || tx.data === '0x0';
        return val > 0n && hasNoData;
      },
    };
  }

  setProvider(provider) {
    this.provider = provider;
  }

  // ========== UTILITY METHODS ==========

  _toBigInt(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === 'bigint') return value;
    if (typeof value === 'number') return BigInt(Math.floor(value));
    if (typeof value === 'string') {
      try {
        // Remove commas, spaces, and convert to lowercase
        const clean = value.replace(/[,\s]/g, '').toLowerCase();

        if (clean.startsWith('0x')) {
          return BigInt(clean);
        }

        // Check if it's a valid decimal number
        if (!/^-?\d+$/.test(clean)) {
          throw new Error('Invalid number format');
        }

        return BigInt(clean);
      } catch {
        return null;
      }
    }
    return null;
  }

  _compareBigInt(a, b, operator) {
    const aVal = this._toBigInt(a);
    const bVal = this._toBigInt(b);

    if (aVal === null || bVal === null) return false;

    switch (operator) {
      case '=':
        return aVal === bVal;
      case '>':
        return aVal > bVal;
      case '>=':
        return aVal >= bVal;
      case '<':
        return aVal < bVal;
      case '<=':
        return aVal <= bVal;
      default:
        return false;
    }
  }

  _getFieldValue(fieldPath, transaction, params = {}) {
    const resolver = this.fieldResolvers[fieldPath];
    if (!resolver) {
      // Check if it's a dynamic log field
      if (fieldPath.startsWith('log.') && fieldPath.includes('[')) {
        const match = fieldPath.match(/^log\.(\w+)\[(\d+)\]$/);
        if (match) {
          const [, field, index] = match;
          const logIndex = parseInt(index);
          switch (field) {
            case 'topics':
              return transaction.logs?.[logIndex]?.topics;
            case 'address':
              return transaction.logs?.[logIndex]?.address;
            case 'data':
              return transaction.logs?.[logIndex]?.data;
          }
        }
      }
      console.warn(`No resolver found for field: ${fieldPath}`);
      return null;
    }

    try {
      const value = resolver(transaction, params);
      return value;
    } catch (error) {
      logger.error(`Error resolving field ${fieldPath}:`, error);
      return null;
    }
  }

  async _evaluateCondition(condition, transaction) {
    const { field, operator, value, logIndex } = condition;

    // Special handling for operators that don't need field
    if (operator === 'hasEvent') {
      return this.operators.hasEvent(transaction, value);
    }

    if (operator === 'isContract' && this.provider) {
      const fieldValue = this._getFieldValue(field, transaction, { logIndex });
      return await this.operators.isContract(fieldValue, value);
    }

    if (operator === 'hasConfirmations') {
      return this.operators.hasConfirmations(transaction, value);
    }

    if (operator === 'and' || operator === 'or' || operator === 'not') {
      return await this.operators[operator](transaction, value);
    }

    // For field-based conditions
    const fieldValue = this._getFieldValue(field, transaction, { logIndex });

    const operatorFn = this.operators[operator];
    if (!operatorFn) {
      logger.warn(`Unknown operator: ${operator}`);
      return false;
    }

    try {
      const result = operatorFn(fieldValue, value);
      console.log(`Evaluating ${field} (${fieldValue}) ${operator} ${value} => ${result}`);
      return result;
    } catch (error) {
      logger.error(`Error evaluating condition ${field} ${operator} ${value}:`, error);
      return false;
    }
  }

  // ========== PUBLIC METHODS ==========

  /**
   * Check if rule is active (time-based)
   */
  isRuleActive(rule, currentTime = Date.now()) {
    if (rule.isActive === false) return false;

    if (rule.activeFrom) {
      const activeFrom = new Date(rule.activeFrom).getTime();
      if (currentTime < activeFrom) return false;
    }

    if (rule.activeUntil) {
      const activeUntil = new Date(rule.activeUntil).getTime();
      if (currentTime > activeUntil) return false;
    }

    return true;
  }

  /**
   * Evaluate transaction against a rule
   */
  async evaluate(transaction, rule) {
    if (!this.isRuleActive(rule)) {
      logger.debug(`Rule ${rule.id} is not active`);
      return false;
    }

    const config = rule.config || rule;

    try {
      // Legacy format support
      if (config.transactionCriteria || config.eventCriteria || config.blockCriteria) {
        return this._evaluateLegacyRule(transaction, config);
      }

      // New format with groups
      if (config.groups) {
        for (const group of config.groups) {
          const groupResult = await this._evaluateGroup(group, transaction);
          if (!groupResult) return false;
        }
        return true;
      }

      // Simple conditions array
      if (config.conditions) {
        for (const condition of config.conditions) {
          const conditionResult = await this._evaluateCondition(condition, transaction);
          console.log(
            `[CONFIG_EVAL] Rule ${rule.id} condition check:`,
            condition,
            `Result: ${conditionResult}`,
          );
          if (!conditionResult) return false;
        }
        return true;
      }

      return false;
    } catch (error) {
      logger.error(`Error evaluating rule ${rule.id}:`, error);
      return false;
    }
  }

  async _evaluateGroup(group, transaction) {
    const { type = 'AND', conditions } = group;

    if (!conditions || conditions.length === 0) return true;

    if (type === 'AND') {
      for (const condition of conditions) {
        if (!(await this._evaluateCondition(condition, transaction))) {
          return false;
        }
      }
      return true;
    }

    if (type === 'OR') {
      for (const condition of conditions) {
        if (await this._evaluateCondition(condition, transaction)) {
          return true;
        }
      }
      return false;
    }

    if (type === 'NOT') {
      for (const condition of conditions) {
        if (await this._evaluateCondition(condition, transaction)) {
          return false;
        }
      }
      return true;
    }

    return false;
  }

  /**
   * Find all matching rules for a transaction
   */
  async findMatchingRules(transaction, rules) {
    const matchingRules = [];
    const sortedRules = [...rules].sort((a, b) => (b.priority || 0) - (a.priority || 0));

    for (const rule of sortedRules) {
      if (await this.evaluate(transaction, rule)) {
        matchingRules.push(rule);
        if (rule.stopOnMatch) break;
      }
    }

    return matchingRules;
  }

  /**
   * Validate rule configuration
   */
  validateRule(rule) {
    const errors = [];

    // Basic fields check (only if it looks like a full rule object)
    if (rule.id !== undefined || rule.name !== undefined) {
      if (!rule.id && !rule.name) {
        errors.push('Rule must have id or name');
      }
    }

    if (rule.requiredConfirmations !== undefined) {
      if (!Number.isInteger(rule.requiredConfirmations) || rule.requiredConfirmations < 0) {
        errors.push('requiredConfirmations must be a positive integer');
      }
    }

    const validateConditions = (conditions) => {
      if (!conditions) return;
      for (const condition of conditions) {
        if (!this.operators[condition.operator]) {
          errors.push(`Invalid operator: ${condition.operator}`);
        }
      }
    };

    const validateGroups = (groups) => {
      if (!groups) return;
      for (const group of groups) {
        if (group.conditions) {
          validateConditions(group.conditions);
        }
        // Recursive group validation if needed (though structure currently flat groups array in main rule)
      }
    };

    // Validate operators
    if (rule.conditions) {
      validateConditions(rule.conditions);
    }

    if (rule.groups) {
      validateGroups(rule.groups);
    }

    // Legacy support
    if (rule.criteria) {
      // Basic check for legacy structure
      const { transaction, event, block } = rule.criteria;
      if (!transaction && !event && !block) {
        errors.push('Legacy criteria must have transaction, event or block section');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Legacy format support
  _evaluateLegacyRule(transaction, rule) {
    // Simplified legacy evaluation
    let matches = true;

    if (rule.transactionCriteria) {
      const tc = rule.transactionCriteria;
      if (tc.toAddress && !this.operators.addressEq(transaction.to, tc.toAddress)) {
        matches = false;
      }
      if (tc.fromAddress && !this.operators.addressEq(transaction.from, tc.fromAddress)) {
        matches = false;
      }
      if (tc.minValueWei && !this.operators.numGte(transaction.value, tc.minValueWei)) {
        matches = false;
      }
      if (tc.maxValueWei && !this.operators.numLte(transaction.value, tc.maxValueWei)) {
        matches = false;
      }
    }

    return matches;
  }
}

export default new FilterEngine();
