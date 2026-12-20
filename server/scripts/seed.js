/**
 * Fills the database with sample expenses spread over the last 3 months,
 * so the app has something to show on first run.
 * Usage: npm run seed  (replaces ALL existing expenses)
 */
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Expense } from '../src/models/Expense.js';

// [daysAgo, title, amount, category, note]
const SAMPLES = [
  [0, 'Groceries – weekly shop', 2350.5, 'Food', 'Vegetables, fruit, dairy'],
  [1, 'Metro card recharge', 500, 'Transport', ''],
  [2, 'Electricity bill', 1840, 'Utilities', 'November usage'],
  [3, 'Dinner with friends', 1620, 'Food', ''],
  [4, 'Movie tickets', 680, 'Entertainment', '2 tickets'],
  [6, 'Pharmacy', 415.75, 'Health', 'Cold medicine'],
  [8, 'Online course', 3499, 'Education', 'React advanced patterns'],
  [10, 'Rent', 18000, 'Housing', ''],
  [12, 'Running shoes', 4299, 'Shopping', ''],
  [14, 'Cab to airport', 940, 'Transport', ''],
  [17, 'Internet bill', 799, 'Utilities', ''],
  [21, 'Coffee beans', 650, 'Food', ''],
  [26, 'Doctor consultation', 800, 'Health', ''],
  [31, 'Rent', 18000, 'Housing', ''],
  [33, 'Groceries – weekly shop', 2105, 'Food', ''],
  [36, 'Concert ticket', 2500, 'Entertainment', ''],
  [40, 'Fuel', 2200, 'Transport', ''],
  [44, 'Electricity bill', 1710, 'Utilities', ''],
  [49, 'Birthday gift', 1500, 'Shopping', 'For Sam'],
  [55, 'Books', 899, 'Education', ''],
  [61, 'Rent', 18000, 'Housing', ''],
  [63, 'Groceries – weekly shop', 1980, 'Food', ''],
  [68, 'Gym membership', 2000, 'Health', 'Quarterly'],
  [74, 'Train tickets', 1245, 'Transport', ''],
  [80, 'Phone repair', 1350, 'Other', 'Screen replacement'],
];

function daysAgoUtc(days) {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - days));
}

async function seed() {
  await connectDB(config.mongoUri);
  await Expense.deleteMany({});
  const docs = SAMPLES.map(([days, title, amount, category, note]) => ({
    title,
    amount,
    category,
    note,
    date: daysAgoUtc(days),
  }));
  await Expense.insertMany(docs);
  console.log(`Seeded ${docs.length} expenses into ${config.mongoUri}`);
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
