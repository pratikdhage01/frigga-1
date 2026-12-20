import { CATEGORIES } from '../../../shared/expenseRules.js';

export const EMPTY_FILTERS = Object.freeze({ q: '', category: '', from: '', to: '' });

export default function FilterBar({ filters, onChange }) {
  const set = (field) => (event) => onChange({ ...filters, [field]: event.target.value });
  const isFiltered = Object.values(filters).some(Boolean);
  const rangeInvalid = filters.from && filters.to && filters.from > filters.to;

  return (
    <div className="filters" role="search">
      <div className="field grow">
        <label htmlFor="filter-q">Search</label>
        <input id="filter-q" type="search" placeholder="Search titles" value={filters.q} onChange={set('q')} />
      </div>
      <div className="field">
        <label htmlFor="filter-category">Category</label>
        <select id="filter-category" value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="filter-from">From</label>
        <input id="filter-from" type="date" value={filters.from} max={filters.to || undefined} onChange={set('from')} />
      </div>
      <div className="field">
        <label htmlFor="filter-to">To</label>
        <input
          id="filter-to"
          type="date"
          value={filters.to}
          min={filters.from || undefined}
          onChange={set('to')}
          aria-invalid={Boolean(rangeInvalid)}
        />
      </div>
      <button type="button" className="btn btn-ghost" onClick={() => onChange(EMPTY_FILTERS)} disabled={!isFiltered}>
        Clear
      </button>
      {rangeInvalid && <p className="field-error full">“From” must be on or before “To”.</p>}
    </div>
  );
}
