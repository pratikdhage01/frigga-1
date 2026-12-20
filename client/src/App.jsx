import { useCallback, useEffect, useState } from 'react';
import { expensesApi } from './api/expensesApi.js';
import { useApi, useDebouncedValue } from './hooks/useApi.js';
import ExpenseForm from './components/ExpenseForm.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import FilterBar, { EMPTY_FILTERS } from './components/FilterBar.jsx';
import MonthlySummary from './components/MonthlySummary.jsx';
import Pagination from './components/Pagination.jsx';
import Toast from './components/Toast.jsx';
import { formatCurrency, localMonth } from './utils/format.js';

const PAGE_SIZE = 10;

export default function App() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [month, setMonth] = useState(localMonth);
  const [editing, setEditing] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);

  const search = useDebouncedValue(filters.q);
  const rangeInvalid = filters.from && filters.to && filters.from > filters.to;
  const query = { ...filters, q: search, page, limit: PAGE_SIZE };

  const list = useApi(
    (signal) =>
      rangeInvalid ? Promise.resolve(null) : expensesApi.list(query, signal),
    [search, filters.category, filters.from, filters.to, page, refreshKey],
  );

  const refresh = () => setRefreshKey((k) => k + 1);
  const notify = (message, type = 'success') => setToast({ message, type, id: Date.now() });
  const dismissToast = useCallback(() => setToast(null), []);

  // Deleting the last row of the last page leaves an empty page: step back.
  const totalPages = list.data?.pagination.totalPages ?? 1;
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  function changeFilters(next) {
    setFilters(next);
    setPage(1);
  }

  async function handleSave(values) {
    if (editing) {
      await expensesApi.update(editing.id, values);
      setEditing(null);
      notify('Expense updated');
    } else {
      await expensesApi.create(values);
      notify('Expense added');
    }
    refresh();
  }

  async function handleDelete(expense) {
    if (!window.confirm(`Delete “${expense.title}”? This cannot be undone.`)) return;
    setDeletingId(expense.id);
    try {
      await expensesApi.remove(expense.id);
      if (editing?.id === expense.id) setEditing(null);
      notify('Expense deleted');
      refresh();
    } catch (err) {
      notify(err.message, 'error');
      // A 404 means someone else already deleted it: refresh to show the truth.
      if (err.status === 404) refresh();
    } finally {
      setDeletingId(null);
    }
  }

  const expenses = list.data?.data ?? [];
  const pagination = list.data?.pagination;

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            S
          </span>
          <div>
            <h1>SpendWise</h1>
            <p>Track where your money goes.</p>
          </div>
        </div>
      </header>

      <main className="layout">
        <aside className="side">
          <ExpenseForm
            key={editing?.id ?? 'new'}
            expense={editing}
            onSubmit={handleSave}
            onCancel={() => setEditing(null)}
          />
          <MonthlySummary month={month} onMonthChange={setMonth} refreshKey={refreshKey} />
        </aside>

        <section className="card list-card" aria-labelledby="list-heading" aria-busy={list.loading}>
          <div className="list-head">
            <h2 id="list-heading">Expenses</h2>
            {pagination && (
              <p className="muted">
                {pagination.total} {pagination.total === 1 ? 'expense' : 'expenses'} ·{' '}
                <strong>{formatCurrency(list.data.totalAmount)}</strong>
              </p>
            )}
          </div>

          <FilterBar filters={filters} onChange={changeFilters} />

          {list.error ? (
            <div className="form-error" role="alert">
              {list.error.message}{' '}
              <button type="button" className="btn btn-small" onClick={refresh}>
                Retry
              </button>
            </div>
          ) : list.loading && !list.data ? (
            <p className="empty">Loading…</p>
          ) : (
            <>
              <ExpenseList
                expenses={expenses}
                editingId={editing?.id}
                deletingId={deletingId}
                onEdit={setEditing}
                onDelete={handleDelete}
              />
              {pagination && <Pagination page={page} totalPages={pagination.totalPages} onPageChange={setPage} />}
            </>
          )}
        </section>
      </main>

      <Toast key={toast?.id} toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
