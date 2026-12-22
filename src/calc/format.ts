/** Maximum characters the result line must show (including sign). */
export const MAX_DISPLAY_CHARS = 16;
const SIGNIFICANT_DIGITS = 12;

/**
 * Format a number for display / re-entry: ASCII minus, ~12 significant digits,
 * exponent notation when it would not fit. Never returns Infinity/NaN/-0.
 */
export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) throw new RangeError('formatNumber: non-finite');
  if (n === 0) return '0';
  const rounded = Number(n.toPrecision(SIGNIFICANT_DIGITS));
  let s = String(rounded);
  if (s.length > MAX_DISPLAY_CHARS) {
    s = rounded.toExponential(5).replace(/\.?0+e/, 'e');
  }
  return s;
}

/** Convert the model's ASCII form to what the user sees (real minus sign). */
export function toDisplay(s: string): string {
  return s.replace(/-/g, '−');
}
