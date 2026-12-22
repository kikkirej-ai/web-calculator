import './styles/tokens.css';
import './styles/app.css';
import { ERROR_DISABLED_KEYS, initialState, reduce, view, type Action, type State } from './calc/state';
import { speechFor } from './calc/speech';
import { dataKeyToAction, keyToAction } from './keys';
import { initThemeToggle } from './theme';

function must<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element ${selector}`);
  return el;
}

const displayEl = must<HTMLElement>('.display');
const expressionEl = must<HTMLElement>('#expression');
const resultBox = must<HTMLElement>('.result-box');
const resultText = must<HTMLElement>('#result-text');
const resultSpeech = must<HTMLElement>('#result-speech');
const keys = Array.from(document.querySelectorAll<HTMLButtonElement>('.key[data-key]'));

let state: State = initialState;

function render(): void {
  const v = view(state);
  expressionEl.textContent = v.expression;
  expressionEl.scrollLeft = expressionEl.scrollWidth;
  expressionEl.classList.toggle('is-overflowing', expressionEl.scrollWidth > expressionEl.clientWidth);
  resultSpeech.textContent = speechFor(state);
  resultText.textContent = v.result;
  resultBox.style.setProperty('--len', String(v.error ? 0 : Math.max(1, v.result.length)));
  displayEl.classList.toggle('is-error', v.error);
  resultText.classList.toggle('is-error', v.error);
  for (const key of keys) {
    const disabled = v.error && (ERROR_DISABLED_KEYS as readonly string[]).includes(key.dataset['key'] ?? '');
    if (disabled) key.setAttribute('aria-disabled', 'true');
    else key.removeAttribute('aria-disabled');
  }
}

function dispatch(action: Action): void {
  state = reduce(state, action);
  render();
}

// On-screen keys (native click handles mouse, touch, Enter and Space on a focused button).
for (const key of keys) {
  key.addEventListener('click', () => {
    if (key.getAttribute('aria-disabled') === 'true') return;
    const action = dataKeyToAction(key.dataset['key'] ?? '');
    if (action) dispatch(action);
  });
}

// Physical keyboard.
document.addEventListener('keydown', (e: KeyboardEvent) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const target = e.target;
  if (target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) {
    if (!target.classList.contains('key')) return; // theme toggle keeps native Enter/Space
    if (e.key === ' ') return; // Space on a key stays native (clicks it)
    // Enter on a focused key means "equals", not "press this key again"
    e.preventDefault();
    if (!e.repeat) dispatch({ type: 'equals' });
    return;
  }
  const hit = keyToAction(e.key);
  if (!hit) return;
  e.preventDefault();
  if (e.repeat && hit.dataKey === '=') return;
  const el = keys.find((k) => k.dataset['key'] === hit.dataKey);
  if (el && el.getAttribute('aria-disabled') !== 'true') {
    el.classList.add('is-pressed');
    window.setTimeout(() => el.classList.remove('is-pressed'), 120);
    dispatch(hit.action);
  } else if (!el) {
    dispatch(hit.action);
  }
});

initThemeToggle(must<HTMLButtonElement>('#theme-toggle'));
render();
