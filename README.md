# Numerical Analysis — Chapter 2: Root-Finding Methods

Course project implementing four numerical methods for solving nonlinear equations $f(x) = 0$ in both **C++** (`main.cpp`) and an interactive **HTML / CSS / JavaScript** web application (`index.html`).

## Main Function
$$f(x) = e^{-x}\cos(x) - x^3 + 2$$

- **Derivative (Newton-Raphson):** $f'(x) = -e^{-x}(\cos(x) + \sin(x)) - 3x^2$
- **Approximate Root:** $x \approx 1.276679$

## Implemented Methods
1. **Bisection Method**
2. **False Position Method (Regula Falsi)**
3. **Newton-Raphson Method**
4. **Secant Method**

## Features
- Manual function input with built-in syntax guide (`exp`, `cos`, `sin`, `tan`, `sqrt`, `cbrt`, `ln`, `log10`, `abs`, `pi`, `e`, `^`).
- Customizable **Max Iterations** and **Decimal Precision (`setprecision`)**.
- **Check Root in `f(x)`** button: substitutes the approximate root after any chosen iteration back into the original function $f(x)$.
- **Absolute & Relative Error** button: calculates $|x_n - x_{n-1}|$, $\frac{|x_n - x_{n-1}|}{|x_n|}$ (and `%`), and $|f(x_n)|$ for the last iteration.
- **View C++ Code** modal with an interactive hover line-by-line explainer.

## Group Members
- Member 1 — ID: 00000000
- Member 2 — ID: 00000000
- Member 3 — ID: 00000000
- Member 4 — ID: 00000000
