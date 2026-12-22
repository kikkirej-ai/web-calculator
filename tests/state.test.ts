import { describe, expect, it } from 'vitest';
import { initialState, reduce, view, type Action, type State } from '../src/calc/state';
import { dataKeyToAction, keyToAction } from '../src/keys';

/** Feed a compact key string like "12+7*3=" through the reducer. "C" = AC, "<" = ⌫, "~" = ±. */
function press(seq: string, from: State = initialState): State {
  let s = from;
  for (const ch of seq) {
    const a: Action | null =
      ch === 'C'
        ? { type: 'clear' }
        : ch === '<'
          ? { type: 'delete' }
          : ch === '~'
            ? { type: 'sign' }
            : (keyToAction(ch)?.action ?? null);
    if (!a) throw new Error(`bad key ${ch}`);
    s = reduce(s, a);
  }
  return s;
}
const show = (seq: string, from?: State) => view(press(seq, from));

describe('input state', () => {
  it('starts at 0 with an empty expression', () => {
    expect(view(initialState)).toMatchObject({ expression: '', result: '0', error: false });
  });

  it('golden path: 12 + 7 × 3 = 33', () => {
    expect(show('12+7*3')).toMatchObject({ expression: '12 + 7 × 3', result: '3' });
    expect(show('12+7*3=')).toMatchObject({ expression: '12 + 7 × 3 =', result: '33' });
  });

  it('applies precedence: 2+3×4 = 14', () => {
    expect(show('2+3*4=').result).toBe('14');
  });

  it('leading zeros collapse and a second point is ignored', () => {
    expect(show('007').result).toBe('7');
    expect(show('1.2.3').result).toBe('1.23');
    expect(show('.5').result).toBe('0.5');
    expect(show('.5+.5=').result).toBe('1');
  });

  it('limits typed digits', () => {
    expect(show('1234567890123456789').result).toBe('123456789012345');
  });

  it('AC resets everything', () => {
    expect(press('12+3C')).toEqual(initialState);
    expect(press('8/0=C')).toEqual(initialState);
  });

  it('⌫ removes the last character and leaves 0 on a single digit', () => {
    expect(show('123<').result).toBe('12');
    expect(show('5<').result).toBe('0');
    expect(show('1.5<<').result).toBe('1');
    expect(show('<').result).toBe('0');
    expect(show('~5<').result).toBe('0');
  });

  it('⌫ does nothing on results or after an operator', () => {
    expect(show('12=<').result).toBe('12');
    expect(show('12+<').expression).toBe('12 +');
  });

  it('a repeated operator replaces the previous one', () => {
    expect(show('5+*').expression).toBe('5 ×');
    expect(show('5+*-3=').result).toBe('2');
    expect(show('5+-*3=').result).toBe('15');
  });

  it('an operator first starts from 0', () => {
    expect(show('+5=').result).toBe('5');
  });

  it('a trailing operator is dropped on =', () => {
    expect(show('5+=')).toMatchObject({ expression: '5 =', result: '5' });
  });

  it('repeated = does not corrupt state', () => {
    const once = press('2+3=');
    expect(press('==', once)).toEqual(once);
    expect(show('2+3===').result).toBe('5');
    expect(show('=').result).toBe('0');
  });

  it('continues from a result with an operator, or starts fresh with a digit', () => {
    expect(show('2+3=*4=').result).toBe('20');
    expect(show('2+3=7').result).toBe('7');
    expect(show('2+3=7').expression).toBe('');
    expect(show('2+3=.').result).toBe('0.');
  });

  it('float display: 0.1 + 0.2 = 0.3', () => {
    expect(show('0.1+0.2=').result).toBe('0.3');
  });

  it('long results never exceed 16 characters', () => {
    expect(show('99999999999*99999999999=').result.length).toBeLessThanOrEqual(16);
    expect(show('1/3=').result).toBe('0.333333333333');
  });

  it('R-F4 a + b% adds b percent of a; a − b% subtracts it', () => {
    expect(show('200+10%').result).toBe('20');
    expect(show('200+10%=').result).toBe('220');
    expect(show('200-10%=').result).toBe('180');
  });

  it('R-F4 × and ÷ use plain b/100', () => {
    expect(show('200*10%=').result).toBe('20');
    expect(show('200/50%=').result).toBe('400');
  });

  it('R-F4 chained: 100 + 10% + 10% = 121', () => {
    expect(show('100+10%+10%=').result).toBe('121');
  });

  it('R-F4 % after an operator alone falls back to b/100', () => {
    expect(show('200+%').result).toBe('2');
  });

  it('% divides the current entry by 100', () => {
    expect(show('50%').result).toBe('0.5');
    expect(show('50%%').result).toBe('0.005');
    expect(show('50=%').result).toBe('0.5');
  });

  it('± toggles the sign of the entry and of results', () => {
    expect(show('5~').result).toBe('−5');
    expect(show('5~~').result).toBe('5');
    expect(show('~5').result).toBe('−5');
    expect(show('2+3=~').result).toBe('−5');
    expect(show('3-~2=').result).toBe('5'); // 3 − (−2)
    expect(show('5+~').expression).toBe('5 + −0');
  });

  it('uses the real minus glyph for display', () => {
    expect(show('9-12=').result).toBe('−3');
    expect(show('9-12=').expression).toBe('9 − 12 =');
  });

  it('negative results can be reused', () => {
    expect(show('9-12=*2=').result).toBe('−6');
  });

  describe('divide by zero', () => {
    it('shows an error, never Infinity/NaN', () => {
      const v = show('8/0=');
      expect(v).toMatchObject({ error: true, result: 'Cannot divide by zero', expression: '8 ÷ 0 =' });
      expect(JSON.stringify(v)).not.toMatch(/Infinity|NaN/);
    });
    it('ignores operators, =, %, ± and ⌫ while in error', () => {
      const err = press('8/0=');
      for (const seq of ['+', '=', '%', '~', '<']) expect(press(seq, err)).toEqual(err);
    });
    it('recovers on a digit, point, AC or Escape', () => {
      const err = press('8/0=');
      expect(view(press('5', err))).toMatchObject({ error: false, result: '5', expression: '' });
      expect(view(press('.', err))).toMatchObject({ error: false, result: '0.' });
      expect(press('C', err)).toEqual(initialState);
      expect(reduce(err, keyToAction('Escape')!.action)).toEqual(initialState);
      expect(show('+4=', press('3', err)).result).toBe('7');
    });
    it('catches ÷0 in the middle of an expression', () => {
      expect(show('1+8/0*3=').error).toBe(true);
      expect(show('0/0=').error).toBe(true);
    });
  });
});

describe('key maps', () => {
  it('maps keyboard keys', () => {
    expect(keyToAction('7')?.action).toEqual({ type: 'digit', digit: '7' });
    expect(keyToAction(',')?.action).toEqual({ type: 'point' });
    expect(keyToAction('x')?.action).toEqual({ type: 'op', op: '*' });
    expect(keyToAction('Enter')?.dataKey).toBe('=');
    expect(keyToAction('Backspace')?.dataKey).toBe('DEL');
    expect(keyToAction('Escape')?.action).toEqual({ type: 'clear' });
    expect(keyToAction('%')?.action).toEqual({ type: 'percent' });
    expect(keyToAction('q')).toBeNull();
    expect(keyToAction('10')).toBeNull();
  });
  it('maps on-screen keys', () => {
    expect(dataKeyToAction('AC')).toEqual({ type: 'clear' });
    expect(dataKeyToAction('SIGN')).toEqual({ type: 'sign' });
    expect(dataKeyToAction('DEL')).toEqual({ type: 'delete' });
    expect(dataKeyToAction('/')).toEqual({ type: 'op', op: '/' });
    expect(dataKeyToAction('nope')).toBeNull();
  });
});
