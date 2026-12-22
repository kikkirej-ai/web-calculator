/**
 * Expression evaluator: tokenizer + shunting-yard + RPN evaluation.
 * Supports + - * / (also × ÷ −), decimals, exponent literals and unary minus on
 * numbers. Standard precedence (* / bind tighter than + -), left-associative.
 * No parentheses. Never uses eval / Function.
 */

export type Op = '+' | '-' | '*' | '/';
export type ErrorCode = 'DIV_ZERO' | 'OVERFLOW' | 'SYNTAX';

export class CalcError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'CalcError';
    this.code = code;
  }
}

export type Token = { type: 'num'; value: number } | { type: 'op'; value: Op };

const PRECEDENCE: Record<Op, number> = { '+': 1, '-': 1, '*': 2, '/': 2 };
const OP_ALIASES: Record<string, Op> = { '+': '+', '-': '-', '−': '-', '*': '*', '×': '*', '/': '/', '÷': '/' };
const NUMBER_RE = /(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/y;

/** Round to 15 significant digits so binary float noise (0.1+0.2) never accumulates. */
export function roundGuard(n: number): number {
  return n === 0 ? 0 : Number(n.toPrecision(15));
}

export function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input.charAt(i);
    if (ch === ' ') {
      i++;
      continue;
    }
    const op = OP_ALIASES[ch];
    const prev = tokens[tokens.length - 1];
    const expectOperand = prev === undefined || prev.type === 'op';
    if (op !== undefined && !(expectOperand && op === '-')) {
      if (expectOperand) throw new CalcError('SYNTAX', 'Unexpected operator');
      tokens.push({ type: 'op', value: op });
      i++;
      continue;
    }
    let negative = false;
    if (op === '-') {
      negative = true;
      i++;
    }
    NUMBER_RE.lastIndex = i;
    const m = NUMBER_RE.exec(input);
    if (!m) throw new CalcError('SYNTAX', 'Expected a number');
    const value = Number(m[0]);
    if (!Number.isFinite(value)) throw new CalcError('OVERFLOW', 'Number too large');
    tokens.push({ type: 'num', value: negative ? -value : value });
    i += m[0].length;
  }
  return tokens;
}

/** Shunting-yard: infix tokens → RPN. */
export function toRpn(tokens: Token[]): Token[] {
  const out: Token[] = [];
  const stack: Op[] = [];
  let expectOperand = true;
  for (const t of tokens) {
    if (t.type === 'num') {
      if (!expectOperand) throw new CalcError('SYNTAX', 'Missing operator');
      out.push(t);
      expectOperand = false;
    } else {
      if (expectOperand) throw new CalcError('SYNTAX', 'Missing operand');
      let top = stack[stack.length - 1];
      while (top !== undefined && PRECEDENCE[top] >= PRECEDENCE[t.value]) {
        out.push({ type: 'op', value: stack.pop() as Op });
        top = stack[stack.length - 1];
      }
      stack.push(t.value);
      expectOperand = true;
    }
  }
  if (expectOperand) throw new CalcError('SYNTAX', 'Missing operand');
  while (stack.length > 0) out.push({ type: 'op', value: stack.pop() as Op });
  return out;
}

function apply(op: Op, a: number, b: number): number {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '/':
      if (b === 0) throw new CalcError('DIV_ZERO', 'Cannot divide by zero');
      return a / b;
  }
}

export function evaluate(input: string): number {
  const rpn = toRpn(tokenize(input));
  const stack: number[] = [];
  for (const t of rpn) {
    if (t.type === 'num') {
      stack.push(t.value);
      continue;
    }
    const b = stack.pop();
    const a = stack.pop();
    if (a === undefined || b === undefined) throw new CalcError('SYNTAX', 'Malformed expression');
    const r = apply(t.value, a, b);
    if (!Number.isFinite(r)) throw new CalcError('OVERFLOW', 'Result too large');
    stack.push(roundGuard(r));
  }
  const result = stack[0];
  if (stack.length !== 1 || result === undefined) throw new CalcError('SYNTAX', 'Malformed expression');
  return result === 0 ? 0 : result; // normalise -0
}
