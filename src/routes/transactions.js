import { Router } from 'express';
import TransactionController from '../controllers/TransactionController.js';

const router = Router();

router.get('/', TransactionController.getAll);

export default router;