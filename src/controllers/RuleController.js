import { RuleService } from '../services/RuleService.js';

export const RuleController = {
  async create(req, res) {
    const rule = await RuleService.create(req.body);
    res.status(201).json(rule);
  },

  async getAll(req, res) {
    const rules = await RuleService.getAll(req.query);
    res.json(rules);
  },

  async getOne(req, res) {
    const rule = await RuleService.getById(req.params.id);
    res.json(rule);
  },

  async update(req, res) {
    const rule = await RuleService.update(req.params.id, req.body);
    res.json(rule);
  },

  async remove(req, res) {
    console.log(`[API] DELETE /api/rules/${req.params.id}`);
    await RuleService.remove(req.params.id);
    res.status(204).end();
  }
};

export default RuleController;
