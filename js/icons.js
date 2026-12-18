const PATHS = {
    math: ["Axes with a straight line and two points", '<circle cx="32" cy="32" r="31" fill="#9A91C4"/><path d="M18 16V46H48" fill="none" stroke="#141414" stroke-width="2.4"/><path d="M18 46L46 20" fill="none" stroke="#141414" stroke-width="2.4"/><circle cx="28.5" cy="36.2" r="3.4" fill="#fff" stroke="#141414" stroke-width="2"/><circle cx="37.5" cy="27.9" r="3.4" fill="#fff" stroke="#141414" stroke-width="2"/>'],
    science: ["A flask", '<circle cx="32" cy="32" r="31" fill="#77BBA2"/><path d="M27 16H37V28L46 44C47 46.5 45.5 48 43 48H21C18.5 48 17 46.5 18 44L27 28Z" fill="#fff"/><path d="M21.5 39H42.5L46 44.5C47 46.5 45.5 48 43 48H21C18.5 48 17 46.5 18 44.5Z" fill="#F3DFAA"/><path d="M27 16H37V28L46 44C47 46.5 45.5 48 43 48H21C18.5 48 17 46.5 18 44L27 28Z" fill="none" stroke="#141414" stroke-width="2.4"/>'],
    computing: ["A code window", '<circle cx="32" cy="32" r="31" fill="#77BBA2"/><rect x="14" y="18" width="36" height="28" rx="4" fill="#fff" stroke="#141414" stroke-width="2.4"/><path d="M14 26H50" fill="none" stroke="#141414" stroke-width="2"/><path d="M21 32L26 36L21 40" fill="none" stroke="#141414" stroke-width="2.4"/><rect x="30" y="37.5" width="9" height="3" fill="#141414"/>'],
    engineering: ["A cube", '<circle cx="32" cy="32" r="31" fill="#77BBA2"/><path d="M32 15L48 24V42L32 51L16 42V24Z" fill="#fff" stroke="#141414" stroke-width="2.4"/><path d="M32 15L48 24L32 33L16 24Z" fill="#F3DFAA" stroke="#141414" stroke-width="2.4"/><path d="M32 33V51" fill="none" stroke="#141414" stroke-width="2.4"/>'],
    reading: ["An open book", '<circle cx="32" cy="32" r="31" fill="#D9B26A"/><path d="M32 22C27 19.5 20.5 19.5 14 21.5V44.5C20.5 42.5 27 42.5 32 45Z" fill="#fff" stroke="#141414" stroke-width="2.4"/><path d="M32 22C37 19.5 43.5 19.5 50 21.5V44.5C43.5 42.5 37 42.5 32 45Z" fill="#fff" stroke="#141414" stroke-width="2.4"/>'],
    languages: ["A speech bubble", '<circle cx="32" cy="32" r="31" fill="#D9B26A"/><path d="M16 19H48C50 19 51.5 20.5 51.5 22.5V37.5C51.5 39.5 50 41 48 41H30L21 49V41H16C14 41 12.5 39.5 12.5 37.5V22.5C12.5 20.5 14 19 16 19Z" fill="#fff" stroke="#141414" stroke-width="2.4"/><circle cx="23" cy="30" r="2.3" fill="#141414"/><circle cx="32" cy="30" r="2.3" fill="#141414"/><circle cx="41" cy="30" r="2.3" fill="#141414"/>'],
    social: ["A globe", '<circle cx="32" cy="32" r="31" fill="#D9B26A"/><circle cx="32" cy="32" r="15" fill="#fff" stroke="#141414" stroke-width="2.4"/><ellipse cx="32" cy="32" rx="6.5" ry="15" fill="none" stroke="#141414" stroke-width="2"/><path d="M17 32H47" fill="none" stroke="#141414" stroke-width="2"/>'],
    logic: ["Three connected nodes", '<circle cx="32" cy="32" r="31" fill="#9A91C4"/><path d="M32 21L20 43M32 21L44 43" fill="none" stroke="#141414" stroke-width="2.4"/><circle cx="32" cy="21" r="5.5" fill="#F3DFAA" stroke="#141414" stroke-width="2.4"/><circle cx="20" cy="43" r="5.5" fill="#fff" stroke="#141414" stroke-width="2.4"/><circle cx="44" cy="43" r="5.5" fill="#fff" stroke="#141414" stroke-width="2.4"/>'],
    other: ["A grid of four squares", '<circle cx="32" cy="32" r="31" fill="#D4D4D4"/><rect x="17" y="17" width="13" height="13" rx="3" fill="#fff" stroke="#141414" stroke-width="2"/><rect x="34" y="17" width="13" height="13" rx="3" fill="#F3DFAA" stroke="#141414" stroke-width="2"/><rect x="17" y="34" width="13" height="13" rx="3" fill="#fff" stroke="#141414" stroke-width="2"/><rect x="34" y="34" width="13" height="13" rx="3" fill="#fff" stroke="#141414" stroke-width="2"/>'],
    biology: ["A cell with a nucleus", '<circle cx="32" cy="32" r="31" fill="#77BBA2"/><circle cx="32" cy="32" r="17" fill="#fff" stroke="#141414" stroke-width="2.4"/><circle cx="29" cy="29" r="6.5" fill="#77BBA2" stroke="#141414" stroke-width="2"/><ellipse cx="39" cy="38" rx="4.4" ry="2.8" fill="#D9B26A" stroke="#141414" stroke-width="2"/><circle cx="40" cy="25" r="1.9" fill="#141414"/>'],
    earth: ["A sun, a cloud and layers of ground", '<defs><clipPath id="earthClip"><circle cx="32" cy="32" r="31"/></clipPath></defs><circle cx="32" cy="32" r="31" fill="#77BBA2"/><circle cx="42" cy="24" r="7.5" fill="#F3DFAA" stroke="#141414" stroke-width="2"/><path d="M18 39C12.5 39 12 30 19.5 29.5C21 23.5 30 22.5 33 28C38 26 43 30 41 35C45 36 45 39 41 39Z" fill="#fff" stroke="#141414" stroke-width="2"/><g clip-path="url(#earthClip)"><path d="M0 46H64V64H0Z" fill="#F3DFAA"/><path d="M0 52H64V64H0Z" fill="#D9B26A"/><path d="M0 46H64M0 52H64" fill="none" stroke="#141414" stroke-width="2"/></g>']
};

export const CATEGORIES = [
    {id: "math", name: "Math"},
    {id: "science", name: "Science"},
    {id: "computing", name: "Computing"},
    {id: "engineering", name: "Engineering and design"},
    {id: "reading", name: "Reading and writing"},
    {id: "languages", name: "Languages"},
    {id: "social", name: "Social studies"},
    {id: "logic", name: "Logic and reasoning"},
    {id: "other", name: "Other"}
];

const ICON_FOR = {
    math: "math", science: "science", computing: "computing", engineering: "engineering",
    reading: "reading", languages: "languages", social: "social", logic: "logic", other: "other"
};

export function categoryName(id) {
    const cat = CATEGORIES.find(c => c.id === id);
    return cat ? cat.name : "Other";
}

export function subjectIcon(key, size = 48) {
    const [label, body] = PATHS[key] || PATHS.other;
    return `<svg class="subj-icon" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${label}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

export function courseIcon(entry, size = 48) {
    return subjectIcon(entry.icon || ICON_FOR[entry.category] || "other", size);
}