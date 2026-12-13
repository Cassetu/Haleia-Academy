import "./auth.js";
import "./blocks.js";
import "./catalog.js";
import "./hub.js";
import "./landing.js";
import "./lesson.js";
import "./nav.js";
import "./onboarding.js";
import "./router.js";
import "./syllabus.js";
import {playClick} from "./sfx.js";

document.addEventListener("click", e => {
    const el = e.target.closest("button, .tb-dd-item");
    if (!el || el.disabled) return;
    if (el.classList.contains("lesson-bar-action-btn") && el.textContent === "Submit") return;
    playClick();
})