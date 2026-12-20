import { expensesApi } from '../api/expensesApi.js';
import { useApi } from '../hooks/useApi.js';
import { formatCurrency, formatMonth, localMonth } from '../utils/format.js';

export default function MonthlySummary({ month, onMonthChange, refreshKey }) {
  const { data, error, loading } = useApi((signal) => expensesApi.summary(month, signal), [month, refreshKey]);
  const summary = data?.data;
  const max = summary?.byCategory[0]?.total ?? 0;

  return (
    <section className="card summary" aria-labelledby="summary-heading" aria-busy={loading}>
      <div className="summary-head">
        <h2 id="summary-heading">Monthly summary</h2>
        <label className="visually-hidden" htmlFor="summary-month">
          Month
        </label>
        <input
          id="summary-month"
          type="month"
          value={month}
          max={localMonth()}
          onChange={(e) => e.target.value && onMonthChange(e.target.value)}
        />
      </div>

      {error && <p className="form-error">{error.message}</p>}

      {summary && (
        <>
          <p className="summary-total">
            <span className="label">{formatMonth(summary.month)}</span>
            <strong>{formatCurrency(summary.total)}</strong>
            <span className="muted">
              {summary.count} {summary.count === 1 ? 'expense' : 'expenses'}
            </span>
          </p>

          {summary.byCategory.length === 0 ? (
            <p className="empty">Nothing spent this month yet.</p>
          ) : (
            <ul className="bars">
              {summary.byCategory.map((c) => (
                <li key={c.category}>
                  <div className="bar-label">
                    <span>{c.category}</span>
                    <span>{formatCurrency(c.total)}</span>
                  </div>
                  <div className="bar-track" aria-hidden="true">
                    <div
                      className={`bar-fill badge-${c.category.toLowerCase()}`}
                      style={{ width: `${Math.max(2, (c.total / max) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
