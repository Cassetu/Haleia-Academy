import {viewExplorer} from "./dom.js";
import { state} from "./state.js";
import { showError, showConfirmDialog} from "./ui.js";
import { saveField} from "./userData.js";
import {isBinaryLesson} from "./constants.js";
import {openCourseHome} from "./syllabus.js";
import { updateActiveCountBadge } from "./nav.js";
import {switchView} from "./router.js";
import {CATEGORIES, categoryName, courseIcon, subjectIcon} from "./icons.js";

export async function loadCatalog() {
    if (state.catalogData.length) return;
    const res = await fetch("data/catalog.json");
    state.catalogData = await res.json();
}

export async function loadIndex(meta) {
    try {
        const res = await fetch(meta.indexFile);
        if (!res.ok) throw new Error();
        return await res.json();
    } catch {
        show404();
        return;
    }
}

export function show404() {
    switchView("view-explorer");
    viewExplorer.innerHTML = `
        <div class="not-found-container">
            <img src="assets/abstract/abstract2.svg" class="not-found-image" alt="">
            <p class="not-found-code">404</p>
            <p class="not-found-text">Page Not Found.</p>
            <button onclick="navExplorer.click()" class="not-found-btn">Return Home</button>
        </div>
    `;
}

export async function getCourseProgress(entryId) {
    const entry = state.catalogData.find(c => c.id === entryId);
    if (!entry) return 0;
    let earned = 0, total = 0;

    const collect = (data) => {
        if (!data || !data.sections) return;

        data.sections.forEach(section => {
            section.subsections.forEach(sec => sec.lessons.forEach(l => {
                if (l.type === "project") return;
                const id = l.id || (l.title || "").replace(/\s+/g, "-").toLowerCase();
                const max = isBinaryLesson(l) ? 1 : 4;
                total += max;
                if (state.ud.mastery[id]) {
                    earned += max;
                } else {
                    earned += Math.min(state.ud.scores[id] || 0, max);
                }
            }));
        });
    };

    const data = await loadIndex(entry);
    collect(data);
    return total === 0 ? 0 : Math.round((earned / total) * 100);
}

export function showSectionDescription(sectionRef) {
    const old = document.getElementById("descOverlay");
    if (old) old.remove();
    const overlay = document.createElement("div");
    overlay.id = "descOverlay";
    overlay.className = "details-backdrop";

    overlay.innerHTML = `
        <div class="details-modal">
            <h2 class="details-title">${sectionRef.title || sectionRef.name} Description</h2>
            <div class="details-desc-box">
                <span class="details-desc-text">${sectionRef.description || "No description provided."}</span>
            </div>
            <button id="closeDescBtn" class="details-close-btn">Close</button>
        </div>
    `;
    document.body.appendChild(overlay);
    document.getElementById("closeDescBtn").onclick = () => overlay.remove();
    overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
}

function showCourseDetails(entry) {
    const old = document.getElementById("detailsOverlay");
    if (old) old.remove();

    let sources = "None";
    if (entry.sources) {
        if (Array.isArray(entry.sources)) {
            sources = "<ul class='details-meta-list'>";
            entry.sources.forEach(source => {
                sources += `<li>${source}</li>`;
            });
            sources += "</ul>";
        } else {
            sources = `<div class="details-sources-text">${entry.sources}</div>`;
        }
    }

    const overlay = document.createElement("div");
    overlay.id = "detailsOverlay";
    overlay.className = "details-backdrop";

    overlay.innerHTML = `
        <div class="details-modal">
            <h2 class="details-title">${entry.title} Details</h2>
            <p class="details-meta-text"><b>Author:</b> ${Array.isArray(entry.author) ? entry.author.join(", ") : entry.author || "Unknown"}</p>
            <p class="details-meta-text"><b>Published:</b> ${entry.published || "Unknown"}</p>
            <p class="details-meta-text"><b>Last Updated:</b> ${entry.updated || "Unknown"}</p>

            <div class="details-desc-box">
                <b class="details-desc-label">Description</b>
                <span class="details-desc-text">${entry.description || "No description provided."}</span>
            </div>

            <div>
                <b>Sources:</b>
                ${sources}
            </div>
            <button id="closeDetailsBtn" class="details-close-btn">Close</button>
        </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById("closeDetailsBtn").onclick = () => {
        overlay.remove();
    };

    overlay.onclick = e => {
        if (e.target === overlay) {
            overlay.remove();
        }
    };
}

let renderToken = 0;
let lastInfos = {};

function dateNum(s) {
    const p = (s || "0-0-0").split("-").map(Number);
    return p[2] * 10000 + p[0] * 100 + p[1];
}

function countLessons(data) {
    let n = 0;
    data.sections.forEach(sec => sec.subsections.forEach(sub => sub.lessons.forEach(l => {
        if (l.type !== "project") n++;
    })));
    return n;
}

function plural(n, word) {
    return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function courseRow(entry, info) {
    const enrolled = state.ud.enrolled.includes(entry.id);
    const authors = Array.isArray(entry.author) ? entry.author.join(", ") : entry.author || "Unknown";
    const level = entry.difficulty ? `<span class="diff-badge ${entry.difficulty}">${entry.difficulty}</span>` : "";
    const bundle = info.sections > 1 ? `<span class="row-tag">Bundle: ${info.sections} sections</span>` : "";
    const bar = enrolled ? `
        <div class="row-prog">
            <div class="course-progress-wrapper">
                <div class="course-progress-fill progress-animator" data-target="${info.pct}%" style="width:0%;background:var(--accent);"></div>
            </div>
            <span class="row-pct">${info.pct}% complete</span>
        </div>` : "";
    const mainBtn = enrolled
        ? `<button class="card-btn-cont" data-act="open" data-id="${entry.id}">Continue</button>`
        : `<button class="b-enroll-btn" data-act="enroll" data-id="${entry.id}">Enroll</button>`;
    const dropBtn = enrolled ? `<button class="card-details-btn" data-act="drop" data-id="${entry.id}">Drop</button>` : "";

    return `
        <div class="course-row">
            <div class="row-icon">${courseIcon(entry, 56)}</div>
            <div class="row-main">
                <div class="row-title"><h3>${entry.title}</h3>${level}${bundle}</div>
                <p class="row-desc">${entry.description || ""}</p>
                <p class="row-meta">${plural(info.lessons, "lesson")} &middot; ${authors} &middot; Updated ${entry.updated || "Unknown"}</p>
                ${bar}
            </div>
            <div class="row-actions">
                ${mainBtn}
                <div class="row-links">
                    <button class="card-details-btn" data-act="details" data-id="${entry.id}">Details</button>
                    ${dropBtn}
                </div>
            </div>
        </div>`;
}

const PAGE = 7;
const LEVELS = ["beginner", "intermediate", "advanced"];
const STATUSES = [["notstarted", "Not started"], ["enrolled", "Enrolled"], ["bundles", "Bundles only"]];

function statusOk(s, entry, info) {
    const enrolled = state.ud.enrolled.includes(entry.id);
    if (s === "notstarted") return !enrolled;
    if (s === "enrolled") return enrolled;
    return info.sections > 1;
}

function resetPaging() {
    state.exploreShown = PAGE;
}

function filterList(all, infos) {
    const q = (state.exploreQuery || "").trim().toLowerCase();
    const cat = state.exploreCat;
    let list = all;
    if (cat && cat !== "all") list = list.filter(c => (c.category || "other") === cat);
    if (q) list = list.filter(c => `${c.title} ${c.description || ""}`.toLowerCase().includes(q));
    if (state.exploreLevels.length) list = list.filter(c => state.exploreLevels.includes(c.difficulty));
    if (state.exploreStatus.length) list = list.filter(c => state.exploreStatus.some(s => statusOk(s, c, infos[c.id])));
    return list;
}

function sideHtml(all) {
    const cat = state.exploreCat || "all";
    const wide = window.matchMedia("(min-width: 801px)").matches;
    const open = state.exploreSideOpen ?? wide;
    let html = `<details class="side" id="explore-side" ${open ? "open" : ""}><summary>Categories and filters</summary>`;
    html += `<p class="side-label">Categories</p>`;
    html += `<button class="side-cat ${cat === "all" ? "on" : ""}" data-act="cat" data-cat="all"><span class="side-name">All courses</span><i>${all.length}</i></button>`;
    CATEGORIES.forEach(c => {
        const n = all.filter(x => (x.category || "other") === c.id).length;
        html += `<button class="side-cat ${cat === c.id ? "on" : ""}" data-act="cat" data-cat="${c.id}">${subjectIcon(c.id, 26)}<span class="side-name">${c.name}</span><i>${n}</i></button>`;
    });
    html += `<p class="side-label">Level</p>`;
    LEVELS.forEach(l => {
        html += `<label class="side-check"><input type="checkbox" data-lvl="${l}" ${state.exploreLevels.includes(l) ? "checked" : ""}>${l[0].toUpperCase() + l.slice(1)}</label>`;
    });
    html += `<p class="side-label">Status</p>`;
    STATUSES.forEach(([id, name]) => {
        html += `<label class="side-check"><input type="checkbox" data-stat="${id}" ${state.exploreStatus.includes(id) ? "checked" : ""}>${name}</label>`;
    });
    return html + `</details>`;
}

function chipsHtml() {
    const cat = state.exploreCat;
    let chips = "";
    if (cat && cat !== "all") chips += `<button class="chip" data-act="rm-cat">${categoryName(cat)} &times;</button>`;
    state.exploreLevels.forEach(l => chips += `<button class="chip" data-act="rm-lvl" data-v="${l}">${l[0].toUpperCase() + l.slice(1)} &times;</button>`);
    state.exploreStatus.forEach(s => chips += `<button class="chip" data-act="rm-stat" data-v="${s}">${STATUSES.find(x => x[0] === s)[1]} &times;</button>`);
    if (!chips) return "";
    return `<div class="chip-row">${chips}<button class="crumb-btn" data-act="clear">Clear all</button></div>`;
}

function paintExplorer(infos, keepFocus) {
    const q = (state.exploreQuery || "").trim();
    const cat = state.exploreCat;
    const all = [...state.catalogData].sort((a, b) => dateNum(b.updated) - dateNum(a.updated));
    const mine = all.filter(c => state.ud.enrolled.includes(c.id));
    const listMode = q || cat || state.exploreLevels.length || state.exploreStatus.length;
    let html = "";

    if (listMode) {
        const list = filterList(all, infos);
        const shown = list.slice(0, state.exploreShown);
        let heading = "All courses";
        if (cat && cat !== "all") heading = categoryName(cat);
        if (q) heading = "Results";
        html = `
        <div class="explore-wrap explore-split">
            ${sideHtml(all)}
            <div class="explore-main">
                <div class="crumbs"><button class="crumb-btn" data-act="home">Explore</button><span>&gt;</span><b>${heading}</b></div>
                <div class="list-top"><h1 class="explore-title">${heading}</h1><span class="list-count">${plural(list.length, "course")}</span></div>
                <input type="text" id="explore-search" class="explore-search" placeholder="Search ${cat && cat !== "all" ? categoryName(cat) : plural(all.length, "course")}" spellcheck="false" autocomplete="off">
                ${chipsHtml()}
                <p class="slot-line">${mine.length} of 4 slots used. <button class="crumb-btn" data-act="home">See your courses</button></p>`;
        html += list.length
            ? `<div class="row-list">${shown.map(c => courseRow(c, infos[c.id])).join("")}</div>`
            : `<p class="empty-note">No courses match.</p>`;
        if (list.length > PAGE) {
            html += `
                <div class="more-row">
                    <span>Showing ${shown.length} of ${list.length}</span>
                    ${shown.length < list.length ? `<button class="more-btn" data-act="more">Show more</button>` : ""}
                </div>`;
        }
        html += `</div></div>`;
    } else {
        html = `
        <div class="explore-wrap">
            <h1 class="explore-title">Explore</h1>
            <p class="explore-sub">${plural(all.length, "course")} in ${CATEGORIES.length} categories.</p>
            <input type="text" id="explore-search" class="explore-search" placeholder="Search ${plural(all.length, "course")}" spellcheck="false" autocomplete="off">`;

        if (mine.length) {
            html += `
            <section class="yc-panel">
                <div class="yc-head"><h2>Your courses</h2><span>${mine.length} of 4 slots used</span></div>
                <div class="yc-row">
                    ${mine.map(c => `
                        <button class="yc-item" data-act="open" data-id="${c.id}">
                            ${courseIcon(c, 36)}
                            <span class="yc-text"><b>${c.title}</b><span>${infos[c.id].pct}% complete</span></span>
                        </button>`).join("")}
                    ${Array.from({length: Math.max(0, 4 - mine.length)}, () => `<div class="yc-open">Open slot</div>`).join("")}
                </div>
            </section>`;
        }

        html += `<div class="cat-grid">`;
        CATEGORIES.forEach(c => {
            const n = all.filter(x => (x.category || "other") === c.id).length;
            html += `
                <button class="cat-card" data-act="cat" data-cat="${c.id}">
                    ${subjectIcon(c.id, 48)}
                    <span class="cat-text"><b>${c.name}</b><span>${plural(n, "course")}</span></span>
                </button>`;
        });
        html += `</div>`;

        html += `
            <div class="list-head"><h2>Recently updated</h2><button class="crumb-btn" data-act="all">See all ${all.length}</button></div>
            <div class="row-list">${all.slice(0, 4).map(c => courseRow(c, infos[c.id])).join("")}</div>
        </div>`;
    }

    viewExplorer.innerHTML = html;

    const box = document.getElementById("explore-search");
    box.value = state.exploreQuery || "";
    box.addEventListener("input", () => {
        state.exploreQuery = box.value;
        resetPaging();
        paintExplorer(lastInfos, true);
    });
    if (keepFocus) {
        box.focus();
        box.setSelectionRange(box.value.length, box.value.length);
    }

    updateActiveCountBadge();
    setTimeout(() => {
        document.querySelectorAll(".progress-animator")
            .forEach(b => b.style.width = b.dataset.target);
    }, 50);
}

export function resetExplore() {
    state.exploreCat = null;
    state.exploreQuery = "";
    state.exploreLevels = [];
    state.exploreStatus = [];
    state.exploreShown = PAGE;
}

function clearFilters() {
    state.exploreCat = "all";
    state.exploreLevels = [];
    state.exploreStatus = [];
    resetPaging();
}

viewExplorer.onclick = e => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const entry = state.catalogData.find(c => c.id === el.dataset.id);
    const act = el.dataset.act;
    if (act === "open") openCourseHome(entry);
    else if (act === "enroll") enrollInCourse(entry);
    else if (act === "drop") unenrollFromCourse(entry);
    else if (act === "details") showCourseDetails(entry);
    else if (act === "cat") { state.exploreCat = el.dataset.cat; resetPaging(); paintExplorer(lastInfos); }
    else if (act === "all") { clearFilters(); paintExplorer(lastInfos); }
    else if (act === "more") { state.exploreShown += PAGE; paintExplorer(lastInfos); }
    else if (act === "rm-cat") { state.exploreCat = "all"; resetPaging(); paintExplorer(lastInfos); }
    else if (act === "rm-lvl") { state.exploreLevels = state.exploreLevels.filter(x => x !== el.dataset.v); resetPaging(); paintExplorer(lastInfos); }
    else if (act === "rm-stat") { state.exploreStatus = state.exploreStatus.filter(x => x !== el.dataset.v); resetPaging(); paintExplorer(lastInfos); }
    else if (act === "clear") { clearFilters(); paintExplorer(lastInfos); }
    else if (act === "home") { resetExplore(); paintExplorer(lastInfos); }
};

viewExplorer.onchange = e => {
    const box = e.target;
    if (box.dataset.lvl) state.exploreLevels = LEVELS.filter(l => l === box.dataset.lvl ? box.checked : state.exploreLevels.includes(l));
    else if (box.dataset.stat) state.exploreStatus = STATUSES.map(x => x[0]).filter(s => s === box.dataset.stat ? box.checked : state.exploreStatus.includes(s));
    else return;
    resetPaging();
    paintExplorer(lastInfos);
};

viewExplorer.addEventListener("toggle", e => {
    if (e.target.id === "explore-side") state.exploreSideOpen = e.target.open;
}, true);

export async function renderExplorer() {
    const token = ++renderToken;
    const infos = {};
    await Promise.all(state.catalogData.map(async entry => {
        const data = await loadIndex(entry);
        if (!data) return;
        infos[entry.id] = {pct: await getCourseProgress(entry.id), sections: data.sections.length, lessons: countLessons(data)};
    }));
    if (token !== renderToken) return;
    state.catalogData.forEach(c => {
        if (!infos[c.id]) infos[c.id] = {pct: 0, sections: 1, lessons: 0};
    });
    lastInfos = infos;
    paintExplorer(infos);
}

async function enrollInCourse(entry) {
    if (state.ud.enrolled.length >= 4) {
        showError("You can only be enrolled in 4 courses at once. Please unenroll from an active course to enroll in a new one.");
        return;
    }
    state.ud.enrolled.push(entry.id);
    await saveField("enrolled", state.ud.enrolled);
    const data = await loadIndex(entry);
    const lessonPaths = getLessonPaths(data);

    if (navigator.serviceWorker?.controller) {
        const files = [entry.indexFile, ...lessonPaths];
        files.forEach(f => {
            navigator.serviceWorker.controller.postMessage({ type: "CACHE_COURSE", url: f });
        });
    }

    updateActiveCountBadge();
    await renderExplorer();
}


function getLessonPaths(data) {
    const paths = [];
    data.sections.forEach(section => {
        section.subsections.forEach(sec => sec.lessons.forEach(l => {
            paths.push(l.path);
        }));
    });
    return paths;
}
async function unenrollFromCourse(entry) {
    showConfirmDialog(`Disenroll from ${entry.title}? Scores are preserved.`, async () => {
        state.ud.enrolled = state.ud.enrolled.filter(id => id !== entry.id);
        await saveField("enrolled", state.ud.enrolled);
        updateActiveCountBadge();
        await renderExplorer();
    });
}