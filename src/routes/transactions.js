import { Router } from 'express';
import TransactionController from '../controllers/TransactionController.js';

/**
 * @swagger
 * components:
 *   schemas:
 *     Transaction:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         ruleId:
 *           type: string
 *           format: uuid
 *         transactionHash:
 *           type: string
 *         blockNumber:
 *           type: integer
 *         fromAddress:
 *           type: string
 *         toAddress:
 *           type: string
 *         value:
 *           type: string
 *         matchStatus:
 *           type: string
 *           enum: [pending, confirmed, failed]
 *         timestamp:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * tags:
 *   name: Transactions
 *   description: Access matched transactions
 */

const router = Router();

/**
 * @swagger
 * /transactions:
 *   get:
 *     summary: Retrieves matched transactions
 *     tags: [Transactions]
 *     responses:
 *       200:
 *         description: The list of transactions
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Transaction'
 */
router.get('/', TransactionController.getAll);

export default router;
