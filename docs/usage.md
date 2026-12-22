# Using Tally

## Basics

Type numbers and operators with the on-screen keys or your keyboard. Press `=` (or Enter) to see the result. The line above the result shows the expression you are building.

Calculations follow standard precedence: multiplication and division are done before addition and subtraction, and operators of equal rank go left to right. For example, `2 + 3 × 4` gives **14**, not 20.

There are no parentheses.

## Buttons

| Button | What it does |
|---|---|
| `0`–`9` | Enter a digit. A number can have up to 15 digits. |
| `.` | Start the decimal part. Only one point per number. |
| `+` `−` `×` `÷` | Choose an operator. Pressing another operator right away replaces the previous one. |
| `=` | Calculate. After a result, pressing `=` again does nothing. |
| `AC` | Clear everything, including errors. |
| `⌫` (delete) | Remove the last typed character. Works only on a number you are typing, not on a result. |
| `%` | Percent, depending on context (see [Percent](#percent)). |
| `±` | Switch the current number between positive and negative. Pressed right after an operator, it starts a negative number (`3 − ± 2 = 5`). |

Typing a digit after a result starts a new calculation. Pressing an operator after a result continues from that result.

## Percent

The `%` key depends on the operator before the number:

| You type | Meaning | Result |
|---|---|---|
| `200 + 10 %` | 10% **of 200**, added | `220` |
| `200 − 10 %` | 10% **of 200**, subtracted | `180` |
| `200 × 10 %` | 10 ÷ 100 | `20` |
| `200 ÷ 10 %` | 10 ÷ 100 | `2000` |
| `50 %` (alone) | 50 ÷ 100 | `0.5` |

## Keyboard shortcuts

| Key | Action |
|---|---|
| `0`–`9` | Digits |
| `.` or `,` | Decimal point |
| `+` `-` `*` `/` | Add, subtract, multiply, divide |
| `x` or `X` | Multiply |
| `Enter` or `=` | Equals. Enter always calculates, even after you clicked a key with the mouse. |
| `Backspace` | Delete |
| `Esc` | Clear (AC) |
| `%` | Percent |

`±` has no keyboard shortcut. Use the on-screen key.

## Screen readers

The display announces what you are building. After an operator you hear the running expression (for example "12 plus"). After `=` you hear the whole equation and result ("12 plus 7 times 3 equals 33"). The keys are named by their symbol, such as "÷ divide" and "× multiply", so voice-control users can say what they see.

## Results and display

Results are shown with up to about 12 significant digits. Very large or very small values switch to exponent form (for example `1.23457e+20`). Rounding hides floating-point noise, so `0.1 + 0.2` shows `0.3`.

## Errors

| Message | When it appears |
|---|---|
| Cannot divide by zero | You divide by 0. |
| Result too large | The result is too big to represent. |

While an error is shown, the operator keys, `=`, `%`, `±` and delete are disabled. Press `AC`, or type a digit or decimal point, to start again.

## Theme toggle

The button at the top right of the calculator switches between light and dark mode. On first visit Tally follows your system setting. After you use the toggle, your choice is saved in this browser and used on later visits.
