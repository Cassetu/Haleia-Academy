const MATH = /\\\$|\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;

function addText(el, str) {
    if (str) el.appendChild(document.createTextNode(str));
}

export function renderRich(el, text) {
    const str = text == null ? "" : String(text);
    el.textContent = "";
    let last = 0;
    for (const m of str.matchAll(MATH)) {
        addText(el, str.slice(last, m.index));
        last = m.index + m[0].length;
        if (m[0] === "\\$") { addText(el, "$"); continue; }
        const box = document.createElement("span");
        if (window.katex) window.katex.render(m[1] ?? m[2], box, { displayMode: m[1] !== undefined, throwOnError:false });
        else box.textContent = m[0];
        el.appendChild(box);
    }
    addText(el, str.slice(last));
}