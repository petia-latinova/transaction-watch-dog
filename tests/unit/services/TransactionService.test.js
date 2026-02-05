import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// -------------------------
// MOCKS
// -------------------------
jest.unstable_mockModule('../../../src/config/database.js', () => ({
  models: {
    Transaction: {
      create: jest.fn(),
      findAndCountAll: jest.fn(),
    },
    Rule: {},
  },
}));

// -------------------------
// IMPORTS
// -------------------------
const { default: TransactionService } = await import('../../../src/services/TransactionService.js');
const { models } = await import('../../../src/config/database.js');

// -------------------------
// TEST SUITE
// -------------------------
describe('TransactionService – Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // -------------------------
  // CREATE FROM EVENT
  // -------------------------
  test('createFromEvent should create a transaction in DB with pending status', async () => {
    const mockTx = {
      hash: '0x123',
      from: '0xfrom',
      to: '0xto',
      value: 1000n,
      gasPrice: 20n,
      nonce: 5,
      data: '0xdata',
      index: 1,
    };
    const mockRule = {
      id: 'rule-id',
      config: { requiredConfirmations: 12 },
    };
    const mockBlock = {
      number: 100,
      hash: '0x000',
      timestamp: 1609459200,
    };

    const result = await TransactionService.createFromEvent(mockTx, mockRule, mockBlock);

    expect(models.Transaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ruleId: 'rule-id',
        transactionHash: '0x123',
        blockNumber: 100,
        blockHash: '0x000',
        transactionIndex: 1,
        fromAddress: '0xfrom',
        toAddress: '0xto',
        value: '1000',
        gasPrice: '20',
        inputData: '0xdata',
        nonce: 5,
        timestamp: new Date(mockBlock.timestamp * 1000),
        transactionData: mockTx,
        matchStatus: 'pending',
        requiredConfirmations: 12,
      }),
    );
  });

  test('createFromEvent defaults to confirmed if no confirmations required', async () => {
    const mockTx = { hash: '0xabc' };
    const mockRule = { id: 'r1', config: {} };
    const mockBlock = { number: 1, timestamp: 0 };

    await TransactionService.createFromEvent(mockTx, mockRule, mockBlock);

    expect(models.Transaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        matchStatus: 'confirmed',
        requiredConfirmations: 0,
      }),
    );
  });

  test('createFromEvent handles missing optional fields', async () => {
    const mockTx = { hash: '0xabc' }; // missing to, value, gasPrice, nonce, index, input/data
    const mockRule = { id: 'r2', config: {} };
    const mockBlock = { number: 2, timestamp: 0 };

    await TransactionService.createFromEvent(mockTx, mockRule, mockBlock);

    expect(models.Transaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        toAddress: null,
        value: '0',
        gasPrice: '0',
        nonce: 0,
        transactionIndex: 0,
        inputData: '0x',
      }),
    );
  });

  // -------------------------
  // GET ALL
  // -------------------------
  test('getAll returns paginated transactions with filters', async () => {
    models.Transaction.findAndCountAll.mockResolvedValue({
      count: 3,
      rows: [{ id: 'tx-1' }, { id: 'tx-2' }, { id: 'tx-3' }],
    });

    const options = {
      page: 2,
      limit: 2,
      sortBy: 'timestamp',
      sortOrder: 'asc',
      transactionHash: '0xhash',
      fromAddress: '0xFROM',
      toAddress: '0xTO',
      status: 'success',
      blockNumber: 42,
      ruleId: 'rule-123',
    };

    const result = await TransactionService.getAll(options);

    expect(models.Transaction.findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({
        limit: 2,
        offset: 2,
        where: {
          transactionHash: '0xhash',
          fromAddress: '0xfrom',
          toAddress: '0xto',
          status: 'success',
          blockNumber: 42,
          ruleId: 'rule-123',
          matchStatus: 'confirmed',
        },
        order: [['timestamp', 'ASC']],
        include: expect.any(Array),
      }),
    );

    expect(result.data).toHaveLength(3);
    expect(result.pagination.totalItems).toBe(3);
    expect(result.pagination.totalPages).toBe(2); // 3 items / 2 per page = 2 pages
    expect(result.pagination.currentPage).toBe(2);
    expect(result.pagination.itemsPerPage).toBe(2);
  });

  test('getAll uses defaults when no options provided', async () => {
    models.Transaction.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });

    const result = await TransactionService.getAll();

    expect(models.Transaction.findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({
        limit: 10,
        offset: 0,
        where: { matchStatus: 'confirmed' },
        order: [['timestamp', 'DESC']],
      }),
    );

    expect(result.data).toHaveLength(0);
    expect(result.pagination.totalItems).toBe(0);
    expect(result.pagination.totalPages).toBe(0);
    expect(result.pagination.currentPage).toBe(1);
    expect(result.pagination.itemsPerPage).toBe(10);
  });
});
