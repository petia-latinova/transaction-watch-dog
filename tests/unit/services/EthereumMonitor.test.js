import { jest, describe, test, expect, beforeEach, afterEach } from '@jest/globals';

// -------------------------
// MOCK MODULES
// -------------------------
jest.unstable_mockModule('../../../src/services/FilterEngine.js', () => ({
  default: { evaluate: jest.fn(), setProvider: jest.fn() },
}));

jest.unstable_mockModule('../../../src/services/RuleService.js', () => ({
  RuleService: { getActiveRules: jest.fn() },
}));

jest.unstable_mockModule('../../../src/services/TransactionService.js', () => ({
  default: { createFromEvent: jest.fn() },
}));

jest.unstable_mockModule('../../../src/services/ConfirmationService.js', () => ({
  default: { setProvider: jest.fn(), updatePendingTransactions: jest.fn() },
}));

let blockCallback = null;
let websocketMock = {};
jest.unstable_mockModule('ethers', () => {
  return {
    ethers: {
      WebSocketProvider: jest.fn().mockImplementation(() => {
        websocketMock = { onclose: jest.fn(), onerror: jest.fn() };
        return {
          on: (event, cb) => {
            if (event === 'block') blockCallback = cb;
          },
          getBlock: jest.fn(),
          getTransaction: jest.fn(),
          websocket: websocketMock,
        };
      }),
    },
  };
});

// -------------------------
// IMPORT MODULES AFTER MOCKS
// -------------------------
const { default: EthereumMonitor } = await import('../../../src/services/EthereumMonitor.js');
const FilterEngine = (await import('../../../src/services/FilterEngine.js')).default;
const { RuleService } = await import('../../../src/services/RuleService.js');
const TransactionService = (await import('../../../src/services/TransactionService.js')).default;
const ConfirmationService = (await import('../../../src/services/ConfirmationService.js')).default;
const { ethers } = await import('ethers');

// -------------------------
// TESTS
// -------------------------
describe('EthereumMonitor – Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.INFURA_WS_URL = 'wss://fake';
    blockCallback = null;
  });

  afterEach(() => {
    delete process.env.INFURA_WS_URL;
  });

  test('start should call connect', () => {
    const spy = jest.spyOn(EthereumMonitor, 'connect');
    EthereumMonitor.start();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  test('connect disables if INFURA_WS_URL is missing', async () => {
    delete process.env.INFURA_WS_URL;
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await EthereumMonitor.connect();
    expect(warnSpy).toHaveBeenCalledWith('INFURA_WS_URL is not set. Ethereum monitoring disabled.');
    warnSpy.mockRestore();
  });

  test('connect sets provider and calls setProvider on services', async () => {
    await EthereumMonitor.connect();
    expect(ethers.WebSocketProvider).toHaveBeenCalledWith(process.env.INFURA_WS_URL);
    expect(ConfirmationService.setProvider).toHaveBeenCalledWith(EthereumMonitor.provider);
    expect(FilterEngine.setProvider).toHaveBeenCalledWith(EthereumMonitor.provider);
  });

  test('handles provider getBlock error with transient internal error', async () => {
    await EthereumMonitor.connect();
    EthereumMonitor.provider.getBlock.mockRejectedValue({ message: 'internal error' });

    await blockCallback(1); // trigger block event
  });

  test('handles provider getBlock error with unknown error', async () => {
    await EthereumMonitor.connect();
    EthereumMonitor.provider.getBlock.mockRejectedValue({ message: 'unknown' });

    await blockCallback(1); // trigger block event
  });

  test('handles block with null transactions', async () => {
    await EthereumMonitor.connect();
    const block = { prefetchedTransactions: [], transactions: [], timestamp: 1000 };
    EthereumMonitor.provider.getBlock.mockResolvedValue(block);
    RuleService.getActiveRules.mockResolvedValue([]);
    ConfirmationService.updatePendingTransactions.mockResolvedValue();

    await blockCallback(1);

    expect(RuleService.getActiveRules).toHaveBeenCalled();
    expect(ConfirmationService.updatePendingTransactions).toHaveBeenCalledWith(1);
  });

  test('handles block with null prefetchedTransactions', async () => {
    await EthereumMonitor.connect();
    const block = { prefetchedTransactions: [], transactions: [{ hash: '0x1' }], timestamp: 1000 };
    EthereumMonitor.provider.getBlock.mockResolvedValue(block);
    RuleService.getActiveRules.mockResolvedValue([]);
    ConfirmationService.updatePendingTransactions.mockResolvedValue();

    await blockCallback(1);

    expect(RuleService.getActiveRules).toHaveBeenCalled();
  });

  test('handles block with null prefetchedTransactions and error', async () => {
    await EthereumMonitor.connect();
    const block = { prefetchedTransactions: [], transactions: [{ hash: '0x1' }], timestamp: 1000 };
    EthereumMonitor.provider.getBlock.mockResolvedValue(block);
    RuleService.getActiveRules.mockResolvedValue([]);
    ConfirmationService.updatePendingTransactions.mockResolvedValue();
    EthereumMonitor.provider.getTransaction.mockRejectedValue(new Error('faild get transactions'));

    await blockCallback(1);

    expect(RuleService.getActiveRules).toHaveBeenCalled();
  });

  test('process transactions and rules with matches and save', async () => {
    await EthereumMonitor.connect();
    const block = { prefetchedTransactions: [{ hash: '0x1' }], transactions: [], timestamp: 1000 };
    EthereumMonitor.provider.getBlock.mockResolvedValue(block);
    const tx = block.prefetchedTransactions[0];
    const rule = { id: 'r1', name: 'Rule 1' };
    RuleService.getActiveRules.mockResolvedValue([rule]);
    FilterEngine.evaluate.mockResolvedValue(true);
    TransactionService.createFromEvent.mockResolvedValue({});
    ConfirmationService.updatePendingTransactions.mockResolvedValue();

    await blockCallback(1);

    expect(FilterEngine.evaluate).toHaveBeenCalledWith(tx, rule);
    expect(TransactionService.createFromEvent).toHaveBeenCalledWith(tx, rule, block);
    expect(ConfirmationService.updatePendingTransactions).toHaveBeenCalledWith(1);
  });

  test('handles evaluate error gracefully', async () => {
    await EthereumMonitor.connect();
    const block = { prefetchedTransactions: [{ hash: '0x2' }], transactions: [], timestamp: 1000 };
    EthereumMonitor.provider.getBlock.mockResolvedValue(block);
    const rule = { id: 'r2', name: 'Rule 2' };
    RuleService.getActiveRules.mockResolvedValue([rule]);
    FilterEngine.evaluate.mockRejectedValue(new Error('Eval failed'));
    ConfirmationService.updatePendingTransactions.mockResolvedValue();

    await blockCallback(2);

    expect(FilterEngine.evaluate).toHaveBeenCalled();
    expect(TransactionService.createFromEvent).not.toHaveBeenCalled();
  });

  test('handles createFromEvent save error gracefully', async () => {
    await EthereumMonitor.connect();
    const block = { prefetchedTransactions: [{ hash: '0x3' }], transactions: [], timestamp: 1000 };
    EthereumMonitor.provider.getBlock.mockResolvedValue(block);
    const rule = { id: 'r3', name: 'Rule 3' };
    RuleService.getActiveRules.mockResolvedValue([rule]);
    FilterEngine.evaluate.mockResolvedValue(true);
    TransactionService.createFromEvent.mockRejectedValue(new Error('DB save failed'));
    ConfirmationService.updatePendingTransactions.mockResolvedValue();

    await blockCallback(3);

    expect(TransactionService.createFromEvent).toHaveBeenCalled();
  });

  test('handles websocket close and error events', async () => {
    await EthereumMonitor.connect();
    const spyConnect = jest.spyOn(EthereumMonitor, 'connect');

    // Make setTimeout call immediately so we can test connect call
    jest.useFakeTimers();
    websocketMock.onclose();
    jest.runAllTimers(); // immediately run setTimeout callback
    websocketMock.onerror('error'); // still triggers error logging

    expect(spyConnect).toHaveBeenCalledTimes(1);

    spyConnect.mockRestore();
    jest.useRealTimers();
  });

  test('connect retries on general provider error', async () => {
    ethers.WebSocketProvider.mockImplementationOnce(() => {
      throw new Error('connect fail');
    });
    const spyTimeout = jest.spyOn(global, 'setTimeout').mockImplementation((fn) => fn());

    await EthereumMonitor.connect();
    expect(spyTimeout).toHaveBeenCalled();

    spyTimeout.mockRestore();
  });

  test('process transactions and rules continues when the block is null', async () => {
    await EthereumMonitor.connect();

    const block = null;

    EthereumMonitor.provider.getBlock.mockResolvedValue(block);

    await blockCallback(1);

    expect(FilterEngine.evaluate).not.toHaveBeenCalled();
  });
});
