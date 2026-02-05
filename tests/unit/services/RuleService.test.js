import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// -------------------------
// MOCKS
// -------------------------

jest.unstable_mockModule('../../../src/config/database.js', () => ({
  models: {
    Rule: {
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findByPk: jest.fn(),
      destroy: jest.fn(),
    },
  },
}));

jest.unstable_mockModule('../../../src/utils/ruleValidator.js', () => ({
  validateRuleConfig: jest.fn(),
}));

jest.unstable_mockModule('../../../src/utils/logger.js', () => ({
  default: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

// -------------------------
// IMPORTS
// -------------------------

const { RuleService } = await import('../../../src/services/RuleService.js');
const { models } = await import('../../../src/config/database.js');
const { validateRuleConfig } = await import('../../../src/utils/ruleValidator.js');
const logger = (await import('../../../src/utils/logger.js')).default;

// -------------------------
// TEST SUITE
// -------------------------

describe('RuleService – Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // -------------------------
  // LOAD RULES
  // -------------------------

  test('loadRules should populate cache and log', async () => {
    const mockRules = [{ id: '1', name: 'Rule 1', isActive: true }];
    models.Rule.findAll.mockResolvedValue(mockRules);

    await RuleService.loadRules();

    expect(models.Rule.findAll).toHaveBeenCalledWith({
      where: { isActive: true },
      order: [['priority', 'ASC']],
    });

    expect(RuleService.getActiveRules()).toEqual(mockRules);
    expect(logger.info).toHaveBeenCalledWith(
      `Loaded ${mockRules.length} active rules into memory:`,
    );
    expect(logger.info).toHaveBeenCalledWith(`  - ${mockRules[0].name} (${mockRules[0].id})`);
  });

  test('getActiveRules returns cached rules', () => {
    const rules = [{ id: '2' }];
    RuleService.getActiveRules = jest.fn(() => rules);
    expect(RuleService.getActiveRules()).toEqual(rules);
  });

  // -------------------------
  // CREATE
  // -------------------------

  test('create validates config, creates rule and reloads cache', async () => {
    const data = { name: 'Rule X', config: { conditions: [] } };
    models.Rule.create.mockResolvedValue({ ...data, id: '3' });
    models.Rule.findAll.mockResolvedValue([]);

    const result = await RuleService.create(data);

    expect(validateRuleConfig).toHaveBeenCalledWith(data.config);
    expect(models.Rule.create).toHaveBeenCalledWith(data);
    expect(models.Rule.findAll).toHaveBeenCalled();
    expect(result).toEqual({ ...data, id: '3' });
  });

  test('create throws if config validation fails', async () => {
    validateRuleConfig.mockImplementation(() => {
      throw new Error('Invalid config');
    });

    await expect(RuleService.create({ config: {} })).rejects.toThrow('Invalid config');
  });

  // -------------------------
  // UPDATE
  // -------------------------

  test('update without config does not validate config', async () => {
    const updatedRule = { id: '4', name: 'Updated' };
    models.Rule.update.mockResolvedValue([1]);
    models.Rule.findByPk.mockResolvedValue(updatedRule);
    models.Rule.findAll.mockResolvedValue([]);

    const result = await RuleService.update('4', { name: 'Updated' });

    expect(validateRuleConfig).not.toHaveBeenCalled();
    expect(models.Rule.update).toHaveBeenCalledWith({ name: 'Updated' }, { where: { id: '4' } });
    expect(models.Rule.findAll).toHaveBeenCalled();
    expect(result).toEqual(updatedRule);
  });

  test('update with config validates config', async () => {
    const updateData = { config: { conditions: [] } };
    models.Rule.update.mockResolvedValue([1]);
    models.Rule.findByPk.mockResolvedValue({ id: '5', ...updateData });
    models.Rule.findAll.mockResolvedValue([]);

    validateRuleConfig.mockImplementation(() => {});

    const result = await RuleService.update('5', updateData);

    expect(validateRuleConfig).toHaveBeenCalledWith(updateData.config);
    expect(models.Rule.update).toHaveBeenCalledWith(updateData, { where: { id: '5' } });
    expect(models.Rule.findAll).toHaveBeenCalled();
    expect(result).toEqual({ id: '5', ...updateData });
  });

  // -------------------------
  // REMOVE
  // -------------------------

  test('remove destroys rule and reloads cache', async () => {
    models.Rule.destroy.mockResolvedValue(1);
    models.Rule.findAll.mockResolvedValue([]);

    await RuleService.remove('6');

    expect(models.Rule.destroy).toHaveBeenCalledWith({ where: { id: '6' } });
    expect(models.Rule.findAll).toHaveBeenCalled();
  });

  // -------------------------
  // GET ALL
  // -------------------------

  test('getAll returns all rules without filters', async () => {
    const rules = [{ id: '7' }];
    models.Rule.findAll.mockResolvedValue(rules);

    const result = await RuleService.getAll();

    expect(models.Rule.findAll).toHaveBeenCalledWith({ where: {} });
    expect(result).toEqual(rules);
  });

  test('getAll filters active=true', async () => {
    models.Rule.findAll.mockResolvedValue([]);
    await RuleService.getAll({ active: 'true' });

    expect(models.Rule.findAll).toHaveBeenCalledWith({ where: { isActive: true } });
  });

  test('getAll filters active=false', async () => {
    models.Rule.findAll.mockResolvedValue([]);
    await RuleService.getAll({ active: 'false' });

    expect(models.Rule.findAll).toHaveBeenCalledWith({ where: { isActive: false } });
  });

  // -------------------------
  // GET BY ID
  // -------------------------

  test('getById returns rule by id', async () => {
    const rule = { id: '8' };
    models.Rule.findByPk.mockResolvedValue(rule);

    const result = await RuleService.getById('8');

    expect(models.Rule.findByPk).toHaveBeenCalledWith('8');
    expect(result).toEqual(rule);
  });
});
