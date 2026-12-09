import { isQ } from "./expr.js"

const PREC = { "+": 1, "-": 1, "*": 2, "^": 4 };

function prec(node) {
    if (node.t === "neg") return 3;
    if (node.t === "bin" && node.op !== "/") return PREC[node.op] ?? 0;
    return 5;
}

function wrap(node, min) {
    const tex = astToTex(node);
    return prec(node) < min ? "\\left(" + tex + "\\right)" : tex;
}

function numTex(v) {
    if (!isQ(v)) {
        if (v === Math.PI) return "\\pi";
        return String(v);
    }
    if (v.d === 1) return String(v.n);
    const x = v.n / v.d;
    if (Math.abs(x * 1e6 - Math.round(x * 1e6)) < 1e-9) return String(x);
    return "\\frac{" + v.n + "}{" + v.d + "}";
}

export function astToTex(node) {
    if (node.t === "num") return numTex(node.v);
    if (node.t === "var") return node.name;
    if (node.t === "neg") return "-" + wrap(node.a, 3);
    if (node.t === "call") {
        const args = node.args.map(astToTex);
        if (node.name === "sqrt") return "\\sqrt{" + args[0] + "}";
        if (node.name === "abs") return "\\left|" + args[0] + "\\right|";
        return "\\operatorname{" + node.name + "}\\left(" + args.join(", ") + "\\right)";
    }
    const { op, a, b } = node;
    if (op === "/") return "\\frac{" + astToTex(a) + "}{" + astToTex(b) + "}";
    if (op === "^") {
        const base = a.t === "bin" && a.op === "/" ? "\\left(" + astToTex(a) + "\\right)" : wrap(a, 5);
        return base + "^{" + astToTex(b) + "}";
    }
    if (op === "+") return b.t === "neg" ? wrap(a, 1) + "-" + wrap(b.a, 2) : wrap(a, 1) + "+" + wrap(b, 1);
    if (op === "-") return b.t === "neg" ? wrap(a, 1) + "+" + wrap(b.a, 2) : wrap(a, 1) + "-" + wrap(b, 2);
    if (op === "*") {
        const left = wrap(a, 2), right = wrap(b, 4);
        const glue = (a.t === "num" || a.t === "var") && (b.t === "var" || b.t === "call");
        return left + (glue ? "" : "\\cdot ") + right;
    }
    return astToTex(a) + op + astToTex(b);
}