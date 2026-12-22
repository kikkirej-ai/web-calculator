import { OP_GLYPH, type State } from './state';
import type { Op } from './evaluator';

const OP_WORD: Record<Op, string> = { '+': 'plus', '-': 'minus', '*': 'times', '/': 'divided by' };
const GLYPH_TO_OP = Object.fromEntries(Object.entries(OP_GLYPH).map(([op, g]) => [g, op as Op]));

const spokenNumber = (n: string): string => (n.startsWith('-') ? `minus ${n.slice(1)}` : n);

function spokenToken(t: string): string {
  const op = GLYPH_TO_OP[t] ?? (t in OP_WORD ? (t as Op) : undefined);
  return op ? OP_WORD[op] : spokenNumber(t);
}

/**
 * Text for the single polite live region (WCAG 4.1.3):
 * after an operator the running expression, while typing only the number,
 * after = the full equation, and an "Error:" prefix for errors.
 */
export function speechFor(state: State): string {
  if (state.status === 'error') return `Error: ${state.errorMessage}`;
  if (state.status === 'result') {
    return `${state.frozen.split(' ').map(spokenToken).join(' ')} equals ${spokenNumber(state.entry)}`;
  }
  if (state.entryMode === 'consumed') return state.tokens.map(spokenToken).join(' ');
  return spokenNumber(state.entry);
}
