/*
 * Subtle 3D tilt: elements with [data-tilt] lean towards the mouse pointer.
 * Mouse only (no touch), off with reduced motion. Shared with the GHL runtime (build-ghl transpiles it).
 * Keep it free of imports.
 */
export function initTilt(scope: ParentNode = document) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const els = Array.prototype.slice.call(scope.querySelectorAll("[data-tilt]:not([data-tilt-ready])")) as HTMLElement[];
  els.forEach((el) => {
    el.setAttribute("data-tilt-ready", "1");
    const max = Number(el.dataset.tilt) || 6;
    let raf = 0;
    const set = (rx: number, ry: number, gx: number, gy: number) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
        el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
        el.style.setProperty("--gx", `${gx.toFixed(1)}%`);
        el.style.setProperty("--gy", `${gy.toFixed(1)}%`);
      });
    };
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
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
