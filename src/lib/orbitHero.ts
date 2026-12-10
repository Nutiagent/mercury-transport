/*
 * Scroll-driven orbit hero: a short film of our Volvo (camera circling the truck) is scrubbed by scroll.
 * The section is tall; its inner stage is sticky. Scroll progress p (0..1) picks the film time,
 * and text steps ([data-orbit-step] with data-from/data-to) fade in and out along the way.
 * The film is encoded with a keyframe on every frame, so seeking is instant.
 * Shared with the GHL runtime (build-ghl transpiles it). Keep it free of imports.
 */
export function initOrbitHero(root: HTMLElement) {
  if (root.dataset.orbitReady) return () => {};
  root.dataset.orbitReady = "1";
  const video = root.querySelector("[data-orbit-video]") as HTMLVideoElement | null;
  const steps = Array.prototype.slice.call(root.querySelectorAll("[data-orbit-step]")) as HTMLElement[];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

  const showSteps = (p: number) => {
    steps.forEach((s) => {
      const on = p >= Number(s.dataset.from || 0) && p <= Number(s.dataset.to || 1);
      s.classList.toggle("is-on", on);
      s.setAttribute("aria-hidden", on ? "false" : "true");
    });
  };

  if (reduced || saveData || !video) {
    root.classList.add("is-static");
    showSteps(0);
    return () => {};
  }

  // Phones and tablets: iOS/Android will not reliably seek a video that never played, so scrub
  // pre-cut frames (sprite sheets) on a canvas instead. Desktop keeps the sharper video.
  const canvas = root.querySelector("[data-orbit-canvas]") as HTMLCanvasElement | null;
  const touch = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024;
  if (canvas && touch && root.dataset.sprites) return spriteMode(root, canvas, showSteps);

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
    if (!ready) return;
    current += (target - current) * 0.18;
    if (Math.abs(target - current) < 0.002) current = target;
    if (!video.seeking && Math.abs(video.currentTime - current) > 1 / 60) video.currentTime = current;
    if (current !== target) raf = requestAnimationFrame(tick);
  };

  const onScroll = () => {
    const p = progress();
    root.style.setProperty("--p", p.toFixed(4));
    showSteps(p);
    target = p * Math.max(0, duration - 0.05);
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const onReady = () => {
    if (ready) return;
    duration = video.duration || 0;
    ready = duration > 0;
    if (ready) root.classList.add("is-ready");
    onScroll();
  };

  video.addEventListener("loadeddata", onReady);
  video.addEventListener("error", () => root.classList.add("is-failed"));
  if (video.readyState >= 2) onReady();
  video.load();

  // iOS Safari only paints a muted video after it has played once
  const unlock = () => {
    const pr = video.play();
    if (pr && pr.then) pr.then(() => video.pause()).catch(() => {});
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

function spriteMode(root: HTMLElement, canvas: HTMLCanvasElement, showSteps: (p: number) => void) {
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
  const sheets: (HTMLImageElement | null)[] = urls.map(() => null);
  let frame = -1;
  let target = 0;
  let raf = 0;

  const draw = (i: number) => {
    const sheet = sheets[Math.floor(i / perSheet)];
    if (!sheet || !ctx) return false;
    const k = i % perSheet;
    ctx.drawImage(sheet, (k % cols) * fw, Math.floor(k / cols) * fh, fw, fh, 0, 0, fw, fh);
    frame = i;
    return true;
  };
  const render = () => {
    raf = 0;
    if (target !== frame) draw(target);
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
    if (!raf) raf = requestAnimationFrame(render);
  };
  const load = (n: number) => {
    if (n >= urls.length) return;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      sheets[n] = img;
      if (n === 0) root.classList.add("is-ready");
      frame = -1;
      onScroll();
      load(n + 1);
    };
    img.onerror = () => { if (n === 0) root.classList.add("is-failed"); };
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
