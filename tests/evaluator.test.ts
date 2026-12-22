import { describe, expect, it } from 'vitest';
import { CalcError, evaluate, tokenize } from '../src/calc/evaluator';
import { formatNumber } from '../src/calc/format';

const calc = (s: string): string => formatNumber(evaluate(s));

describe('evaluator', () => {
  it.each([
    ['7+8', '15'],
    ['9-12', '-3'],
    ['6*7', '42'],
    ['15/4', '3.75'],
    ['6×7', '42'],
    ['8÷2', '4'],
    ['5−3', '2'],
  ])('basic arithmetic %s = %s', (expr, out) => {
    expect(calc(expr)).toBe(out);
  });

  it('applies standard operator precedence (CTO override O1)', () => {
    expect(calc('2+3*4')).toBe('14');
    expect(calc('2*3+4')).toBe('10');
    expect(calc('12 + 7 × 3')).toBe('33');
    expect(calc('10-4/2')).toBe('8');
  });

  it('is left-associative', () => {
    expect(calc('10-4-3')).toBe('3');
    expect(calc('100/10/5')).toBe('2');
  });

  it('handles decimals', () => {
    expect(calc('.5+.25')).toBe('0.75');
    expect(calc('1.5*2')).toBe('3');
    expect(calc('3.')).toBe('3');
  });

  it('handles negatives', () => {
    expect(calc('-5+2')).toBe('-3');
    expect(calc('3 - -5')).toBe('8');
    expect(calc('2*-3')).toBe('-6');
    expect(calc('-2*-3')).toBe('6');
  });

  it('accepts exponent literals produced by the formatter', () => {
    expect(calc('1e+21 / 1e+20')).toBe('10');
  });

  it('division by zero raises DIV_ZERO', () => {
    expect(() => evaluate('1/0')).toThrow(CalcError);
    try {
      evaluate('5+8/0');
    } catch (e) {
      expect((e as CalcError).code).toBe('DIV_ZERO');
      expect((e as CalcError).message).toBe('Cannot divide by zero');
    }
    expect(() => evaluate('0/0')).toThrow(/divide by zero/);
  });

  it('cleans up float noise', () => {
    expect(calc('0.1+0.2')).toBe('0.3');
    expect(calc('0.1+0.2-0.3')).toBe('0');
    expect(calc('1/3*3')).toBe('1');
    expect(calc('0.7*3')).toBe('2.1');
  });

  it('handles long numbers without overflowing the display', () => {
    expect(calc('1/3')).toBe('0.333333333333');
    expect(calc('99999999999*99999999999')).toBe('9.9999999998e+21');
    expect(calc('1/3').length).toBeLessThanOrEqual(16);
    expect(calc('123456789012345*987654321098765').length).toBeLessThanOrEqual(16);
    expect(calc('1/3000000000')).toMatch(/e-/);
  });

  it('reports overflow instead of Infinity', () => {
    expect(() => evaluate('1e308*10')).toThrow(/too large/);
  });

  it('never yields -0', () => {
    expect(Object.is(evaluate('0*-5'), -0)).toBe(false);
    expect(calc('0*-5')).toBe('0');
  });

  it.each(['', '+', '2+', '*3', '2**3', '2 3', 'abc', '2+(3)', '--2'])('rejects malformed input %j', (expr) => {
    expect(() => evaluate(expr)).toThrow(CalcError);
  });

  it('tokenizes with spaces and unary minus', () => {
    expect(tokenize('1 + -2')).toEqual([
      { type: 'num', value: 1 },
      { type: 'op', value: '+' },
      { type: 'num', value: -2 },
    ]);
  });
});

describe('formatNumber', () => {
  it('formats common values', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(-0)).toBe('0');
    expect(formatNumber(0.30000000000000004)).toBe('0.3');
    expect(formatNumber(-1.5)).toBe('-1.5');
    expect(formatNumber(1e21)).toBe('1e+21');
  });
  it('rejects non-finite values', () => {
    expect(() => formatNumber(Infinity)).toThrow();
    expect(() => formatNumber(NaN)).toThrow();
  });
});
