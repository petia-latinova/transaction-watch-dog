import * as fs from 'fs';
import path from 'path';
import winston from 'winston';
import 'winston-daily-rotate-file';

const { combine, timestamp, printf, colorize } = winston.format;

// --- ENV CONFIG ---
const logDir = process.env.LOG_DIR || 'logs';
const logToFile = process.env.LOG_TO_FILE === 'true';
const fileLogLevel = process.env.FILE_LOG_LEVEL || 'info';
const consoleLogLevel = process.env.CONSOLE_LOG_LEVEL || 'debug';

// --- ENSURE LOG DIR EXISTS ---
if (logToFile && !fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// --- LOG FORMAT ---
const logFormat = printf(({ level, message, timestamp, ...meta }) => {
  let metaString = '';
  if (meta && Object.keys(meta).length) {
    metaString = JSON.stringify(meta);
  }
  return `${timestamp} [${level}] ${message} ${metaString}`;
});

// --- WINSTON TRANSPORTS ---
const transports = [
  new winston.transports.Console({
    format: combine(colorize(), timestamp(), logFormat),
    level: consoleLogLevel,
  }),
];

if (logToFile) {
  transports.push(
    new winston.transports.DailyRotateFile({
      filename: path.join(logDir, 'app-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '14d',
      level: fileLogLevel,
      format: combine(timestamp(), logFormat),
    }),
  );
}

// --- CREATE WINSTON LOGGER ---
const winstonLogger = winston.createLogger({
  level: fileLogLevel,
  transports,
});

// --- HELPER METHODS ---
export const logger = {
  log: (level, msg, meta = {}) => {
    winstonLogger.log(level, msg, meta);
  },
  info: (msg, data) => logger.log('info', msg, { data }),
  warn: (msg, data) => logger.log('warn', msg, { data }),
  error: (msg, data) => logger.log('error', msg, { data }),
  debug: (msg, data) => {
    if (process.env.NODE_ENV === 'development') {
      logger.log('debug', msg, { data });
    }
  },
};

export default logger;
