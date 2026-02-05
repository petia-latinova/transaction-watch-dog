import { ethers } from 'ethers';
import FilterEngine from './FilterEngine.js';
import { RuleService } from './RuleService.js';
import TransactionService from './TransactionService.js';
import ConfirmationService from './ConfirmationService.js';
import logger from '../utils/logger.js';

const EthereumMonitor = {
  provider: null,
  reconnectInterval: 5000,

  start() {
    this.connect();
  },

  connect() {
    if (!process.env.INFURA_WS_URL) {
      logger.warn('INFURA_WS_URL is not set. Ethereum monitoring disabled.');
      return;
    }

    try {
      this.provider = new ethers.WebSocketProvider(process.env.INFURA_WS_URL);
      ConfirmationService.setProvider(this.provider);
      FilterEngine.setProvider(this.provider);

      this.provider.on('block', async (blockNumber) => {
        try {
          logger.info(`[BLOCK] Processing block ${blockNumber}...`);
          let block;
          try {
            block = await this.provider.getBlock(blockNumber, true);
          } catch (fetchErr) {
            if (fetchErr.message?.includes('internal error') || fetchErr.code === -32000) {
              logger.warn(
                `[BLOCK_WARN] Transient RPC error fetching block ${blockNumber}. Skipping...`,
              );
              return;
            }
            throw fetchErr; // Re-throw if it's a different error
          }

          if (block) {
            // Ethers v6: prefetchedTransactions contains the full objects if second param was true
            let transactions = block.prefetchedTransactions || [];

            // Fallback for providers that don't support prefetching in getBlock
            if (transactions.length === 0 && block.transactions.length > 0) {
              logger.info(
                `[FETCH] Block ${blockNumber} has ${block.transactions.length} transaction hashes. Resolving...`,
              );
              const txs = await Promise.all(
                block.transactions.map(async (hash) => {
                  try {
                    return await this.provider.getTransaction(hash);
                  } catch (e) {
                    // Ignore internal errors (often transient)
                    if (!e.message.includes('internal error')) {
                      logger.error(`[ERROR] Failed to fetch transaction ${hash}:`, e.message);
                    }
                    return null;
                  }
                }),
              );
              transactions = txs.filter((t) => t !== null);
            }

            if (transactions.length > 0) {
              logger.info(
                `[PROCESS] Block ${blockNumber}: processing ${transactions.length} transactions.`,
              );
            }

            // Get active rules
            const rules = await RuleService.getActiveRules();

            if (rules.length === 0) {
              logger.info(`[RULES] No active rules to evaluate for block ${blockNumber}.`);
            } else if (transactions.length > 0) {
              logger.info(
                `[RULES] Evaluating ${rules.length} active rules against ${transactions.length} transactions.`,
              );
            }

            for (const tx of transactions) {
              // Enhance tx with timestamp from block for accurate rule checking if needed
              tx.timestamp = block.timestamp;

              for (const rule of rules) {
                try {
                  const isMatch = await FilterEngine.evaluate(tx, rule);

                  if (isMatch) {
                    logger.info(
                      `[MATCH] Transaction ${tx.hash} matched rule "${rule.name}" (${rule.id})`,
                    );
                    try {
                      await TransactionService.createFromEvent(tx, rule, block);
                      logger.info(`[SAVE] Transaction ${tx.hash} saved to database.`);
                    } catch (saveErr) {
                      logger.error(`[SAVE_ERROR] Failed to save transaction ${tx.hash}:`, saveErr);
                    }
                  }
                } catch (evalErr) {
                  logger.error(`[EVAL_ERROR] Rule ${rule.id} on tx ${tx.hash}:`, evalErr);
                }
              }
            }
          } else {
            logger.info(`[BLOCK] Block ${blockNumber} is null.`);
          }

          await ConfirmationService.updatePendingTransactions(blockNumber);
        } catch (error) {
          logger.error(`[BLOCK_ERROR] Error processing block ${blockNumber}:`, error);
        }
      });

      this.provider.websocket.onclose = () => {
        logger.error('WebSocket connection closed. Reconnecting in 5s...');
        setTimeout(() => this.connect(), this.reconnectInterval);
      };

      this.provider.websocket.onerror = (error) => {
        logger.error('WebSocket error:', error);
      };

      logger.info('Ethereum Monitor started.');
    } catch (error) {
      logger.error('Failed to connect to Ethereum provider:', error);
      setTimeout(() => this.connect(), this.reconnectInterval);
    }
  },
};

export default EthereumMonitor;
