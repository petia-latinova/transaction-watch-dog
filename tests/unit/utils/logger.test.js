import { jest, describe, test, expect, beforeEach, afterEach } from '@jest/globals';

// --- MOCKS ---

const logMock = jest.fn();
const createLoggerMock = jest.fn(() => ({
  log: logMock,
}));

const consoleTransportMock = jest.fn();
const rotateFileTransportMock = jest.fn();

// Mock fs
jest.unstable_mockModule('fs', () => ({
  existsSync: jest.fn(),
  mkdirSync: jest.fn(),
}));

// Mock winston and winston-daily-rotate-file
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

jest.unstable_mockModule('winston-daily-rotate-file', () => ({}));

const fs = await import('fs');
const winston = (await import('winston')).default;

describe('logger', () => {
  let logger;

  beforeEach(async () => {
    jest.resetModules();
    jest.clearAllMocks();

    // Default env
    process.env.LOG_TO_FILE = 'false';
    process.env.NODE_ENV = 'production';

    const module = await import('../../../src/utils/logger.js');
    logger = module.default;
  });

  afterEach(() => {
    delete process.env.LOG_TO_FILE;
    delete process.env.NODE_ENV;
  });

  test('creates winston logger with console transport', () => {
    expect(winston.transports.Console).toHaveBeenCalled();
    expect(createLoggerMock).toHaveBeenCalled();
  });

  test('creates log directory when LOG_TO_FILE=true and directory does not exist', async () => {
    jest.resetModules();

    process.env.LOG_TO_FILE = 'true';
    process.env.LOG_DIR = 'test-logs';

    fs.existsSync.mockReturnValue(false);

    await import('../../../src/utils/logger.js');

    expect(fs.existsSync).toHaveBeenCalledWith('test-logs');
    expect(fs.mkdirSync).toHaveBeenCalledWith('test-logs', { recursive: true });
    expect(winston.transports.DailyRotateFile).toHaveBeenCalled();
  });

  test('does not create log directory if it already exists', async () => {
    jest.resetModules();

    process.env.LOG_TO_FILE = 'true';
    fs.existsSync.mockReturnValue(true);

    await import('../../../src/utils/logger.js');

    expect(fs.mkdirSync).not.toHaveBeenCalled();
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

  test('logger.debug logs when NODE_ENV is development', async () => {
    jest.resetModules();
    process.env.NODE_ENV = 'development';

    const module = await import('../../../src/utils/logger.js');
    const devLogger = module.default;

    devLogger.debug('debug message', { test: true });

    expect(logMock).toHaveBeenCalledWith('debug', 'debug message', { data: { test: true } });
  });
});
