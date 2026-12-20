import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export const config = Object.freeze({
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/spendwise',
  mongoUriTest: process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/spendwise_test',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
});
