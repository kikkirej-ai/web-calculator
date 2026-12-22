import { CalcError, evaluate, type Op } from './evaluator';
import { formatNumber, toDisplay } from './format';

/** Maximum digits the user can type in one number. */
export const MAX_ENTRY_DIGITS = 15;

export type Action =
  | { type: 'digit'; digit: string }
  | { type: 'point' }
  | { type: 'op'; op: Op }
  | { type: 'equals' }
  | { type: 'clear' }
  | { type: 'delete' }
  | { type: 'percent' }
  | { type: 'sign' };

/**
 * - typing:   `entry` is being typed digit by digit (editable with ⌫)
 * - value:    `entry` is a computed value (result, %, ±); next digit replaces it
 * - consumed: `entry` was already pushed into `tokens` by an operator
 */
export type EntryMode = 'typing' | 'value' | 'consumed';

export interface State {
  /** Committed expression, alternating number strings (ASCII '-') and operators. */
  tokens: string[];
  /** Current number as ASCII text. */
  entry: string;
  entryMode: EntryMode;
  status: 'input' | 'result' | 'error';
  /** Frozen expression text for result/error states (model form). */
  frozen: string;
  errorMessage: string;
}

export const initialState: State = {
  tokens: [],
  entry: '0',
  entryMode: 'typing',
  status: 'input',
  frozen: '',
  errorMessage: '',
};

const OPS = ['+', '-', '*', '/'];
const isOp = (t: string | undefined): t is Op => t !== undefined && t.length === 1 && OPS.includes(t);
const OP_GLYPH: Record<Op, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const OP_WORD: Record<Op, string> = { '+': 'plus', '-': 'minus', '*': 'times', '/': 'divided by' };

/** Actions that are ignored while the calculator shows an error. */
export const ERROR_DISABLED_KEYS = ['+', '-', '*', '/', '=', '%', 'SIGN', 'DEL'] as const;

function expressionText(tokens: string[], glyph: boolean): string {
  return tokens
    .map((t) => (isOp(t) ? OP_GLYPH[t] : glyph ? toDisplay(t) : t))
    .join(' ');
}

function enterFresh(entry: string): State {
  return { ...initialState, entry };
}

function digitCount(entry: string): number {
  return entry.replace(/[-.]/g, '').length;
}

export function reduce(state: State, action: Action): State {
  const inError = state.status === 'error';
  switch (action.type) {
    case 'clear':
      return initialState;

    case 'digit': {
      if (state.status !== 'input') return enterFresh(action.digit);
      if (state.entryMode === 'consumed') return { ...state, entry: action.digit, entryMode: 'typing' };
      if (state.entryMode === 'value') {
        // a computed value (%, ±) that is not yet part of the expression is replaced
        return { ...state, entry: action.digit, entryMode: 'typing' };
      }
      if (state.entry === '0') return { ...state, entry: action.digit };
      if (state.entry === '-0') return { ...state, entry: `-${action.digit}` };
      if (digitCount(state.entry) >= MAX_ENTRY_DIGITS) return state;
      return { ...state, entry: state.entry + action.digit };
    }

    case 'point': {
      if (state.status !== 'input') return enterFresh('0.');
      if (state.entryMode !== 'typing') return { ...state, entry: '0.', entryMode: 'typing' };
      if (state.entry.includes('.')) return state;
      return { ...state, entry: `${state.entry}.` };
    }

    case 'op': {
      if (inError) return state;
      if (state.status === 'result') {
        return { ...initialState, tokens: [state.entry, action.op], entry: state.entry, entryMode: 'consumed' };
      }
      if (state.entryMode === 'consumed') {
        // operator after operator replaces the previous one
        const tokens = state.tokens.slice(0, -1).concat(action.op);
        return { ...state, tokens };
      }
      return {
        ...state,
        tokens: [...state.tokens, normalizeEntry(state.entry), action.op],
        entryMode: 'consumed',
      };
    }

    case 'equals': {
      if (inError || state.status === 'result') return state; // repeated = is a no-op
      const tokens =
        state.entryMode === 'consumed' ? state.tokens.slice(0, -1) : [...state.tokens, normalizeEntry(state.entry)];
      const frozen = expressionText(tokens, false);
      try {
        const result = formatNumber(evaluate(tokens.join(' ')));
        return { ...initialState, tokens: [], entry: result, entryMode: 'value', status: 'result', frozen };
      } catch (e) {
        if (e instanceof CalcError) {
          return { ...initialState, entry: '0', status: 'error', frozen, errorMessage: e.message };
        }
        throw e;
      }
    }

    case 'delete': {
      if (inError || state.status === 'result' || state.entryMode !== 'typing') return state;
      const next = state.entry.slice(0, -1);
      return { ...state, entry: next === '' || next === '-' ? '0' : next };
    }

    case 'percent':
    case 'sign': {
      if (inError) return state;
      const current = Number(normalizeEntry(state.entry));
      if (action.type === 'sign' && state.entryMode === 'consumed') {
        // ± right after an operator starts a negative operand: 3 − ± 2 = 5
        return { ...state, entry: '-0', entryMode: 'typing' };
      }
      if (action.type === 'sign' && state.entryMode === 'typing') {
        const entry = state.entry.startsWith('-') ? state.entry.slice(1) : `-${state.entry}`;
        return { ...state, entry };
      }
      const value = action.type === 'percent' ? current / 100 : -current;
      const entry = formatNumber(value);
      if (state.status === 'result') {
        return { ...initialState, entry, entryMode: 'value' };
      }
      return { ...state, entry, entryMode: 'value' };
    }
  }
}

/** Turn typed text like "5." / ".5"-style / "-0" into a clean number string. */
function normalizeEntry(entry: string): string {
  const n = Number(entry);
  if (!Number.isFinite(n)) return '0';
  return n === 0 ? '0' : entry.endsWith('.') ? entry.slice(0, -1) : entry;
}

export interface View {
  expression: string;
  result: string;
  error: boolean;
  /** Text prefixed to the live region so assistive tech hears the whole expression. */
  spokenPrefix: string;
}

export function view(state: State): View {
  if (state.status === 'error') {
    return {
      expression: `${toDisplay(state.frozen)} =`,
      result: state.errorMessage,
      error: true,
      spokenPrefix: 'Error: ',
    };
  }
  if (state.status === 'result') {
    return {
      expression: `${toDisplay(state.frozen)} =`,
      result: toDisplay(state.entry),
      error: false,
      spokenPrefix: `${spoken(state.frozen)} equals `,
    };
  }
  const typed = state.entryMode === 'consumed' ? [] : [state.entry];
  const parts = [...state.tokens.map((t) => (isOp(t) ? OP_GLYPH[t] : toDisplay(t))), ...typed.map(toDisplay)];
  const showExpression = state.tokens.length > 0;
  return {
    expression: showExpression ? parts.join(' ') : '',
    result: toDisplay(state.entry),
    error: false,
    spokenPrefix: '',
  };
}

function spoken(frozen: string): string {
  return frozen
    .split(' ')
    .map((t) => {
      const op = (Object.keys(OP_GLYPH) as Op[]).find((o) => OP_GLYPH[o] === t);
      if (op) return OP_WORD[op];
      return t.startsWith('-') ? `minus ${t.slice(1)}` : t;
    })
    .join(' ');
}
