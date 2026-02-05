import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// Mock logger
jest.unstable_mockModule('../../../src/utils/logger.js', () => ({
  default: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock database models
jest.unstable_mockModule('../../../src/config/database.js', () => ({
  models: {
    Transaction: {
      findAll: jest.fn(),
    },
  },
}));

// Import mocks
const logger = (await import('../../../src/utils/logger.js')).default;
const { models } = await import('../../../src/config/database.js');
const ConfirmationServiceModule = await import('../../../src/services/ConfirmationService.js');
const ConfirmationService = ConfirmationServiceModule.default;

describe('ConfirmationService', () => {
  let mockProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    mockProvider = {
      getTransaction: jest.fn(),
      getTransactionReceipt: jest.fn(),
    };
    ConfirmationService.setProvider(mockProvider);
  });

  describe('validateTransaction', () => {
    test('returns "reorged" if transaction not found', async () => {
      mockProvider.getTransaction.mockResolvedValue(null);
      const result = await ConfirmationService.validateTransaction('0x123');
      expect(result).toBe('reorged');
    });

    test('returns "reorged" if receipt not found', async () => {
      mockProvider.getTransaction.mockResolvedValue({});
      mockProvider.getTransactionReceipt.mockResolvedValue(null);
      const result = await ConfirmationService.validateTransaction('0x123');
      expect(result).toBe('reorged');
    });

    test('returns "valid" if transaction and receipt exist', async () => {
      mockProvider.getTransaction.mockResolvedValue({});
      mockProvider.getTransactionReceipt.mockResolvedValue({});
      const result = await ConfirmationService.validateTransaction('0x123');
      expect(result).toBe('valid');
    });

    test('returns "error" on transient RPC error', async () => {
      mockProvider.getTransaction.mockRejectedValue({ message: 'internal error' });
      const result = await ConfirmationService.validateTransaction('0x123');
      expect(result).toBe('error');
    });

    test('returns "error" on transient RPC error with code and message', async () => {
      const transientError = { code: -32000, message: 'internal error' };
      mockProvider.getTransaction.mockRejectedValue(transientError);

      const result = await ConfirmationService.validateTransaction('0x123');
      expect(result).toBe('error');
    });

    test('returns "error" on transient RPC error with code -32000', async () => {
      const transientError = { code: -32000 };
      mockProvider.getTransaction.mockRejectedValue(transientError);

      const result = await ConfirmationService.validateTransaction('0x123');
      expect(result).toBe('error');
    });

    test('covers transient error line with empty message and code', async () => {
      const error = {}; // no message, no code
      mockProvider.getTransaction.mockRejectedValue(error);

      const result = await ConfirmationService.validateTransaction('0x123');
      expect(result).toBe('error');
    });

    test('logs and returns "error" on unknown RPC error', async () => {
      const error = new Error('some RPC failure');
      mockProvider.getTransaction.mockRejectedValue(error);
      const result = await ConfirmationService.validateTransaction('0x123');
      expect(result).toBe('error');
      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('RPC error validating transaction'),
        error,
      );
    });
  });

  describe('updatePendingTransactions', () => {
    test('does nothing if provider not set', async () => {
      ConfirmationService.setProvider(null);
      await ConfirmationService.updatePendingTransactions(100);
      // Nothing should be called
      expect(models.Transaction.findAll).not.toHaveBeenCalled();
    });

    test('skips transactions that have not enough confirmations', async () => {
      const txs = [{ blockNumber: 95, requiredConfirmations: 10, transactionHash: '0x1' }];
      models.Transaction.findAll.mockResolvedValue(txs);
      await ConfirmationService.updatePendingTransactions(100);
      // It should skip and not call update/destroy
      expect(mockProvider.getTransaction).not.toHaveBeenCalled();
    });

    test('confirms valid transactions', async () => {
      const txs = [
        {
          blockNumber: 90,
          requiredConfirmations: 5,
          transactionHash: '0xabc',
          update: jest.fn(),
        },
      ];
      models.Transaction.findAll.mockResolvedValue(txs);
      mockProvider.getTransaction.mockResolvedValue({});
      mockProvider.getTransactionReceipt.mockResolvedValue({});
      await ConfirmationService.updatePendingTransactions(100);

      expect(txs[0].update).toHaveBeenCalledWith(
        expect.objectContaining({ matchStatus: 'confirmed' }),
      );
      expect(logger.info).toHaveBeenCalledWith(expect.stringContaining('0xabc confirmed'));
    });

    test('removes reorged transactions', async () => {
      const txs = [
        {
          blockNumber: 90,
          requiredConfirmations: 5,
          transactionHash: '0xdef',
          destroy: jest.fn(),
        },
      ];
      models.Transaction.findAll.mockResolvedValue(txs);
      mockProvider.getTransaction.mockResolvedValue(null); // triggers reorged

      await ConfirmationService.updatePendingTransactions(100);

      expect(txs[0].destroy).toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Detected for 0xdef'));
    });

    test('catches and logs errors for individual transactions', async () => {
      const txs = [
        {
          blockNumber: 90,
          requiredConfirmations: 5,
          transactionHash: '0xerror',
          update: jest.fn(),
          destroy: jest.fn(),
        },
      ];
      models.Transaction.findAll.mockResolvedValue(txs);
      mockProvider.getTransaction.mockRejectedValue(new Error('fail'));

      await ConfirmationService.updatePendingTransactions(100);

      // Neither update nor destroy called
      expect(txs[0].update).not.toHaveBeenCalled();
      expect(txs[0].destroy).not.toHaveBeenCalled();
      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('RPC error validating transaction'), // match actual prefix
        expect.any(Error),
      );
    });

    test('handles exception when destroying a reorged transaction', async () => {
      const txs = [
        {
          blockNumber: 90,
          requiredConfirmations: 5,
          transactionHash: '0xdef',
          destroy: jest.fn().mockRejectedValue(new Error('destroy failed')), // 🚨 throw on destroy
        },
      ];

      models.Transaction.findAll.mockResolvedValue(txs);
      mockProvider.getTransaction.mockResolvedValue(null); // triggers reorged

      await ConfirmationService.updatePendingTransactions(100);

      // destroy should have been called
      expect(txs[0].destroy).toHaveBeenCalled();
    });
  });
});
