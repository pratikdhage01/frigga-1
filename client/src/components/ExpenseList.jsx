import { formatCurrency, formatDate } from '../utils/format.js';

export default function ExpenseList({ expenses, editingId, onEdit, onDelete, deletingId }) {
  if (expenses.length === 0) {
    return <p className="empty">No expenses match. Add one, or clear the filters.</p>;
  }

  return (
    <div className="table-wrap">
      <table className="expense-table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Title</th>
            <th scope="col">Category</th>
            <th scope="col" className="num">
              Amount
            </th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((e) => (
            <tr key={e.id} className={e.id === editingId ? 'is-editing' : undefined}>
              <td className="nowrap">{formatDate(e.date)}</td>
              <td>
                <span className="title">{e.title}</span>
                {e.note && <span className="note">{e.note}</span>}
              </td>
              <td>
                <span className={`badge badge-${e.category.toLowerCase()}`}>{e.category}</span>
              </td>
              <td className="num">{formatCurrency(e.amount)}</td>
              <td className="actions">
                <button type="button" className="btn btn-small" onClick={() => onEdit(e)} aria-label={`Edit ${e.title}`}>
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-small btn-danger"
                  onClick={() => onDelete(e)}
                  disabled={deletingId === e.id}
                  aria-label={`Delete ${e.title}`}
                >
                  {deletingId === e.id ? '…' : 'Delete'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
