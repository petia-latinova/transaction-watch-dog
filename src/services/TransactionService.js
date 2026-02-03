import { models } from '../config/database.js';

class TransactionService {
  /**
   * Create a new transaction record from a blockchain event/transaction
   * @param {Object} tx The transaction object from provider
   * @param {string} ruleId The ID of the matching rule
   * @param {Object} block The block object
   */
  async createFromEvent(tx, rule, block) {
    const requiredConfirmations = rule.config.requiredConfirmations || 0;

    return models.Transaction.create({
      ruleId: rule.id,
      transactionHash: tx.hash,
      blockNumber: block.number,
      blockHash: block.hash,
      transactionIndex: tx.index || 0,
      fromAddress: tx.from,
      toAddress: tx.to || null,
      value: tx.value?.toString() || '0',
      gasPrice: tx.gasPrice?.toString() || '0',
      inputData: tx.data || tx.input || '0x',
      nonce: tx.nonce || 0,
      timestamp: new Date(block.timestamp * 1000), // block.timestamp is in seconds
      transactionData: tx, // JSON field
      matchStatus: requiredConfirmations > 0 ? 'pending' : 'confirmed',
      requiredConfirmations: requiredConfirmations || 0,
    });
  }

  /**
   * Get all transactions with pagination, filtering and sorting
   * @param {Object} options
   * @param {number} [options.page=1]
   * @param {number} [options.limit=10]
   * @param {string} [options.sortBy='timestamp']
   * @param {string} [options.sortOrder='DESC']
   * @param {Object} [options.filters={}]
   * @returns {Promise<{data: Array, pagination: Object}>}
   */
  async getAll(options = {}) {
    const {
      page = 1,
      limit = 10,
      sortBy = 'timestamp',
      sortOrder = 'DESC',
      ...filters
    } = options;

    const offset = (page - 1) * limit;
    const where = {};

    // Apply filters
    if (filters.transactionHash) {
      where.transactionHash = filters.transactionHash;
    }
    if (filters.fromAddress) {
      where.fromAddress = filters.fromAddress.toLowerCase();
    }
    if (filters.toAddress) {
      where.toAddress = filters.toAddress.toLowerCase();
    }
    if (filters.status) {
      where.status = filters.status;
    }
    if (filters.blockNumber) {
      where.blockNumber = filters.blockNumber;
    }
    if (filters.ruleId) {
      where.ruleId = filters.ruleId;
    }
    // Always filter by confirmed status
    where.matchStatus = 'confirmed';


    const { count, rows } = await models.Transaction.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sortBy, sortOrder.toUpperCase()]],
      include: [
        {
          model: models.Rule,
          as: 'rule',
          attributes: ['id', 'name']
        }
      ]
    });

    return {
      data: rows,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        itemsPerPage: parseInt(limit)
      }
    };
  }
}

export default new TransactionService();
