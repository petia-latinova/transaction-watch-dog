import express from 'express';
import swaggerJsDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import rulesRouter from './routes/rules.js';
import transactionsRouter from './routes/transactions.js';

const app = express();

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Transaction Watch Dog API',
      version: '1.0.0',
      description: 'API for monitoring Ethereum transactions against customized rules',
    },
    servers: [
      {
        url: 'http://localhost:3000/api',
        description: 'Development server',
      },
    ],
  },
  apis: ['./src/routes/*.js'],
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

app.use(express.json());
app.use('/api/rules', rulesRouter);
app.use('/api/transactions', transactionsRouter);

// TODO: Here needs to be added logic to sync the missed block on project restart or the project will not be production ready.
// It's not implemented because it slows down the restrating of a showcase project and it's not in the requirments.

export default app;
