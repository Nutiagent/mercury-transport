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
