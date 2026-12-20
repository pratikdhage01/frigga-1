import { useState } from 'react';
import { CATEGORIES, LIMITS, validateExpense } from '../../../shared/expenseRules.js';
import { localToday } from '../utils/format.js';

const emptyForm = () => ({ title: '', amount: '', category: '', date: localToday(), note: '' });

function toForm(expense) {
  return expense
    ? { title: expense.title, amount: String(expense.amount), category: expense.category, date: expense.date, note: expense.note ?? '' }
    : emptyForm();
}

/**
 * Add / edit form. Validates with the same rules as the API for instant
 * feedback, and also shows field errors the API sends back.
 * `onSubmit(values)` should return a promise and throw ApiError on failure.
 */
export default function ExpenseForm({ expense, onSubmit, onCancel }) {
  const isEdit = Boolean(expense);
  const [form, setForm] = useState(() => toForm(expense));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => {
    setForm((f) => ({ ...f, [field]: event.target.value }));
    if (errors[field]) setErrors(({ [field]: _removed, ...rest }) => rest);
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const { value, errors: validationErrors } = validateExpense(form);
    if (validationErrors) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(value);
      if (!isEdit) setForm(emptyForm());
      setErrors({});
    } catch (err) {
      setErrors(err.details ?? {});
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const fieldProps = (field) => ({
    id: `expense-${field}`,
    value: form[field],
    onChange: update(field),
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `expense-${field}-error` : undefined,
  });

  const fieldError = (field) =>
    errors[field] && (
      <p className="field-error" id={`expense-${field}-error`}>
        {errors[field]}
      </p>
    );

  return (
    <form className="card expense-form" onSubmit={handleSubmit} noValidate aria-label={isEdit ? 'Edit expense' : 'Add expense'}>
      <h2>{isEdit ? 'Edit expense' : 'Add expense'}</h2>

      <div className="field">
        <label htmlFor="expense-title">Title</label>
        <input {...fieldProps('title')} maxLength={LIMITS.titleMax} placeholder="e.g. Groceries" autoComplete="off" />
        {fieldError('title')}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="expense-amount">Amount</label>
          <input {...fieldProps('amount')} type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="0.00" />
          {fieldError('amount')}
        </div>
        <div className="field">
          <label htmlFor="expense-date">Date</label>
          <input {...fieldProps('date')} type="date" max={localToday()} />
          {fieldError('date')}
        </div>
      </div>

      <div className="field">
        <label htmlFor="expense-category">Category</label>
        <select {...fieldProps('category')}>
          <option value="">Choose a category</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {fieldError('category')}
      </div>

      <div className="field">
        <label htmlFor="expense-note">
          Note <span className="optional">(optional)</span>
        </label>
        <textarea {...fieldProps('note')} rows={2} maxLength={LIMITS.noteMax} />
        {fieldError('note')}
      </div>

      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add expense'}
        </button>
        {isEdit && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
