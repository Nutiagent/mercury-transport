/*
 * Live hero: the stage follows the real light in Tallinn. After dark the hero turns to night
 * (lamps and beacon brighter, darker sky) and the note shows the current Tallinn time.
 * Shared with the GHL runtime (build-ghl transpiles it). Keep it free of imports.
 */
// Approximate local sunrise / sunset in Tallinn per month, in hours (DST included)
const SUN: [number, number][] = [
  [9.1, 15.8], [8.1, 17.0], [7.0, 18.3], [6.4, 20.4], [5.2, 21.5], [4.1, 22.6],
  [4.5, 22.3], [5.7, 21.0], [7.0, 19.5], [8.0, 18.0], [8.3, 16.2], [9.2, 15.4],
];

function tallinnNow() {
  const parts = new Intl.DateTimeFormat("et-EE", { timeZone: "Europe/Tallinn", hour: "2-digit", minute: "2-digit", month: "numeric", hourCycle: "h23" })
    .formatToParts(new Date())
    .reduce((o, p) => ((o[p.type] = p.value), o), {} as Record<string, string>);
  return { h: Number(parts.hour), m: Number(parts.minute), month: Number(parts.month) - 1 };
}

export function initHeroClock(root: HTMLElement) {
  const out = root.querySelector("[data-clock]") as HTMLElement | null;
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
