import express from 'express';
import rulesRouter from './routes/rules.js';
import transactionsRouter from './routes/transactions.js';

const app = express();

app.use(express.json());
app.use('/api/rules', rulesRouter);
app.use('/api/transactions', transactionsRouter);

export default app;
