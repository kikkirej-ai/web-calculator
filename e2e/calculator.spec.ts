import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const result = (page: Page) => page.getByTestId('result');
const expression = (page: Page) => page.getByTestId('expression');
const key = (page: Page, k: string) => page.locator(`.key[data-key="${k}"]`);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('click path: 12 + 7 × 3 = 33', async ({ page }) => {
  for (const k of ['1', '2', '+', '7', '*', '3', '=']) await key(page, k).click();
  await expect(result(page)).toHaveText('33');
  await expect(expression(page)).toHaveText('12 + 7 × 3 =');
});

test('keyboard path: 12 + 7 × 3 = 33', async ({ page }) => {
  await page.keyboard.type('12+7*3');
  await expect(result(page)).toHaveText('3');
  await page.keyboard.press('Enter');
  await expect(result(page)).toHaveText('33');
  await expect(expression(page)).toHaveText('12 + 7 × 3 =');
});

test('standard precedence and float display', async ({ page }) => {
  await page.keyboard.type('2+3*4=');
  await expect(result(page)).toHaveText('14');
  await page.keyboard.press('Escape');
  await page.keyboard.type('0.1+0.2=');
  await expect(result(page)).toHaveText('0.3');
});

test('divide by zero shows an error and recovers (click + keyboard)', async ({ page }) => {
  for (const k of ['8', '/', '0', '=']) await key(page, k).click();
  await expect(result(page)).toHaveText('Cannot divide by zero');
  await expect(expression(page)).toHaveText('8 ÷ 0 =');
  await expect(page.locator('.display')).toHaveClass(/is-error/);
  await expect(key(page, '+')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#result')).toContainText('Error: ');

  await page.keyboard.press('+'); // ignored while in error
  await expect(result(page)).toHaveText('Cannot divide by zero');

  await page.keyboard.press('5');
  await expect(result(page)).toHaveText('5');
  await expect(page.locator('.display')).not.toHaveClass(/is-error/);

  await page.keyboard.type('/0=');
  await expect(result(page)).toHaveText('Cannot divide by zero');
  await page.keyboard.press('Escape');
  await expect(result(page)).toHaveText('0');
});

test('clear and delete', async ({ page }) => {
  await page.keyboard.type('123');
  await page.keyboard.press('Backspace');
  await expect(result(page)).toHaveText('12');
  await key(page, 'DEL').click();
  await key(page, 'DEL').click();
  await expect(result(page)).toHaveText('0');
  await page.keyboard.type('9+9');
  await key(page, 'AC').click();
  await expect(result(page)).toHaveText('0');
  await expect(expression(page)).toHaveText('');
});

test('long results never overflow the display', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.keyboard.type('99999999999*99999999999=');
  await expect(result(page)).toHaveText('9.9999999998e+21');
  const overflow = await page.evaluate(() => {
    const box = document.querySelector('.result-box') as HTMLElement;
    const text = document.querySelector('#result-text') as HTMLElement;
    return { scroll: document.documentElement.scrollWidth - window.innerWidth, text: text.getBoundingClientRect().right - box.getBoundingClientRect().right };
  });
  expect(overflow.scroll).toBeLessThanOrEqual(0);
  expect(overflow.text).toBeLessThanOrEqual(1);
});

test('dark mode toggle persists across reload', async ({ page }) => {
  const toggle = page.getByTestId('theme-toggle');
  const html = page.locator('html');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('tally-theme'))).toBe('dark');
  await toggle.click();
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
});

test.describe('system dark preference', () => {
  test.use({ colorScheme: 'dark' });
  test('follows prefers-color-scheme on first load', async ({ page }) => {
    await expect(page.getByTestId('theme-toggle')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('tally-theme'))).toBeNull();
  });
});

test('CSP is present and nothing violates it', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text());
  });
  await page.reload();
  await page.keyboard.type('1+1=');
  await expect(result(page)).toHaveText('2');
  await page.getByTestId('theme-toggle').click();
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toBe("default-src 'self'");
  expect(violations).toEqual([]);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`axe: no serious/critical violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.reload();
    await page.keyboard.type('8/0=');
    for (const state of ['error', 'normal']) {
      const { violations } = await new AxeBuilder({ page })
        .options({ rules: { 'label-content-name-mismatch': { enabled: true } } })
        .analyze();
      const bad = violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical' || v.id === 'label-content-name-mismatch',
      );
      expect(bad, `${scheme}/${state}: ${JSON.stringify(bad.map((v) => v.id))}`).toEqual([]);
      await page.keyboard.press('Escape');
      await page.keyboard.type('12+3=');
    }
  });
}

test('every control is keyboard reachable with a visible focus ring', async ({ page }) => {
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('theme-toggle')).toBeFocused();
  for (let i = 0; i < 20; i++) await page.keyboard.press('Tab');
  await expect(key(page, '=')).toBeFocused();
  const outline = await key(page, '=').evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe('solid');
  await page.keyboard.press('Space'); // native button activation, handled once
  await expect(result(page)).toHaveText('0');
});

test('button accessible names', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'divide' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'delete' })).toBeVisible();
  await expect(page.getByRole('button', { name: '=', exact: true })).toBeVisible();
  await expect(page.locator('#result')).toHaveAttribute('aria-live', 'polite');
});

test('R-F1 Enter after clicking keys calculates: 2 + 3 = 5', async ({ page }) => {
  for (const k of ['2', '+', '3']) await key(page, k).click();
  await page.keyboard.press('Enter');
  await expect(result(page)).toHaveText('5');
  await expect(expression(page)).toHaveText('2 + 3 =');
});

test('R-F1 theme toggle still toggles with Enter and Space', async ({ page }) => {
  const toggle = page.getByTestId('theme-toggle');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

test('R-F2 every glyph key accessible name contains its visible glyph', async ({ page }) => {
  for (const k of ['AC', '%', '/', '*', '-', '+', 'SIGN', '.', '=']) {
    const el = key(page, k);
    const glyph = ((await el.textContent()) ?? '').trim();
    const name = await el.evaluate((n) => n.getAttribute('aria-label') ?? n.textContent ?? '');
    expect(name, `key ${k}`).toContain(glyph);
  }
});

test('R-F3 live region announces the operator and the full equation', async ({ page }) => {
  await page.keyboard.type('12+');
  await expect(page.locator('#result')).toContainText('12 plus');
  await page.keyboard.type('7*3=');
  await expect(page.locator('#result')).toContainText('12 plus 7 times 3 equals 33');
  expect(await page.locator('#result').getAttribute('aria-live')).toBe('polite');
});

test('R-F4 200 + 10 % = shows 220', async ({ page }) => {
  for (const k of ['2', '0', '0', '+', '1', '0', '%', '=']) await key(page, k).click();
  await expect(result(page)).toHaveText('220');
});

test('R-h1 page has exactly one h1', async ({ page }) => {
  await expect(page.locator('h1')).toHaveCount(1);
});
