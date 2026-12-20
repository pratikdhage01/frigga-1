import { Router } from 'express';
import {
  createExpense,
  deleteExpense,
  getExpense,
  getMonthlySummary,
  listExpenses,
  updateExpense,
} from '../controllers/expenseController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.param('id', validateObjectId);

router.route('/').get(listExpenses).post(createExpense);
// Must be registered before '/:id' so "summary" is not treated as an id.
router.get('/summary', getMonthlySummary);
router.route('/:id').get(getExpense).put(updateExpense).delete(deleteExpense);

export default router;
