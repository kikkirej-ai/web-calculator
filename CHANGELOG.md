# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [1.1.0] - 2026-12-22

### Changed
- `%` is now context-aware: after `+` or `−` it is a percentage of the left number (`200 + 10 %` = 220, `200 − 10 %` = 180); after `×` or `÷`, or on its own, it divides by 100 (`200 × 10 %` = 20, `50 %` = 0.5).

### Fixed
- Enter always means `=`, even after clicking a key (it used to press the focused key again).
- Key accessible names now contain their visible symbol (WCAG 2.5.3 Label in Name).
- Screen readers hear the running expression, such as "12 plus", and the full equation after `=` (WCAG 4.1.3 Status Messages).
- The page now has a single `h1` heading.

## [1.0.0] - 2026-12-22

### Added
- Calculator with digits, decimal point, `+ − × ÷`, `=`, `AC`, delete, `%` and `±`.
- Standard operator precedence (`2 + 3 × 4 = 14`).
- Full keyboard support.
- Clear error messages for division by zero and overflow.
- Light and dark themes with a toggle. The choice is remembered in the browser.
- Accessible display (live region announces results) and a keyboard shortcuts panel.
- Unit tests (Vitest) and end-to-end tests with accessibility checks (Playwright + axe).

[1.1.0]: https://github.com/kikkirej-ai/web-calculator/releases/tag/v1.1.0
[1.0.0]: https://github.com/kikkirej-ai/web-calculator/releases/tag/v1.0.0
