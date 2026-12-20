import { Expense } from '../models/Expense.js';
import { validateExpense } from '../../../shared/expenseRules.js';
import { parseListQuery, parseMonthQuery } from '../validators/queryValidators.js';
import { ApiError } from '../utils/ApiError.js';
import { round2, toUtcMidnight } from '../utils/dates.js';

// Express 5 forwards rejected promises to the error handler,
// so these handlers can simply throw.

function parseBody(body) {
  const { value, errors } = validateExpense(body);
  if (errors) throw ApiError.badRequest('Validation failed', errors);
  return { ...value, date: toUtcMidnight(value.date) };
}

/** GET /api/expenses?category=&from=&to=&q=&page=&limit= */
export async function listExpenses(req, res) {
  const { filter, page, limit, errors } = parseListQuery(req.query);
  if (errors) throw ApiError.badRequest('Invalid query parameters', errors);

  const [items, totals] = await Promise.all([
    Expense.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Expense.aggregate([
      { $match: filter },
      { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: '$amount' } } },
    ]),
  ]);

  const total = totals[0]?.count ?? 0;
  res.json({
    data: items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    totalAmount: round2(totals[0]?.amount ?? 0),
  });
}

/** GET /api/expenses/summary?month=YYYY-MM */
export async function getMonthlySummary(req, res) {
  const { month, start, end, errors } = parseMonthQuery(req.query);
  if (errors) throw ApiError.badRequest('Invalid query parameters', errors);

  const byCategory = await Expense.aggregate([
    { $match: { date: { $gte: start, $lt: end } } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1, _id: 1 } },
  ]);

  res.json({
    data: {
      month,
      total: round2(byCategory.reduce((sum, c) => sum + c.total, 0)),
      count: byCategory.reduce((sum, c) => sum + c.count, 0),
      byCategory: byCategory.map((c) => ({ category: c._id, total: round2(c.total), count: c.count })),
    },
  });
}

/** GET /api/expenses/:id */
export async function getExpense(req, res) {
  const expense = await Expense.findById(req.params.id);
  if (!expense) throw ApiError.notFound('Expense not found');
  res.json({ data: expense });
}

/** POST /api/expenses */
export async function createExpense(req, res) {
  const expense = await Expense.create(parseBody(req.body));
  res.status(201).location(`/api/expenses/${expense.id}`).json({ data: expense });
}

/** PUT /api/expenses/:id (full replacement of the editable fields) */
export async function updateExpense(req, res) {
  const changes = parseBody(req.body);
  const expense = await Expense.findById(req.params.id);
  if (!expense) throw ApiError.notFound('Expense not found');
  expense.set(changes);
  await expense.save();
  res.json({ data: expense });
}

/** DELETE /api/expenses/:id */
export async function deleteExpense(req, res) {
  const expense = await Expense.findByIdAndDelete(req.params.id);
  if (!expense) throw ApiError.notFound('Expense not found');
  res.status(204).end();
}
