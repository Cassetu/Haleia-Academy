import fs from "fs";
import { categoryName, courseIcon } from "../js/icons.js";

const catalogData = JSON.parse(fs.readFileSync("data/catalog.json", "utf-8"));
const SITE = "https://novaraedu.org";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

if (!fs.existsSync("course")) {
    fs.mkdirSync("course");
}

function esc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function niceDate(s) {
    const p = String(s || "").split("-").map(Number);
    if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return "Unknown";
    return `${MONTHS[p[0] - 1]} ${p[1]}, ${p[2]}`;
}

function plural(n, word) {
    return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function linkify(text) {
    return esc(text).replace(/https?:\/\/[^\s<]+/g, raw => {
        const url = raw.replace(/[.,;:)]+$/,"");
        const tail = raw.slice(url.length);
        return `<a href="${url}" rel="noopener">${url}</a>${tail}`;
    }).trim();
}

function lessonsOf(sub) {
    return (sub.lessons || []).filter(l => l.type !== "project");
}

function sectionHtml(sec, i, open) {
    const subs = sec.subsections || [];
    const items = subs.map(sub => `
        <div class="cp-sub">
            <b>${esc(sub.title)}</b>
            <ul>${lessonsOf(sub).map(l => `<li>${esc(l.title)}</li>`).join("")}</ul>
        </div>`).join("");
    return `
        <details class="cp-sec"${open ? " open" : ""}>
            <summary><b>${i + 1}. ${esc(sec.title)}</b><span>${plural(subs.length, "subsection")}</span></summary>
            <div class="cp-subs">${items}
            </div>
        </details>`;
}

function glanceRow(label, value) {
    return `
            <div class="cp-row"><span>${label}</span><b>${esc(value)}</b></div>`;
}

function pageFor(entry, data) {
    const sections = data ? data.sections : [];
    let subCount = 0;
    let lessonCount = 0;
    sections.forEach(sec => (sec.subsections || []).forEach(sub => {
        subCount++;
        lessonCount += lessonsOf(sub).length;
    }));
    const authors = Array.isArray(entry.author) ? entry.author.join(", ") : entry.author || "Unknown";
    const level = entry.difficulty ? entry.difficulty[0].toUpperCase() + entry.difficulty.slice(1) : "Unknown";
    const sources = (entry.sources || []).filter(s => s && s.trim());
    const appUrl = `/index.html?view=course-home&id=${encodeURIComponent(entry.id)}`;
    const desc = esc(entry.description || "");

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(entry.title)} - Haleia Academy</title>
    <meta name="description" content="${desc}">
    <meta property="og:title" content="${esc(entry.title)}">
    <meta property="og:description" content="${desc}">
    <meta property="og:url" content="${SITE}/course/${entry.id}/">
    <link rel="canonical" href="${SITE}/course/${entry.id}/">
    <link rel="stylesheet" href="/css/style.css">
    <link rel="stylesheet" href="/css/landing.css">
    <link rel="stylesheet" href="/css/course-page.css">
    <link rel="icon" type="image/png" href="/assets/img/brand/favicon.png">
</head>
<body class="no-margin">

<header class="landing-header">
    <a href="/index.html" class="landing-brand">
        <img src="/assets/img/brand/favicon.png" alt="Haleia Academy" class="landing-logo">
        <span class="landing-wordmark">Haleia Academy</span>
    </a>
    <nav class="landing-nav">
        <a href="/index.html?view=courses">Explore</a>
        <a href="/html/about.html">About</a>
        <a href="/html/donate.html">Donate</a>
        <a href="/index.html?view=signin" class="landing-nav-signin">Sign in</a>
    </nav>
</header>

<main class="cp-main">
    <article class="cp-col">
        <a href="/index.html?view=courses" class="cp-back">&larr; All courses</a>
        <div class="cp-top">
            ${courseIcon(entry, 64)}
            <div>
                <div class="cp-tags"><span>${esc(categoryName(entry.category || "other"))}</span><span>${esc(level)}</span><span>${plural(sections.length, "section")}</span></div>
                <h1>${esc(entry.title)}</h1>
            </div>
        </div>
        <p class="cp-desc">${desc}</p>
        <div class="cp-actions">
            <a href="${appUrl}" class="cp-start">Start this course</a>
            <a href="/index.html?view=signin" class="cp-enroll">Sign in to enroll</a>
        </div>

        <section>
            <h2>What is in it</h2>
            <div class="cp-list">${sections.map((sec, i) => sectionHtml(sec, i, i === 0)).join("")}
            </div>
        </section>
${sources.length ? `
        <section>
            <h2>Sources</h2>
            <ul class="cp-sources">${sources.map(s => `
                <li>${linkify(s)}</li>`).join("")}
            </ul>
        </section>
` : ""}    </article>

    <aside class="cp-side">
        <div class="cp-glance">
            <h2>At a glance</h2>${glanceRow("Level", level)}${glanceRow("Sections", sections.length)}${glanceRow("Subsections", subCount)}${glanceRow("Lessons", lessonCount)}${glanceRow("Author", authors)}${glanceRow("Published", niceDate(entry.published))}${glanceRow("Updated", niceDate(entry.updated))}
        </div>
    </aside>
</main>

<footer class="cp-foot">
    <a href="/html/about.html">About</a>
    <a href="/html/donate.html">Donate</a>
    <a href="/html/privacy.html">Privacy</a>
</footer>

</body>
</html>
`;
}

catalogData.forEach(entry => {
    const folderPath = `course/${entry.id}`;
    if (!fs.existsSync(folderPath)) {
        fs.mkdirSync(folderPath, { recursive: true });
    }
    let data = null;
    try {
        data = JSON.parse(fs.readFileSync(entry.indexFile, "utf-8"));
    } catch (err) {
        console.log(`no index for ${entry.id}`, err.message);
    }
    fs.writeFileSync(`${folderPath}/index.html`, pageFor(entry, data));
});

const staticUrls = [
    `${SITE}/`,
    `${SITE}/html/about.html`,
    `${SITE}/html/privacy.html`
];

const courseUrls = catalogData.map(entry =>
    `${SITE}/course/${entry.id}/`
);

const allUrls = [...staticUrls, ...courseUrls];
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls.map(url => `  <url>\n    <loc>${url}</loc>\n  </url>`).join("\n")}
</urlset>`;

fs.writeFileSync("sitemap.xml", sitemapXml);