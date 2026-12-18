// Preset functions matching the project and lecture slides
const PRESETS = {
    project: {
        labelHtml: "f(x) = e<sup>-x</sup> cos(x) - x<sup>3</sup> + 2",
        fExpr: "exp(-x)*cos(x) - x^3 + 2",
        dfExpr: "-exp(-x)*(cos(x) + sin(x)) - 3*x^2",
        dfHtml: "Derivative: f'(x) = -e<sup>-x</sup>(cos(x) + sin(x)) - 3x<sup>2</sup>",
        gExpr: "cbrt(exp(-x)*cos(x) + 2)",
        gHtml: "Using g(x) = cbrt(e<sup>-x</sup> cos(x) + 2)",
        defaults: { a: 1, b: 2, x0: 1.5, sec0: 1, sec1: 2 }
    },
    slide1: {
        labelHtml: "f(x) = x<sup>3</sup> + 4x<sup>2</sup> - 10",
        fExpr: "x^3 + 4*x^2 - 10",
        dfExpr: "3*x^2 + 8*x",
        dfHtml: "Derivative: f'(x) = 3x<sup>2</sup> + 8x",
        gExpr: "sqrt(10 / (4 + x))",
        gHtml: "Using g(x) = sqrt(10 / (4 + x))",
        defaults: { a: 1, b: 2, x0: 1.5, sec0: 1, sec1: 2 }
    },
    slide2: {
        labelHtml: "f(x) = cos(x) - x",
        fExpr: "cos(x) - x",
        dfExpr: "-sin(x) - 1",
        dfHtml: "Derivative: f'(x) = -sin(x) - 1",
        gExpr: "cos(x)",
        gHtml: "Using g(x) = cos(x)",
        defaults: { a: 0, b: 1, x0: 0.785398, sec0: 0.5, sec1: 0.785398 }
    },
    slide3: {
        labelHtml: "f(x) = x<sup>4</sup> - x - 10",
        fExpr: "x^4 - x - 10",
        dfExpr: "4*x^3 - 1",
        dfHtml: "Derivative: f'(x) = 4x<sup>3</sup> - 1",
        gExpr: "(x + 10)^0.25",
        gHtml: "Using g(x) = (x + 10)<sup>1/4</sup>",
        defaults: { a: 1, b: 2, x0: 1.5, sec0: 1, sec1: 2 }
    },
    slide4: {
        labelHtml: "f(x) = x - sin(x) - 0.5",
        fExpr: "x - sin(x) - 0.5",
        dfExpr: "1 - cos(x)",
        dfHtml: "Derivative: f'(x) = 1 - cos(x)",
        gExpr: "sin(x) + 0.5",
        gHtml: "Using g(x) = sin(x) + 0.5",
        defaults: { a: 1, b: 2, x0: 1.5, sec0: 1, sec1: 2 }
    }
};

// Keep latest table rows for CSV export
const lastTableData = {
    bisection: null,
    fixedpoint: null,
    newton: null,
    secant: null
};

// ============================================================
// Safe Recursive-Descent Math Expression Parser
// Supports: +, -, *, /, ^, (), x, pi, e, sin, cos, tan, exp,
//           ln, log, sqrt, cbrt, abs
// ============================================================
function compileExpression(rawExpr) {
    const tokens = tokenize(rawExpr);
    if (tokens.length === 0) {
        throw new Error("Expression is empty.");
    }

    let pos = 0;

    function peek() {
        return tokens[pos] || null;
    }

    function consume() {
        return tokens[pos++];
    }

    function parseExpression() {
        let left = parseTerm();
        while (peek() && (peek().value === "+" || peek().value === "-")) {
            const op = consume().value;
            const right = parseTerm();
            const l = left;
            const r = right;
            left = op === "+" ? (x) => l(x) + r(x) : (x) => l(x) - r(x);
        }
        return left;
    }

    function parseTerm() {
        let left = parseUnary();
        while (peek() && (peek().value === "*" || peek().value === "/")) {
            const op = consume().value;
            const right = parseUnary();
            const l = left;
            const r = right;
            left = op === "*" ? (x) => l(x) * r(x) : (x) => l(x) / r(x);
        }
        return left;
    }

    function parseUnary() {
        if (peek() && peek().value === "+") {
            consume();
            return parseUnary();
        }
        if (peek() && peek().value === "-") {
            consume();
            const inner = parseUnary();
            return (x) => -inner(x);
        }
        return parsePower();
    }

    function parsePower() {
        let base = parsePrimary();
        if (peek() && peek().value === "^") {
            consume();
            const exponent = parseUnary();
            const b = base;
            const e = exponent;
            return (x) => Math.pow(b(x), e(x));
        }
        return base;
    }

    function parsePrimary() {
        const tok = peek();
        if (!tok) {
            throw new Error("Unexpected end of expression.");
        }

        if (tok.type === "number") {
            consume();
            const num = tok.value;
            return () => num;
        }

        if (tok.type === "ident") {
            consume();
            const name = tok.value.toLowerCase();

            if (name === "x") return (x) => x;
            if (name === "pi") return () => Math.PI;
            if (name === "e") return () => Math.E;

            const fnMap = {
                sin: Math.sin,
                cos: Math.cos,
                tan: Math.tan,
                asin: Math.asin,
                acos: Math.acos,
                atan: Math.atan,
                exp: Math.exp,
                ln: Math.log,
                log: Math.log,
                log10: Math.log10,
                sqrt: Math.sqrt,
                cbrt: Math.cbrt,
                abs: Math.abs
            };

            if (fnMap[name]) {
                if (!peek() || peek().value !== "(") {
                    throw new Error("Expected '(' after function " + name + ".");
                }
                consume(); // '('
                const arg = parseExpression();
                if (!peek() || peek().value !== ")") {
                    throw new Error("Missing ')' after argument of " + name + ".");
                }
                consume(); // ')'
                const mathFn = fnMap[name];
                return (x) => mathFn(arg(x));
            }

            throw new Error("Unknown identifier: " + tok.value);
        }

        if (tok.value === "(") {
            consume();
            const inner = parseExpression();
            if (!peek() || peek().value !== ")") {
                throw new Error("Missing closing parenthesis ')'.");
            }
            consume();
            return inner;
        }

        throw new Error("Unexpected token: " + tok.value);
    }

    const fn = parseExpression();
    if (pos < tokens.length) {
        throw new Error("Unexpected token near '" + tokens[pos].value + "'.");
    }
    return fn;
}

function tokenize(str) {
    const raw = [];
    let i = 0;

    while (i < str.length) {
        const ch = str[i];
        if (/\s/.test(ch)) {
            i++;
            continue;
        }

        if (/[0-9.]/.test(ch)) {
            let numStr = "";
            let dotCount = 0;
            while (i < str.length && /[0-9.]/.test(str[i])) {
                if (str[i] === ".") dotCount++;
                numStr += str[i++];
            }
            if (dotCount > 1 || numStr === ".") {
                throw new Error("Invalid number: " + numStr);
            }
            raw.push({ type: "number", value: parseFloat(numStr) });
            continue;
        }

        if (/[a-zA-Z_]/.test(ch)) {
            let id = "";
            while (i < str.length && /[a-zA-Z0-9_]/.test(str[i])) {
                id += str[i++];
            }
            raw.push({ type: "ident", value: id });
            continue;
        }

        if ("+-*/^()".includes(ch)) {
            raw.push({ type: "op", value: ch });
            i++;
            continue;
        }

        throw new Error("Unsupported character: '" + ch + "'");
    }

    // Support implicit multiplication like 2x, 3(x+1), (x+1)(x-1), 2sin(x)
    const out = [];
    for (let k = 0; k < raw.length; k++) {
        const curr = raw[k];
        const prev = out[out.length - 1];
        if (prev) {
            const prevIsVal =
                prev.type === "number" ||
                prev.value === ")" ||
                (prev.type === "ident" && ["x", "pi", "e"].includes(prev.value.toLowerCase()));
            const currStartsVal =
                curr.type === "ident" || curr.value === "(" || curr.type === "number";
            if (prevIsVal && currStartsVal) {
                out.push({ type: "op", value: "*" });
            }
        }
        out.push(curr);
    }

    return out;
}

function getActiveFunctions() {
    const presetKey = document.getElementById("presetSelect").value;
    let fExpr, dfExpr, gExpr;

    if (presetKey === "custom") {
        fExpr = document.getElementById("customF").value.trim();
        dfExpr = document.getElementById("customDf").value.trim();
        gExpr = document.getElementById("customG").value.trim();
    } else {
        const p = PRESETS[presetKey];
        fExpr = p.fExpr;
        dfExpr = p.dfExpr;
        gExpr = p.gExpr;
    }

    const f = compileExpression(fExpr);

    // If derivative isn't supplied, use central finite difference
    let df;
    if (dfExpr) {
        df = compileExpression(dfExpr);
    } else {
        const h = 1e-6;
        df = (x) => (f(x + h) - f(x - h)) / (2 * h);
    }

    let g = null;
    if (gExpr) {
        g = compileExpression(gExpr);
    }

    return { f, df, g, fExpr, dfExpr, gExpr };
}

// ============================================================
// The 4 Numerical Methods (matching main.cpp)
// ============================================================
function runBisection(f, aIn, bIn, iterations, tol, stopEarly) {
    if (iterations <= 0) {
        return { error: "Number of iterations must be positive." };
    }
    if (tol < 0) {
        return { error: "Tolerance cannot be negative." };
    }
    if (aIn === bIn) {
        return { error: "Invalid input: a and b must be different." };
    }

    let a = aIn;
    let b = bIn;
    if (a > b) {
        const tmp = a;
        a = b;
        b = tmp;
    }

    let fa = f(a);
    let fb = f(b);

    if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
        return { error: "f(a) or f(b) is not a finite number." };
    }

    if (fa === 0) {
        return {
            root: a,
            fRoot: 0,
            iterations: 0,
            lastError: 0,
            status: "Exact Root",
            statusType: "converged",
            rows: [],
            points: [a]
        };
    }
    if (fb === 0) {
        return {
            root: b,
            fRoot: 0,
            iterations: 0,
            lastError: 0,
            status: "Exact Root",
            statusType: "converged",
            rows: [],
            points: [b]
        };
    }

    if ((fa > 0) === (fb > 0)) {
        return {
            error: "Invalid input: f(a) and f(b) must have opposite signs. (f(a) = " +
                fa.toFixed(6) + ", f(b) = " + fb.toFixed(6) + ")"
        };
    }

    const rows = [];
    const points = [];
    let c = a;
    let prevC = a;
    let lastErr = Math.abs(b - a) / 2;
    let status = "Completed " + iterations + " iterations";
    let statusType = "completed";

    for (let i = 1; i <= iterations; i++) {
        c = a + (b - a) / 2;
        const fc = f(c);
        const err = i === 1 ? Math.abs(b - a) / 2 : Math.abs(c - prevC);
        lastErr = err;
        points.push(c);

        let update = "";
        const rowA = a;
        const rowB = b;
        const rowFa = fa;
        const rowFb = fb;

        if (fc === 0) {
            update = "Exact Root!";
            rows.push({ iter: i, a: rowA, b: rowB, c, fa: rowFa, fb: rowFb, fc, err, update });
            status = "Exact Root Found";
            statusType = "converged";
            break;
        } else if ((fa > 0) !== (fc > 0)) {
            b = c;
            fb = fc;
            update = "b = c";
        } else {
            a = c;
            fa = fc;
            update = "a = c";
        }

        rows.push({ iter: i, a: rowA, b: rowB, c, fa: rowFa, fb: rowFb, fc, err, update });

        if (stopEarly && tol > 0 && (Math.abs(fc) < tol || (i > 1 && err < tol))) {
            status = "Converged (iter " + i + ")";
            statusType = "converged";
            break;
        }

        prevC = c;
    }

    return {
        root: c,
        fRoot: f(c),
        iterations: rows.length,
        lastError: lastErr,
        status,
        statusType,
        rows,
        points
    };
}

function runFixedPoint(f, g, x0In, iterations, tol, stopEarly) {
    if (!g) {
        return { error: "Please provide a valid g(x) function for Fixed-Point Iteration." };
    }
    if (iterations <= 0) {
        return { error: "Number of iterations must be positive." };
    }
    if (tol < 0) {
        return { error: "Tolerance cannot be negative." };
    }

    const rows = [];
    const points = [x0In];
    let x0 = x0In;
    let x1 = x0In;
    let lastErr = 0;
    let status = "Completed " + iterations + " iterations";
    let statusType = "completed";

    for (let i = 1; i <= iterations; i++) {
        x1 = g(x0);

        if (!Number.isFinite(x1) || Math.abs(x1) > 1e12) {
            status = "Diverged at iter " + i;
            statusType = "failed";
            break;
        }

        const err = Math.abs(x1 - x0);
        const fx1 = f(x1);
        lastErr = err;
        points.push(x1);

        rows.push({ iter: i, x0, x1, err, fx1 });

        if (err === 0 || fx1 === 0) {
            status = "Converged (iter " + i + ")";
            statusType = "converged";
            break;
        }

        if (stopEarly && tol > 0 && err < tol) {
            status = "Converged (iter " + i + ")";
            statusType = "converged";
            break;
        }

        x0 = x1;
    }

    if (rows.length === 0) {
        return { error: "Method diverged immediately on iteration 1. Try a different x0 or g(x)." };
    }

    const finalX = rows[rows.length - 1].x1;
    return {
        root: finalX,
        fRoot: f(finalX),
        iterations: rows.length,
        lastError: lastErr,
        status,
        statusType,
        rows,
        points
    };
}

function runNewton(f, df, x0In, iterations, tol, stopEarly) {
    if (iterations <= 0) {
        return { error: "Number of iterations must be positive." };
    }
    if (tol < 0) {
        return { error: "Tolerance cannot be negative." };
    }

    const rows = [];
    const points = [x0In];
    let x0 = x0In;
    let x1 = x0In;
    let lastErr = 0;
    let status = "Completed " + iterations + " iterations";
    let statusType = "completed";

    for (let i = 1; i <= iterations; i++) {
        const fx = f(x0);
        const dfx = df(x0);

        if (!Number.isFinite(fx) || !Number.isFinite(dfx)) {
            status = "Diverged at iter " + i;
            statusType = "failed";
            break;
        }

        if (Math.abs(dfx) < 1e-12) {
            if (rows.length === 0) {
                return { error: "Division by zero: f'(x0) is too close to 0. Try another initial guess." };
            }
            status = "Stopped: f'(x) ~ 0";
            statusType = "failed";
            break;
        }

        x1 = x0 - fx / dfx;

        if (!Number.isFinite(x1) || Math.abs(x1) > 1e12) {
            status = "Diverged at iter " + i;
            statusType = "failed";
            break;
        }

        const err = Math.abs(x1 - x0);
        lastErr = err;
        points.push(x1);

        rows.push({ iter: i, x0, fx, dfx, x1, err });

        if (f(x1) === 0 || err === 0) {
            status = "Exact Root (iter " + i + ")";
            statusType = "converged";
            break;
        }

        if (stopEarly && tol > 0 && (err < tol || Math.abs(f(x1)) < tol)) {
            status = "Converged (iter " + i + ")";
            statusType = "converged";
            break;
        }

        x0 = x1;
    }

    if (rows.length === 0) {
        return { error: "Newton-Raphson could not complete iteration 1." };
    }

    const finalX = rows[rows.length - 1].x1;
    return {
        root: finalX,
        fRoot: f(finalX),
        iterations: rows.length,
        lastError: lastErr,
        status,
        statusType,
        rows,
        points
    };
}

function runSecant(f, x0In, x1In, iterations, tol, stopEarly) {
    if (iterations <= 0) {
        return { error: "Number of iterations must be positive." };
    }
    if (tol < 0) {
        return { error: "Tolerance cannot be negative." };
    }
    if (x0In === x1In) {
        return { error: "Invalid input: x0 and x1 must be different." };
    }

    const rows = [];
    const points = [x0In, x1In];
    let x0 = x0In;
    let x1 = x1In;
    let fx0 = f(x0);
    let fx1 = f(x1);
    let x2 = x1;
    let lastErr = 0;
    let status = "Completed " + iterations + " iterations";
    let statusType = "completed";

    for (let i = 1; i <= iterations; i++) {
        const denom = fx1 - fx0;

        if (!Number.isFinite(denom) || Math.abs(denom) < 1e-12) {
            if (rows.length === 0) {
                return { error: "Division by zero: f(x1) - f(x0) is too close to 0." };
            }
            status = "Stopped: denominator ~ 0";
            statusType = Math.abs(fx1) < 1e-9 ? "converged" : "failed";
            break;
        }

        x2 = x1 - (fx1 * (x1 - x0)) / denom;

        if (!Number.isFinite(x2) || Math.abs(x2) > 1e12) {
            status = "Diverged at iter " + i;
            statusType = "failed";
            break;
        }

        const err = Math.abs(x2 - x1);
        lastErr = err;
        points.push(x2);

        rows.push({ iter: i, x0, x1, fx0, fx1, x2, err });

        if (f(x2) === 0 || err === 0) {
            status = "Exact Root (iter " + i + ")";
            statusType = "converged";
            break;
        }

        if (stopEarly && tol > 0 && err < tol) {
            status = "Converged (iter " + i + ")";
            statusType = "converged";
            break;
        }

        x0 = x1;
        fx0 = fx1;
        x1 = x2;
        fx1 = f(x2);
    }

    if (rows.length === 0) {
        return { error: "Secant method could not complete iteration 1." };
    }

    const finalX = rows[rows.length - 1].x2;
    return {
        root: finalX,
        fRoot: f(finalX),
        iterations: rows.length,
        lastError: lastErr,
        status,
        statusType,
        rows,
        points
    };
}

// ============================================================
// Formatting & UI Helpers
// ============================================================
function getDecimals() {
    return parseInt(document.getElementById("decimalsSelect").value, 10) || 6;
}

function fmt(val, dec) {
    if (!Number.isFinite(val)) return "NaN";
    if (Math.abs(val) > 0 && Math.abs(val) < Math.pow(10, -dec)) {
        return val.toExponential(3);
    }
    return val.toFixed(dec);
}

function showError(id, msg) {
    const el = document.getElementById(id);
    el.textContent = msg;
    el.classList.remove("hidden");
}

function hideError(id) {
    const el = document.getElementById(id);
    el.textContent = "";
    el.classList.add("hidden");
}

function renderSummary(containerId, res, dec) {
    const el = document.getElementById(containerId);
    const statusClass = res.statusType === "converged" ? "ok" : (res.statusType === "failed" ? "warn" : "");
    el.innerHTML =
        '<div class="summary-item highlight">' +
            '<div class="summary-label">Approximate Root</div>' +
            '<div class="summary-value">' + fmt(res.root, dec) + "</div>" +
        "</div>" +
        '<div class="summary-item">' +
            '<div class="summary-label">f(root)</div>' +
            '<div class="summary-value">' + res.fRoot.toExponential(3) + "</div>" +
        "</div>" +
        '<div class="summary-item">' +
            '<div class="summary-label">Iterations Run</div>' +
            '<div class="summary-value">' + res.iterations + "</div>" +
        "</div>" +
        '<div class="summary-item">' +
            '<div class="summary-label">Final Error</div>' +
            '<div class="summary-value">' + fmt(res.lastError, dec) + "</div>" +
        "</div>" +
        '<div class="summary-item">' +
            '<div class="summary-label">Status</div>' +
            '<div class="summary-value ' + statusClass + '">' + res.status + "</div>" +
        "</div>";
}

// ============================================================
// Canvas Plotting (Zero external libraries)
// ============================================================
function drawFunctionPlot(canvasId, fn, points, root, mode, gFn) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const pad = { top: 20, right: 24, bottom: 34, left: 58 };

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    // Determine sensible x range around root and iteration points
    const validPts = points.filter((p) => Number.isFinite(p) && Math.abs(p - root) < 20);
    let xMin = Number.isFinite(root) ? root - 1.5 : -2;
    let xMax = Number.isFinite(root) ? root + 1.5 : 2;
    if (validPts.length > 0) {
        const minP = Math.min(...validPts, root);
        const maxP = Math.max(...validPts, root);
        const span = Math.max(maxP - minP, 1.2);
        xMin = minP - span * 0.45;
        xMax = maxP + span * 0.45;
    }

    const plotFn = mode === "fixedpoint" ? gFn : fn;
    const samples = 240;
    const xs = [];
    const ys = [];
    for (let i = 0; i <= samples; i++) {
        const x = xMin + (i / samples) * (xMax - xMin);
        const y = plotFn(x);
        xs.push(x);
        ys.push(Number.isFinite(y) && Math.abs(y) < 1e6 ? y : NaN);
    }

    const finiteYs = ys.filter((v) => Number.isFinite(v));
    if (mode === "fixedpoint") {
        finiteYs.push(xMin, xMax);
    } else {
        finiteYs.push(0);
    }

    let yMin = finiteYs.length ? Math.min(...finiteYs) : -5;
    let yMax = finiteYs.length ? Math.max(...finiteYs) : 5;
    if (yMax - yMin < 1e-6) {
        yMin -= 1;
        yMax += 1;
    }
    const yPad = (yMax - yMin) * 0.12;
    yMin -= yPad;
    yMax += yPad;

    const mapX = (x) => pad.left + ((x - xMin) / (xMax - xMin)) * (w - pad.left - pad.right);
    const mapY = (y) => h - pad.bottom - ((y - yMin) / (yMax - yMin)) * (h - pad.top - pad.bottom);

    // Grid
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.font = "11px Consolas, monospace";
    ctx.fillStyle = "#64748b";

    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
        const gx = xMin + (i / ticks) * (xMax - xMin);
        const px = mapX(gx);
        ctx.beginPath();
        ctx.moveTo(px, pad.top);
        ctx.lineTo(px, h - pad.bottom);
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillText(gx.toFixed(2), px, h - 12);

        const gy = yMin + (i / ticks) * (yMax - yMin);
        const py = mapY(gy);
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(w - pad.right, py);
        ctx.stroke();
        ctx.textAlign = "right";
        ctx.fillText(gy.toFixed(2), pad.left - 8, py + 4);
    }

    // X and Y axes
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.4;
    if (yMin <= 0 && yMax >= 0) {
        const y0 = mapY(0);
        ctx.beginPath();
        ctx.moveTo(pad.left, y0);
        ctx.lineTo(w - pad.right, y0);
        ctx.stroke();
    }
    if (xMin <= 0 && xMax >= 0) {
        const x0 = mapX(0);
        ctx.beginPath();
        ctx.moveTo(x0, pad.top);
        ctx.lineTo(x0, h - pad.bottom);
        ctx.stroke();
    }

    // Clip to chart interior
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, w - pad.left - pad.right, h - pad.top - pad.bottom);
    ctx.clip();

    // For Fixed-Point: draw y = x reference line & cobweb path
    if (mode === "fixedpoint") {
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(mapX(xMin), mapY(xMin));
        ctx.lineTo(mapX(xMax), mapY(xMax));
        ctx.stroke();
        ctx.setLineDash([]);

        // Cobweb steps (limit to first 25 for clarity)
        if (validPts.length > 1) {
            ctx.strokeStyle = "#94a3b8";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            const limit = Math.min(validPts.length - 1, 25);
            ctx.moveTo(mapX(validPts[0]), mapY(validPts[0]));
            for (let i = 0; i < limit; i++) {
                const curr = validPts[i];
                const next = validPts[i + 1];
                ctx.lineTo(mapX(curr), mapY(next));
                ctx.lineTo(mapX(next), mapY(next));
            }
            ctx.stroke();
        }
    }

    // Draw curve y = f(x) or y = g(x)
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= samples; i++) {
        if (!Number.isFinite(ys[i])) {
            started = false;
            continue;
        }
        const px = mapX(xs[i]);
        const py = mapY(ys[i]);
        if (!started) {
            ctx.moveTo(px, py);
            started = true;
        } else {
            ctx.lineTo(px, py);
        }
    }
    ctx.stroke();

    // Draw iteration markers (first 25 points)
    ctx.fillStyle = "#64748b";
    const stepPts = validPts.slice(0, 25);
    for (let i = 0; i < stepPts.length; i++) {
        const px = mapX(stepPts[i]);
        const py = mode === "fixedpoint" ? mapY(stepPts[i]) : mapY(fn(stepPts[i]));
        if (Number.isFinite(py)) {
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Highlight root
    if (Number.isFinite(root)) {
        const rx = mapX(root);
        const ry = mode === "fixedpoint" ? mapY(root) : mapY(0);
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#991b1b";
        ctx.font = "bold 12px Consolas, monospace";
        ctx.textAlign = rx > w - 160 ? "right" : "left";
        const labelOffset = rx > w - 160 ? -10 : 10;
        ctx.fillText("x ~ " + root.toFixed(6), rx + labelOffset, Math.max(pad.top + 16, ry - 10));
    }

    ctx.restore();
}

function drawComparisonPlot(canvasId, seriesList) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const pad = { top: 20, right: 24, bottom: 38, left: 66 };

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    let maxIter = 5;
    let minLog = -8;
    let maxLog = 0;

    seriesList.forEach((s) => {
        if (s.errors.length > maxIter) maxIter = s.errors.length;
        s.errors.forEach((e) => {
            if (e > 0 && Number.isFinite(e)) {
                const lv = Math.log10(e);
                if (lv < minLog) minLog = Math.floor(lv);
                if (lv > maxLog) maxLog = Math.ceil(lv);
            }
        });
    });

    minLog = Math.max(minLog, -15);
    maxLog = Math.min(maxLog, 4);
    if (maxLog <= minLog) maxLog = minLog + 4;

    const mapX = (it) => pad.left + ((it - 1) / Math.max(maxIter - 1, 1)) * (w - pad.left - pad.right);
    const mapY = (lv) => h - pad.bottom - ((lv - minLog) / (maxLog - minLog)) * (h - pad.top - pad.bottom);

    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.font = "11px Consolas, monospace";
    ctx.fillStyle = "#64748b";

    // Horizontal grid (powers of 10)
    const yStep = Math.max(1, Math.ceil((maxLog - minLog) / 6));
    for (let lv = minLog; lv <= maxLog; lv += yStep) {
        const py = mapY(lv);
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(w - pad.right, py);
        ctx.stroke();
        ctx.textAlign = "right";
        ctx.fillText("10^" + lv, pad.left - 8, py + 4);
    }

    // Vertical grid
    const xTicks = Math.min(maxIter, 10);
    for (let t = 0; t <= xTicks; t++) {
        const it = Math.round(1 + (t / Math.max(xTicks, 1)) * (maxIter - 1));
        const px = mapX(it);
        ctx.beginPath();
        ctx.moveTo(px, pad.top);
        ctx.lineTo(px, h - pad.bottom);
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillText(String(it), px, h - 16);
    }

    // Axis labels
    ctx.fillStyle = "#334155";
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Iteration", (pad.left + w - pad.right) / 2, h - 2);

    // Draw series
    seriesList.forEach((s) => {
        if (!s.errors.length) return;
        ctx.strokeStyle = s.color;
        ctx.fillStyle = s.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        let started = false;
        s.errors.forEach((e, idx) => {
            if (!(e > 0) || !Number.isFinite(e)) return;
            const lv = Math.max(minLog, Math.min(maxLog, Math.log10(e)));
            const px = mapX(idx + 1);
            const py = mapY(lv);
            if (!started) {
                ctx.moveTo(px, py);
                started = true;
            } else {
                ctx.lineTo(px, py);
            }
        });
        ctx.stroke();

        // Dots if <= 40 points
        if (s.errors.length <= 40) {
            s.errors.forEach((e, idx) => {
                if (!(e > 0) || !Number.isFinite(e)) return;
                const lv = Math.max(minLog, Math.min(maxLog, Math.log10(e)));
                ctx.beginPath();
                ctx.arc(mapX(idx + 1), mapY(lv), 3, 0, Math.PI * 2);
                ctx.fill();
            });
        }
    });
}

// ============================================================
// Form Handlers
// ============================================================
function handleBisection(e) {
    if (e) e.preventDefault();
    hideError("bisectionError");
    const resultsDiv = document.getElementById("bisectionResults");

    try {
        const { f } = getActiveFunctions();
        const a = parseFloat(document.getElementById("bi-a").value);
        const b = parseFloat(document.getElementById("bi-b").value);
        const iterations = parseInt(document.getElementById("bi-iter").value, 10);
        const tol = parseFloat(document.getElementById("bi-tol").value) || 0;
        const stopEarly = document.getElementById("bi-stop").checked;
        const dec = getDecimals();

        const res = runBisection(f, a, b, iterations, tol, stopEarly);
        if (res.error) {
            resultsDiv.classList.add("hidden");
            showError("bisectionError", res.error);
            return;
        }

        resultsDiv.classList.remove("hidden");
        renderSummary("bisectionSummary", res, dec);

        const tbody = document.querySelector("#bisectionTable tbody");
        tbody.innerHTML = res.rows.map((r, idx) => {
            const cls = idx === res.rows.length - 1 ? ' class="final-row"' : "";
            return "<tr" + cls + ">" +
                "<td>" + r.iter + "</td>" +
                "<td>" + fmt(r.a, dec) + "</td>" +
                "<td>" + fmt(r.b, dec) + "</td>" +
                "<td>" + fmt(r.c, dec) + "</td>" +
                "<td>" + fmt(r.fa, dec) + "</td>" +
                "<td>" + fmt(r.fb, dec) + "</td>" +
                "<td>" + fmt(r.fc, dec) + "</td>" +
                "<td>" + fmt(r.err, dec) + "</td>" +
                "<td>" + r.update + "</td>" +
                "</tr>";
        }).join("");

        lastTableData.bisection = {
            headers: ["Iter", "a", "b", "c", "f(a)", "f(b)", "f(c)", "Error", "Update"],
            rows: res.rows.map((r) => [r.iter, r.a, r.b, r.c, r.fa, r.fb, r.fc, r.err, r.update])
        };

        drawFunctionPlot("bisectionChart", f, res.points, res.root, "normal", null);
    } catch (err) {
        resultsDiv.classList.add("hidden");
        showError("bisectionError", "Formula error: " + err.message);
    }
}

function handleFixedPoint(e) {
    if (e) e.preventDefault();
    hideError("fixedpointError");
    const resultsDiv = document.getElementById("fixedpointResults");

    try {
        const { f, g } = getActiveFunctions();
        const x0 = parseFloat(document.getElementById("fp-x0").value);
        const iterations = parseInt(document.getElementById("fp-iter").value, 10);
        const tol = parseFloat(document.getElementById("fp-tol").value) || 0;
        const stopEarly = document.getElementById("fp-stop").checked;
        const dec = getDecimals();

        const res = runFixedPoint(f, g, x0, iterations, tol, stopEarly);
        if (res.error) {
            resultsDiv.classList.add("hidden");
            showError("fixedpointError", res.error);
            return;
        }

        resultsDiv.classList.remove("hidden");
        renderSummary("fixedpointSummary", res, dec);

        const tbody = document.querySelector("#fixedpointTable tbody");
        tbody.innerHTML = res.rows.map((r, idx) => {
            const cls = idx === res.rows.length - 1 ? ' class="final-row"' : "";
            return "<tr" + cls + ">" +
                "<td>" + r.iter + "</td>" +
                "<td>" + fmt(r.x0, dec) + "</td>" +
                "<td>" + fmt(r.x1, dec) + "</td>" +
                "<td>" + fmt(r.err, dec) + "</td>" +
                "<td>" + fmt(r.fx1, dec) + "</td>" +
                "</tr>";
        }).join("");

        lastTableData.fixedpoint = {
            headers: ["Iter", "x_n", "x_(n+1)", "|x_(n+1) - x_n|", "f(x_(n+1))"],
            rows: res.rows.map((r) => [r.iter, r.x0, r.x1, r.err, r.fx1])
        };

        drawFunctionPlot("fixedpointChart", f, res.points, res.root, "fixedpoint", g);
    } catch (err) {
        resultsDiv.classList.add("hidden");
        showError("fixedpointError", "Formula error: " + err.message);
    }
}

function handleNewton(e) {
    if (e) e.preventDefault();
    hideError("newtonError");
    const resultsDiv = document.getElementById("newtonResults");

    try {
        const { f, df } = getActiveFunctions();
        const x0 = parseFloat(document.getElementById("nr-x0").value);
        const iterations = parseInt(document.getElementById("nr-iter").value, 10);
        const tol = parseFloat(document.getElementById("nr-tol").value) || 0;
        const stopEarly = document.getElementById("nr-stop").checked;
        const dec = getDecimals();

        const res = runNewton(f, df, x0, iterations, tol, stopEarly);
        if (res.error) {
            resultsDiv.classList.add("hidden");
            showError("newtonError", res.error);
            return;
        }

        resultsDiv.classList.remove("hidden");
        renderSummary("newtonSummary", res, dec);

        const tbody = document.querySelector("#newtonTable tbody");
        tbody.innerHTML = res.rows.map((r, idx) => {
            const cls = idx === res.rows.length - 1 ? ' class="final-row"' : "";
            return "<tr" + cls + ">" +
                "<td>" + r.iter + "</td>" +
                "<td>" + fmt(r.x0, dec) + "</td>" +
                "<td>" + fmt(r.fx, dec) + "</td>" +
                "<td>" + fmt(r.dfx, dec) + "</td>" +
                "<td>" + fmt(r.x1, dec) + "</td>" +
                "<td>" + fmt(r.err, dec) + "</td>" +
                "</tr>";
        }).join("");

        lastTableData.newton = {
            headers: ["Iter", "x_n", "f(x_n)", "f'(x_n)", "x_(n+1)", "Error"],
            rows: res.rows.map((r) => [r.iter, r.x0, r.fx, r.dfx, r.x1, r.err])
        };

        drawFunctionPlot("newtonChart", f, res.points, res.root, "normal", null);
    } catch (err) {
        resultsDiv.classList.add("hidden");
        showError("newtonError", "Formula error: " + err.message);
    }
}

function handleSecant(e) {
    if (e) e.preventDefault();
    hideError("secantError");
    const resultsDiv = document.getElementById("secantResults");

    try {
        const { f } = getActiveFunctions();
        const x0 = parseFloat(document.getElementById("sec-x0").value);
        const x1 = parseFloat(document.getElementById("sec-x1").value);
        const iterations = parseInt(document.getElementById("sec-iter").value, 10);
        const tol = parseFloat(document.getElementById("sec-tol").value) || 0;
        const stopEarly = document.getElementById("sec-stop").checked;
        const dec = getDecimals();

        const res = runSecant(f, x0, x1, iterations, tol, stopEarly);
        if (res.error) {
            resultsDiv.classList.add("hidden");
            showError("secantError", res.error);
            return;
        }

        resultsDiv.classList.remove("hidden");
        renderSummary("secantSummary", res, dec);

        const tbody = document.querySelector("#secantTable tbody");
        tbody.innerHTML = res.rows.map((r, idx) => {
            const cls = idx === res.rows.length - 1 ? ' class="final-row"' : "";
            return "<tr" + cls + ">" +
                "<td>" + r.iter + "</td>" +
                "<td>" + fmt(r.x0, dec) + "</td>" +
                "<td>" + fmt(r.x1, dec) + "</td>" +
                "<td>" + fmt(r.fx0, dec) + "</td>" +
                "<td>" + fmt(r.fx1, dec) + "</td>" +
                "<td>" + fmt(r.x2, dec) + "</td>" +
                "<td>" + fmt(r.err, dec) + "</td>" +
                "</tr>";
        }).join("");

        lastTableData.secant = {
            headers: ["Iter", "x_(n-1)", "x_n", "f(x_(n-1))", "f(x_n)", "x_(n+1)", "Error"],
            rows: res.rows.map((r) => [r.iter, r.x0, r.x1, r.fx0, r.fx1, r.x2, r.err])
        };

        drawFunctionPlot("secantChart", f, res.points, res.root, "normal", null);
    } catch (err) {
        resultsDiv.classList.add("hidden");
        showError("secantError", "Formula error: " + err.message);
    }
}

function handleCompare(e) {
    if (e) e.preventDefault();
    hideError("compareError");
    const resultsDiv = document.getElementById("compareResults");

    try {
        const { f, df, g } = getActiveFunctions();
        const a = parseFloat(document.getElementById("cmp-a").value);
        const b = parseFloat(document.getElementById("cmp-b").value);
        const x0 = parseFloat(document.getElementById("cmp-x0").value);
        const maxIter = parseInt(document.getElementById("cmp-iter").value, 10);
        const tol = parseFloat(document.getElementById("cmp-tol").value) || 1e-6;
        const dec = getDecimals();

        const runs = [
            { name: "Bisection Method", color: "#2563eb", res: runBisection(f, a, b, maxIter, tol, true) },
            { name: "Fixed-Point Iteration", color: "#16a34a", res: runFixedPoint(f, g, x0, maxIter, tol, true) },
            { name: "Newton-Raphson Method", color: "#dc2626", res: runNewton(f, df, x0, maxIter, tol, true) },
            { name: "Secant Method", color: "#d97706", res: runSecant(f, a, b, maxIter, tol, true) }
        ];

        resultsDiv.classList.remove("hidden");
        const tbody = document.querySelector("#compareTable tbody");
        tbody.innerHTML = runs.map((item) => {
            const r = item.res;
            if (r.error) {
                return "<tr>" +
                    "<td><strong>" + item.name + "</strong></td>" +
                    "<td>-</td><td>-</td><td>-</td><td>-</td>" +
                    '<td><span class="status-badge failed">' + r.error + "</span></td>" +
                    "</tr>";
            }
            return "<tr>" +
                "<td><strong>" + item.name + "</strong></td>" +
                "<td>" + r.iterations + "</td>" +
                "<td>" + fmt(r.root, dec) + "</td>" +
                "<td>" + Math.abs(r.fRoot).toExponential(3) + "</td>" +
                "<td>" + fmt(r.lastError, dec) + "</td>" +
                '<td><span class="status-badge ' + r.statusType + '">' + r.status + "</span></td>" +
                "</tr>";
        }).join("");

        const seriesList = runs.map((item) => ({
            name: item.name,
            color: item.color,
            errors: item.res.rows ? item.res.rows.map((row) => row.err) : []
        }));

        drawComparisonPlot("compareChart", seriesList);
    } catch (err) {
        resultsDiv.classList.add("hidden");
        showError("compareError", "Formula error: " + err.message);
    }
}

// ============================================================
// Preset Switching, CSV Export, Tabs, and C++ Viewer
// ============================================================
function applyPresetDefaults() {
    const key = document.getElementById("presetSelect").value;
    const customBox = document.getElementById("customFuncBox");
    const activeDisplay = document.getElementById("activeFunctionDisplay");
    const fpGDisplay = document.getElementById("fpGDisplay");
    const nrDfDisplay = document.getElementById("nrDfDisplay");

    if (key === "custom") {
        customBox.classList.remove("hidden");
        const fTxt = document.getElementById("customF").value.trim() || "...";
        const gTxt = document.getElementById("customG").value.trim() || "(not set)";
        const dfTxt = document.getElementById("customDf").value.trim() || "auto numerical derivative";
        activeDisplay.textContent = "f(x) = " + fTxt;
        fpGDisplay.textContent = "Using g(x) = " + gTxt;
        nrDfDisplay.textContent = "Derivative: f'(x) = " + dfTxt;
    } else {
        customBox.classList.add("hidden");
        const p = PRESETS[key];
        activeDisplay.innerHTML = p.labelHtml;
        fpGDisplay.innerHTML = p.gHtml;
        nrDfDisplay.innerHTML = p.dfHtml;

        document.getElementById("bi-a").value = p.defaults.a;
        document.getElementById("bi-b").value = p.defaults.b;
        document.getElementById("fp-x0").value = p.defaults.x0;
        document.getElementById("nr-x0").value = p.defaults.x0;
        document.getElementById("sec-x0").value = p.defaults.sec0;
        document.getElementById("sec-x1").value = p.defaults.sec1;
        document.getElementById("cmp-a").value = p.defaults.a;
        document.getElementById("cmp-b").value = p.defaults.b;
        document.getElementById("cmp-x0").value = p.defaults.x0;
    }
}

function exportCsv(methodKey) {
    const data = lastTableData[methodKey];
    if (!data || !data.rows.length) return;

    const lines = [data.headers.join(",")];
    data.rows.forEach((row) => {
        lines.push(row.join(","));
    });

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = methodKey + "_iterations.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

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

double bisection()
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

    if (iterations <= 0)
    {
        cout << "\\nNumber of iterations must be positive." << endl;
        return 0;
    }

    if (tol < 0)
    {
        cout << "\\nTolerance cannot be negative." << endl;
        return 0;
    }

    if (a == b)
    {
        cout << "\\nInvalid input: a and b must be different." << endl;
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

    cout << fixed << setprecision(6);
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

double fixedPoint()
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

    if (iterations <= 0)
    {
        cout << "\\nNumber of iterations must be positive." << endl;
        return 0;
    }

    if (tol < 0)
    {
        cout << "\\nTolerance cannot be negative." << endl;
        return 0;
    }

    double x1 = x0;

    cout << fixed << setprecision(6);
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

double newtonRaphson()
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

    if (iterations <= 0)
    {
        cout << "\\nNumber of iterations must be positive." << endl;
        return 0;
    }

    if (tol < 0)
    {
        cout << "\\nTolerance cannot be negative." << endl;
        return 0;
    }

    double x1 = x0;

    cout << fixed << setprecision(6);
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

double secant()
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

    if (iterations <= 0)
    {
        cout << "\\nNumber of iterations must be positive." << endl;
        return 0;
    }

    if (tol < 0)
    {
        cout << "\\nTolerance cannot be negative." << endl;
        return 0;
    }

    if (x0 == x1)
    {
        cout << "\\nInvalid input: x0 and x1 must be different." << endl;
        return 0;
    }

    double x2 = x1;
    double fx0 = f(x0);
    double fx1 = f(x1);

    cout << fixed << setprecision(6);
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

    cout << "Numerical Analysis - Root Finding Methods\\n";
    cout << "Function: f(x) = e^(-x) * cos(x) - x^3 + 2\\n\\n";

    while (true)
    {
        cout << "Enter the method you want to use:" << endl;
        cout << "1. Bisection Method" << endl;
        cout << "2. Fixed-Point Iteration" << endl;
        cout << "3. Newton-Raphson Method" << endl;
        cout << "4. Secant Method" << endl;
        cout << "Choice: ";
        cin >> x;

        if (x == 1)
        {
            bisection();
        }
        else if (x == 2)
        {
            fixedPoint();
        }
        else if (x == 3)
        {
            newtonRaphson();
        }
        else if (x == 4)
        {
            secant();
        }
        else
        {
            cout << "Invalid choice. Please choose 1, 2, 3, or 4." << endl;
        }

        cout << "\\nDo you want to use another method? (1 for yes, any other number to exit): ";
        cin >> x;

        if (x == 1)
        {
            cout << endl;
            continue;
        }
        else
        {
            break;
        }
    }

    return 0;
}`;

// ============================================================
// Initialization
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
    // Render C++ code viewer
    document.getElementById("cppCodeView").textContent = CPP_SOURCE;

    // Copy C++ code button
    document.getElementById("copyCppBtn").addEventListener("click", () => {
        const btn = document.getElementById("copyCppBtn");
        navigator.clipboard.writeText(CPP_SOURCE).then(() => {
            btn.textContent = "Copied!";
            setTimeout(() => { btn.textContent = "Copy C++ Code"; }, 1500);
        });
    });

    // Tab switching
    const tabBtns = document.querySelectorAll(".tab-btn");
    const tabPanels = document.querySelectorAll(".tab-panel");

    tabBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const target = btn.dataset.tab;
            tabBtns.forEach((b) => b.classList.toggle("active", b === btn));
            tabPanels.forEach((p) => p.classList.toggle("active", p.id === "tab-" + target));

            // Auto-run active method if it hasn't rendered results yet
            if (target === "fixedpoint" && document.getElementById("fixedpointResults").classList.contains("hidden")) {
                handleFixedPoint();
            } else if (target === "newton" && document.getElementById("newtonResults").classList.contains("hidden")) {
                handleNewton();
            } else if (target === "secant" && document.getElementById("secantResults").classList.contains("hidden")) {
                handleSecant();
            } else if (target === "compare" && document.getElementById("compareResults").classList.contains("hidden")) {
                handleCompare();
            }
        });
    });

    // Preset & custom function changes
    document.getElementById("presetSelect").addEventListener("change", () => {
        applyPresetDefaults();
        recalcActiveTab();
    });

    ["customF", "customDf", "customG"].forEach((id) => {
        document.getElementById(id).addEventListener("input", () => {
            if (document.getElementById("presetSelect").value === "custom") {
                applyPresetDefaults();
            }
        });
    });

    document.getElementById("decimalsSelect").addEventListener("change", recalcActiveTab);

    // Forms
    document.getElementById("bisectionForm").addEventListener("submit", handleBisection);
    document.getElementById("fixedpointForm").addEventListener("submit", handleFixedPoint);
    document.getElementById("newtonForm").addEventListener("submit", handleNewton);
    document.getElementById("secantForm").addEventListener("submit", handleSecant);
    document.getElementById("compareForm").addEventListener("submit", handleCompare);

    // Reset buttons
    document.querySelectorAll("[data-reset]").forEach((btn) => {
        btn.addEventListener("click", () => {
            applyPresetDefaults();
            const m = btn.dataset.reset;
            if (m === "bisection") {
                document.getElementById("bi-iter").value = 30;
                document.getElementById("bi-tol").value = "0.000001";
                document.getElementById("bi-stop").checked = true;
                handleBisection();
            } else if (m === "fixedpoint") {
                document.getElementById("fp-iter").value = 30;
                document.getElementById("fp-tol").value = "0.000001";
                document.getElementById("fp-stop").checked = true;
                handleFixedPoint();
            } else if (m === "newton") {
                document.getElementById("nr-iter").value = 30;
                document.getElementById("nr-tol").value = "0.000001";
                document.getElementById("nr-stop").checked = true;
                handleNewton();
            } else if (m === "secant") {
                document.getElementById("sec-iter").value = 30;
                document.getElementById("sec-tol").value = "0.000001";
                document.getElementById("sec-stop").checked = true;
                handleSecant();
            }
        });
    });

    // CSV export buttons
    document.querySelectorAll("[data-export]").forEach((btn) => {
        btn.addEventListener("click", () => exportCsv(btn.dataset.export));
    });

    // Initial render
    applyPresetDefaults();
    handleBisection();
});

function recalcActiveTab() {
    const activeBtn = document.querySelector(".tab-btn.active");
    if (!activeBtn) return;
    const t = activeBtn.dataset.tab;
    if (t === "bisection") handleBisection();
    else if (t === "fixedpoint") handleFixedPoint();
    else if (t === "newton") handleNewton();
    else if (t === "secant") handleSecant();
    else if (t === "compare") handleCompare();
}
