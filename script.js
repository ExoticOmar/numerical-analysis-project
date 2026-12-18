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

    // Insert implicit multiplication (e.g. 2x -> 2*x)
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
// Number Formatting (with superscript scientific notation)
// ============================================================
function formatNum(val, decimals = 6) {
    if (!Number.isFinite(val)) return "NaN";
    if (val === 0) return (0).toFixed(decimals);
    if (Math.abs(val) < 1e-4 || Math.abs(val) >= 1e7) {
        const parts = val.toExponential(4).split("e");
        const exp = parseInt(parts[1], 10);
        return parts[0] + " &times; 10<sup>" + exp + "</sup>";
    }
    return val.toFixed(decimals);
}

// ============================================================
// The 4 Numerical Methods
// ============================================================
function solveBisection(f, a, b, maxIter) {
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
            formatNum(a, 8),
            formatNum(b, 8),
            formatNum(c, 8),
            formatNum(fa, 6),
            formatNum(fb, 6),
            formatNum(fc, 6)
        ]);

        if (fc === 0 || Math.abs(b - a) / 2 < 1e-12) break;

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

function solveFixedPoint(f, g, x0, maxIter) {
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
            formatNum(x0, 8),
            formatNum(x1, 8),
            formatNum(err, 6),
            formatNum(fx1, 6)
        ]);

        if (err < 1e-10 || fx1 === 0) break;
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

function solveNewton(f, x0, maxIter) {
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
            formatNum(x0, 8),
            formatNum(fx0, 6),
            formatNum(dfx0, 6),
            formatNum(x1, 8),
            formatNum(fx1, 6)
        ]);

        if (Math.abs(x1 - x0) < 1e-10 || Math.abs(fx1) < 1e-12) break;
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

function solveSecant(f, x0, x1, maxIter) {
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
            formatNum(x0, 8),
            formatNum(x1, 8),
            formatNum(x2, 8),
            formatNum(fx2, 6)
        ]);

        if (Math.abs(x2 - x1) < 1e-10 || Math.abs(fx2) < 1e-12) break;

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
// UI Wiring
// ============================================================
const methodSelect = document.getElementById("methodSelect");
const fieldG = document.getElementById("fieldG");
const fieldA = document.getElementById("fieldA");
const fieldB = document.getElementById("fieldB");
const fieldX0 = document.getElementById("fieldX0");
const fieldX1 = document.getElementById("fieldX1");
const labelX0 = document.getElementById("labelX0");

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

        if (!Number.isFinite(maxIter) || maxIter <= 0) {
            throw new Error("Max iterations must be a positive number.");
        }

        let res;
        if (method === "bisection") {
            const a = parseFloat(document.getElementById("inputA").value);
            const b = parseFloat(document.getElementById("inputB").value);
            res = solveBisection(f, a, b, maxIter);
        } else if (method === "fixedpoint") {
            const g = compileExpr(document.getElementById("gInput").value);
            const x0 = parseFloat(document.getElementById("inputX0").value);
            res = solveFixedPoint(f, g, x0, maxIter);
        } else if (method === "newton") {
            const x0 = parseFloat(document.getElementById("inputX0").value);
            res = solveNewton(f, x0, maxIter);
        } else {
            const x0 = parseFloat(document.getElementById("inputX0").value);
            const x1 = parseFloat(document.getElementById("inputX1").value);
            res = solveSecant(f, x0, x1, maxIter);
        }

        // Update summary card
        document.getElementById("resRoot").textContent = res.root.toFixed(10);
        document.getElementById("resFx").innerHTML = formatNum(res.fx, 6);
        document.getElementById("resIter").textContent = res.iterations;
        summaryCard.classList.remove("hidden");

        // Render iteration table
        const thead = document.querySelector("#stepsTable thead");
        const tbody = document.querySelector("#stepsTable tbody");
        thead.innerHTML = "<tr>" + res.headers.map((h) => "<th>" + h + "</th>").join("") + "</tr>";
        tbody.innerHTML = res.rows.map((row) =>
            "<tr>" + row.map((cell, idx) =>
                idx === res.accentCol
                    ? '<td class="accent-col">' + cell + "</td>"
                    : "<td>" + cell + "</td>"
            ).join("") + "</tr>"
        ).join("");

        emptyState.classList.add("hidden");
        tableWrap.classList.remove("hidden");
    } catch (err) {
        summaryCard.classList.add("hidden");
        tableWrap.classList.add("hidden");
        emptyState.classList.remove("hidden");
        errorBox.textContent = err.message;
        errorBox.classList.remove("hidden");
    }
}

methodSelect.addEventListener("change", () => {
    updateVisibleFields();
    calculate();
});

document.getElementById("calcForm").addEventListener("submit", calculate);

// Run default calculation on load
updateVisibleFields();
calculate();
