import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidDateString,
  latestAllowedDate,
  validateExpense,
} from '../../shared/expenseRules.js';

const NOW = new Date('2026-06-15T12:00:00Z');
const valid = { title: 'Lunch', amount: 250, category: 'Food', date: '2026-06-14', note: 'Team lunch' };

describe('validateExpense', () => {
  it('accepts a valid expense and trims text', () => {
    const { value, errors } = validateExpense({ ...valid, title: '  Lunch  ', note: ' x ' }, NOW);
    assert.equal(errors, null);
    assert.deepEqual(value, { ...valid, note: 'x' });
  });

  it('converts a numeric string amount (as sent by HTML forms)', () => {
    const { value } = validateExpense({ ...valid, amount: '12.50' }, NOW);
    assert.equal(value.amount, 12.5);
  });

  it('defaults a missing note to an empty string', () => {
    const { value } = validateExpense({ ...valid, note: undefined }, NOW);
    assert.equal(value.note, '');
  });

  it('drops unknown fields such as _id', () => {
    const { value } = validateExpense({ ...valid, _id: 'abc', createdAt: 'x' }, NOW);
    assert.equal('_id' in value, false);
    assert.equal('createdAt' in value, false);
  });

  it('reports every invalid field at once', () => {
    const { value, errors } = validateExpense({}, NOW);
    assert.equal(value, null);
    assert.deepEqual(Object.keys(errors).sort(), ['amount', 'category', 'date', 'title']);
  });

  const amountCases = [
    [0, 'Amount must be greater than 0'],
    [-5, 'Amount must be greater than 0'],
    ['abc', 'Amount must be a number'],
    [true, 'Amount must be a number'],
    [Infinity, 'Amount must be a number'],
    [10.555, 'Amount can have at most 2 decimal places'],
    [1_000_001, 'Amount cannot exceed 1,000,000'],
  ];
  for (const [amount, message] of amountCases) {
    it(`rejects amount ${String(amount)}`, () => {
      assert.equal(validateExpense({ ...valid, amount }, NOW).errors.amount, message);
    });
  }

  it('accepts amounts like 0.07 despite floating-point representation', () => {
    assert.equal(validateExpense({ ...valid, amount: 0.07 }, NOW).errors, null);
  });

  it('rejects whitespace-only and overly long titles', () => {
    assert.equal(validateExpense({ ...valid, title: '   ' }, NOW).errors.title, 'Title is required');
    assert.match(validateExpense({ ...valid, title: 'a'.repeat(101) }, NOW).errors.title, /100 characters/);
  });

  it('rejects an unknown category', () => {
    assert.match(validateExpense({ ...valid, category: 'Crypto' }, NOW).errors.category, /must be one of/);
  });

  it('rejects impossible, badly formatted, too old and future dates', () => {
    assert.match(validateExpense({ ...valid, date: '2026-02-30' }, NOW).errors.date, /real date/);
    assert.match(validateExpense({ ...valid, date: '15/06/2026' }, NOW).errors.date, /real date/);
    assert.match(validateExpense({ ...valid, date: '1999-12-31' }, NOW).errors.date, /on or after/);
    assert.equal(validateExpense({ ...valid, date: '2026-06-20' }, NOW).errors.date, 'Date cannot be in the future');
  });

  it('rejects a non-object body', () => {
    assert.ok(validateExpense(null).errors._body);
    assert.ok(validateExpense([valid]).errors._body);
  });
});

describe('date helpers', () => {
  it('isValidDateString handles leap years', () => {
    assert.equal(isValidDateString('2024-02-29'), true);
    assert.equal(isValidDateString('2025-02-29'), false);
  });

  it('latestAllowedDate is "today" in the furthest-ahead timezone (UTC+14)', () => {
    assert.equal(latestAllowedDate(new Date('2026-06-15T09:00:00Z')), '2026-06-15');
    assert.equal(latestAllowedDate(new Date('2026-06-15T10:00:00Z')), '2026-06-16');
  });
});
