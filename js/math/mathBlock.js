import { state } from "../state.js";
import { generateInstance, fillTemplate } from "./generate.js";
import { newSeed } from "./rng.js";
import { readTree } from "./check.js";
import { parse } from "./expr.js";
import { astToTex } from "./tex.js";
import { renderRich } from "./rich.js";

const KEYS = {
    number: ["/", "√"],
    fraction: ["/"],
    expression: ["^", "/", "(", ")", "√", "π"],
    set: [",", "-"]
};
const INSERT = { "√": "√(" };
const LABELS = {
    "/": "Insert fraction bar",
    "√": "Insert square root",
    "^": "Insert power",
    "(": "Insert open bracket",
    ")": "Insert close bracket",
    "π": "Insert pi",
    ",": "Insert comma",
    "-": "Insert minus"
};

function drawPreview(box, text, isSet) {
    box.textContent = "";
    if (!window.katex || !text.trim()) return;
    const pieces = isSet ? text.split(",") : [text];
    const tex = [];
    for (const piece of pieces) {
        const tree = readTree(piece);
        if (tree.error) return;
        tex.push(astToTex(tree.ast));
    }
    window.katex.render(tex.join(",\\ "), box, { throwOnError: false });
}

function fillVars(node, values) {
    if (node.t === "var" && node.name in values) {
        const v = values[node.name];
        return v.n < 0 ? { t: "neg", a: { t: "num", v: { n: -v.n, d: v.d } } } : { t: "num", v };
    }
    if (node.t === "neg") return { t: "neg", a: fillVars(node.a, values) };
    if (node.t === "bin") return { ...node, a: fillVars(node.a, values), b: fillVars(node.b, values) };
    if (node.t === "call") return { ...node, args: node.args.map(x => fillVars(x, values)) };
    return node;
}

function answerTex(block, expected, values) {
    if (expected.includes("$")) return expected;
    if (block.answerType === "expression" && !block.answerDisplay) {
        return "$" + astToTex(fillVars(parse(block.answer, { implicit: true }), values)) + "$";
    }
    return "$" + expected + "$";
}

export function renderMathProblemBlock(block) {
    const wrap = document.createElement("div");
    wrap.className = "math-problem";
    let instance;
    try {
        instance = generateInstance(block, newSeed());
    } catch (err) {
        console.error(err);
        wrap.textContent = "This question couldn't be built.";
        state.lessonScrollArea.appendChild(wrap);
        return;
    }
    const kind = block.answerType || "number";
    const prompt = document.createElement("p");
    renderRich(prompt, fillTemplate(block.prompt, instance.values));
    const input = document.createElement("input");
    input.type = "text";
    input.className = "math-input";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.placeholder = "Type your answer";
    input.setAttribute("aria-label", "Your answer");
    const preview = document.createElement("div");
    preview.className = "math-preview";
    const errBox = document.createElement("p");
    errBox.className = "math-error";
    errBox.setAttribute("role", "status");
    const keys = document.createElement("div");
    keys.className = "math-keys";
    (block.keys || KEYS[kind] || []).forEach(k => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = k;
        btn.setAttribute("aria-label", LABELS[k] ?? "Insert " + k);
        btn.onclick = () => {
            input.focus();
            input.setRangeText(INSERT[k] ?? k, input.selectionStart, input.selectionEnd, "end");
            input.dispatchEvent(new Event("input"));
        };
        keys.appendChild(btn);
    });
    input.oninput = () => {
        state.activeBlockAnswers[block.id] = input.value;
        errBox.textContent = "";
        drawPreview(preview, input.value, kind === "set");
    };
    input.onkeydown = e => {
        if (e.key === "Enter") state.lessonBar.querySelector(".lesson-bar-action-btn")?.click();
    };
    wrap.append(prompt, input, preview, keys, errBox);
    state.lessonScrollArea.appendChild(wrap);
    state.activeMath[block.id] = { instance, input, keys, errBox, wrap };
}

export function showMathError(id, msg) {
    state.activeMath[id].errBox.textContent = msg;
}

export function revealMath(block, expected) {
    const m = state.activeMath[block.id];
    m.input.disabled = true;
    m.keys.querySelectorAll("button").forEach(b => b.disabled = true);
    const box = document.createElement("div");
    box.className = "math-solution";
    const ans = document.createElement("p");
    renderRich(ans, "Answer: " + answerTex(block, expected, m.instance.values));
    box.appendChild(ans);
    if (block.solution) {
        for (const line of [].concat(block.solution)) {
            const p = document.createElement("p");
            renderRich(p, fillTemplate(line, m.instance.values));
            box.appendChild(p);
        }
    }
    m.wrap.appendChild(box);
}