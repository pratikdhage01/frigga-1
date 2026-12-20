/**
 * Business rules for an expense.
 *
 * This file is imported by BOTH the API (the authoritative check before
 * anything touches MongoDB) and the React client (instant form feedback),
 * so the two can never disagree about what a valid expense is.
 * Pure JavaScript, no dependencies.
 */

export const CATEGORIES = Object.freeze([
  'Food',
  'Transport',
  'Housing',
  'Utilities',
  'Health',
  'Entertainment',
  'Shopping',
  'Education',
  'Other',
]);

export const LIMITS = Object.freeze({
  titleMax: 100,
  noteMax: 500,
  amountMax: 1_000_000,
  minDate: '2000-01-01',
});

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar date written as YYYY-MM-DD (rejects 2026-02-30). */
export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/**
 * The latest calendar date anywhere on Earth (UTC+14). Using it as the
 * "future" cut-off means nobody is told that their own "today" is in the
 * future, whatever their timezone or the server's.
 */
export function latestAllowedDate(now = new Date()) {
  return new Date(now.getTime() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function hasAtMostTwoDecimals(n) {
  return Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
}

/**
 * Validates and normalises an expense payload.
 * Unknown fields are dropped, so clients cannot set _id, createdAt, etc.
 *
 * @returns {{ value: object|null, errors: Record<string,string>|null }}
 */
export function validateExpense(input, now = new Date()) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return { value: null, errors: { _body: 'Expected an object with expense fields' } };
  }

  const { title, amount, category, date, note } = input;
  const errors = {};
  const value = {};

  if (typeof title !== 'string' || title.trim() === '') {
    errors.title = 'Title is required';
  } else if (title.trim().length > LIMITS.titleMax) {
    errors.title = `Title must be ${LIMITS.titleMax} characters or fewer`;
  } else {
    value.title = title.trim();
  }

  // Form inputs arrive as strings; JSON clients may send numbers. Accept both.
  const num = typeof amount === 'string' && amount.trim() !== '' ? Number(amount) : amount;
  if (typeof num !== 'number' || !Number.isFinite(num)) {
    errors.amount = 'Amount must be a number';
  } else if (num <= 0) {
    errors.amount = 'Amount must be greater than 0';
  } else if (num > LIMITS.amountMax) {
    errors.amount = `Amount cannot exceed ${LIMITS.amountMax.toLocaleString('en-US')}`;
  } else if (!hasAtMostTwoDecimals(num)) {
    errors.amount = 'Amount can have at most 2 decimal places';
  } else {
    value.amount = Math.round(num * 100) / 100;
  }

  if (category === undefined || category === null || category === '') {
    errors.category = 'Category is required';
  } else if (!CATEGORIES.includes(category)) {
    errors.category = `Category must be one of: ${CATEGORIES.join(', ')}`;
  } else {
    value.category = category;
  }

  if (date === undefined || date === null || date === '') {
    errors.date = 'Date is required';
  } else if (!isValidDateString(date)) {
    errors.date = 'Date must be a real date in YYYY-MM-DD format';
  } else if (date < LIMITS.minDate) {
    errors.date = `Date must be on or after ${LIMITS.minDate}`;
  } else if (date > latestAllowedDate(now)) {
    errors.date = 'Date cannot be in the future';
  } else {
    value.date = date;
  }

  if (note === undefined || note === null) {
    value.note = '';
  } else if (typeof note !== 'string') {
    errors.note = 'Note must be text';
  } else if (note.trim().length > LIMITS.noteMax) {
    errors.note = `Note must be ${LIMITS.noteMax} characters or fewer`;
  } else {
    value.note = note.trim();
  }

  return Object.keys(errors).length > 0 ? { value: null, errors } : { value, errors: null };
}
