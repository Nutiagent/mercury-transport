/*
 * "Kui kaugel sa oled?" map: pick a place (map click, town button or own location) and a truck drives there from Tallinn.
 * Plain DOM code with no React, so the same file runs in Next (ReachMap.tsx) and in the GHL export
 * (scripts/build-ghl.mjs transpiles it into mercury.js). Keep it free of imports.
 */

const BASE = { lat: 59.437, lon: 24.754 };
const ROAD_FACTOR = 1.15; // straight line → road (Tallinn–Tartu 163 km → 187 km, real 186)
const AVG_KMH = 80; // Tallinn–Tartu about 2 h 20 min

function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function fmtTime(min: number) {
  const m = Math.max(5, Math.round(min / 5) * 5);
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (!h) return `${rest} min`;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

/** Rounded road distance and drive time from the Tallinn base. */
export function estimate(lat: number, lon: number) {
  const km = haversineKm(BASE, { lat, lon }) * ROAD_FACTOR;
  return { km: km < 10 ? Math.max(1, Math.round(km)) : Math.round(km / 5) * 5, time: fmtTime((km / AVG_KMH) * 60), rawKm: km };
}

export function initReachMap(root: HTMLElement) {
  if (root.dataset.ready) return () => {};
  root.dataset.ready = "1";
  const svg = root.querySelector("[data-reach-map]") as SVGSVGElement;
  const route = root.querySelector("[data-route]") as SVGPathElement;
  const routeGlow = root.querySelector("[data-route-glow]") as SVGPathElement;
  const truck = root.querySelector("[data-truck]") as SVGGElement;
  const dest = root.querySelector("[data-dest]") as SVGGElement;
  const kmEl = root.querySelector("[data-km]") as HTMLElement;
  const timeEl = root.querySelector("[data-time]") as HTMLElement;
  const placeEl = root.querySelector("[data-place]") as HTMLElement;
  const noteEl = root.querySelector("[data-note]") as HTMLElement;
  const geoBtn = root.querySelector("[data-geo]") as HTMLButtonElement | null;
  const townBtns = Array.prototype.slice.call(root.querySelectorAll("[data-town]")) as HTMLButtonElement[];
  const lon0 = Number(root.dataset.lon0), lat1 = Number(root.dataset.lat1), k = Number(root.dataset.k), sx = Number(root.dataset.sx);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const towns = townBtns.map((b) => ({ name: b.dataset.name || "", lat: Number(b.dataset.lat), lon: Number(b.dataset.lon), island: b.dataset.island === "1" }));

  const project = (lat: number, lon: number) => ({ x: (lon - lon0) * k * sx, y: (lat1 - lat) * sx });
  const unproject = (x: number, y: number) => ({ lon: x / (k * sx) + lon0, lat: lat1 - y / sx });
  const base = project(BASE.lat, BASE.lon);
  let raf = 0;
  let demoDone = false; // set as soon as the visitor picks something, so the demo never overrides them
  const ac = new AbortController();
  const opt = { signal: ac.signal };

  function setTown(name: string) {
    townBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.name === name)));
  }

  function go(lat: number, lon: number, label: string, island: boolean) {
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
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const frame = (now: number) => {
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
      if (t < 1) raf = requestAnimationFrame(frame);
      else dest.classList.add("is-on");
    };
    raf = requestAnimationFrame(frame);
  }

  function nearestTown(lat: number, lon: number) {
    let best = towns[0], bestKm = Infinity;
    towns.forEach((t) => {
      const d = haversineKm(t, { lat, lon });
      if (d < bestKm) { bestKm = d; best = t; }
    });
    return { town: best, km: bestKm };
  }

  function pick(lat: number, lon: number, island: boolean) {
    const n = nearestTown(lat, lon);
    const label = n.km < 4 ? n.town.name : n.km < 30 ? `${n.town.name} lähedal` : "Valitud koht";
    setTown(n.km < 4 ? n.town.name : "");
    go(lat, lon, label, island || (n.km < 30 && n.town.island));
  }

  const onClick = (e: MouseEvent) => {
    const target = e.target as Element;
    const land = target.closest ? target.closest("[data-land]") : null;
    if (!land) {
      noteEl.textContent = "Vali koht Eesti kaardil.";
      return;
    }
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const g = unproject(pt.x, pt.y);
    pick(g.lat, g.lon, land.getAttribute("data-land") === "island");
  };
  svg.addEventListener("click", onClick, opt);

  townBtns.forEach((b) =>
    b.addEventListener("click", () => {
      setTown(b.dataset.name || "");
      go(Number(b.dataset.lat), Number(b.dataset.lon), b.dataset.name || "", b.dataset.island === "1");
    }, opt),
  );

  if (geoBtn) {
    if (!("geolocation" in navigator)) geoBtn.hidden = true;
    geoBtn.addEventListener("click", () => {
      noteEl.textContent = "Otsin asukohta…";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude: lat, longitude: lon } = pos.coords;
          if (lat < 57.5 || lat > 59.8 || lon < 21.7 || lon > 28.3) {
            noteEl.textContent = "Paistab, et oled praegu Eestist väljas. Vali koht kaardilt.";
            return;
          }
          pick(lat, lon, false);
          placeEl.textContent = "Sinu asukoht";
        },
        () => {
          noteEl.textContent = "Asukohta ei saanud. Vali koht kaardilt või linna nimi.";
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
      );
    }, opt);
  }

  // First view: a demo drive to Tartu, so the idea is clear without reading
  const io = new IntersectionObserver(
    (es) => {
      if (es[0].isIntersecting && !demoDone) {
        demoDone = true;
        const t = towns.find((x) => x.name === "Tartu") || towns[1];
        setTown(t.name);
        go(t.lat, t.lon, t.name, false);
        io.disconnect();
      }
    },
    { threshold: 0.3 },
  );
  io.observe(svg);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ac.abort();
    delete root.dataset.ready;
  };
}
