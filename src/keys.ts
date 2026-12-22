import type { Action } from './calc/state';

/** Map a KeyboardEvent.key to a calculator action plus the on-screen key to flash. */
export function keyToAction(key: string): { action: Action; dataKey: string } | null {
  if (key.length === 1 && key >= '0' && key <= '9') return { action: { type: 'digit', digit: key }, dataKey: key };
  switch (key) {
    case '.':
    case ',':
      return { action: { type: 'point' }, dataKey: '.' };
    case '+':
      return { action: { type: 'op', op: '+' }, dataKey: '+' };
    case '-':
      return { action: { type: 'op', op: '-' }, dataKey: '-' };
    case '*':
    case 'x':
    case 'X':
      return { action: { type: 'op', op: '*' }, dataKey: '*' };
    case '/':
      return { action: { type: 'op', op: '/' }, dataKey: '/' };
    case 'Enter':
    case '=':
      return { action: { type: 'equals' }, dataKey: '=' };
    case 'Backspace':
      return { action: { type: 'delete' }, dataKey: 'DEL' };
    case 'Escape':
      return { action: { type: 'clear' }, dataKey: 'AC' };
    case '%':
      return { action: { type: 'percent' }, dataKey: '%' };
    default:
      return null;
  }
}

/** Map an on-screen key's data-key to an action. */
export function dataKeyToAction(dataKey: string): Action | null {
  if (dataKey === 'AC') return { type: 'clear' };
  if (dataKey === 'DEL') return { type: 'delete' };
  if (dataKey === 'SIGN') return { type: 'sign' };
  return keyToAction(dataKey)?.action ?? null;
}
