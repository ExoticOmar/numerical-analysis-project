# Numerical Analysis — Chapter 2: Root-Finding Methods

Course project implementing four numerical methods for solving nonlinear equations $f(x) = 0$ in both **C++** (`main.cpp`) and an interactive **HTML / CSS / JavaScript** web application (`index.html`).

## Main Function
$$f(x) = e^{-x}\cos(x) - x^3 + 2$$

- **Derivative (Newton-Raphson):** $f'(x) = -e^{-x}(\cos(x) + \sin(x)) - 3x^2$
- **Fixed-Point Rearrangement:** $g(x) = \sqrt[3]{e^{-x}\cos(x) + 2}$
- **Approximate Root:** $x \approx 1.276679$

## Implemented Methods
1. **Bisection Method**
2. **Fixed-Point Iteration**
3. **Newton-Raphson Method**
4. **Secant Method**

## Files
- `main.cpp` — Complete C++ console program with all 4 methods.
- `index.html`, `style.css`, `script.js` — Interactive web interface with iteration tables, convergence graphs, side-by-side comparison, CSV export, and built-in C++ code viewer.

## Group Members
- Student Name 1 — ID: 00000000
- Student Name 2 — ID: 00000000
- Student Name 3 — ID: 00000000
- Student Name 4 — ID: 00000000
