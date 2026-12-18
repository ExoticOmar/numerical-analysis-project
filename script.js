// ============================================================
// Math Expression Parser
// Supports: +, -, *, /, ^, (), x, pi, e, sin, cos, tan,
//           exp, ln, log, sqrt, cbrt, abs
// ============================================================
function compileExpr(raw) {
    const tokens = tokenize(raw);
    if (tokens.length === 0) throw new Error("Please enter a valid function.");

    let pos = 0;
    const peek = () => tokens[pos] || null;
    const next = () => tokens[pos++];

    function parseAddSub() {
        let left = parseMulDiv();
        while (peek() && (peek().v === "+" || peek().v === "-")) {
            const op = next().v;
            const right = parseMulDiv();
            const l = left, r = right;
            left = op === "+" ? (x) => l(x) + r(x) : (x) => l(x) - r(x);
        }
        return left;
    }

    function parseMulDiv() {
        let left = parseUnary();
        while (peek() && (peek().v === "*" || peek().v === "/")) {
            const op = next().v;
            const right = parseUnary();
            const l = left, r = right;
            left = op === "*" ? (x) => l(x) * r(x) : (x) => l(x) / r(x);
        }
        return left;
    }

    function parseUnary() {
        if (peek() && peek().v === "+") { next(); return parseUnary(); }
        if (peek() && peek().v === "-") {
            next();
            const inner = parseUnary();
            return (x) => -inner(x);
        }
        return parsePow();
    }

    function parsePow() {
        let base = parsePrimary();
        if (peek() && peek().v === "^") {
            next();
            const exp = parseUnary();
            const b = base, e = exp;
            return (x) => Math.pow(b(x), e(x));
        }
        return base;
    }

    function parsePrimary() {
        const tok = peek();
        if (!tok) throw new Error("Unexpected end of expression.");

        if (tok.t === "num") {
            next();
            const val = tok.v;
            return () => val;
        }

        if (tok.t === "id") {
            next();
            const name = tok.v.toLowerCase();
            if (name === "x") return (x) => x;
            if (name === "pi") return () => Math.PI;
            if (name === "e") return () => Math.E;

            const funcs = {
                sin: Math.sin, cos: Math.cos, tan: Math.tan,
                asin: Math.asin, acos: Math.acos, atan: Math.atan,
                exp: Math.exp, ln: Math.log, log: Math.log,
                sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs
            };

            if (funcs[name]) {
                if (!peek() || peek().v !== "(") throw new Error("Expected '(' after " + name);
                next();
                const arg = parseAddSub();
                if (!peek() || peek().v !== ")") throw new Error("Missing ')' after " + name);
                next();
                const fn = funcs[name];
                return (x) => fn(arg(x));
            }
            throw new Error("Unknown function or variable: " + tok.v);
        }

        if (tok.v === "(") {
            next();
            const inner = parseAddSub();
            if (!peek() || peek().v !== ")") throw new Error("Missing closing ')'");
            next();
            return inner;
        }

        throw new Error("Unexpected token: " + tok.v);
    }

    const fn = parseAddSub();
    if (pos < tokens.length) throw new Error("Unexpected token: " + tokens[pos].v);
    return fn;
}

function tokenize(str) {
    const raw = [];
    let i = 0;

    while (i < str.length) {
        const ch = str[i];
        if (/\s/.test(ch)) { i++; continue; }

        if (/[0-9.]/.test(ch)) {
            let num = "";
            while (i < str.length && /[0-9.]/.test(str[i])) num += str[i++];
            if (isNaN(Number(num))) throw new Error("Invalid number: " + num);
            raw.push({ t: "num", v: parseFloat(num) });
            continue;
        }

        if (/[a-zA-Z_]/.test(ch)) {
            let id = "";
            while (i < str.length && /[a-zA-Z0-9_]/.test(str[i])) id += str[i++];
            raw.push({ t: "id", v: id });
            continue;
        }

        if ("+-*/^()".includes(ch)) {
            raw.push({ t: "op", v: ch });
            i++;
            continue;
        }

        throw new Error("Invalid character: " + ch);
    }

    const out = [];
    for (const curr of raw) {
        const prev = out[out.length - 1];
        if (prev) {
            const prevVal = prev.t === "num" || prev.v === ")" ||
                (prev.t === "id" && ["x", "pi", "e"].includes(prev.v.toLowerCase()));
            const currVal = curr.t === "id" || curr.v === "(" || curr.t === "num";
            if (prevVal && currVal) out.push({ t: "op", v: "*" });
        }
        out.push(curr);
    }
    return out;
}

// ============================================================
// Number Formatting respecting user precision (setprecision)
// ============================================================
function formatNum(val, precision) {
    if (!Number.isFinite(val)) return "NaN";
    if (val === 0) return (0).toFixed(precision);
    const minFixed = Math.pow(10, -precision);
    if ((Math.abs(val) < minFixed && Math.abs(val) > 0) || Math.abs(val) >= 1e9) {
        const sciDigits = Math.min(precision, 6);
        const parts = val.toExponential(sciDigits).split("e");
        const exp = parseInt(parts[1], 10);
        return parts[0] + " &times; 10<sup>" + exp + "</sup>";
    }
    return val.toFixed(precision);
}

// ============================================================
// The 4 Numerical Methods
// ============================================================
function solveBisection(f, a, b, maxIter, precision) {
    if (a === b) throw new Error("Interval start (a) and end (b) must be different.");
    if (a > b) [a, b] = [b, a];

    let fa = f(a);
    let fb = f(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
        throw new Error("f(a) or f(b) is undefined.");
    }
    if ((fa > 0) === (fb > 0) && fa !== 0 && fb !== 0) {
        throw new Error("Wrong interval: f(a) and f(b) must have opposite signs.");
    }

    const rows = [];
    let c = a;
    let fc = fa;

    for (let n = 1; n <= maxIter; n++) {
        c = a + (b - a) / 2;
        fc = f(c);

        rows.push([
            n,
            formatNum(a, precision),
            formatNum(b, precision),
            formatNum(c, precision),
            formatNum(fa, precision),
            formatNum(fb, precision),
            formatNum(fc, precision)
        ]);

        if (fc === 0 || Math.abs(b - a) / 2 < 1e-13) break;

        if ((fa > 0) !== (fc > 0)) {
            b = c;
            fb = fc;
        } else {
            a = c;
            fa = fc;
        }
    }

    return {
        root: c,
        fx: fc,
        iterations: rows.length,
        headers: ["n", "a", "b", "c", "f(a)", "f(b)", "f(c)"],
        accentCol: 3,
        rows
    };
}

function solveFixedPoint(f, g, x0, maxIter, precision) {
    const rows = [];
    let x1 = x0;

    for (let n = 1; n <= maxIter; n++) {
        x1 = g(x0);
        if (!Number.isFinite(x1) || Math.abs(x1) > 1e12) {
            throw new Error("Method diverged at iteration " + n + ". Try another g(x) or x0.");
        }

        const err = Math.abs(x1 - x0);
        const fx1 = f(x1);

        rows.push([
            n,
            formatNum(x0, precision),
            formatNum(x1, precision),
            formatNum(err, precision),
            formatNum(fx1, precision)
        ]);

        if (err < 1e-12 || fx1 === 0) break;
        x0 = x1;
    }

    return {
        root: x1,
        fx: f(x1),
        iterations: rows.length,
        headers: ["n", "x0", "x1 = g(x0)", "|x1 - x0|", "f(x1)"],
        accentCol: 2,
        rows
    };
}

function solveNewton(f, x0, maxIter, precision) {
    const h = 1e-6;
    const df = (x) => (f(x + h) - f(x - h)) / (2 * h);
    const rows = [];
    let x1 = x0;

    for (let n = 1; n <= maxIter; n++) {
        const fx0 = f(x0);
        const dfx0 = df(x0);

        if (!Number.isFinite(fx0) || !Number.isFinite(dfx0)) {
            throw new Error("Function or derivative became undefined at iteration " + n + ".");
        }
        if (Math.abs(dfx0) < 1e-12) {
            throw new Error("Division by zero: f'(x) is too close to 0.");
        }

        x1 = x0 - fx0 / dfx0;
        if (!Number.isFinite(x1) || Math.abs(x1) > 1e12) {
            throw new Error("Method diverged at iteration " + n + ".");
        }

        const fx1 = f(x1);
        rows.push([
            n,
            formatNum(x0, precision),
            formatNum(fx0, precision),
            formatNum(dfx0, precision),
            formatNum(x1, precision),
            formatNum(fx1, precision)
        ]);

        if (Math.abs(x1 - x0) < 1e-12 || Math.abs(fx1) < 1e-13) break;
        x0 = x1;
    }

    return {
        root: x1,
        fx: f(x1),
        iterations: rows.length,
        headers: ["n", "x0", "f(x0)", "f'(x0)", "x1", "f(x1)"],
        accentCol: 4,
        rows
    };
}

function solveSecant(f, x0, x1, maxIter, precision) {
    if (x0 === x1) throw new Error("First guess (x0) and second guess (x1) must be different.");

    const rows = [];
    let fx0 = f(x0);
    let fx1 = f(x1);
    let x2 = x1;

    for (let n = 1; n <= maxIter; n++) {
        const denom = fx1 - fx0;
        if (!Number.isFinite(denom) || Math.abs(denom) < 1e-12) {
            if (rows.length === 0) throw new Error("Division by zero: f(x1) - f(x0) is 0.");
            break;
        }

        x2 = x1 - (fx1 * (x1 - x0)) / denom;
        if (!Number.isFinite(x2) || Math.abs(x2) > 1e12) {
            throw new Error("Method diverged at iteration " + n + ".");
        }

        const fx2 = f(x2);
        rows.push([
            n,
            formatNum(x0, precision),
            formatNum(x1, precision),
            formatNum(x2, precision),
            formatNum(fx2, precision)
        ]);

        if (Math.abs(x2 - x1) < 1e-12 || Math.abs(fx2) < 1e-13) break;

        x0 = x1;
        fx0 = fx1;
        x1 = x2;
        fx1 = fx2;
    }

    return {
        root: x2,
        fx: f(x2),
        iterations: rows.length,
        headers: ["n", "x0", "x1", "x2", "f(x2)"],
        accentCol: 3,
        rows
    };
}

// ============================================================
// Fast Table Rendering (prevents DOM lag for 1000+ rows)
// ============================================================
let lastResult = null;

function buildRowHtml(row, accentCol) {
    let html = "<tr>";
    for (let i = 0; i < row.length; i++) {
        html += i === accentCol
            ? '<td class="accent-col">' + row[i] + "</td>"
            : "<td>" + row[i] + "</td>";
    }
    return html + "</tr>";
}

function renderTable(res, showAll) {
    const thead = document.querySelector("#stepsTable thead");
    const tbody = document.querySelector("#stepsTable tbody");
    const note = document.getElementById("rowCountNote");

    thead.innerHTML = "<tr>" + res.headers.map((h) => "<th>" + h + "</th>").join("") + "</tr>";

    const total = res.rows.length;
    if (showAll || total <= 200) {
        const parts = new Array(total);
        for (let i = 0; i < total; i++) {
            parts[i] = buildRowHtml(res.rows[i], res.accentCol);
        }
        tbody.innerHTML = parts.join("");
        note.textContent = total + (total === 1 ? " row" : " rows");
    } else {
        const headCount = 120;
        const tailCount = 50;
        const hiddenCount = total - headCount - tailCount;
        const parts = [];

        for (let i = 0; i < headCount; i++) {
            parts.push(buildRowHtml(res.rows[i], res.accentCol));
        }

        parts.push(
            '<tr class="show-all-row"><td colspan="' + res.headers.length + '">' +
            '<button type="button" id="showAllRowsBtn" class="show-all-btn">' +
            "Show " + hiddenCount + " hidden middle rows (total " + total + ")" +
            "</button></td></tr>"
        );

        for (let i = total - tailCount; i < total; i++) {
            parts.push(buildRowHtml(res.rows[i], res.accentCol));
        }

        tbody.innerHTML = parts.join("");
        note.textContent = "Showing first " + headCount + " & last " + tailCount + " of " + total + " rows";

        const btn = document.getElementById("showAllRowsBtn");
        if (btn) {
            btn.addEventListener("click", () => renderTable(res, true));
        }
    }
}

// ============================================================
// UI Wiring
// ============================================================
const methodSelect = document.getElementById("methodSelect");
const fieldG = document.getElementById("fieldG");
const fieldA = document.getElementById("fieldA");
const fieldB = document.getElementById("fieldB");
const fieldX0 = document.getElementById("fieldX0");
const fieldX1 = document.getElementById("fieldX1");
const labelX0 = document.getElementById("labelX0");
const precisionInput = document.getElementById("inputPrecision");

function updateVisibleFields() {
    const m = methodSelect.value;
    fieldA.classList.toggle("hidden", m !== "bisection");
    fieldB.classList.toggle("hidden", m !== "bisection");
    fieldG.classList.toggle("hidden", m !== "fixedpoint");
    fieldX0.classList.toggle("hidden", m === "bisection");
    fieldX1.classList.toggle("hidden", m !== "secant");

    if (m === "secant") {
        labelX0.textContent = "First Guess (x0)";
        document.getElementById("inputX0").value = "1";
        document.getElementById("inputX1").value = "2";
    } else if (m === "fixedpoint" || m === "newton") {
        labelX0.textContent = "Initial Guess (x0)";
        document.getElementById("inputX0").value = "1.5";
    }
}

function getPrecision() {
    let p = parseInt(precisionInput.value, 10);
    if (!Number.isFinite(p)) p = 6;
    if (p < 1) p = 1;
    if (p > 15) p = 15;
    return p;
}

function calculate(e) {
    if (e) e.preventDefault();

    const errorBox = document.getElementById("errorBox");
    const summaryCard = document.getElementById("summaryCard");
    const emptyState = document.getElementById("emptyState");
    const tableWrap = document.getElementById("tableWrap");

    errorBox.classList.add("hidden");

    try {
        const f = compileExpr(document.getElementById("funcInput").value);
        const method = methodSelect.value;
        const maxIter = parseInt(document.getElementById("inputIter").value, 10);
        const precision = getPrecision();

        if (!Number.isFinite(maxIter) || maxIter <= 0) {
            throw new Error("Max iterations must be a positive number.");
        }

        let res;
        if (method === "bisection") {
            const a = parseFloat(document.getElementById("inputA").value);
            const b = parseFloat(document.getElementById("inputB").value);
            res = solveBisection(f, a, b, maxIter, precision);
        } else if (method === "fixedpoint") {
            const g = compileExpr(document.getElementById("gInput").value);
            const x0 = parseFloat(document.getElementById("inputX0").value);
            res = solveFixedPoint(f, g, x0, maxIter, precision);
        } else if (method === "newton") {
            const x0 = parseFloat(document.getElementById("inputX0").value);
            res = solveNewton(f, x0, maxIter, precision);
        } else {
            const x0 = parseFloat(document.getElementById("inputX0").value);
            const x1 = parseFloat(document.getElementById("inputX1").value);
            res = solveSecant(f, x0, x1, maxIter, precision);
        }

        lastResult = res;

        // Update summary card using selected precision
        document.getElementById("resRoot").textContent = res.root.toFixed(precision);
        document.getElementById("resFx").innerHTML = formatNum(res.fx, precision);
        document.getElementById("resIter").textContent = res.iterations;
        summaryCard.classList.remove("hidden");

        renderTable(res, false);
        emptyState.classList.add("hidden");
        tableWrap.classList.remove("hidden");
    } catch (err) {
        summaryCard.classList.add("hidden");
        tableWrap.classList.add("hidden");
        emptyState.classList.remove("hidden");
        document.getElementById("rowCountNote").textContent = "";
        errorBox.textContent = err.message;
        errorBox.classList.remove("hidden");
    }
}

methodSelect.addEventListener("change", () => {
    updateVisibleFields();
    calculate();
});

precisionInput.addEventListener("change", () => calculate());
document.getElementById("calcForm").addEventListener("submit", calculate);

// ============================================================
// C++ Source Code & Interactive Line-by-Line Hover Explainer
// ============================================================
const CPP_SOURCE = `#include <iostream>
#include <cmath>
#include <iomanip>

using namespace std;

// Main function: f(x) = e^(-x) * cos(x) - x^3 + 2
double f(double x)
{
    return exp(-x) * cos(x) - (x * x * x) + 2.0;
}

// Derivative for Newton-Raphson: f'(x) = -e^(-x) * (cos(x) + sin(x)) - 3x^2
double df(double x)
{
    return -exp(-x) * (cos(x) + sin(x)) - (3.0 * x * x);
}

// Rearranged function for Fixed-Point: x = cbrt(e^(-x) * cos(x) + 2)
double g(double x)
{
    return cbrt(exp(-x) * cos(x) + 2.0);
}

double bisection(int precision)
{
    double a, b, tol;
    int iterations;

    cout << "\\n--- Bisection Method ---\\n";
    cout << "Enter lower bound (a): ";
    cin >> a;

    cout << "Enter upper bound (b): ";
    cin >> b;

    cout << "Enter number of iterations: ";
    cin >> iterations;

    cout << "Enter tolerance (0 to run all iterations): ";
    cin >> tol;

    if (iterations <= 0 || tol < 0 || a == b)
    {
        cout << "\\nInvalid input." << endl;
        return 0;
    }

    if (a > b)
    {
        double temp = a;
        a = b;
        b = temp;
    }

    double fa = f(a);
    double fb = f(b);

    if (fa == 0.0)
    {
        cout << "\\nExact root found at a = " << a << endl;
        return a;
    }
    if (fb == 0.0)
    {
        cout << "\\nExact root found at b = " << b << endl;
        return b;
    }
    if ((fa > 0) == (fb > 0))
    {
        cout << "\\nInvalid input: f(a) and f(b) must have opposite signs." << endl;
        return 0;
    }

    double c = a;
    double prevC = a;

    cout << fixed << setprecision(precision);
    cout << "\\nIter\\ta\\t\\tb\\t\\tc\\t\\tf(a)\\t\\tf(b)\\t\\tf(c)\\t\\tError\\t\\tUpdate\\n";

    for (int i = 1; i <= iterations; i++)
    {
        c = a + (b - a) / 2.0;
        double fc = f(c);
        double err = (i == 1) ? fabs(b - a) / 2.0 : fabs(c - prevC);

        cout << i << "\\t" << a << "\\t" << b << "\\t" << c << "\\t"
            << fa << "\\t" << fb << "\\t" << fc << "\\t" << err << "\\t";

        if (fc == 0.0)
        {
            cout << "Exact Root!" << endl;
            break;
        }
        else if ((fa > 0) != (fc > 0))
        {
            b = c;
            fb = fc;
            cout << "b = c" << endl;
        }
        else
        {
            a = c;
            fa = fc;
            cout << "a = c" << endl;
        }

        if (tol > 0 && (fabs(fc) < tol || (i > 1 && err < tol)))
        {
            cout << "\\nStopped early: tolerance reached at iteration " << i << "." << endl;
            break;
        }

        prevC = c;
    }

    cout << "\\nRoot after iterations is approximately: " << c << endl;
    cout << "f(root) = " << f(c) << endl;

    return c;
}

double fixedPoint(int precision)
{
    double x0, tol;
    int iterations;

    cout << "\\n--- Fixed-Point Iteration Method ---\\n";
    cout << "Using g(x) = cbrt(e^(-x) * cos(x) + 2)\\n";
    cout << "Enter initial guess (x0): ";
    cin >> x0;

    cout << "Enter number of iterations: ";
    cin >> iterations;

    cout << "Enter tolerance (0 to run all iterations): ";
    cin >> tol;

    if (iterations <= 0 || tol < 0)
    {
        cout << "\\nInvalid input." << endl;
        return 0;
    }

    double x1 = x0;

    cout << fixed << setprecision(precision);
    cout << "\\nIter\\tx_n\\t\\tx_(n+1)\\t\\t|x_(n+1) - x_n|\\tf(x_(n+1))\\n";

    for (int i = 1; i <= iterations; i++)
    {
        x1 = g(x0);

        if (isnan(x1) || isinf(x1))
        {
            cout << "\\nMethod diverged at iteration " << i << "." << endl;
            return 0;
        }

        double err = fabs(x1 - x0);
        double fx1 = f(x1);

        cout << i << "\\t" << x0 << "\\t" << x1 << "\\t" << err << "\\t" << fx1 << endl;

        if (err == 0.0 || fx1 == 0.0)
        {
            cout << "\\nConverged to exact value at iteration " << i << "." << endl;
            break;
        }

        if (tol > 0 && err < tol)
        {
            cout << "\\nStopped early: tolerance reached at iteration " << i << "." << endl;
            break;
        }

        x0 = x1;
    }

    cout << "\\nRoot after iterations is approximately: " << x1 << endl;
    cout << "f(root) = " << f(x1) << endl;

    return x1;
}

double newtonRaphson(int precision)
{
    double x0, tol;
    int iterations;

    cout << "\\n--- Newton-Raphson Method ---\\n";
    cout << "Enter initial guess (x0): ";
    cin >> x0;

    cout << "Enter number of iterations: ";
    cin >> iterations;

    cout << "Enter tolerance (0 to run all iterations): ";
    cin >> tol;

    if (iterations <= 0 || tol < 0)
    {
        cout << "\\nInvalid input." << endl;
        return 0;
    }

    double x1 = x0;

    cout << fixed << setprecision(precision);
    cout << "\\nIter\\tx_n\\t\\tf(x_n)\\t\\tf'(x_n)\\t\\tx_(n+1)\\t\\tError\\n";

    for (int i = 1; i <= iterations; i++)
    {
        double fx = f(x0);
        double dfx = df(x0);

        if (fabs(dfx) < 1e-12)
        {
            cout << "\\nDivision by zero error: f'(x) is too close to 0 at iteration " << i << "." << endl;
            return 0;
        }

        x1 = x0 - (fx / dfx);

        if (isnan(x1) || isinf(x1))
        {
            cout << "\\nMethod diverged at iteration " << i << "." << endl;
            return 0;
        }

        double err = fabs(x1 - x0);

        cout << i << "\\t" << x0 << "\\t" << fx << "\\t" << dfx << "\\t"
            << x1 << "\\t" << err << endl;

        if (f(x1) == 0.0 || err == 0.0)
        {
            cout << "\\nExact root reached at iteration " << i << "." << endl;
            break;
        }

        if (tol > 0 && (err < tol || fabs(f(x1)) < tol))
        {
            cout << "\\nStopped early: tolerance reached at iteration " << i << "." << endl;
            break;
        }

        x0 = x1;
    }

    cout << "\\nRoot after iterations is approximately: " << x1 << endl;
    cout << "f(root) = " << f(x1) << endl;

    return x1;
}

double secant(int precision)
{
    double x0, x1, tol;
    int iterations;

    cout << "\\n--- Secant Method ---\\n";
    cout << "Enter first initial guess (x0): ";
    cin >> x0;

    cout << "Enter second initial guess (x1): ";
    cin >> x1;

    cout << "Enter number of iterations: ";
    cin >> iterations;

    cout << "Enter tolerance (0 to run all iterations): ";
    cin >> tol;

    if (iterations <= 0 || tol < 0 || x0 == x1)
    {
        cout << "\\nInvalid input." << endl;
        return 0;
    }

    double x2 = x1;
    double fx0 = f(x0);
    double fx1 = f(x1);

    cout << fixed << setprecision(precision);
    cout << "\\nIter\\tx_(n-1)\\t\\tx_n\\t\\tf(x_(n-1))\\tf(x_n)\\t\\tx_(n+1)\\t\\tError\\n";

    for (int i = 1; i <= iterations; i++)
    {
        double denom = fx1 - fx0;

        if (fabs(denom) < 1e-12)
        {
            cout << "\\nDivision by zero error: f(x1) - f(x0) is too close to 0 at iteration " << i << "." << endl;
            break;
        }

        x2 = x1 - (fx1 * (x1 - x0)) / denom;

        if (isnan(x2) || isinf(x2))
        {
            cout << "\\nMethod diverged at iteration " << i << "." << endl;
            return 0;
        }

        double err = fabs(x2 - x1);

        cout << i << "\\t" << x0 << "\\t" << x1 << "\\t"
            << fx0 << "\\t" << fx1 << "\\t" << x2 << "\\t" << err << endl;

        if (f(x2) == 0.0 || err == 0.0)
        {
            cout << "\\nExact root reached at iteration " << i << "." << endl;
            break;
        }

        if (tol > 0 && err < tol)
        {
            cout << "\\nStopped early: tolerance reached at iteration " << i << "." << endl;
            break;
        }

        x0 = x1;
        fx0 = fx1;
        x1 = x2;
        fx1 = f(x2);
    }

    cout << "\\nRoot after iterations is approximately: " << x2 << endl;
    cout << "f(root) = " << f(x2) << endl;

    return x2;
}

int main()
{
    int x;
    int precision;

    cout << "Numerical Analysis - Root Finding Methods\\n";
    cout << "Function: f(x) = e^(-x) * cos(x) - x^3 + 2\\n\\n";

    cout << "Enter decimal places after the dot (setprecision, e.g. 6): ";
    cin >> precision;
    if (precision < 1 || precision > 15)
    {
        precision = 6;
    }

    while (true)
    {
        cout << "\\nEnter the method you want to use:" << endl;
        cout << "1. Bisection Method" << endl;
        cout << "2. Fixed-Point Iteration" << endl;
        cout << "3. Newton-Raphson Method" << endl;
        cout << "4. Secant Method" << endl;
        cout << "Choice: ";
        cin >> x;

        if (x == 1)
        {
            bisection(precision);
        }
        else if (x == 2)
        {
            fixedPoint(precision);
        }
        else if (x == 3)
        {
            newtonRaphson(precision);
        }
        else if (x == 4)
        {
            secant(precision);
        }
        else
        {
            cout << "Invalid choice. Please choose 1, 2, 3, or 4." << endl;
        }

        cout << "\\nDo you want to use another method? (1 for yes, any other number to exit): ";
        cin >> x;

        if (x == 1)
        {
            continue;
        }
        else
        {
            break;
        }
    }

    return 0;
}`;

const CPP_LINES = CPP_SOURCE.split("\n");

function getSectionName(lineNum) {
    if (lineNum <= 6) return "Headers & Setup";
    if (lineNum <= 24) return "Math Functions";
    if (lineNum <= 122) return "Bisection Method";
    if (lineNum <= 185) return "Fixed-Point Iteration";
    if (lineNum <= 256) return "Newton-Raphson Method";
    if (lineNum <= 334) return "Secant Method";
    return "Main Menu Loop";
}

function explainCppLine(rawLine, lineNum) {
    const t = rawLine.trim();
    const section = getSectionName(lineNum);

    if (t === "") {
        return {
            section,
            what: "Blank line used to separate logical blocks of code.",
            why: "Improves readability so each step of the algorithm stands out clearly."
        };
    }
    if (t === "{" || t === "}") {
        return {
            section,
            what: t === "{" ? "Opens a new code block (function, loop, or if-statement)." : "Closes the current code block.",
            why: "Allman brace style puts braces on their own lines so nested loops and conditions are easy to trace."
        };
    }
    if (t === "#include <iostream>") {
        return {
            section,
            what: "Includes the standard input/output stream library.",
            why: "Needed for reading user input with cin and printing tables with cout."
        };
    }
    if (t === "#include <cmath>") {
        return {
            section,
            what: "Includes C++ math functions.",
            why: "Gives us exp(), cos(), sin(), cbrt(), fabs(), isnan(), and isinf() for our hard nonlinear equation."
        };
    }
    if (t === "#include <iomanip>") {
        return {
            section,
            what: "Includes stream formatting manipulators.",
            why: "Needed for fixed and setprecision(precision) so decimals line up neatly in the iteration tables."
        };
    }
    if (t === "using namespace std;") {
        return {
            section,
            what: "Imports the standard C++ namespace.",
            why: "Lets us write cout, cin, and endl directly without prefixing std:: everywhere."
        };
    }
    if (t.startsWith("//")) {
        return {
            section,
            what: "Code comment: " + t.slice(2).trim(),
            why: "Documents the mathematical formula right above its C++ implementation so it is easy to verify."
        };
    }
    if (t === "double f(double x)") {
        return {
            section,
            what: "Defines the main nonlinear function f(x) we want to find the root of (where f(x) = 0).",
            why: "Putting f(x) in one shared function guarantees all 4 methods solve the exact same equation."
        };
    }
    if (t.includes("exp(-x) * cos(x) - (x * x * x)")) {
        return {
            section,
            what: "Computes e^(-x) * cos(x) - x^3 + 2 using double-precision floating point.",
            why: "Using x * x * x is faster and more exact than pow(x, 3), and 2.0 keeps the arithmetic in double precision."
        };
    }
    if (t === "double df(double x)") {
        return {
            section,
            what: "Defines the exact first derivative f'(x) of f(x).",
            why: "Newton-Raphson requires the slope f'(x) at each step to follow the tangent line toward the root."
        };
    }
    if (t.includes("-exp(-x) * (cos(x) + sin(x))")) {
        return {
            section,
            what: "Evaluates f'(x) = -e^(-x)(cos(x) + sin(x)) - 3x^2.",
            why: "Obtained by applying the product rule to e^(-x)*cos(x) and the power rule to -x^3 + 2."
        };
    }
    if (t === "double g(double x)") {
        return {
            section,
            what: "Defines the iteration function g(x) where x = g(x) is equivalent to f(x) = 0.",
            why: "Fixed-Point Iteration repeatedly computes x_(n+1) = g(x_n) until x stops changing."
        };
    }
    if (t.includes("cbrt(exp(-x)")) {
        return {
            section,
            what: "Computes the cube root of (e^(-x) * cos(x) + 2).",
            why: "Rearranging x^3 = e^(-x)cos(x) + 2 gives |g'(x)| ~ 0.071 < 1 near the root so it converges fast; cbrt() also works safely for negative inputs unlike pow(..., 1/3)."
        };
    }
    if (t.startsWith("double bisection(")) {
        return {
            section,
            what: "Declares the Bisection Method function, taking the user's chosen decimal precision.",
            why: "Keeps each numerical method modular in its own function and returns the final root."
        };
    }
    if (t.startsWith("double fixedPoint(")) {
        return {
            section,
            what: "Declares the Fixed-Point Iteration method function.",
            why: "Separates Fixed-Point logic cleanly from the other methods while sharing the same precision parameter."
        };
    }
    if (t.startsWith("double newtonRaphson(")) {
        return {
            section,
            what: "Declares the Newton-Raphson method function.",
            why: "Encapsulates tangent-line iteration and its derivative safety checks in one reusable function."
        };
    }
    if (t.startsWith("double secant(")) {
        return {
            section,
            what: "Declares the Secant method function.",
            why: "Implements the derivative-free two-point secant approximation in its own clean module."
        };
    }
    if (t.includes("double a, b, tol;") || t.includes("double x0, tol;") || t.includes("double x0, x1, tol;")) {
        return {
            section,
            what: "Declares double-precision variables for the initial inputs and stopping tolerance.",
            why: "double provides ~15-17 significant digits, essential for accurate numerical analysis over many iterations."
        };
    }
    if (t === "int iterations;" || t === "int x;" || t === "int precision;") {
        return {
            section,
            what: "Declares an integer variable for whole-number settings or menu choices.",
            why: "Iteration counts, decimal precision, and menu options are always whole numbers."
        };
    }
    if (t.startsWith("cin >>")) {
        return {
            section,
            what: "Reads the user's input from the keyboard into the variable.",
            why: "Lets you test different intervals, initial guesses, large iteration counts, and tolerances without recompiling."
        };
    }
    if (t.includes("iterations <= 0") || t.includes("precision < 1")) {
        return {
            section,
            what: "Validates that the user entered sensible input values.",
            why: "Prevents zero/negative iterations, negative tolerances, identical endpoints, or invalid precision from breaking the math."
        };
    }
    if (t === "if (a > b)" || t.includes("double temp = a;") || t === "a = b;" || t === "b = temp;") {
        return {
            section,
            what: "Swaps a and b if the user entered the bounds in reverse order.",
            why: "Guarantees a is always the lower bound and b is the upper bound so the table stays clean and consistent."
        };
    }
    if (t === "double fa = f(a);" || t === "double fb = f(b);") {
        return {
            section,
            what: "Evaluates and stores f(a) or f(b) once before the loop starts.",
            why: "Avoids calling exp() and cos() repeatedly on the same endpoint every iteration (faster and cleaner)."
        };
    }
    if (t === "if (fa == 0.0)" || t === "if (fb == 0.0)") {
        return {
            section,
            what: "Checks whether either endpoint is already an exact root.",
            why: "If f(a) = 0 or f(b) = 0, no iterations are needed — we can return the exact root immediately."
        };
    }
    if (t === "if ((fa > 0) == (fb > 0))") {
        return {
            section,
            what: "Checks if f(a) and f(b) have the same sign (both positive or both negative).",
            why: "Bisection requires opposite signs (Intermediate Value Theorem). Comparing signs directly avoids floating-point overflow/underflow that can happen with fa * fb > 0."
        };
    }
    if (t.includes("cout << fixed << setprecision(precision);")) {
        return {
            section,
            what: "Sets fixed-point output with the exact number of digits after the decimal point chosen by the user.",
            why: "Keeps every column in the iteration table aligned and lets you inspect accuracy up to 15 decimal places."
        };
    }
    if (t.startsWith("for (int i = 1; i <= iterations; i++)")) {
        return {
            section,
            what: "Runs the main iteration loop from iteration 1 up to the requested number of iterations.",
            why: "Repeats the numerical approximation step so the error shrinks on every iteration."
        };
    }
    if (t === "c = a + (b - a) / 2.0;") {
        return {
            section,
            what: "Calculates the midpoint c of the current interval [a, b].",
            why: "Mathematically equal to (a + b) / 2, but written as a + (b - a) / 2.0 to prevent overflow when a and b are very large."
        };
    }
    if (t.includes("double err = (i == 1)")) {
        return {
            section,
            what: "Computes the approximation error for the current Bisection step.",
            why: "On iteration 1 we use half the interval width (b - a)/2; on later steps we use |c_new - c_old| to track convergence."
        };
    }
    if (t === "else if ((fa > 0) != (fc > 0))") {
        return {
            section,
            what: "Checks whether f(a) and f(c) have opposite signs.",
            why: "If signs differ, the root lies in the left half [a, c], so we move the upper bound b to c; otherwise it lies in the right half [c, b], so we move a to c."
        };
    }
    if (t === "b = c;" || t === "fb = fc;" || t === "a = c;" || t === "fa = fc;") {
        return {
            section,
            what: "Updates the active bracket endpoint and its cached function value.",
            why: "Cuts the search interval in half while keeping the root bracketed and avoiding redundant f(x) evaluations."
        };
    }
    if (t === "x1 = g(x0);") {
        return {
            section,
            what: "Applies the Fixed-Point formula x_(n+1) = g(x_n).",
            why: "Each pass feeds the previous estimate back into g(x) to approach the fixed point where x = g(x)."
        };
    }
    if (t.includes("isnan(") || t.includes("isinf(")) {
        return {
            section,
            what: "Checks whether the new approximation became NaN (Not a Number) or Infinity.",
            why: "Open methods (Fixed-Point, Newton, Secant) can diverge for bad guesses; catching this stops garbage output cleanly."
        };
    }
    if (t === "double fx = f(x0);" || t === "double dfx = df(x0);") {
        return {
            section,
            what: "Evaluates f(x_n) and its derivative f'(x_n) at the current guess.",
            why: "Newton-Raphson needs both the function height and slope at x_n to project the tangent line onto the x-axis."
        };
    }
    if (t.includes("fabs(dfx) < 1e-12")) {
        return {
            section,
            what: "Checks if the derivative f'(x_n) is zero or dangerously close to zero.",
            why: "Dividing by f'(x) = 0 crashes or sends the tangent line to infinity; stopping early protects the program."
        };
    }
    if (t === "x1 = x0 - (fx / dfx);") {
        return {
            section,
            what: "Computes the Newton-Raphson update x_(n+1) = x_n - f(x_n) / f'(x_n).",
            why: "This is the x-intercept of the tangent line at x_n and gives rapid quadratic convergence near a simple root."
        };
    }
    if (t === "double denom = fx1 - fx0;") {
        return {
            section,
            what: "Computes the denominator f(x_n) - f(x_(n-1)) for the Secant formula.",
            why: "Storing it in a variable lets us check for division by zero before computing x_(n+1)."
        };
    }
    if (t.includes("fabs(denom) < 1e-12")) {
        return {
            section,
            what: "Guards against dividing by zero when f(x_n) and f(x_(n-1)) are nearly equal.",
            why: "Near convergence (or on flat curves) fx1 - fx0 approaches 0; stopping avoids NaN/Inf."
        };
    }
    if (t === "x2 = x1 - (fx1 * (x1 - x0)) / denom;") {
        return {
            section,
            what: "Computes the Secant update x_(n+1) = x_n - f(x_n)*(x_n - x_(n-1)) / (f(x_n) - f(x_(n-1))).",
            why: "Replaces the exact derivative in Newton's method with a secant slope through the last two points."
        };
    }
    if (t.includes("double err = fabs(")) {
        return {
            section,
            what: "Computes the absolute step error |x_new - x_old|.",
            why: "Measures how much the estimate moved on this step so we know when the method has converged."
        };
    }
    if (t.includes("tol > 0 &&")) {
        return {
            section,
            what: "Checks whether the error dropped below the user's tolerance threshold.",
            why: "Lets the loop stop early once desired accuracy is reached, while entering tol = 0 forces all iterations to run."
        };
    }
    if (t === "x0 = x1;" || t === "fx0 = fx1;" || t === "x1 = x2;" || t === "fx1 = f(x2);" || t === "prevC = c;") {
        return {
            section,
            what: "Shifts the variables forward to prepare for the next iteration.",
            why: "In iterative methods, the new approximation becomes the input for the next pass."
        };
    }
    if (t === "break;") {
        return {
            section,
            what: "Exits the current loop immediately.",
            why: "Stops running unnecessary iterations once the exact root, tolerance, or exit choice is reached."
        };
    }
    if (t === "continue;") {
        return {
            section,
            what: "Jumps back to the top of the menu loop.",
            why: "Lets the user pick and run another numerical method without restarting the program."
        };
    }
    if (t.startsWith("return ")) {
        return {
            section,
            what: t === "return 0;" ? "Returns 0 to signal early exit or normal program completion." : "Returns the final approximated root from the function.",
            why: "Matches the function's return type and passes the computed result back to the caller."
        };
    }
    if (t === "while (true)") {
        return {
            section,
            what: "Starts an interactive menu loop that keeps running until the user chooses to exit.",
            why: "Lets you test Bisection, Fixed-Point, Newton-Raphson, and Secant one after another in a single run."
        };
    }
    if (t.startsWith("cout <<") || t.startsWith("<< ")) {
        return {
            section,
            what: "Prints prompts, table headers, iteration values, or the final root summary to the console.",
            why: "Gives clear, tab-aligned output so every iteration step can be verified against hand calculations."
        };
    }
    if (t.startsWith("if (x ==") || t.startsWith("else if (x ==") || t === "else") {
        return {
            section,
            what: "Routes execution based on the user's menu choice.",
            why: "Connects options 1-4 to their corresponding numerical method functions and catches invalid inputs."
        };
    }
    if (t.endsWith("(precision);")) {
        return {
            section,
            what: "Calls the selected numerical method and passes the user's decimal precision.",
            why: "Runs the chosen algorithm while keeping the chosen setprecision consistent across methods."
        };
    }

    return {
        section,
        what: "Executes step: " + t,
        why: "Part of the " + section + " logic to compute and display the root approximation accurately."
    };
}

// Modal Controls (lazy-rendered, zero lag)
const codeModal = document.getElementById("codeModal");
const codeLinesEl = document.getElementById("codeLines");
let codeRendered = false;
let activeLineEl = null;

function updateExplainer(idx) {
    const lineText = CPP_LINES[idx];
    const info = explainCppLine(lineText, idx + 1);
    document.getElementById("expBadge").textContent = "Line " + (idx + 1) + " · " + info.section;
    document.getElementById("expSnippet").textContent = lineText.trim() || "(blank line)";
    document.getElementById("expWhat").textContent = info.what;
    document.getElementById("expWhy").textContent = info.why;
}

function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderCppLinesOnce() {
    if (codeRendered) return;
    const parts = new Array(CPP_LINES.length);
    for (let i = 0; i < CPP_LINES.length; i++) {
        const line = CPP_LINES[i];
        const trimmed = line.trim();
        let cls = "code-line";
        if (trimmed.startsWith("//")) cls += " is-comment";
        else if (trimmed.startsWith("#")) cls += " is-preproc";
        parts[i] = '<div class="' + cls + '" data-idx="' + i + '">' +
            '<span class="ln">' + (i + 1) + "</span>" +
            '<span class="lc">' + (escapeHtml(line) || " ") + "</span>" +
            "</div>";
    }
    codeLinesEl.innerHTML = parts.join("");
    codeRendered = true;
}

// Single delegated hover/click listener (fast, zero mousemove lag)
codeLinesEl.addEventListener("mouseover", (e) => {
    const lineEl = e.target.closest(".code-line");
    if (!lineEl || lineEl === activeLineEl) return;
    if (activeLineEl) activeLineEl.classList.remove("active-line");
    activeLineEl = lineEl;
    activeLineEl.classList.add("active-line");
    updateExplainer(parseInt(lineEl.dataset.idx, 10));
});

codeLinesEl.addEventListener("click", (e) => {
    const lineEl = e.target.closest(".code-line");
    if (!lineEl) return;
    if (activeLineEl) activeLineEl.classList.remove("active-line");
    activeLineEl = lineEl;
    activeLineEl.classList.add("active-line");
    updateExplainer(parseInt(lineEl.dataset.idx, 10));
});

document.getElementById("openCodeBtn").addEventListener("click", () => {
    renderCppLinesOnce();
    codeModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
});

function closeCodeModal() {
    codeModal.classList.add("hidden");
    document.body.style.overflow = "";
}

document.getElementById("closeCodeBtn").addEventListener("click", closeCodeModal);

codeModal.addEventListener("click", (e) => {
    if (e.target === codeModal) closeCodeModal();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !codeModal.classList.contains("hidden")) {
        closeCodeModal();
    }
});

document.getElementById("copyCodeBtn").addEventListener("click", () => {
    const btn = document.getElementById("copyCodeBtn");
    navigator.clipboard.writeText(CPP_SOURCE).then(() => {
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = "Copy Code"; }, 1500);
    });
});

// Run default calculation on load
updateVisibleFields();
calculate();
