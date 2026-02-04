import mysql from 'mysql2/promise';
import { exec } from 'child_process';
import util from 'util';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';

dotenv.config();

const execPromise = util.promisify(exec);

async function initializeDatabase() {
  const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT } = process.env;
  const maxRetries = 10;
  const retryDelay = 3000; // 3 seconds
  let connection;

  for (let i = 1; i <= maxRetries; i++) {
    try {
      logger.info(`Connecting to database (attempt ${i}/${maxRetries})...`);
      connection = await mysql.createConnection({
        host: DB_HOST || 'localhost',
        port: DB_PORT || 3306,
        user: DB_USER || 'root',
        password: DB_PASSWORD || '',
      });
      break; // Success!
    } catch (error) {
      if (i === maxRetries) {
        logger.error('Max retries reached. Database initialization failed:', error);
        process.exit(1);
      }
      logger.warn(`Connection failed, retrying in ${retryDelay / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, retryDelay));
    }
  }

  try {
    logger.info(`Checking if database '${DB_NAME}' exists...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`);
    logger.info(`Database '${DB_NAME}' checked/created.`);

    await connection.end();

    logger.info('Running migrations...');
    await execPromise('npx sequelize-cli db:migrate');
    logger.info('Migrations executed successfully.');
  } catch (error) {
    logger.error('Post-connection initialization failed:', error);
    process.exit(1);
  }
}

initializeDatabase();
