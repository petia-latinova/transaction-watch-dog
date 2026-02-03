import TransactionService from '../services/TransactionService.js';

export const TransactionsController = {
  async getAll(req, res) {
    const transactions = await TransactionService.getAll(req.query);
    res.json(transactions);
  },
};

export default TransactionsController;
