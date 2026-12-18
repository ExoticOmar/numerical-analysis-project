// ============================================================
// Math Expression Parser
// Supports: +, -, *, /, ^, (), x, pi, e, sin, cos, tan,
//           exp, ln, log, log10, sqrt, cbrt, abs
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
                log10: Math.log10, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs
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
    const iterRoots = [];
    const initialPrev = a;
    let c = a;
    let fc = fa;

    for (let n = 1; n <= maxIter; n++) {
        c = a + (b - a) / 2;
        fc = f(c);
        iterRoots.push(c);

        let update = "";
        const rowA = a, rowB = b, rowFa = fa, rowFb = fb;

        if (fc === 0) {
            update = "Exact Root";
        } else if ((fa > 0) !== (fc > 0)) {
            b = c;
            fb = fc;
            update = "b = c";
        } else {
            a = c;
            fa = fc;
            update = "a = c";
        }

        rows.push([
            n,
            formatNum(rowA, precision),
            formatNum(rowB, precision),
            formatNum(c, precision),
            formatNum(rowFa, precision),
            formatNum(rowFb, precision),
            formatNum(fc, precision),
            update
        ]);

        if (fc === 0 || Math.abs(b - a) / 2 < 1e-13) break;
    }

    return {
        root: c,
        fx: fc,
        iterations: rows.length,
        iterRoots,
        initialPrev,
        headers: ["n", "a", "b", "c", "f(a)", "f(b)", "f(c)", "Update"],
        accentCol: 3,
        rows
    };
}

function solveFalsePosition(f, a, b, maxIter, precision) {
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
    const iterRoots = [];
    const initialPrev = a;
    let c = a;
    let prevC = a;
    let fc = fa;

    for (let n = 1; n <= maxIter; n++) {
        const denom = fb - fa;
        if (!Number.isFinite(denom) || Math.abs(denom) < 1e-12) {
            if (rows.length === 0) throw new Error("Division by zero: f(b) - f(a) is 0.");
            break;
        }

        c = b - (fb * (b - a)) / denom;
        fc = f(c);
        iterRoots.push(c);

        let update = "";
        const rowA = a, rowB = b, rowFa = fa, rowFb = fb;

        if (fc === 0) {
            update = "Exact Root";
        } else if ((fa > 0) !== (fc > 0)) {
            b = c;
            fb = fc;
            update = "b = c";
        } else {
            a = c;
            fa = fc;
            update = "a = c";
        }

        rows.push([
            n,
            formatNum(rowA, precision),
            formatNum(rowB, precision),
            formatNum(c, precision),
            formatNum(rowFa, precision),
            formatNum(rowFb, precision),
            formatNum(fc, precision),
            update
        ]);

        if (fc === 0 || (n > 1 && Math.abs(c - prevC) < 1e-12) || Math.abs(fc) < 1e-13) {
            break;
        }
        prevC = c;
    }

    return {
        root: c,
        fx: fc,
        iterations: rows.length,
        iterRoots,
        initialPrev,
        headers: ["n", "a", "b", "c", "f(a)", "f(b)", "f(c)", "Update"],
        accentCol: 3,
        rows
    };
}

function solveNewton(f, x0, maxIter, precision) {
    const h = 1e-6;
    const df = (x) => (f(x + h) - f(x - h)) / (2 * h);
    const rows = [];
    const iterRoots = [];
    const initialPrev = x0;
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
        iterRoots.push(x1);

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
        iterRoots,
        initialPrev,
        headers: ["n", "x0", "f(x0)", "f'(x0)", "x1", "f(x1)"],
        accentCol: 4,
        rows
    };
}

function solveSecant(f, x0, x1, maxIter, precision) {
    if (x0 === x1) throw new Error("First guess (x0) and second guess (x1) must be different.");

    const rows = [];
    const iterRoots = [];
    const initialPrev = x1;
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
        iterRoots.push(x2);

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
        iterRoots,
        initialPrev,
        headers: ["n", "x0", "x1", "x2", "f(x2)"],
        accentCol: 3,
        rows
    };
}

// ============================================================
// Fast Table Rendering (prevents DOM lag for 1000+ rows)
// ============================================================
let lastState = null;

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
// Check Root (Substitute into original f(x)) & Error Analysis
// ============================================================
function runCheckRoot() {
    if (!lastState || lastState.res.iterRoots.length === 0) return;

    const { f, exprText, res, precision } = lastState;
    const iterInput = document.getElementById("checkIterInput");
    let k = parseInt(iterInput.value, 10);
    if (!Number.isFinite(k) || k < 1) k = 1;
    if (k > res.iterations) k = res.iterations;
    iterInput.value = String(k);

    const xVal = res.iterRoots[k - 1];
    const fxVal = f(xVal);
    const xFormatted = xVal.toFixed(precision);

    // Replace standalone variable x with (xVal) without touching "exp"
    const substituted = exprText.replace(/\bx\b/gi, "(" + xFormatted + ")");

    document.getElementById("checkTitle").textContent = "Root Check After Iteration " + k;
    document.getElementById("checkRootVal").textContent = "x_" + k + " = " + xFormatted;
    document.getElementById("checkFormula").textContent = "f(" + xFormatted + ") = " + substituted;
    document.getElementById("checkFxVal").innerHTML = formatNum(fxVal, precision);

    const pill = document.getElementById("checkStatus");
    pill.className = "status-pill";
    const absFx = Math.abs(fxVal);
    if (absFx < 1e-4) {
        pill.textContent = "Valid Root (f(x) ~ 0)";
    } else if (absFx < 0.05) {
        pill.textContent = "Close (try more iterations)";
        pill.classList.add("warn");
    } else {
        pill.textContent = "Not close to 0 yet";
        pill.classList.add("bad");
    }

    document.getElementById("checkBox").classList.remove("hidden");
}

function runErrorAnalysis() {
    if (!lastState || lastState.res.iterRoots.length === 0) return;

    const { res, precision } = lastState;
    const n = res.iterRoots.length;
    const xCurr = res.iterRoots[n - 1];
    const xPrev = n >= 2 ? res.iterRoots[n - 2] : res.initialPrev;

    const absErr = Math.abs(xCurr - xPrev);
    const relErr = xCurr !== 0 ? absErr / Math.abs(xCurr) : 0;
    const relPct = relErr * 100;
    const residual = Math.abs(res.fx);

    document.getElementById("valAbsErr").innerHTML = formatNum(absErr, precision);
    document.getElementById("valRelErr").innerHTML = formatNum(relErr, precision);
    document.getElementById("valRelPct").innerHTML = formatNum(relPct, precision) + "%";
    document.getElementById("valResidual").innerHTML = formatNum(residual, precision);

    const pill = document.getElementById("errStatus");
    const explain = document.getElementById("errExplain");
    pill.className = "status-pill";

    if (absErr < 1e-5 && residual < 1e-5) {
        pill.textContent = "High Accuracy";
        explain.textContent =
            "Comparing iteration " + n + " (" + xCurr.toFixed(precision) + ") with iteration " +
            (n >= 2 ? (n - 1) : 0) + " (" + xPrev.toFixed(precision) +
            ") shows a tiny absolute and relative error, confirming that the approximate root is accurate.";
    } else if (absErr < 1e-2) {
        pill.textContent = "Converging";
        pill.classList.add("warn");
        explain.textContent =
            "The root is converging between iteration " + (n >= 2 ? (n - 1) : 0) + " and " + n +
            ". Increase Max Iterations if you want smaller absolute and relative error.";
    } else {
        pill.textContent = "Low Accuracy";
        pill.classList.add("bad");
        explain.textContent =
            "The difference between the last two iterations is still noticeable. Try increasing Max Iterations or picking closer initial values.";
    }

    document.getElementById("errorPanel").classList.remove("hidden");
}

// ============================================================
// UI Wiring
// ============================================================
const methodSelect = document.getElementById("methodSelect");
const fieldA = document.getElementById("fieldA");
const fieldB = document.getElementById("fieldB");
const fieldX0 = document.getElementById("fieldX0");
const fieldX1 = document.getElementById("fieldX1");
const labelX0 = document.getElementById("labelX0");
const precisionInput = document.getElementById("inputPrecision");

function updateVisibleFields() {
    const m = methodSelect.value;
    const isBracket = m === "bisection" || m === "falseposition";
    fieldA.classList.toggle("hidden", !isBracket);
    fieldB.classList.toggle("hidden", !isBracket);
    fieldX0.classList.toggle("hidden", isBracket);
    fieldX1.classList.toggle("hidden", m !== "secant");

    if (m === "secant") {
        labelX0.textContent = "First Guess (x0)";
        document.getElementById("inputX0").value = "1";
        document.getElementById("inputX1").value = "2";
    } else if (m === "newton") {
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
    document.getElementById("checkBox").classList.add("hidden");
    document.getElementById("errorPanel").classList.add("hidden");

    try {
        const exprText = document.getElementById("funcInput").value.trim();
        const f = compileExpr(exprText);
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
        } else if (method === "falseposition") {
            const a = parseFloat(document.getElementById("inputA").value);
            const b = parseFloat(document.getElementById("inputB").value);
            res = solveFalsePosition(f, a, b, maxIter, precision);
        } else if (method === "newton") {
            const x0 = parseFloat(document.getElementById("inputX0").value);
            res = solveNewton(f, x0, maxIter, precision);
        } else {
            const x0 = parseFloat(document.getElementById("inputX0").value);
            const x1 = parseFloat(document.getElementById("inputX1").value);
            res = solveSecant(f, x0, x1, maxIter, precision);
        }

        lastState = { f, exprText, res, precision };

        // Update summary card using selected precision
        document.getElementById("resRoot").textContent = res.root.toFixed(precision);
        document.getElementById("resFx").innerHTML = formatNum(res.fx, precision);
        document.getElementById("resIter").textContent = res.iterations;

        const checkIterInput = document.getElementById("checkIterInput");
        checkIterInput.max = String(res.iterations);
        checkIterInput.value = String(res.iterations);

        summaryCard.classList.remove("hidden");

        renderTable(res, false);
        emptyState.classList.add("hidden");
        tableWrap.classList.remove("hidden");
    } catch (err) {
        lastState = null;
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
document.getElementById("checkRootBtn").addEventListener("click", runCheckRoot);
document.getElementById("showErrorBtn").addEventListener("click", runErrorAnalysis);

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

// Verify root by substituting into f(x) and printing Absolute & Relative Error
void printVerification(double root, double prevRoot, int iterUsed)
{
    double fx = f(root);
    double absErr = fabs(root - prevRoot);
    double relErr = (root != 0.0) ? (absErr / fabs(root)) : 0.0;

    cout << "\\n--- Root Check & Error Summary ---\\n";
    cout << "Approximate root after " << iterUsed << " iterations: " << root << endl;
    cout << "Check f(root) = " << fx << endl;
    cout << "Absolute Error |x_n - x_(n-1)| = " << absErr << endl;
    cout << "Relative Error |x_n - x_(n-1)| / |x_n| = " << relErr
        << " (" << (relErr * 100.0) << "%)" << endl;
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
    int used = 0;

    cout << fixed << setprecision(precision);
    cout << "\\nIter\\ta\\t\\tb\\t\\tc\\t\\tf(a)\\t\\tf(b)\\t\\tf(c)\\t\\tError\\t\\tUpdate\\n";

    for (int i = 1; i <= iterations; i++)
    {
        used = i;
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

        if (i < iterations)
        {
            prevC = c;
        }
    }

    printVerification(c, prevC, used);
    return c;
}

double falsePosition(int precision)
{
    double a, b, tol;
    int iterations;

    cout << "\\n--- False Position Method (Regula Falsi) ---\\n";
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
    int used = 0;

    cout << fixed << setprecision(precision);
    cout << "\\nIter\\ta\\t\\tb\\t\\tc\\t\\tf(a)\\t\\tf(b)\\t\\tf(c)\\t\\tError\\t\\tUpdate\\n";

    for (int i = 1; i <= iterations; i++)
    {
        double denom = fb - fa;
        if (fabs(denom) < 1e-12)
        {
            cout << "\\nDivision by zero error: f(b) - f(a) is too close to 0." << endl;
            break;
        }

        used = i;
        c = b - (fb * (b - a)) / denom;
        double fc = f(c);
        double err = (i == 1) ? fabs(c - a) : fabs(c - prevC);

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

        if (i < iterations)
        {
            prevC = c;
        }
    }

    printVerification(c, prevC, used);
    return c;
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
    double prevX = x0;
    int used = 0;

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

        used = i;
        prevX = x0;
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

    printVerification(x1, prevX, used);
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
    double prevX = x1;
    double fx0 = f(x0);
    double fx1 = f(x1);
    int used = 0;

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

        used = i;
        prevX = x1;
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

    printVerification(x2, prevX, used);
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
        cout << "2. False Position Method (Regula Falsi)" << endl;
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
            falsePosition(precision);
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
    if (lineNum <= 18) return "Math Functions";
    if (lineNum <= 33) return "Root Check & Errors";
    if (lineNum <= 134) return "Bisection Method";
    if (lineNum <= 242) return "False Position Method";
    if (lineNum <= 315) return "Newton-Raphson Method";
    if (lineNum <= 395) return "Secant Method";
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
            why: "Gives us exp(), cos(), sin(), fabs(), isnan(), and isinf() for our hard nonlinear equation."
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
    if (t.startsWith("void printVerification(")) {
        return {
            section,
            what: "Defines a helper that checks the final root by plugging it back into f(x) and computing errors.",
            why: "Proves to the user (and doctor) that the approximate root actually makes f(root) ~ 0 with tiny Absolute and Relative Error."
        };
    }
    if (t === "double fx = f(root);") {
        return {
            section,
            what: "Substitutes the approximate root back into the original function f(x).",
            why: "If our answer is a true root, f(root) should be very close to 0."
        };
    }
    if (t === "double absErr = fabs(root - prevRoot);") {
        return {
            section,
            what: "Calculates the Absolute Approximate Error |x_n - x_(n-1)|.",
            why: "Measures the raw distance between the last two iterations to confirm convergence."
        };
    }
    if (t.includes("double relErr =")) {
        return {
            section,
            what: "Calculates the Relative Approximate Error |x_n - x_(n-1)| / |x_n| (guarding against root = 0).",
            why: "Relative error scales the error by the size of the root, showing how many significant digits are accurate."
        };
    }
    if (t.startsWith("printVerification(")) {
        return {
            section,
            what: "Calls printVerification() to substitute the root into f(x) and show Absolute & Relative Errors.",
            why: "Runs the same clear verification check at the end of all 4 numerical methods."
        };
    }
    if (t.startsWith("double bisection(")) {
        return {
            section,
            what: "Declares the Bisection Method function, taking the user's chosen decimal precision.",
            why: "Bisection always converges as long as f(a) and f(b) have opposite signs."
        };
    }
    if (t.startsWith("double falsePosition(")) {
        return {
            section,
            what: "Declares the False Position (Regula Falsi) method function.",
            why: "Combines the speed of Secant's linear interpolation with Bisection's guaranteed root bracketing."
        };
    }
    if (t.startsWith("double newtonRaphson(")) {
        return {
            section,
            what: "Declares the Newton-Raphson method function.",
            why: "Uses tangent lines for very fast quadratic convergence near a simple root."
        };
    }
    if (t.startsWith("double secant(")) {
        return {
            section,
            what: "Declares the Secant method function.",
            why: "Approximates the derivative with two points so you never have to compute f'(x) manually."
        };
    }
    if (t.includes("double a, b, tol;") || t.includes("double x0, tol;") || t.includes("double x0, x1, tol;")) {
        return {
            section,
            what: "Declares double-precision variables for initial inputs and tolerance.",
            why: "double provides ~15-17 significant digits, essential for accurate numerical calculations."
        };
    }
    if (t === "int iterations;" || t === "int x;" || t === "int precision;" || t === "int used = 0;") {
        return {
            section,
            what: "Declares an integer variable for iteration counts, precision, or menu choices.",
            why: "Counts, precision digits, and menu options are whole numbers."
        };
    }
    if (t.startsWith("cin >>")) {
        return {
            section,
            what: "Reads the user's input from the keyboard.",
            why: "Lets you test different intervals, initial guesses, large iteration counts, and tolerances interactively."
        };
    }
    if (t.includes("iterations <= 0") || t.includes("precision < 1")) {
        return {
            section,
            what: "Validates that the user entered valid positive values.",
            why: "Prevents invalid iterations, negative tolerance, identical bounds, or out-of-range precision from breaking calculations."
        };
    }
    if (t === "if (a > b)" || t.includes("double temp = a;") || t === "a = b;" || t === "b = temp;") {
        return {
            section,
            what: "Swaps a and b if the user entered the bounds in reverse order.",
            why: "Guarantees a is always the lower bound and b is the upper bound."
        };
    }
    if (t === "double fa = f(a);" || t === "double fb = f(b);") {
        return {
            section,
            what: "Evaluates and stores f(a) or f(b) once before the loop starts.",
            why: "Avoids recalculating exp() and cos() on the same endpoint every iteration."
        };
    }
    if (t === "if (fa == 0.0)" || t === "if (fb == 0.0)") {
        return {
            section,
            what: "Checks whether either endpoint is already an exact root.",
            why: "If f(a) = 0 or f(b) = 0, we can return the exact root immediately without looping."
        };
    }
    if (t === "if ((fa > 0) == (fb > 0))") {
        return {
            section,
            what: "Checks if f(a) and f(b) have the same sign (both positive or both negative).",
            why: "Both Bisection and False Position require opposite signs (Intermediate Value Theorem). Comparing signs directly avoids overflow from fa * fb > 0."
        };
    }
    if (t.includes("cout << fixed << setprecision(precision);")) {
        return {
            section,
            what: "Sets fixed-point output with the exact number of digits after the dot chosen by the user.",
            why: "Keeps every table column aligned and lets you inspect accuracy up to 15 decimal places."
        };
    }
    if (t.startsWith("for (int i = 1; i <= iterations; i++)")) {
        return {
            section,
            what: "Runs the main iteration loop from iteration 1 up to the requested number of iterations.",
            why: "Repeats the numerical step so each pass narrows in closer to the true root."
        };
    }
    if (t === "c = a + (b - a) / 2.0;") {
        return {
            section,
            what: "Calculates the midpoint c of the current interval [a, b].",
            why: "Equivalent to (a + b) / 2, written as a + (b - a) / 2.0 to avoid floating-point overflow for huge bounds."
        };
    }
    if (t === "c = b - (fb * (b - a)) / denom;") {
        return {
            section,
            what: "Computes the False Position x-intercept c of the chord joining (a, f(a)) and (b, f(b)).",
            why: "Uses the function heights f(a) and f(b) to estimate where the curve crosses zero, usually converging faster than Bisection."
        };
    }
    if (t.includes("double err = (i == 1)")) {
        return {
            section,
            what: "Computes the step error for the current iteration.",
            why: "Tracks how much the root approximation changed so we can measure convergence and check tolerance."
        };
    }
    if (t === "else if ((fa > 0) != (fc > 0))") {
        return {
            section,
            what: "Checks whether f(a) and f(c) have opposite signs.",
            why: "If signs differ, the root is in [a, c] so we set b = c; otherwise the root is in [c, b] so we set a = c, keeping the root bracketed."
        };
    }
    if (t === "b = c;" || t === "fb = fc;" || t === "a = c;" || t === "fa = fc;") {
        return {
            section,
            what: "Updates the bracket endpoint and its cached function value.",
            why: "Shrinks the interval containing the root while reusing f(c) so f() is only called once per iteration."
        };
    }
    if (t.includes("isnan(") || t.includes("isinf(")) {
        return {
            section,
            what: "Checks whether the new approximation became NaN (Not a Number) or Infinity.",
            why: "Open methods (Newton and Secant) can diverge for poor guesses; catching this stops invalid output cleanly."
        };
    }
    if (t === "double fx = f(x0);" || t === "double dfx = df(x0);") {
        return {
            section,
            what: "Evaluates f(x_n) and its derivative f'(x_n) at the current guess.",
            why: "Newton-Raphson needs both the height and slope at x_n to find where the tangent hits the x-axis."
        };
    }
    if (t.includes("fabs(dfx) < 1e-12")) {
        return {
            section,
            what: "Checks if the derivative f'(x_n) is zero or nearly zero.",
            why: "Dividing by f'(x) = 0 fails because a horizontal tangent never crosses the x-axis."
        };
    }
    if (t === "x1 = x0 - (fx / dfx);") {
        return {
            section,
            what: "Computes the Newton-Raphson step x_(n+1) = x_n - f(x_n) / f'(x_n).",
            why: "Gives the x-intercept of the tangent line at x_n for rapid quadratic convergence."
        };
    }
    if (t === "double denom = fb - fa;" || t === "double denom = fx1 - fx0;") {
        return {
            section,
            what: "Computes the denominator of the False Position / Secant formula.",
            why: "Storing it first lets us check for division by zero before dividing."
        };
    }
    if (t.includes("fabs(denom) < 1e-12")) {
        return {
            section,
            what: "Guards against dividing by zero when two function values are almost identical.",
            why: "Prevents NaN/Inf if the chord becomes horizontal or the method already converged."
        };
    }
    if (t === "x2 = x1 - (fx1 * (x1 - x0)) / denom;") {
        return {
            section,
            what: "Computes the Secant update x_(n+1) = x_n - f(x_n)*(x_n - x_(n-1)) / (f(x_n) - f(x_(n-1))).",
            why: "Replaces Newton's derivative with a secant slope through the last two points."
        };
    }
    if (t.includes("double err = fabs(")) {
        return {
            section,
            what: "Computes the absolute step error |x_new - x_old|.",
            why: "Measures how much the estimate changed on this iteration."
        };
    }
    if (t.includes("tol > 0 &&")) {
        return {
            section,
            what: "Checks whether the error dropped below the user's tolerance threshold.",
            why: "Stops early once desired accuracy is achieved, while tol = 0 forces all iterations to run."
        };
    }
    if (t === "x0 = x1;" || t === "fx0 = fx1;" || t === "x1 = x2;" || t === "fx1 = f(x2);" || t === "prevC = c;" || t === "prevX = x0;" || t === "prevX = x1;" || t === "used = i;") {
        return {
            section,
            what: "Updates tracking variables for the next iteration and final error check.",
            why: "Preserves the previous estimate x_(n-1) so we can compute exact Absolute & Relative Error after the loop."
        };
    }
    if (t === "break;") {
        return {
            section,
            what: "Exits the current loop immediately.",
            why: "Stops running unnecessary iterations once the exact root, tolerance, or exit option is reached."
        };
    }
    if (t === "continue;") {
        return {
            section,
            what: "Jumps back to the top of the menu loop.",
            why: "Lets the user pick and run another method without restarting the program."
        };
    }
    if (t.startsWith("return ")) {
        return {
            section,
            what: t === "return 0;" ? "Returns 0 to signal early exit or normal completion." : "Returns the final approximated root.",
            why: "Matches the function return type and hands back the computed root."
        };
    }
    if (t === "while (true)") {
        return {
            section,
            what: "Starts an interactive menu loop until the user chooses to exit.",
            why: "Allows comparing all 4 methods one after another in a single run."
        };
    }
    if (t.startsWith("cout <<") || t.startsWith("<< ")) {
        return {
            section,
            what: "Prints prompts, table headers, iteration values, or verification results to the console.",
            why: "Produces clear, tab-aligned output that is easy to check against hand calculations."
        };
    }
    if (t.startsWith("if (x ==") || t.startsWith("else if (x ==") || t === "else") {
        return {
            section,
            what: "Routes execution based on the user's menu choice.",
            why: "Connects options 1-4 to their corresponding numerical method functions."
        };
    }
    if (t.endsWith("(precision);")) {
        return {
            section,
            what: "Calls the chosen numerical method with the user's decimal precision.",
            why: "Runs the selected algorithm while keeping setprecision consistent across all methods."
        };
    }

    return {
        section,
        what: "Executes step: " + t,
        why: "Part of the " + section + " logic to compute and verify the root approximation."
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
