const CURRENCY = import.meta.env.VITE_CURRENCY || 'INR';

const currencyFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: CURRENCY });
const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const monthFormatter = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const formatCurrency = (amount) => currencyFormatter.format(amount);

/** '2026-03-10' -> '10 Mar 2026'. Read as UTC so the day never shifts by timezone. */
export const formatDate = (isoDate) => dateFormatter.format(new Date(`${isoDate}T00:00:00Z`));

/** '2026-03' -> 'March 2026' */
export const formatMonth = (month) => monthFormatter.format(new Date(`${month}-01T00:00:00Z`));

/** Today's date in the user's own timezone, as YYYY-MM-DD. */
export function localToday() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const localMonth = () => localToday().slice(0, 7);
