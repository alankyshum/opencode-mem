import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
// 3-letter codes without ISO 639-1 equivalents
const FALLBACK_MAP = {
    cmn: "zh", // Mandarin Chinese
    yue: "zh", // Cantonese
    arz: "ar", // Egyptian Arabic
    hbs: "sr", // Serbo-Croatian
};
/** Names that plugin startup asks for without pulling in iso-639-3. */
const FAST_LANGUAGE_NAMES = {
    en: "English",
    zh: "Chinese",
};
let francDetect = null;
let iso6393 = null;
let iso6393To1 = null;
function loadFranc() {
    if (!francDetect) {
        francDetect = require("franc-min").franc;
    }
    return francDetect;
}
function loadIso() {
    if (!iso6393 || !iso6393To1) {
        const mod = require("iso-639-3");
        iso6393 = mod.iso6393;
        iso6393To1 = mod.iso6393To1;
    }
    return { iso6393, iso6393To1 };
}
export function detectLanguage(text) {
    if (!text || text.trim().length === 0) {
        return "en";
    }
    const detected = loadFranc()(text, { minLength: 5 });
    if (detected === "und") {
        return "en";
    }
    const twoLetter = loadIso().iso6393To1[detected];
    if (twoLetter)
        return twoLetter;
    return FALLBACK_MAP[detected] || "en";
}
export function getLanguageName(code) {
    const fast = FAST_LANGUAGE_NAMES[code];
    if (fast)
        return fast;
    if (!/^[a-z]{2,3}$/i.test(code))
        return "English";
    const catalog = loadIso().iso6393;
    let lang = catalog.find((entry) => entry.iso6391 === code);
    if (!lang) {
        lang = catalog.find((entry) => entry.iso6393 === code);
    }
    return lang?.name || "English";
}
