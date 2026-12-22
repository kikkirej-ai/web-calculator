export const THEME_KEY = 'tally-theme';
export type Theme = 'light' | 'dark';

const THEME_COLOR: Record<Theme, string> = { light: '#F2EEE4', dark: '#121211' };

export function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function currentTheme(): Theme {
  const attr = document.documentElement.dataset['theme'];
  return attr === 'dark' || attr === 'light' ? attr : systemTheme();
}

function applyThemeColorMeta(theme: Theme): void {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
}

export function initThemeToggle(button: HTMLButtonElement): void {
  const sync = (): void => {
    const theme = currentTheme();
    button.setAttribute('aria-pressed', String(theme === 'dark'));
    applyThemeColorMeta(theme);
  };
  sync();
  button.addEventListener('click', () => {
    const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    root.classList.add('theme-animating');
    root.dataset['theme'] = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* storage unavailable: keep the in-memory choice only */
    }
    sync();
    window.setTimeout(() => root.classList.remove('theme-animating'), 200);
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', sync);
}
