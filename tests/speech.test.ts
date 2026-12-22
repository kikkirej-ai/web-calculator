import { describe, expect, it } from 'vitest';
import { speechFor } from '../src/calc/speech';
import { initialState, reduce, type Action, type State } from '../src/calc/state';
import { keyToAction } from '../src/keys';

function press(seq: string): State {
  let s = initialState;
  for (const ch of seq) s = reduce(s, keyToAction(ch)?.action as Action);
  return s;
}

describe('speechFor (R-F3)', () => {
  it('announces the running expression after an operator', () => {
    expect(speechFor(press('12+'))).toBe('12 plus');
  });

  it('announces only the current number while typing digits', () => {
    expect(speechFor(press('12+3'))).toBe('3');
  });

  it('announces the whole equation after =', () => {
    expect(speechFor(press('12+7*3='))).toBe('12 plus 7 times 3 equals 33');
  });

  it('speaks negatives and division in words', () => {
    expect(speechFor(press('6/'))).toBe('6 divided by');
    expect(speechFor(press('2-5='))).toBe('2 minus 5 equals minus 3');
  });

  it('keeps the Error: prefix', () => {
    expect(speechFor(press('8/0='))).toBe('Error: Cannot divide by zero');
  });
});
