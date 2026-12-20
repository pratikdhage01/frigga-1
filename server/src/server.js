import { createApp } from './app.js';
import { config } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

async function start() {
  try {
    await connectDB(config.mongoUri);
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error(`Could not connect to MongoDB at ${config.mongoUri}: ${err.message}`);
    console.error('Is MongoDB running? Check MONGODB_URI in server/.env');
    process.exit(1);
  }

  const server = createApp().listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
