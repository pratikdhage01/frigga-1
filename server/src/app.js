import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { isDBConnected } from './config/db.js';
import expenseRoutes from './routes/expenseRoutes.js';
import { requireDb } from './middleware/requireDb.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

/** Builds the Express app without starting it, so tests can drive it directly. */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({ origin: config.clientOrigin }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', database: isDBConnected() ? 'connected' : 'disconnected' });
  });

  app.use('/api/expenses', requireDb, expenseRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
