import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ExpenseForm from './ExpenseForm.jsx';
import { ApiError } from '../api/expensesApi.js';

async function fillValidForm(user) {
  await user.type(screen.getByLabelText('Title'), '  Lunch ');
  await user.type(screen.getByLabelText('Amount'), '250.5');
  await user.selectOptions(screen.getByLabelText('Category'), 'Food');
  const date = screen.getByLabelText('Date');
  await user.clear(date);
  await user.type(date, '2026-01-15');
}

describe('ExpenseForm', () => {
  it('shows validation errors and does not submit an empty form', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ExpenseForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Add expense' }));

    expect(screen.getByText('Title is required')).toBeInTheDocument();
    expect(screen.getByText('Amount must be a number')).toBeInTheDocument();
    expect(screen.getByText('Category is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits clean values and resets the form after adding', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue();
    render(<ExpenseForm onSubmit={onSubmit} />);

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Add expense' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Lunch',
      amount: 250.5,
      category: 'Food',
      date: '2026-01-15',
      note: '',
    });
    expect(screen.getByLabelText('Title')).toHaveValue('');
  });

  it('clears a field error as soon as the user edits that field', async () => {
    const user = userEvent.setup();
    render(<ExpenseForm onSubmit={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Add expense' }));
    await user.type(screen.getByLabelText('Title'), 'x');

    expect(screen.queryByText('Title is required')).not.toBeInTheDocument();
    expect(screen.getByText('Category is required')).toBeInTheDocument();
  });

  it('shows field errors returned by the API and keeps the input', async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new ApiError('Validation failed', 400, { title: 'Title already used' }));
    render(<ExpenseForm onSubmit={onSubmit} />);

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Add expense' }));

    expect(await screen.findByText('Title already used')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Validation failed');
    expect(screen.getByLabelText('Title')).toHaveValue('  Lunch ');
  });

  it('pre-fills an existing expense in edit mode and can be cancelled', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const expense = { id: '1', title: 'Rent', amount: 18000, category: 'Housing', date: '2026-01-01', note: 'Jan' };
    render(<ExpenseForm expense={expense} onSubmit={vi.fn()} onCancel={onCancel} />);

    expect(screen.getByRole('heading', { name: 'Edit expense' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Rent');
    expect(screen.getByLabelText('Amount')).toHaveValue(18000);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });
});
