/* generated from src/lib/reachMap.ts */
(function () {
  var exports = {};
"use strict";
/*
 * "Kui kaugel sa oled?" map: pick a place (map click, town button or own location) and a truck drives there from Tallinn.
 * Plain DOM code with no React, so the same file runs in Next (ReachMap.tsx) and in the GHL export
 * (scripts/build-ghl.mjs transpiles it into mercury.js). Keep it free of imports.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.estimate = estimate;
exports.initReachMap = initReachMap;
const BASE = { lat: 59.437, lon: 24.754 };
const ROAD_FACTOR = 1.15; // straight line → road (Tallinn–Tartu 163 km → 187 km, real 186)
const AVG_KMH = 80; // Tallinn–Tartu about 2 h 20 min
function haversineKm(a, b) {
    const r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r;
    const dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
}
function fmtTime(min) {
    const m = Math.max(5, Math.round(min / 5) * 5);
    const h = Math.floor(m / 60);
    const rest = m % 60;
    if (!h)
        return `${rest} min`;
    return rest ? `${h} h ${rest} min` : `${h} h`;
}
/** Rounded road distance and drive time from the Tallinn base. */
function estimate(lat, lon) {
    const km = haversineKm(BASE, { lat, lon }) * ROAD_FACTOR;
    return { km: km < 10 ? Math.max(1, Math.round(km)) : Math.round(km / 5) * 5, time: fmtTime((km / AVG_KMH) * 60), rawKm: km };
}
function initReachMap(root) {
    if (root.dataset.ready)
        return () => { };
    root.dataset.ready = "1";
    const svg = root.querySelector("[data-reach-map]");
    const route = root.querySelector("[data-route]");
    const routeGlow = root.querySelector("[data-route-glow]");
    const truck = root.querySelector("[data-truck]");
    const dest = root.querySelector("[data-dest]");
    const kmEl = root.querySelector("[data-km]");
    const timeEl = root.querySelector("[data-time]");
    const placeEl = root.querySelector("[data-place]");
    const noteEl = root.querySelector("[data-note]");
    const geoBtn = root.querySelector("[data-geo]");
    const townBtns = Array.prototype.slice.call(root.querySelectorAll("[data-town]"));
    const lon0 = Number(root.dataset.lon0), lat1 = Number(root.dataset.lat1), k = Number(root.dataset.k), sx = Number(root.dataset.sx);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const towns = townBtns.map((b) => ({ name: b.dataset.name || "", lat: Number(b.dataset.lat), lon: Number(b.dataset.lon), island: b.dataset.island === "1" }));
    const project = (lat, lon) => ({ x: (lon - lon0) * k * sx, y: (lat1 - lat) * sx });
    const unproject = (x, y) => ({ lon: x / (k * sx) + lon0, lat: lat1 - y / sx });
    const base = project(BASE.lat, BASE.lon);
    let raf = 0;
    let demoDone = false; // set as soon as the visitor picks something, so the demo never overrides them
    const ac = new AbortController();
    const opt = { signal: ac.signal };
    function setTown(name) {
        townBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.name === name)));
    }
    function go(lat, lon, label, island) {
        demoDone = true;
        cancelAnimationFrame(raf);
        const p = project(lat, lon);
        const est = estimate(lat, lon);
        const kmRound = est.km;
        const minutes = (est.rawKm / AVG_KMH) * 60;
        // gentle curve so the route reads as a drive, not a ruler line
        const dx = p.x - base.x, dy = p.y - base.y;
        const len0 = Math.hypot(dx, dy) || 1;
        const bend = Math.min(80, len0 * 0.18);
        const cx = (base.x + p.x) / 2 + (-dy / len0) * bend;
        const cy = (base.y + p.y) / 2 + (dx / len0) * bend;
        const d = `M${base.x.toFixed(1)},${base.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        route.setAttribute("d", d);
        routeGlow.setAttribute("d", d);
        const len = route.getTotalLength();
        [route, routeGlow].forEach((r) => {
            r.style.strokeDasharray = `${len}`;
            r.style.strokeDashoffset = `${len}`;
        });
        dest.setAttribute("transform", `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);
        dest.classList.remove("is-on");
        truck.style.opacity = "1";
        placeEl.textContent = label;
        noteEl.textContent = island ? "Saartele lisandub praamisõit." : kmRound <= 10 ? "Oled meiega samas linnas." : "";
        const duration = reduced ? 0 : Math.min(2600, 1100 + len * 2.4);
        const t0 = performance.now();
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        const frame = (now) => {
            const t = duration ? Math.min(1, (now - t0) / duration) : 1;
            const e = ease(t);
            const off = len * (1 - e);
            route.style.strokeDashoffset = `${off}`;
            routeGlow.style.strokeDashoffset = `${off}`;
            const pt = route.getPointAtLength(len * e);
            const ahead = route.getPointAtLength(Math.min(len, len * e + 1));
            const angle = (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI;
            truck.setAttribute("transform", `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
            kmEl.textContent = String(Math.round(kmRound * e));
            timeEl.textContent = e < 1 ? fmtTime(minutes * e) : fmtTime(minutes);
            if (t < 1)
                raf = requestAnimationFrame(frame);
            else
                dest.classList.add("is-on");
        };
        raf = requestAnimationFrame(frame);
    }
    function nearestTown(lat, lon) {
        let best = towns[0], bestKm = Infinity;
        towns.forEach((t) => {
            const d = haversineKm(t, { lat, lon });
            if (d < bestKm) {
                bestKm = d;
                best = t;
            }
        });
        return { town: best, km: bestKm };
    }
    function pick(lat, lon, island) {
        const n = nearestTown(lat, lon);
        const label = n.km < 4 ? n.town.name : n.km < 30 ? `${n.town.name} lähedal` : "Valitud koht";
        setTown(n.km < 4 ? n.town.name : "");
        go(lat, lon, label, island || (n.km < 30 && n.town.island));
    }
    const onClick = (e) => {
        const target = e.target;
        const land = target.closest ? target.closest("[data-land]") : null;
        if (!land) {
            noteEl.textContent = "Vali koht Eesti kaardil.";
            return;
        }
        const ctm = svg.getScreenCTM();
        if (!ctm)
            return;
        const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
        const g = unproject(pt.x, pt.y);
        pick(g.lat, g.lon, land.getAttribute("data-land") === "island");
    };
    svg.addEventListener("click", onClick, opt);
    townBtns.forEach((b) => b.addEventListener("click", () => {
        setTown(b.dataset.name || "");
        go(Number(b.dataset.lat), Number(b.dataset.lon), b.dataset.name || "", b.dataset.island === "1");
    }, opt));
    if (geoBtn) {
        if (!("geolocation" in navigator))
            geoBtn.hidden = true;
        geoBtn.addEventListener("click", () => {
            noteEl.textContent = "Otsin asukohta…";
            navigator.geolocation.getCurrentPosition((pos) => {
                const { latitude: lat, longitude: lon } = pos.coords;
                if (lat < 57.5 || lat > 59.8 || lon < 21.7 || lon > 28.3) {
                    noteEl.textContent = "Paistab, et oled praegu Eestist väljas. Vali koht kaardilt.";
                    return;
                }
                pick(lat, lon, false);
                placeEl.textContent = "Sinu asukoht";
            }, () => {
                noteEl.textContent = "Asukohta ei saanud. Vali koht kaardilt või linna nimi.";
            }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
        }, opt);
    }
    // First view: a demo drive to Tartu, so the idea is clear without reading
    const io = new IntersectionObserver((es) => {
        if (es[0].isIntersecting && !demoDone) {
            demoDone = true;
            const t = towns.find((x) => x.name === "Tartu") || towns[1];
            setTown(t.name);
            go(t.lat, t.lon, t.name, false);
            io.disconnect();
        }
    }, { threshold: 0.3 });
    io.observe(svg);
    return () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ac.abort();
        delete root.dataset.ready;
    };
}

  window.MercuryReach = exports.initReachMap;
})();

/* generated from src/lib/orbitHero.ts */
(function () {
  var exports = {};
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initOrbitHero = initOrbitHero;
/*
 * Scroll-driven orbit hero: a short film of our Volvo (camera circling the truck) is scrubbed by scroll.
 * The section is tall; its inner stage is sticky. Scroll progress p (0..1) picks the film time,
 * and text steps ([data-orbit-step] with data-from/data-to) fade in and out along the way.
 * The film is encoded with a keyframe on every frame, so seeking is instant.
 * Shared with the GHL runtime (build-ghl transpiles it). Keep it free of imports.
 */
function initOrbitHero(root) {
    var _a;
    if (root.dataset.orbitReady)
        return () => { };
    root.dataset.orbitReady = "1";
    const video = root.querySelector("[data-orbit-video]");
    const steps = Array.prototype.slice.call(root.querySelectorAll("[data-orbit-step]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = !!((_a = navigator.connection) === null || _a === void 0 ? void 0 : _a.saveData);
    const showSteps = (p) => {
        steps.forEach((s) => {
            const on = p >= Number(s.dataset.from || 0) && p <= Number(s.dataset.to || 1);
            s.classList.toggle("is-on", on);
            s.setAttribute("aria-hidden", on ? "false" : "true");
        });
    };
    if (reduced || saveData || !video) {
        root.classList.add("is-static");
        showSteps(0);
        return () => { };
    }
    // Phones and tablets: iOS/Android will not reliably seek a video that never played, so scrub
    // pre-cut frames (sprite sheets) on a canvas instead. Desktop keeps the sharper video.
    const canvas = root.querySelector("[data-orbit-canvas]");
    const touch = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024;
    if (canvas && touch && root.dataset.sprites)
        return spriteMode(root, canvas, showSteps);
    const narrow = window.innerWidth < 768;
    video.src = (narrow ? video.dataset.srcMobile : video.dataset.srcDesktop) || "";
    video.muted = true;
    video.preload = "auto";
    let duration = 0;
    let target = 0;
    let current = 0;
    let raf = 0;
    let ready = false;
    const progress = () => {
        const r = root.getBoundingClientRect();
        const travel = root.offsetHeight - window.innerHeight;
        return travel > 0 ? Math.min(1, Math.max(0, -r.top / travel)) : 0;
    };
    const tick = () => {
        raf = 0;
        if (!ready)
            return;
        current += (target - current) * 0.18;
        if (Math.abs(target - current) < 0.002)
            current = target;
        if (!video.seeking && Math.abs(video.currentTime - current) > 1 / 60)
            video.currentTime = current;
        if (current !== target)
            raf = requestAnimationFrame(tick);
    };
    const onScroll = () => {
        const p = progress();
        root.style.setProperty("--p", p.toFixed(4));
        showSteps(p);
        target = p * Math.max(0, duration - 0.05);
        if (!raf)
            raf = requestAnimationFrame(tick);
    };
    const onReady = () => {
        if (ready)
            return;
        duration = video.duration || 0;
        ready = duration > 0;
        if (ready)
            root.classList.add("is-ready");
        onScroll();
    };
    video.addEventListener("loadeddata", onReady);
    video.addEventListener("error", () => root.classList.add("is-failed"));
    if (video.readyState >= 2)
        onReady();
    video.load();
    // iOS Safari only paints a muted video after it has played once
    const unlock = () => {
        const pr = video.play();
        if (pr && pr.then)
            pr.then(() => video.pause()).catch(() => { });
        window.removeEventListener("touchstart", unlock);
    };
    window.addEventListener("touchstart", unlock, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        window.removeEventListener("touchstart", unlock);
        cancelAnimationFrame(raf);
        delete root.dataset.orbitReady;
    };
}
function spriteMode(root, canvas, showSteps) {
    const urls = (root.dataset.sprites || "").split(",");
    const cols = Number(root.dataset.spriteCols) || 4;
    const rows = Number(root.dataset.spriteRows) || 6;
    const fw = Number(root.dataset.frameW) || 720;
    const fh = Number(root.dataset.frameH) || 406;
    const perSheet = cols * rows;
    const total = urls.length * perSheet;
    const ctx = canvas.getContext("2d");
    canvas.width = fw;
    canvas.height = fh;
    const sheets = urls.map(() => null);
    let frame = -1;
    let target = 0;
    let raf = 0;
    const draw = (i) => {
        const sheet = sheets[Math.floor(i / perSheet)];
        if (!sheet || !ctx)
            return false;
        const k = i % perSheet;
        ctx.drawImage(sheet, (k % cols) * fw, Math.floor(k / cols) * fh, fw, fh, 0, 0, fw, fh);
        frame = i;
        return true;
    };
    const render = () => {
        raf = 0;
        if (target !== frame)
            draw(target);
    };
    const progress = () => {
        const r = root.getBoundingClientRect();
        const travel = root.offsetHeight - window.innerHeight;
        return travel > 0 ? Math.min(1, Math.max(0, -r.top / travel)) : 0;
    };
    const onScroll = () => {
        const p = progress();
        root.style.setProperty("--p", p.toFixed(4));
        showSteps(p);
        target = Math.min(total - 1, Math.round(p * (total - 1)));
        if (!raf)
            raf = requestAnimationFrame(render);
    };
    const load = (n) => {
        if (n >= urls.length)
            return;
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
            sheets[n] = img;
            if (n === 0)
                root.classList.add("is-ready");
            frame = -1;
            onScroll();
            load(n + 1);
        };
        img.onerror = () => { if (n === 0)
            root.classList.add("is-failed"); };
        img.src = urls[n];
    };
    canvas.hidden = false;
    root.classList.add("is-sprites");
    load(0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        cancelAnimationFrame(raf);
        delete root.dataset.orbitReady;
    };
}

  window.MercuryOrbit = exports.initOrbitHero;
})();

/* generated from src/lib/heroClock.ts */
(function () {
  var exports = {};
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initHeroClock = initHeroClock;
/*
 * Live hero: the stage follows the real light in Tallinn. After dark the hero turns to night
 * (lamps and beacon brighter, darker sky) and the note shows the current Tallinn time.
 * Shared with the GHL runtime (build-ghl transpiles it). Keep it free of imports.
 */
// Approximate local sunrise / sunset in Tallinn per month, in hours (DST included)
const SUN = [
    [9.1, 15.8], [8.1, 17.0], [7.0, 18.3], [6.4, 20.4], [5.2, 21.5], [4.1, 22.6],
    [4.5, 22.3], [5.7, 21.0], [7.0, 19.5], [8.0, 18.0], [8.3, 16.2], [9.2, 15.4],
];
function tallinnNow() {
    const parts = new Intl.DateTimeFormat("et-EE", { timeZone: "Europe/Tallinn", hour: "2-digit", minute: "2-digit", month: "numeric", hourCycle: "h23" })
        .formatToParts(new Date())
        .reduce((o, p) => ((o[p.type] = p.value), o), {});
    return { h: Number(parts.hour), m: Number(parts.minute), month: Number(parts.month) - 1 };
}
function initHeroClock(root) {
    const out = root.querySelector("[data-clock]");
    const update = () => {
        const { h, m, month } = tallinnNow();
        const [rise, set] = SUN[month] || SUN[0];
        const t = h + m / 60;
        const night = t < rise || t >= set;
        root.classList.toggle("is-night", night);
        root.classList.add("is-live");
        if (out) {
            const time = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
            out.textContent = night
                ? `Tallinnas on kell ${time} ja väljas on pime. Meie auto on sõiduvalmis.`
                : `Tallinnas on kell ${time}. Meie auto on sõiduvalmis.`;
        }
    };
    update();
    const id = window.setInterval(update, 30000);
    return () => window.clearInterval(id);
}

  window.MercuryClock = exports.initHeroClock;
})();

/* generated from src/lib/truck3d.ts */
(function () {
  var exports = {};
"use strict";
/*
 * 3D truck viewer: our red Volvo as a GLB model (made from the owner's photo) in a <model-viewer> element.
 * The model-viewer library (≈1 MB) and the model load only when the section comes near the screen.
 * Scrolling turns the truck; once the visitor drags it, they are in control. View buttons jump to a side.
 * Plain DOM code with no imports: Next uses it from Truck3D.tsx, build-ghl transpiles it into mercury.js.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.initTruck3d = initTruck3d;
const VIEWS = {
    front: "-60deg 80deg auto",
    side: "0deg 82deg auto",
    back: "120deg 78deg auto",
    top: "-50deg 35deg auto",
};
function loadLib(src) {
    const w = window;
    if (customElements.get("model-viewer"))
        return Promise.resolve();
    if (!w.__mvLoading) {
        w.__mvLoading = new Promise((resolve, reject) => {
            const s = document.createElement("script");
            s.src = src;
            s.async = true;
            s.onload = () => resolve();
            s.onerror = () => reject(new Error("model-viewer failed to load"));
            document.head.appendChild(s);
        });
    }
    return w.__mvLoading;
}
function initTruck3d(root) {
    if (root.dataset.ready)
        return () => { };
    root.dataset.ready = "1";
    const stage = root.querySelector("[data-truck3d-stage]");
    const viewBtns = Array.prototype.slice.call(root.querySelectorAll("[data-view]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ac = new AbortController();
    const opt = { signal: ac.signal };
    let mv = null;
    let userDriven = false;
    let raf = 0;
    const setView = (name) => {
        viewBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === name)));
        if (mv && VIEWS[name])
            mv.cameraOrbit = VIEWS[name];
    };
    const onScroll = () => {
        if (!mv || userDriven || reduced)
            return;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
            if (!mv)
                return;
            const r = root.getBoundingClientRect();
            const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight + r.height)));
            const theta = -110 + p * 140;
            const phi = 84 - Math.sin(p * Math.PI) * 10;
            mv.cameraOrbit = `${theta.toFixed(1)}deg ${phi.toFixed(1)}deg auto`;
        });
    };
    const build = () => {
        const el = document.createElement("model-viewer");
        el.setAttribute("src", root.dataset.src || "");
        el.setAttribute("alt", root.dataset.alt || "");
        el.setAttribute("camera-controls", "");
        el.setAttribute("disable-zoom", "");
        el.setAttribute("disable-pan", "");
        el.setAttribute("interaction-prompt", "none");
        el.setAttribute("touch-action", "pan-y");
        el.setAttribute("shadow-intensity", "1.4");
        el.setAttribute("shadow-softness", "0.9");
        el.setAttribute("exposure", "1.05");
        el.setAttribute("tone-mapping", "neutral");
        el.setAttribute("environment-image", "neutral");
        el.setAttribute("camera-orbit", VIEWS.front);
        el.setAttribute("field-of-view", "28deg");
        el.setAttribute("interpolation-decay", "120");
        el.setAttribute("loading", "eager");
        el.className = "truck3d-mv";
        el.addEventListener("load", () => {
            root.classList.add("is-loaded");
            onScroll();
        });
        el.addEventListener("error", () => root.classList.add("is-failed"));
        el.addEventListener("camera-change", (e) => {
            const d = e.detail;
            if (d && d.source === "user-interaction") {
                userDriven = true;
                viewBtns.forEach((b) => b.setAttribute("aria-pressed", "false"));
            }
        });
        stage.appendChild(el);
        mv = el;
    };
    viewBtns.forEach((b) => b.addEventListener("click", () => {
        userDriven = true;
        setView(b.dataset.view || "front");
    }, opt));
    window.addEventListener("scroll", onScroll, { passive: true, signal: ac.signal });
    const io = new IntersectionObserver((es) => {
        if (!es[0].isIntersecting)
            return;
        io.disconnect();
        loadLib(root.dataset.lib || "")
            .then(build)
            .catch(() => root.classList.add("is-failed"));
    }, { rootMargin: "600px 0px" });
    io.observe(root);
    return () => {
        ac.abort();
        io.disconnect();
        cancelAnimationFrame(raf);
        if (mv)
            mv.remove();
        mv = null;
        root.classList.remove("is-loaded");
        delete root.dataset.ready;
    };
}

  window.MercuryTruck3d = exports.initTruck3d;
})();

/* generated from src/lib/tilt.ts */
(function () {
  var exports = {};
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initTilt = initTilt;
/*
 * Subtle 3D tilt: elements with [data-tilt] lean towards the mouse pointer.
 * Mouse only (no touch), off with reduced motion. Shared with the GHL runtime (build-ghl transpiles it).
 * Keep it free of imports.
 */
function initTilt(scope = document) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches)
        return;
    const els = Array.prototype.slice.call(scope.querySelectorAll("[data-tilt]:not([data-tilt-ready])"));
    els.forEach((el) => {
        el.setAttribute("data-tilt-ready", "1");
        const max = Number(el.dataset.tilt) || 6;
        let raf = 0;
        const set = (rx, ry, gx, gy) => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
                el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
                el.style.setProperty("--gx", `${gx.toFixed(1)}%`);
                el.style.setProperty("--gy", `${gy.toFixed(1)}%`);
            });
        };
        el.addEventListener("pointermove", (e) => {
            if (e.pointerType !== "mouse")
                return;
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            el.classList.add("is-tilting");
            set((0.5 - py) * max, (px - 0.5) * max, px * 100, py * 100);
        });
        el.addEventListener("pointerleave", () => {
            el.classList.remove("is-tilting");
            set(0, 0, 50, 50);
        });
    });
}

  window.MercuryTilt = exports.initTilt;
})();
/*
 * Mercury Transport: vanilla runtime for the GHL (GoHighLevel) export.
 * It replaces the React behaviour of the Next.js site on pages that are pasted in as static HTML:
 * header and mobile menu, the truck hero, the process photos, the service selector and the fleet.
 * There are no dependencies. It runs once the DOM is ready and is safe to load on every page.
 */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var swap = function (el, off, on, state) {
    off.split(" ").forEach(function (c) { if (c) el.classList.toggle(c, !state); });
    on.split(" ").forEach(function (c) { if (c) el.classList.toggle(c, state); });
  };

  /* ---------- Header: background on scroll + mobile menu ---------- */
  function header() {
    var h = document.querySelector("header.fixed");
    if (!h) return;
    var toggle = h.querySelector("[aria-controls=mobiilimenyy]");
    var menu = document.getElementById("mobiilimenyy");
    var bars = toggle ? toggle.querySelectorAll("span > span") : [];
    var open = false;
    var BASE = "border-b border-line bg-ink border-line/80 bg-ink/85 backdrop-blur-xl border-transparent bg-transparent";
    var paint = function () {
      var scrolled = window.scrollY > 24;
      BASE.split(" ").forEach(function (c) { h.classList.remove(c); });
      var cls = open ? "border-b border-line bg-ink" : scrolled ? "border-b border-line/80 bg-ink/85 backdrop-blur-xl" : "border-b border-transparent bg-transparent";
      cls.split(" ").forEach(function (c) { h.classList.add(c); });
    };
    paint();
    window.addEventListener("scroll", paint, { passive: true });
    if (!toggle || !menu) return;

    var focusables = function () { return [toggle].concat([].slice.call(menu.querySelectorAll("a,button"))); };
    var onKey = function (e) {
      if (e.key === "Escape") { setOpen(false); toggle.focus(); }
      if (e.key === "Tab") {
        var all = focusables(), idx = all.indexOf(document.activeElement);
        if (e.shiftKey && idx <= 0) { e.preventDefault(); all[all.length - 1].focus(); }
        else if (!e.shiftKey && idx === all.length - 1) { e.preventDefault(); all[0].focus(); }
      }
    };
    var setOpen = function (v) {
      open = v;
      menu.hidden = !v;
      toggle.setAttribute("aria-expanded", String(v));
      toggle.setAttribute("aria-label", v ? "Sulge menüü" : "Ava menüü");
      if (bars[0]) swap(bars[0], "top-0", "top-1.5 rotate-45", v);
      if (bars[1]) swap(bars[1], "top-3", "top-1.5 -rotate-45", v);
      document.body.style.overflow = v ? "hidden" : "";
      if (v) { var f = menu.querySelector("a,button"); if (f) f.focus(); window.addEventListener("keydown", onKey); }
      else window.removeEventListener("keydown", onKey);
      paint();
    };
    toggle.addEventListener("click", function () { setOpen(!open); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
  }

  /* ---------- Home hero: truck on stage, scroll + pointer parallax via CSS variables ---------- */
  function hero() {
    var fh = document.querySelector("[data-film-hero]");
    if (fh && window.MercuryClock) window.MercuryClock(fh);
    var el = document.querySelector("[data-hero]");
    if (el && window.MercuryClock) window.MercuryClock(el);
    if (!el || reduced) return;
    var raf = 0;
    var onScroll = function () {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        var p = Math.min(1, Math.max(0, window.scrollY / el.offsetHeight));
        el.style.setProperty("--p", p.toFixed(4));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      el.style.setProperty("--mx", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
      el.style.setProperty("--my", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    });
  }

  /* ---------- Film band: muted loop that plays only while on screen ---------- */
  var PAUSE = '<svg aria-hidden="true" viewBox="0 0 12 12" class="size-3.5" fill="currentColor"><rect x="2" y="1" width="3" height="10"></rect><rect x="7" y="1" width="3" height="10"></rect></svg>';
  var PLAY = '<svg aria-hidden="true" viewBox="0 0 12 12" class="size-3.5" fill="currentColor"><path d="M3 1l8 5-8 5z"></path></svg>';
  function filmband() {
    var saveData = !!(navigator.connection && navigator.connection.saveData);
    document.querySelectorAll("[data-filmband]").forEach(function (root) {
      var v = root.querySelector("[data-filmband-video]");
      var btn = root.querySelector("[data-filmband-toggle]");
      if (!v) return;
      var userPaused = false;
      var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
      var w = window.innerWidth;
      v.src = w < 768 ? v.dataset.srcMobile : w * (window.devicePixelRatio || 1) > 1100 ? v.dataset.srcDesktop : v.dataset.srcTablet;
      var paint = function (on) { if (btn) { btn.innerHTML = on ? PAUSE : PLAY; btn.setAttribute("aria-label", on ? "Peata video" : "Mängi video"); } };
      v.addEventListener("playing", function () { paint(true); });
      v.addEventListener("pause", function () { paint(false); });
      if (btn) btn.addEventListener("click", function () {
        if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
      });
      if (reduced || saveData) return;
      new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) v.pause();
        else if (!userPaused) play();
      }, { threshold: 0.25 }).observe(v);
    });
  }

  /* ---------- Process steps: sticky photo frame ---------- */
  function chapters() {
    var root = document.querySelector("[data-chapters]");
    if (!root) return;
    var items = [].slice.call(root.querySelectorAll("li[data-index]"));
    var photos = [].slice.call(root.querySelectorAll("[data-sticky-photo]"));
    var texts = items.map(function (li) { return li.querySelector("[data-chapter-text]"); });
    var bars = [].slice.call(root.querySelectorAll("[data-bar]"));
    var current = -1;

    var setActive = function (i) {
      if (i === current) return;
      current = i;
      texts.forEach(function (t, k) { if (t) t.classList.toggle("lg:!opacity-100", k === i); });
      photos.forEach(function (ph, k) {
        var on = k === i;
        swap(ph, "opacity-0", "opacity-100", on);
        ph.setAttribute("aria-hidden", String(!on));
        var img = ph.querySelector("img");
        if (img) {
          img.classList.remove("kenburns");
          if (on) { void img.offsetWidth; img.classList.add("kenburns"); }
        }
      });
      bars.forEach(function (b, k) { swap(b, "bg-bone/25", "bg-signal", k === i); });
    };
    setActive(0);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) setActive(Number(e.target.dataset.index)); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    items.forEach(function (li) { io.observe(li); });
  }

  /* ---------- Service selector (tabs) ---------- */
  function tabs() {
    document.querySelectorAll("[role=tablist]").forEach(function (list) {
      var tabsEls = [].slice.call(list.querySelectorAll("[role=tab]"));
      var select = function (i, focus) {
        tabsEls.forEach(function (t, k) {
          var on = k === i;
          t.setAttribute("aria-selected", String(on));
          t.tabIndex = on ? 0 : -1;
          swap(t, "text-steel-2 hover:text-bone", "text-bone", on);
          var spans = t.children;
          if (spans[0]) swap(spans[0], "scale-y-0", "scale-y-100", on);
          var panel = document.getElementById(t.getAttribute("aria-controls"));
          if (panel) panel.hidden = !on;
        });
        if (focus) tabsEls[i].focus();
      };
      tabsEls.forEach(function (t, i) {
        t.addEventListener("click", function () { select(i); });
        t.addEventListener("keydown", function (e) {
          var n = tabsEls.length, next = null;
          if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (i + 1) % n;
          if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (i - 1 + n) % n;
          if (e.key === "Home") next = 0;
          if (e.key === "End") next = n - 1;
          if (next !== null) { e.preventDefault(); select(next, true); }
        });
      });
    });
  }


  /* ---------- Fleet: pins on the line-up photo + vehicle cards ---------- */
  function fleet() {
    document.querySelectorAll("[data-fleet]").forEach(function (root) {
      var pins = [].slice.call(root.querySelectorAll("[data-fleet-pin]"));
      var tabs = [].slice.call(root.querySelectorAll("[data-fleet-tab]"));
      var panels = [].slice.call(root.querySelectorAll("[data-fleet-panel]"));
      var set = function (i) {
        pins.forEach(function (p) {
          var on = Number(p.dataset.fleetPin) === i;
          p.setAttribute("aria-pressed", String(on));
          swap(p, "bg-ink/75 text-bone border-bone/40", "bg-signal text-ink border-signal scale-110", on);
        });
        tabs.forEach(function (t) {
          var on = Number(t.dataset.fleetTab) === i;
          t.setAttribute("aria-pressed", String(on));
          swap(t, "border-line text-steel-2", "border-signal text-bone", on);
        });
        panels.forEach(function (p) { p.hidden = Number(p.dataset.fleetPanel) !== i; });
      };
      pins.forEach(function (p) {
        var i = Number(p.dataset.fleetPin);
        p.addEventListener("click", function () { set(i); });
        p.addEventListener("mouseenter", function () { set(i); });
      });
      tabs.forEach(function (t) { t.addEventListener("click", function () { set(Number(t.dataset.fleetTab)); }); });
    });
  }

  function reach() {
    if (!window.MercuryReach) return;
    document.querySelectorAll("[data-reach]").forEach(function (el) { window.MercuryReach(el); });
  }

  function truck3d() {
    if (!window.MercuryTruck3d) return;
    document.querySelectorAll("[data-truck3d]").forEach(function (el) { window.MercuryTruck3d(el); });
  }

  function orbit() {
    if (!window.MercuryOrbit) return;
    document.querySelectorAll("[data-orbit]").forEach(function (el) { window.MercuryOrbit(el); });
  }

  function serviceHash() {
    if (!document.querySelector("[data-service-details]")) return;
    var open = function () {
      var id = decodeURIComponent(location.hash.slice(1));
      var li = id && document.getElementById(id);
      var d = li && li.querySelector("[data-service-details]");
      if (d) d.open = true;
    };
    open();
    window.addEventListener("hashchange", open);
  }

  // GHL puts each Custom Code block inside sections, rows and columns with their own padding, max-width and
  // sometimes a transform (which would pin our fixed header to the section instead of the window). Clear them.
  function ghlFrame() {
    var root = document.getElementById("mercury-root");
    if (!root) return;
    var props = { padding: "0", margin: "0", "max-width": "none", width: "100%", transform: "none", filter: "none", perspective: "none", contain: "none", "backdrop-filter": "none", "will-change": "auto" };
    for (var el = root.parentElement; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      for (var k in props) el.style.setProperty(k, props[k], "important");
    }
  }

  function init() { ghlFrame(); serviceHash(); header(); hero(); orbit(); filmband(); chapters(); tabs(); fleet(); reach(); truck3d(); if (window.MercuryTilt) window.MercuryTilt(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
