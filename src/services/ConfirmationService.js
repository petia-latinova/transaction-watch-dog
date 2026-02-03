import logger from '../utils/logger.js';

import { models } from '../config/database.js';

class ConfirmationService {
  constructor() {
    this.db = models;
    this.provider = null;
  }

  setProvider(provider) {
    this.provider = provider;
  }

  async updatePendingTransactions(currentBlock) {
    if (!this.provider) return;

    // Find pending transactions that need updating
    const pendingTxs = await this.db.Transaction.findAll({
      where: {
        matchStatus: 'pending'
      }
    });

    for (const tx of pendingTxs) {
      try {
        const confirmations = currentBlock - tx.blockNumber;

        // Ensure we don't process confirm=0 in the same block for safety
        if (confirmations < tx.requiredConfirmations) continue;

        // Double-check transaction is still valid
        const validationResult = await this.validateTransaction(tx.transactionHash);

        if (validationResult === 'valid') {
          await tx.update({
            matchStatus: 'confirmed',
            updatedAt: new Date()
          });
          logger.info(`[CONFIRM] ${tx.transactionHash} confirmed (${confirmations} confirmations)`);
        } else if (validationResult === 'reorged') {
          // Transaction was reorged or invalid
          await tx.destroy();
          logger.warn(`[REORG] Detected for ${tx.transactionHash}, removing from DB`);
        }
        // If result is 'error', we do nothing and keep it pending for next attempt
      } catch (error) {
        logger.error(`Error processing pending transaction ${tx.transactionHash}:`, error);
      }
    }
  }

  async validateTransaction(txHash) {
    try {
      const tx = await this.provider.getTransaction(txHash);
      if (!tx) return 'reorged';

      const receipt = await this.provider.getTransactionReceipt(txHash);
      if (!receipt) return 'reorged';

      return 'valid';
    } catch (error) {
      // Handle known transient RPC errors
      if (error.message?.includes('internal error') || error.code === -32000) {
        return 'error'; // Undetermined, retry later
      }

      logger.error(`RPC error validating transaction ${txHash}:`, error);
      return 'error';
    }
  }
}

export default new ConfirmationService();
