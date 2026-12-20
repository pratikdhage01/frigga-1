/** Converts a validated YYYY-MM-DD string to the Date stored in MongoDB. */
export function toUtcMidnight(dateString) {
  return new Date(`${dateString}T00:00:00.000Z`);
}

/** Current month as YYYY-MM (UTC). */
export function currentMonth(now = new Date()) {
  return now.toISOString().slice(0, 7);
}

/** Rounds money to 2 decimals, hiding floating-point noise from sums. */
export function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
