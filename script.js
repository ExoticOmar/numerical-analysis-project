function compileExpr(raw) {
    const tokens = tokenize(raw);
    if (tokens.length === 0) throw new Error("Please enter a valid function.");
    let pos = 0;
    const peek = () => tokens[pos] || null;
    const next = () => tokens[pos++];

    function parseAddSub() {
        let left = parseMulDiv();
        while (peek() && (peek().v === "+" || peek().v === "-")) {
            const op = next().v, right = parseMulDiv(), l = left, r = right;
            left = op === "+" ? (x) => l(x) + r(x) : (x) => l(x) - r(x);
        }
        return left;
    }

    function parseMulDiv() {
        let left = parseUnary();
        while (peek() && (peek().v === "*" || peek().v === "/")) {
            const op = next().v, right = parseUnary(), l = left, r = right;
            left = op === "*" ? (x) => l(x) * r(x) : (x) => l(x) / r(x);
        }
        return left;
    }

    function parseUnary() {
        if (peek() && peek().v === "+") { next(); return parseUnary(); }
        if (peek() && peek().v === "-") { next(); const inner = parseUnary(); return (x) => -inner(x); }
        return parsePow();
    }

    function parsePow() {
        let base = parsePrimary();
        if (peek() && peek().v === "^") {
            next();
            const exp = parseUnary(), b = base, e = exp;
            return (x) => Math.pow(b(x), e(x));
        }
        return base;
    }

    function parsePrimary() {
        const tok = peek();
        if (!tok) throw new Error("Unexpected end of expression.");
        if (tok.t === "num") { next(); const val = tok.v; return () => val; }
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
        if ("+-*/^()".includes(ch)) { raw.push({ t: "op", v: ch }); i++; continue; }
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

function formatNum(val, precision) {
    if (!Number.isFinite(val)) return "NaN";
    if (val === 0) return (0).toFixed(precision);
    const minFixed = Math.pow(10, -precision);
    if ((Math.abs(val) < minFixed && Math.abs(val) > 0) || Math.abs(val) >= 1e9) {
        const parts = val.toExponential(Math.min(precision, 6)).split("e");
        return parts[0] + " &times; 10<sup>" + parseInt(parts[1], 10) + "</sup>";
    }
    return val.toFixed(precision);
}

function solveBisection(f, a, b, maxIter, precision) {
    if (a === b) throw new Error("Interval start (a) and end (b) must be different.");
    if (a > b) [a, b] = [b, a];
    let fa = f(a), fb = f(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) throw new Error("f(a) or f(b) is undefined.");
    if ((fa > 0) === (fb > 0) && fa !== 0 && fb !== 0) {
        throw new Error("Wrong interval: f(a) and f(b) must have opposite signs.");
    }

    const rows = [], iterRoots = [], initialPrev = a;
    let c = a, fc = fa;
    for (let n = 1; n <= maxIter; n++) {
        c = a + (b - a) / 2;
        fc = f(c);
        iterRoots.push(c);
        const rowA = a, rowB = b, rowFa = fa, rowFb = fb;
        let update = "";
        if (fc === 0) update = "Exact Root";
        else if ((fa > 0) !== (fc > 0)) { b = c; fb = fc; update = "b = c"; }
        else { a = c; fa = fc; update = "a = c"; }

        rows.push([
            n, formatNum(rowA, precision), formatNum(rowB, precision), formatNum(c, precision),
            formatNum(rowFa, precision), formatNum(rowFb, precision), formatNum(fc, precision), update
        ]);
        if (fc === 0 || Math.abs(b - a) / 2 < 1e-13) break;
    }

    return {
        root: c, fx: fc, iterations: rows.length, iterRoots, initialPrev,
        headers: ["n", "a", "b", "c", "f(a)", "f(b)", "f(c)", "Update"],
        accentCol: 3, rows
    };
}

function solveNewton(f, x0, maxIter, precision) {
    const h = 1e-6;
    const df = (x) => (f(x + h) - f(x - h)) / (2 * h);
    const rows = [], iterRoots = [], initialPrev = x0;
    let x1 = x0;

    for (let n = 1; n <= maxIter; n++) {
        const fx0 = f(x0), dfx0 = df(x0);
        if (!Number.isFinite(fx0) || !Number.isFinite(dfx0)) {
            throw new Error("Function or derivative became undefined at iteration " + n + ".");
        }
        if (Math.abs(dfx0) < 1e-12) throw new Error("Division by zero: f'(x) is too close to 0.");

        x1 = x0 - fx0 / dfx0;
        if (!Number.isFinite(x1) || Math.abs(x1) > 1e12) {
            throw new Error("Method diverged at iteration " + n + ".");
        }
        const fx1 = f(x1);
        iterRoots.push(x1);
        rows.push([
            n, formatNum(x0, precision), formatNum(fx0, precision),
            formatNum(dfx0, precision), formatNum(x1, precision), formatNum(fx1, precision)
        ]);
        if (Math.abs(x1 - x0) < 1e-12 || Math.abs(fx1) < 1e-13) break;
        x0 = x1;
    }

    return {
        root: x1, fx: f(x1), iterations: rows.length, iterRoots, initialPrev,
        headers: ["n", "x0", "f(x0)", "f'(x0)", "x1", "f(x1)"],
        accentCol: 4, rows
    };
}

let lastState = null;
let errorPanelOpen = false;

function buildRowHtml(row, accentCol) {
    let html = "<tr>";
    for (let i = 0; i < row.length; i++) {
        html += i === accentCol ? '<td class="accent-col">' + row[i] + "</td>" : "<td>" + row[i] + "</td>";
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
        tbody.innerHTML = res.rows.map((r) => buildRowHtml(r, res.accentCol)).join("");
        note.textContent = total + (total === 1 ? " row" : " rows");
    } else {
        const headCount = 120, tailCount = 50, hiddenCount = total - headCount - tailCount;
        const parts = [];
        for (let i = 0; i < headCount; i++) parts.push(buildRowHtml(res.rows[i], res.accentCol));
        parts.push(
            '<tr class="show-all-row"><td colspan="' + res.headers.length + '">' +
            '<button type="button" id="showAllRowsBtn" class="show-all-btn">Show ' +
            hiddenCount + " hidden middle rows (total " + total + ")</button></td></tr>"
        );
        for (let i = total - tailCount; i < total; i++) parts.push(buildRowHtml(res.rows[i], res.accentCol));
        tbody.innerHTML = parts.join("");
        note.textContent = "Showing first " + headCount + " & last " + tailCount + " of " + total + " rows";
        const btn = document.getElementById("showAllRowsBtn");
        if (btn) btn.addEventListener("click", () => renderTable(res, true));
    }
}

function updateErrorPanelContent() {
    if (!lastState || lastState.res.iterRoots.length === 0) return;
    const { res, precision } = lastState;
    const n = res.iterRoots.length;
    const xCurr = res.iterRoots[n - 1];
    const xPrev = n >= 2 ? res.iterRoots[n - 2] : res.initialPrev;
    const absErr = Math.abs(xCurr - xPrev);
    const relErr = xCurr !== 0 ? absErr / Math.abs(xCurr) : 0;

    document.getElementById("valAbsErr").innerHTML = formatNum(absErr, precision);
    document.getElementById("valRelErr").innerHTML = formatNum(relErr, precision);

    const pill = document.getElementById("errStatus");
    const explain = document.getElementById("errExplain");
    pill.className = "status-pill";
    if (absErr < 1e-5 && relErr < 1e-5) {
        pill.textContent = "High Accuracy";
        explain.textContent =
            "Comparing iteration " + n + " (" + xCurr.toFixed(precision) + ") with iteration " +
            (n >= 2 ? (n - 1) : 0) + " (" + xPrev.toFixed(precision) +
            ") shows a tiny absolute and relative error, confirming that the approximate root is accurate.";
    } else if (absErr < 1e-2) {
        pill.textContent = "Converging";
        pill.classList.add("warn");
        explain.textContent = "The root is converging. Increase Max Iterations for smaller error.";
    } else {
        pill.textContent = "Low Accuracy";
        pill.classList.add("bad");
        explain.textContent = "Try increasing Max Iterations or picking closer initial values.";
    }
}

function toggleErrorPanel() {
    if (!lastState) return;
    const panel = document.getElementById("errorPanel");
    const btn = document.getElementById("showErrorBtn");
    errorPanelOpen = !errorPanelOpen;
    if (errorPanelOpen) {
        updateErrorPanelContent();
        panel.classList.remove("hidden");
        btn.classList.add("active");
        btn.setAttribute("aria-expanded", "true");
        btn.textContent = "Hide Absolute & Relative Error";
    } else {
        panel.classList.add("hidden");
        btn.classList.remove("active");
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = "Show Absolute & Relative Error";
    }
}

const methodSelect = document.getElementById("methodSelect");
const fieldA = document.getElementById("fieldA");
const fieldB = document.getElementById("fieldB");
const fieldX0 = document.getElementById("fieldX0");
const precisionInput = document.getElementById("inputPrecision");

function updateVisibleFields() {
    const isBisection = methodSelect.value === "bisection";
    fieldA.classList.toggle("hidden", !isBisection);
    fieldB.classList.toggle("hidden", !isBisection);
    fieldX0.classList.toggle("hidden", isBisection);
}

function getPrecision() {
    let p = parseInt(precisionInput.value, 10);
    if (!Number.isFinite(p)) p = 6;
    return Math.min(15, Math.max(1, p));
}

function calculate(e) {
    if (e) e.preventDefault();
    const errorBox = document.getElementById("errorBox");
    const summaryCard = document.getElementById("summaryCard");
    const emptyState = document.getElementById("emptyState");
    const tableWrap = document.getElementById("tableWrap");
    errorBox.classList.add("hidden");

    try {
        const exprText = document.getElementById("funcInput").value.trim();
        const f = compileExpr(exprText);
        const maxIter = parseInt(document.getElementById("inputIter").value, 10);
        const precision = getPrecision();
        if (!Number.isFinite(maxIter) || maxIter <= 0) throw new Error("Max iterations must be positive.");

        const res = methodSelect.value === "bisection"
            ? solveBisection(f, parseFloat(document.getElementById("inputA").value), parseFloat(document.getElementById("inputB").value), maxIter, precision)
            : solveNewton(f, parseFloat(document.getElementById("inputX0").value), maxIter, precision);

        lastState = { f, exprText, res, precision };
        document.getElementById("resRoot").textContent = res.root.toFixed(precision);
        document.getElementById("resFx").innerHTML = formatNum(res.fx, precision);
        document.getElementById("resIter").textContent = res.iterations;
        if (errorPanelOpen) updateErrorPanelContent();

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

methodSelect.addEventListener("change", () => { updateVisibleFields(); calculate(); });
precisionInput.addEventListener("change", () => calculate());
document.getElementById("calcForm").addEventListener("submit", calculate);
document.getElementById("showErrorBtn").addEventListener("click", toggleErrorPanel);

const CPP_SOURCE = `#include <iostream>
#include <cmath>
#include <iomanip>

using namespace std;

double f(double x) {
    return exp(-x) * cos(x) - (x * x * x) + 2.0;
}

double df(double x) {
    return -exp(-x) * (cos(x) + sin(x)) - (3.0 * x * x);
}

void bisection(int p) {
    double a, b;
    int iterations;
    cout << "Enter lower bound (a): ";
    cin >> a;
    cout << "Enter upper bound (b): ";
    cin >> b;
    cout << "Enter number of iterations: ";
    cin >> iterations;

    if (iterations <= 0 || a == b) {
        cout << "Invalid input." << endl;
        return;
    }
    if (a > b) { double t = a; a = b; b = t; }

    double fa = f(a), fb = f(b);
    if ((fa > 0) == (fb > 0) && fa != 0 && fb != 0) {
        cout << "Invalid input: f(a) and f(b) must have opposite signs." << endl;
        return;
    }

    double c = a;
    cout << fixed << setprecision(p);
    cout << "\\nIter\\ta\\t\\tb\\t\\tc\\t\\tf(c)\\n";
    for (int i = 1; i <= iterations; i++) {
        c = a + (b - a) / 2.0;
        double fc = f(c);
        cout << i << "\\t" << a << "\\t" << b << "\\t" << c << "\\t" << fc << endl;
        if (fc == 0.0) break;
        if ((fa > 0) != (fc > 0)) { b = c; fb = fc; }
        else { a = c; fa = fc; }
    }
    cout << "\\nApproximate root: " << c << "\\nf(root) = " << f(c) << endl;
}

void newtonRaphson(int p) {
    double x0;
    int iterations;
    cout << "Enter initial guess (x0): ";
    cin >> x0;
    cout << "Enter number of iterations: ";
    cin >> iterations;

    if (iterations <= 0) {
        cout << "Invalid input." << endl;
        return;
    }

    double x1 = x0;
    cout << fixed << setprecision(p);
    cout << "\\nIter\\tx0\\t\\tf(x0)\\t\\tf'(x0)\\t\\tx1\\n";
    for (int i = 1; i <= iterations; i++) {
        double fx = f(x0), dfx = df(x0);
        if (fabs(dfx) < 1e-12) {
            cout << "Division by zero error." << endl;
            return;
        }
        x1 = x0 - (fx / dfx);
        cout << i << "\\t" << x0 << "\\t" << fx << "\\t" << dfx << "\\t" << x1 << endl;
        if (f(x1) == 0.0 || fabs(x1 - x0) < 1e-12) break;
        x0 = x1;
    }
    cout << "\\nApproximate root: " << x1 << "\\nf(root) = " << f(x1) << endl;
}

int main() {
    int x, p;
    cout << "Enter decimal precision (1-15): ";
    cin >> p;
    if (p < 1 || p > 15) p = 6;

    while (true) {
        cout << "\\n1. Bisection Method\\n2. Newton-Raphson Method\\nChoice: ";
        cin >> x;
        if (x == 1) bisection(p);
        else if (x == 2) newtonRaphson(p);
        else cout << "Invalid choice." << endl;

        cout << "\\nUse another method? (1 for yes): ";
        cin >> x;
        if (x != 1) break;
    }
    return 0;
}`;

const CPP_LINES = CPP_SOURCE.split("\n");

function getSectionName(lineNum) {
    if (lineNum <= 5) return "Headers & Setup";
    if (lineNum <= 14) return "Math Functions";
    if (lineNum <= 50) return "Bisection Method";
    if (lineNum <= 80) return "Newton-Raphson Method";
    return "Main Menu";
}

function explainCppLine(rawLine, lineNum) {
    const t = rawLine.trim();
    const section = getSectionName(lineNum);

    if (t === "") return { section, what: "Blank separator line.", why: "Keeps functions and blocks visually separated." };
    if (t === "{" || t === "}") return { section, what: t === "{" ? "Opens a code block." : "Closes the current block.", why: "Groups statements belonging to a function, loop, or condition." };
    if (t === "#include <iostream>") return { section, what: "Includes standard input/output streams.", why: "Needed for cin and cout." };
    if (t === "#include <cmath>") return { section, what: "Includes C++ math functions.", why: "Gives us exp(), cos(), sin(), and fabs()." };
    if (t === "#include <iomanip>") return { section, what: "Includes formatting manipulators.", why: "Needed for fixed and setprecision(p)." };
    if (t === "using namespace std;") return { section, what: "Imports the std namespace.", why: "Avoids writing std:: before cout, cin, and endl." };
    if (t.startsWith("double f(")) return { section, what: "Defines the main nonlinear equation f(x).", why: "Shared by both Bisection and Newton-Raphson." };
    if (t.includes("exp(-x) * cos(x)")) return { section, what: "Evaluates e^(-x) * cos(x) - x^3 + 2.", why: "x * x * x is faster and cleaner than pow(x, 3)." };
    if (t.startsWith("double df(")) return { section, what: "Defines the exact derivative f'(x).", why: "Newton-Raphson uses f'(x) as the tangent slope." };
    if (t.includes("-exp(-x) * (cos(x) + sin(x))")) return { section, what: "Evaluates f'(x) = -e^(-x)(cos(x) + sin(x)) - 3x^2.", why: "Found using the product rule on e^(-x)cos(x) and power rule on -x^3 + 2." };
    if (t.startsWith("void bisection(")) return { section, what: "Declares the Bisection Method function with precision p.", why: "Keeps Bisection cleanly separated from main()." };
    if (t.startsWith("void newtonRaphson(")) return { section, what: "Declares the Newton-Raphson function with precision p.", why: "Keeps Newton-Raphson modular and easy to call from the menu." };
    if (t.includes("if (a > b)")) return { section, what: "Swaps a and b if entered in reverse order.", why: "Ensures a is always the lower bound and b is the upper bound." };
    if (t.includes("double fa = f(a)")) return { section, what: "Evaluates f(a) and f(b) once before looping.", why: "Saves redundant function calls on every iteration." };
    if (t.includes("(fa > 0) == (fb > 0)")) return { section, what: "Checks whether f(a) and f(b) share the same sign.", why: "Bisection requires opposite signs (Intermediate Value Theorem) and comparing signs avoids fa * fb overflow." };
    if (t.includes("setprecision(p)")) return { section, what: "Fixes decimal output to p digits after the dot.", why: "Matches the user's chosen decimal precision." };
    if (t.startsWith("for (int i = 1")) return { section, what: "Loops from iteration 1 up to the requested count.", why: "Repeats the approximation step to refine the root." };
    if (t.includes("c = a + (b - a) / 2.0")) return { section, what: "Computes the midpoint c of [a, b].", why: "Equivalent to (a + b)/2 while preventing overflow for large numbers." };
    if (t.includes("(fa > 0) != (fc > 0)")) return { section, what: "Updates b = c if the root is in the left half [a, c].", why: "Cuts the bracket in half while keeping opposite signs at the endpoints." };
    if (t.includes("else { a = c;")) return { section, what: "Updates a = c when the root is in the right half [c, b].", why: "Narrows the interval from the left side." };
    if (t.includes("double fx = f(x0)")) return { section, what: "Computes f(x0) and its derivative f'(x0).", why: "Newton-Raphson needs both the height and slope to project the tangent line." };
    if (t.includes("fabs(dfx) < 1e-12")) return { section, what: "Checks if f'(x0) is zero or nearly zero.", why: "Prevents division by zero when the tangent line is horizontal." };
    if (t.includes("x1 = x0 - (fx / dfx)")) return { section, what: "Applies Newton's formula x1 = x0 - f(x0) / f'(x0).", why: "Finds where the tangent line crosses the x-axis for fast quadratic convergence." };
    if (t.includes("fabs(x1 - x0) < 1e-12")) return { section, what: "Stops early once the root converges or f(x1) = 0.", why: "Avoids unnecessary extra iterations after convergence." };
    if (t.startsWith("cin >>")) return { section, what: "Reads user input from the console.", why: "Lets you test different bounds, guesses, iterations, and precisions." };
    if (t.startsWith("cout <<")) return { section, what: "Prints prompts, table rows, or the final root.", why: "Displays clear results that match hand calculations." };
    if (t.startsWith("if (iterations <= 0") || t.startsWith("if (p < 1")) return { section, what: "Validates user inputs.", why: "Prevents invalid iterations, identical bounds, or bad precision values." };
    if (t === "while (true) {") return { section, what: "Loops the method menu until the user exits.", why: "Lets you run Bisection and Newton-Raphson back to back." };
    if (t.includes("bisection(p)") || t.includes("newtonRaphson(p)")) return { section, what: "Runs the selected method with precision p.", why: "Connects the menu choice to its implementation." };
    if (t.startsWith("return")) return { section, what: "Exits the function or program.", why: "Returns control cleanly after finishing or catching an error." };
    return { section, what: "Executes: " + t, why: "Part of the " + section + " logic." };
}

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
    codeLinesEl.innerHTML = CPP_LINES.map((line, i) => {
        const cls = line.trim().startsWith("#") ? "code-line is-preproc" : "code-line";
        return '<div class="' + cls + '" data-idx="' + i + '"><span class="ln">' + (i + 1) +
            '</span><span class="lc">' + (escapeHtml(line) || " ") + "</span></div>";
    }).join("");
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
codeModal.addEventListener("click", (e) => { if (e.target === codeModal) closeCodeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !codeModal.classList.contains("hidden")) closeCodeModal(); });
document.getElementById("copyCodeBtn").addEventListener("click", () => {
    const btn = document.getElementById("copyCodeBtn");
    navigator.clipboard.writeText(CPP_SOURCE).then(() => {
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = "Copy Code"; }, 1500);
    });
});

updateVisibleFields();
calculate();
