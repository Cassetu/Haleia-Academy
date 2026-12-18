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

function paintExplorer(infos, keepFocus) {
    const q = (state.exploreQuery || "").trim().toLowerCase();
    const cat = state.exploreCat;
    const all = [...state.catalogData].sort((a, b) => dateNum(b.updated) - dateNum(a.updated));
    const mine = all.filter(c => state.ud.enrolled.includes(c.id));

    let html = `
        <div class="explore-wrap">
            <h1 class="explore-title">Explore</h1>
            <p class="explore-sub">${plural(all.length, "course")} in ${CATEGORIES.length} categories.</p>
            <input type="text" id="explore-search" class="explore-search" placeholder="Search ${plural(all.length, "course")}" spellcheck="false" autocomplete="off">`;

    if (q || cat) {
        let list = all;
        let heading = "All courses";
        if (cat && cat !== "all") {
            list = list.filter(c => (c.category || "other") === cat);
            heading = categoryName(cat);
        }
        if (q) {
            list = list.filter(c => `${c.title} ${c.description || ""}`.toLowerCase().includes(q));
            heading = "Results";
        }
        html += `
            <div class="crumbs"><button class="crumb-btn" data-act="home">Explore</button><span>&gt;</span><b>${heading}</b></div>
            <div class="list-head"><h2>${heading}</h2><span>${plural(list.length, "course")}</span></div>`;
        html += list.length
            ? `<div class="row-list">${list.map(c => courseRow(c, infos[c.id])).join("")}</div>`
            : `<p class="empty-note">No courses here yet.</p>`;
    } else {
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
            <div class="row-list">${all.slice(0, 4).map(c => courseRow(c, infos[c.id])).join("")}</div>`;
    }

    html += `</div>`;
    viewExplorer.innerHTML = html;

    const box = document.getElementById("explore-search");
    box.value = state.exploreQuery || "";
    box.addEventListener("input", () => {
        state.exploreQuery = box.value;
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

viewExplorer.onclick = e => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const entry = state.catalogData.find(c => c.id === el.dataset.id);
    const act = el.dataset.act;
    if (act === "open") openCourseHome(entry);
    else if (act === "enroll") enrollInCourse(entry);
    else if (act === "drop") unenrollFromCourse(entry);
    else if (act === "details") showCourseDetails(entry);
    else if (act === "cat") { state.exploreCat = el.dataset.cat; paintExplorer(lastInfos); }
    else if (act === "all") { state.exploreCat = "all"; paintExplorer(lastInfos); }
    else if (act === "home") { state.exploreCat = null; state.exploreQuery = ""; paintExplorer(lastInfos); }
};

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