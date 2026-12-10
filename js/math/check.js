import { fmt, fillTemplate } from "./generate.js"
import { isQ, toNumber,parse, evaluate, MathError, calc } from "./expr.js"
import { makeRng } from "./rng.js"

const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const HINTS = {
    number: "Type a number like 12 or -2.5",
    fraction: "Type a fraction like 3/4",
    expression: "Write it with x, like x^2 + 3x",
    set: "List numbers with commas, like 2, -5"
};

function sameValue(a, b) {
    if (isQ(a) && isQ(b)) { return a.n === b.n && a.d === b.d;}
    a = toNumber(a);
    b = toNumber(b);
    const dif = Math.abs(a - b);
    return dif < 1e-9 * Math.max(1, Math.abs(b));
}

function roundTo(value, places) {
    value = Math.round(toNumber(value)*(10 ** places));
    value = value/(10 ** places);
    return value;
}

function clean(text) {
    return text.trim().replaceAll("−", "-").replaceAll("×", "*").replaceAll("÷", "/").replaceAll("√", "sqrt").replaceAll("π", "pi");
}

export function readTree(text, kind = "number") {
    const txt = clean(text);
    if (txt === "") return { error: "Please type an answer."};
    try {
        return { ast: parse(txt, {implicit: true}) };
    } catch (err) {
        return { error: HINTS[kind] };
    }
}

function readInput(text, vars, kind = "number") {
    const tree = readTree(text, kind);
    if (tree.error) return tree;
    try {
        return { ast: tree.ast, value: evaluate(tree.ast, vars) };
    } catch (err) {
        if (err instanceof MathError) return { error: "That math isn't possible, check for dividing by zero." };
        return { error: HINTS[kind] };
    }
}

function isSimplified(ast) {
    let node = ast;
    while (node.t === "neg") node = node.a;
    if (node.t === "num") return node.v.d === 1;
    if (node.t !== "bin" || node.op !== "/") return false;
    let top = node.a, bottom = node.b;
    while (top.t === "neg") top = top.a;
    while (bottom.t === "neg") bottom = bottom.a;
    if (top.t !== "num" || bottom.t !== "num") return false;
    if (top.v.d !== 1 || bottom.v.d !== 1) return false;
    return gcd(top.v.n, bottom.v.n) === 1;
}

function collectVars(node, found = new Set()) {
    if (node.t === "var") found.add(node.name);
    else if (node.t === "neg") collectVars(node.a, found);
    else if (node.t === "bin") {
        collectVars(node.a, found);
        collectVars(node.b, found);
    }
    else if (node.t === "call") {
        for (const arg of node.args) collectVars(arg, found);
    }
    return found;
}

function hasVar(node) {
    return collectVars(node).size > 0;
}

function isExpanded(node) {
    const plain = n => { while (n.t === "neg") n = n.a; return n; };
    if (node.t === "neg") return isExpanded(node.a);
    if (node.t === "call") return node.args.every(isExpanded);
    if (node.t !== "bin") return true;
    const a = plain(node.a), b = plain(node.b);
    const sum = n => n.t === "bin" && (n.op === "+" || n.op === "-");
    if (node.op === "*") {
        if (hasVar(a) && hasVar(b)) return false;
        if (sum(a) || sum(b)) return false;
    }
    if (node.op === "^" && a.t !== "var" && a.t !== "num") return false;
    if (node.op === "/" && hasVar(b)) return false;
    return isExpanded(node.a) && isExpanded(node.b);
}

function checkNumber(block, instance, input) {
    let expected = calc(block.answer, instance.values);
    if (block.places !== undefined) expected = roundTo(expected, block.places);
    const got = readInput(input);
    if (got.error) return got;
    return { correct: sameValue(got.value, expected), expected: fmt(expected) };
}

function checkFraction(block, instance, input) {
    const expected = calc(block.answer, instance.values);
    const got = readInput(input, undefined, "fraction");
    if(got.error) return got;
    let correct = sameValue(got.value, expected);
    if (correct && block.simplified && !isSimplified(got.ast)) correct = false;
    return { correct, expected: fmt(expected) };
}

function checkExpression(block, instance, input) {
    const mine = readTree(input, "expression");
    if (mine.error) return mine;
    const target = parse(block.answer, {implicit: true});
    const shown = block.answerDisplay ? fillTemplate(block.answerDisplay, instance.values) : block.answer;
    const free = [...collectVars(target)].filter(name => !(name in instance.values));
    for (const name of collectVars(mine.ast)) {
        if (free.includes(name) || name in instance.values) continue;
        return { error: free.length ? "Use only " + free.join(", ") : "Only numbers, no letters." };
    }
    const rng = makeRng(instance.seed);
    const picks = [-7, -3, -1, 2, 5, 9];
    let used = 0;
    for (let i = 0; i < 12; i++) {
        const point = { ...instance.values };
        for (const name of free) point[name] = picks[Math.floor(rng() * picks.length)];
        let want, got;
        try {
            want = evaluate(target, point);
        } catch (err) {
            if (!(err instanceof MathError)) throw err;
            continue;
        }
        try {
            got = evaluate(mine.ast, point);
        } catch (err) {
            return { correct: false, expected: shown };
        }
        if(!sameValue(got, want)) return { correct: false, expected: shown };
        used++;
    }
    const correct = used >= (free.length ? 5 : 1);
    if (correct && block.form === "expanded" && !isExpanded(mine.ast)) {
        return { error: "Expand it fully." };
    }
    return { correct, expected: shown };
}

function checkSet(block, instance, input) {
    const want = block.answer.map(a => calc(a, instance.values));
    const got = [];
    for (const piece of clean(input).split(",")) {
        const one = readInput(piece, undefined, "set");
        if (one.error) return one;
        got.push(one.value);
    }
    const byNum = (a, b) => toNumber(a) - toNumber(b);
    want.sort(byNum);
    got.sort(byNum);
    const correct = got.length === want.length && got.every((v, i) => sameValue(v, want[i]));
    return { correct, expected: want.map(fmt).join(", ") };
}

export function checkAnswer(block, instance, input) {
    const kind = block.answerType || "number";
    if (kind === "number") return checkNumber(block, instance, input);
    if (kind === "fraction") return checkFraction(block, instance, input);
    if (kind === "expression") return checkExpression(block, instance, input);
    if (kind === "set") return checkSet(block, instance, input);
    throw new Error(`Unknown answerType "${kind}" in block "${block.id}"`);
}