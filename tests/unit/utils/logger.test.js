import { jest, describe, test, expect, beforeEach, afterEach } from '@jest/globals';

describe('logger', () => {
  // Define mock variables that will be reassigned in tests
  let logMock;
  let createLoggerMock;
  let consoleTransportMock;
  let rotateFileTransportMock;
  let logger;
  let fs;

  beforeEach(async () => {
    // Clear all mocks and reset modules for a clean state
    jest.clearAllMocks();
    jest.resetModules();

    // Default environment variables
    process.env.LOG_TO_FILE = 'false';
    process.env.NODE_ENV = 'production';
    delete process.env.LOG_DIR; // Clear LOG_DIR for default tests

    // Define fresh mocks for each test
    logMock = jest.fn();
    createLoggerMock = jest.fn(() => ({
      log: logMock,
    }));
    consoleTransportMock = jest.fn();
    rotateFileTransportMock = jest.fn();

    // Mock fs module
    jest.unstable_mockModule('fs', () => ({
      existsSync: jest.fn(() => true), // Default: directory exists
      mkdirSync: jest.fn(),
    }));

    // Mock winston module
    jest.unstable_mockModule('winston', () => ({
      default: {
        createLogger: createLoggerMock,
        transports: {
          Console: consoleTransportMock,
          DailyRotateFile: rotateFileTransportMock,
        },
        format: {
          combine: jest.fn(),
          timestamp: jest.fn(),
          printf: jest.fn((fn) => fn),
          colorize: jest.fn(),
        },
      },
    }));

    // Mock winston-daily-rotate-file
    jest.unstable_mockModule('winston-daily-rotate-file', () => ({}));

    // Import the mocked modules
    fs = await import('fs');

    // Import the logger module
    const module = await import('../../../src/utils/logger.js');
    logger = module.default;
  });

  afterEach(() => {
    // Clean up environment variables
    delete process.env.LOG_TO_FILE;
    delete process.env.LOG_DIR;
    delete process.env.NODE_ENV;
  });

  test('creates winston logger with console transport', () => {
    expect(consoleTransportMock).toHaveBeenCalled();
    expect(createLoggerMock).toHaveBeenCalled();
  });

  test('creates log directory when LOG_TO_FILE=true and directory does not exist', async () => {
    // Reset modules to ensure fresh state
    jest.resetModules();

    // Set environment variables
    process.env.LOG_TO_FILE = 'true';
    process.env.LOG_DIR = 'test-logs';

    // Create fresh mocks for this specific test
    const existsSyncMock = jest.fn(() => false);
    const mkdirSyncMock = jest.fn();

    // Mock modules with specific implementations
    jest.unstable_mockModule('fs', () => ({
      existsSync: existsSyncMock,
      mkdirSync: mkdirSyncMock,
    }));

    jest.unstable_mockModule('winston', () => ({
      default: {
        createLogger: jest.fn(() => ({ log: jest.fn() })),
        transports: {
          Console: jest.fn(),
          DailyRotateFile: rotateFileTransportMock,
        },
        format: {
          combine: jest.fn(),
          timestamp: jest.fn(),
          printf: jest.fn((fn) => fn),
          colorize: jest.fn(),
        },
      },
    }));

    jest.unstable_mockModule('winston-daily-rotate-file', () => ({}));

    // Import fs module to get the mocked functions
    const testFs = await import('fs');

    // Import logger - this triggers the directory creation logic
    await import('../../../src/utils/logger.js');

    // Verify the directory creation was attempted
    expect(testFs.existsSync).toHaveBeenCalledWith('test-logs');
    expect(testFs.mkdirSync).toHaveBeenCalledWith('test-logs', { recursive: true });
    expect(rotateFileTransportMock).toHaveBeenCalled();
  });

  test('does not create log directory if it already exists', async () => {
    // Reset modules
    jest.resetModules();

    process.env.LOG_TO_FILE = 'true';
    process.env.LOG_DIR = 'test-logs';

    const existsSyncMock = jest.fn(() => true);
    const mkdirSyncMock = jest.fn();

    jest.unstable_mockModule('fs', () => ({
      existsSync: existsSyncMock,
      mkdirSync: mkdirSyncMock,
    }));

    jest.unstable_mockModule('winston', () => ({
      default: {
        createLogger: jest.fn(() => ({ log: jest.fn() })),
        transports: {
          Console: jest.fn(),
          DailyRotateFile: jest.fn(),
        },
        format: {
          combine: jest.fn(),
          timestamp: jest.fn(),
          printf: jest.fn((fn) => fn),
          colorize: jest.fn(),
        },
      },
    }));

    jest.unstable_mockModule('winston-daily-rotate-file', () => ({}));

    const testFs = await import('fs');
    await import('../../../src/utils/logger.js');

    expect(testFs.existsSync).toHaveBeenCalledWith('test-logs');
    expect(testFs.mkdirSync).not.toHaveBeenCalled();
  });

  test('logger.info calls winston.log with correct arguments', () => {
    logger.info('info message', { foo: 'bar' });
    expect(logMock).toHaveBeenCalledWith('info', 'info message', { data: { foo: 'bar' } });
  });

  test('logger.warn calls winston.log with correct arguments', () => {
    logger.warn('warn message');
    expect(logMock).toHaveBeenCalledWith('warn', 'warn message', { data: undefined });
  });

  test('logger.error calls winston.log with correct arguments', () => {
    const err = new Error('boom');
    logger.error('error message', err);
    expect(logMock).toHaveBeenCalledWith('error', 'error message', { data: err });
  });

  test('logger.debug does NOT log when NODE_ENV is not development', () => {
    logger.debug('debug message');
    expect(logMock).not.toHaveBeenCalled();
  });

  test('includes DailyRotateFile transport when LOG_TO_FILE=true', async () => {
    // Reset modules
    jest.resetModules();

    process.env.LOG_TO_FILE = 'true';
    process.env.LOG_DIR = 'test-logs';

    const rotateFileTransportMock2 = jest.fn();

    jest.unstable_mockModule('fs', () => ({
      existsSync: jest.fn(() => true),
      mkdirSync: jest.fn(),
    }));

    jest.unstable_mockModule('winston', () => ({
      default: {
        createLogger: jest.fn(() => ({ log: jest.fn() })),
        transports: {
          Console: jest.fn(),
          DailyRotateFile: rotateFileTransportMock2,
        },
        format: {
          combine: jest.fn(),
          timestamp: jest.fn(),
          printf: jest.fn((fn) => fn),
          colorize: jest.fn(),
        },
      },
    }));

    jest.unstable_mockModule('winston-daily-rotate-file', () => ({}));

    await import('../../../src/utils/logger.js');

    expect(rotateFileTransportMock2).toHaveBeenCalled();
  });

  test('logger.debug logs when NODE_ENV is development', async () => {
    // Reset modules for this test since we need to change NODE_ENV
    jest.resetModules();

    process.env.NODE_ENV = 'development';
    process.env.LOG_TO_FILE = 'false';

    const logMock2 = jest.fn();
    const createLoggerMock2 = jest.fn(() => ({
      log: logMock2,
    }));

    jest.unstable_mockModule('fs', () => ({
      existsSync: jest.fn(),
      mkdirSync: jest.fn(),
    }));

    jest.unstable_mockModule('winston', () => ({
      default: {
        createLogger: createLoggerMock2,
        transports: {
          Console: jest.fn(),
          DailyRotateFile: jest.fn(),
        },
        format: {
          combine: jest.fn(),
          timestamp: jest.fn(),
          printf: jest.fn((fn) => fn),
          colorize: jest.fn(),
        },
      },
    }));

    jest.unstable_mockModule('winston-daily-rotate-file', () => ({}));

    const module = await import('../../../src/utils/logger.js');
    const devLogger = module.default;

    devLogger.debug('debug message', { test: true });
    expect(logMock2).toHaveBeenCalledWith('debug', 'debug message', { data: { test: true } });
  });

  test('logger.debug does not throw when message is undefined', () => {
    expect(() => logger.debug()).not.toThrow();
  });
});
