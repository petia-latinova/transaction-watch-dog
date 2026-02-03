import { Sequelize } from 'sequelize';
import { initModels } from '../models/index.js';
import { logger } from '../utils/logger.js';

const sequelize = new Sequelize(
  process.env.DB_NAME || 'ethereum_ruling_system',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development'
      ? (msg) => logger.debug(msg)
      : false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    define: {
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
      timestamps: true,
      underscored: true
    },
    dialectOptions: {
      charset: 'utf8mb4',
      supportBigNumbers: true,
      bigNumberStrings: true
    }
  }
);

export const models = initModels(sequelize);

export async function testConnection() {
  try {
    await sequelize.authenticate();
    logger.info('Database connection established');
    return true;
  } catch (err) {
    logger.error('Database connection failed', err);
    return false;
  }
}

export { sequelize };
