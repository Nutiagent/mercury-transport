/* reach map: generated from src/lib/reachMap.ts */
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
    var el = document.querySelector("[data-hero]");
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
      v.src = w < 768 ? v.dataset.srcMobile : w * (window.devicePixelRatio || 1) > 1700 ? v.dataset.srcDesktop : v.dataset.srcTablet;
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
          if (spans[1]) swap(spans[1], "text-steel", "text-signal", on);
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

  function init() { header(); hero(); filmband(); chapters(); tabs(); fleet(); reach(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
