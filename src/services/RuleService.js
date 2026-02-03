import { models } from '../config/database.js';
import { validateRuleConfig } from '../utils/ruleValidator.js';
import logger from '../utils/logger.js';

const { Rule } = models;

let cachedRules = [];

export const RuleService = {
  async loadRules() {
    cachedRules = await Rule.findAll({
      where: { isActive: true },
      order: [['priority', 'ASC']]
    });
    logger.info(`Loaded ${cachedRules.length} active rules into memory:`);
    cachedRules.forEach(r => logger.info(`  - ${r.name} (${r.id})`));
  },

  getActiveRules() {
    return cachedRules;
  },

  async create(data) {
    validateRuleConfig(data.config);

    const rule = await Rule.create(data);
    await this.loadRules();
    return rule;
  },

  async update(id, data) {
    if (data.config) {
      validateRuleConfig(data.config);
    }

    await Rule.update(data, { where: { id } });
    await this.loadRules();
    return this.getById(id);
  },

  async remove(id) {
    await Rule.destroy({ where: { id } });
    await this.loadRules();
  },

  getAll(filters) {
    const where = {};
    if (filters?.active !== undefined) {
      where.isActive = filters.active === 'true';
    }
    return Rule.findAll({ where });
  },

  getById(id) {
    return Rule.findByPk(id);
  }
};
