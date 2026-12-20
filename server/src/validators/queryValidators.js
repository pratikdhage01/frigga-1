import { CATEGORIES, isValidDateString } from '../../../shared/expenseRules.js';
import { currentMonth, toUtcMidnight } from '../utils/dates.js';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const POSITIVE_INT_RE = /^[1-9]\d*$/;

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const isBlank = (v) => v === undefined || v === '';

/**
 * Turns GET /api/expenses query params into a MongoDB filter.
 * Every value is checked to be a plain string, so repeated params
 * (?category=a&category=b) are rejected rather than passed through.
 */
export function parseListQuery(query) {
  const { category, from, to, q, page, limit } = query;
  const errors = {};
  const filter = {};

  if (!isBlank(category)) {
    if (typeof category !== 'string' || !CATEGORIES.includes(category)) {
      errors.category = `category must be one of: ${CATEGORIES.join(', ')}`;
    } else {
      filter.category = category;
    }
  }

  if (!isBlank(from) && !isValidDateString(from)) errors.from = 'from must be a date in YYYY-MM-DD format';
  if (!isBlank(to) && !isValidDateString(to)) errors.to = 'to must be a date in YYYY-MM-DD format';
  if (!errors.from && !errors.to && !isBlank(from) && !isBlank(to) && from > to) {
    errors.to = 'to must be on or after from';
  }
  if (!errors.from && !errors.to && (!isBlank(from) || !isBlank(to))) {
    filter.date = {};
    if (!isBlank(from)) filter.date.$gte = toUtcMidnight(from);
    if (!isBlank(to)) filter.date.$lte = toUtcMidnight(to);
  }

  if (!isBlank(q)) {
    if (typeof q !== 'string' || q.trim().length > 100) {
      errors.q = 'q must be text of 100 characters or fewer';
    } else if (q.trim() !== '') {
      filter.title = { $regex: escapeRegex(q.trim()), $options: 'i' };
    }
  }

  let pageNum = 1;
  if (!isBlank(page)) {
    if (typeof page !== 'string' || !POSITIVE_INT_RE.test(page)) errors.page = 'page must be a positive integer';
    else pageNum = Number(page);
  }

  let limitNum = DEFAULT_LIMIT;
  if (!isBlank(limit)) {
    if (typeof limit !== 'string' || !POSITIVE_INT_RE.test(limit) || Number(limit) > MAX_LIMIT) {
      errors.limit = `limit must be an integer between 1 and ${MAX_LIMIT}`;
    } else {
      limitNum = Number(limit);
    }
  }

  return {
    filter,
    page: pageNum,
    limit: limitNum,
    errors: Object.keys(errors).length > 0 ? errors : null,
  };
}

/** Parses ?month=YYYY-MM (defaults to the current month) into a [start, end) range. */
export function parseMonthQuery(query) {
  const month = isBlank(query.month) ? currentMonth() : query.month;
  if (typeof month !== 'string' || !MONTH_RE.test(month)) {
    return { errors: { month: 'month must be in YYYY-MM format' } };
  }
  const [year, mon] = month.split('-').map(Number);
  return {
    month,
    start: new Date(Date.UTC(year, mon - 1, 1)),
    end: new Date(Date.UTC(year, mon, 1)),
    errors: null,
  };
}
