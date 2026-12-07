/*
 * 3D truck viewer: our red Volvo as a GLB model (made from the owner's photo) in a <model-viewer> element.
 * The model-viewer library (≈1 MB) and the model load only when the section comes near the screen.
 * Scrolling turns the truck; once the visitor drags it, they are in control. View buttons jump to a side.
 * Plain DOM code with no imports: Next uses it from Truck3D.tsx, build-ghl transpiles it into mercury.js.
 */

type MV = HTMLElement & { cameraOrbit: string; jumpCameraToGoal?: () => void };

const VIEWS: Record<string, string> = {
  front: "-60deg 80deg auto",
  side: "0deg 82deg auto",
  back: "120deg 78deg auto",
  top: "-50deg 35deg auto",
};

function loadLib(src: string) {
  const w = window as Window & { __mvLoading?: Promise<void> };
  if (customElements.get("model-viewer")) return Promise.resolve();
  if (!w.__mvLoading) {
    w.__mvLoading = new Promise<void>((resolve, reject) => {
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

export function initTruck3d(root: HTMLElement) {
  if (root.dataset.ready) return () => {};
  root.dataset.ready = "1";
  const stage = root.querySelector("[data-truck3d-stage]") as HTMLElement;
  const viewBtns = Array.prototype.slice.call(root.querySelectorAll("[data-view]")) as HTMLButtonElement[];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ac = new AbortController();
  const opt = { signal: ac.signal };
  let mv: MV | null = null;
  let userDriven = false;
  let raf = 0;

  const setView = (name: string) => {
    viewBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === name)));
    if (mv && VIEWS[name]) mv.cameraOrbit = VIEWS[name];
  };

  const onScroll = () => {
    if (!mv || userDriven || reduced) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (!mv) return;
      const r = root.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight + r.height)));
      const theta = -110 + p * 140;
      const phi = 84 - Math.sin(p * Math.PI) * 10;
      mv.cameraOrbit = `${theta.toFixed(1)}deg ${phi.toFixed(1)}deg auto`;
    });
  };

  const build = () => {
    const el = document.createElement("model-viewer") as MV;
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
      const d = (e as CustomEvent<{ source: string }>).detail;
      if (d && d.source === "user-interaction") {
        userDriven = true;
        viewBtns.forEach((b) => b.setAttribute("aria-pressed", "false"));
      }
    });
    stage.appendChild(el);
    mv = el;
  };

  viewBtns.forEach((b) =>
    b.addEventListener(
      "click",
      () => {
        userDriven = true;
        setView(b.dataset.view || "front");
      },
      opt,
    ),
  );
  window.addEventListener("scroll", onScroll, { passive: true, signal: ac.signal });

  const io = new IntersectionObserver(
    (es) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      loadLib(root.dataset.lib || "")
        .then(build)
        .catch(() => root.classList.add("is-failed"));
    },
    { rootMargin: "600px 0px" },
  );
  io.observe(root);

  return () => {
    ac.abort();
    io.disconnect();
    cancelAnimationFrame(raf);
    if (mv) mv.remove();
    mv = null;
    root.classList.remove("is-loaded");
    delete root.dataset.ready;
  };
}
