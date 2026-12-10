// Checks the GHL export in a browser. Usage: node scripts/serve-ghl.mjs & node scripts/test-ghl.mjs http://localhost:4300 <outDir>
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH || "playwright");
const [base = "http://localhost:4300", out = "."] = process.argv.slice(2);
const results = [], errors = [];
const check = (n, c, x = "") => results.push(`${c ? "PASS" : "FAIL"}  ${n} ${x}`);
const b = await chromium.launch();
// OFFLINE_CDN=1: the Higgsfield CDN is unreachable here, so serve the old local film instead and let the 3D model fail (poster fallback)
const OFFLINE = !!process.env.OFFLINE_CDN;
const stub = (p) => OFFLINE && p.route(/cloudfront\.net/, (r) => {
  const u = r.request().url();
  // redirect to the local server, which answers range requests, so the scroll-scrubbed film can seek
  if (u.endsWith(".mp4")) return r.fulfill({ status: 302, headers: { location: base + "/media/film-720.mp4", "access-control-allow-origin": "*" } });
  if (u.endsWith(".jpg")) return r.fulfill({ path: "public/media/film-poster.jpg", contentType: "image/jpeg" });
  return r.abort();
});
const watch = (p) => { stub(p); p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && !(OFFLINE && /Failed to fetch|ERR_FAILED/.test(m.text())) && errors.push(m.text())); };

// Every page at three widths: renders, no overflow
for (const w of [390, 768, 1440]) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 } });
  for (const r of ["/", "/teenused", "/puksiirabi", "/soidukite-vedu", "/ehitustehnika-vedu", "/haagisveod", "/ettevottest", "/kontakt", "/privaatsus"]) {
    const p = await ctx.newPage(); watch(p);
    const res = await p.goto(base + r, { waitUntil: "networkidle" });
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const font = await p.evaluate(() => document.fonts.check("800 16px Archivo"));
    check(`${w} ${r} loads, no overflow, font`, res.status() === 200 && ov <= 0 && font, `overflow=${ov} font=${font}`);
    if (w !== 768) await p.screenshot({ path: `${out}/${w}${r.replace(/\//g, "_")}.png`, fullPage: r !== "/" });
    await p.close();
  }
  await ctx.close();
}

// Phone: the orbit hero scrubs sprite frames on a canvas (no video seeking on iOS)
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); watch(p);
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.waitForFunction(() => document.querySelector("[data-orbit]").classList.contains("is-ready"), null, { timeout: 30000 }).catch(() => {});
  const ph = await p.evaluate(() => { const r = document.querySelector("[data-orbit]"); const c = r.querySelector("canvas"); return { sprites: r.classList.contains("is-sprites"), ready: r.classList.contains("is-ready"), canvas: !!c && !c.hidden && c.width > 0 && getComputedStyle(c).opacity === "1" }; });
  check("phone orbit hero: sprite canvas ready", ph.sprites && ph.ready && ph.canvas, JSON.stringify(ph));
  await p.evaluate(() => { const r = document.querySelector("[data-orbit]"); scrollTo(0, (r.offsetHeight - innerHeight) * 0.5); }); await p.waitForTimeout(800);
  check("phone orbit hero: scroll switches caption", await p.evaluate(() => [...document.querySelectorAll("[data-orbit-step]")][1].classList.contains("is-on")));
  await ctx.close();
}

// Desktop interactions
{
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); watch(p);
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.waitForTimeout(2800);
  check("orbit hero: poster loaded", await p.evaluate(() => { const i = document.querySelector("[data-orbit] .orbit-poster"); return i.complete && i.naturalWidth > 0; }));
  check("orbit hero: h1 + call button visible", await p.evaluate(() => { const s = document.querySelector("[data-orbit-step]"); return s.classList.contains("is-on") && !!s.querySelector("h1") && !!s.querySelector("a[href^='tel:']"); }));
  await p.waitForFunction(() => document.querySelector("[data-orbit]").classList.contains("is-ready"), null, { timeout: 30000 }).catch(() => {});
  check("orbit hero: film ready", await p.evaluate(() => document.querySelector("[data-orbit]").classList.contains("is-ready")));
  await p.evaluate(() => { const r = document.querySelector("[data-orbit]"); scrollTo(0, (r.offsetHeight - innerHeight) * 0.5); }); await p.waitForTimeout(1200);
  const mid = await p.evaluate(() => { const r = document.querySelector("[data-orbit]"); const v = r.querySelector("video"); const on = [...r.querySelectorAll("[data-orbit-step]")].map((s) => s.classList.contains("is-on")); return { t: v.currentTime, d: v.duration, on }; });
  check("orbit hero: scroll turns the truck + caption", mid.t > mid.d * 0.3 && mid.t < mid.d * 0.7 && !mid.on[0] && mid.on[1], JSON.stringify(mid));
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
  // film band
  await p.locator("[data-filmband]").scrollIntoViewIfNeeded();
  await p.waitForFunction(() => { const v = document.querySelector("[data-filmband-video]"); return v && !v.paused && v.currentTime > 0.3; }, null, { timeout: 30000 }).catch(() => {});
  check("film band plays when on screen", await p.evaluate(() => !document.querySelector("[data-filmband-video]").paused));
  await p.locator("[data-filmband-toggle]").click();
  check("film band pause button", await p.evaluate(() => document.querySelector("[data-filmband-video]").paused));
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  // 3D truck
  await p.locator("[data-truck3d]").scrollIntoViewIfNeeded();
  await p.waitForFunction(() => { const r = document.querySelector("[data-truck3d]"); return r.classList.contains("is-loaded") || r.classList.contains("is-failed"); }, null, { timeout: 30000 }).catch(() => {});
  const t3 = await p.evaluate(() => { const r = document.querySelector("[data-truck3d]"); const poster = r.querySelector(".truck3d-poster"); return { mv: !!r.querySelector("model-viewer"), loaded: r.classList.contains("is-loaded"), failed: r.classList.contains("is-failed"), poster: poster && getComputedStyle(poster).opacity !== "0" && poster.naturalWidth > 0 }; });
  check("3d: viewer built, model shown or photo fallback", t3.mv && (t3.loaded || (t3.failed && t3.poster)), JSON.stringify(t3));
  if (t3.loaded) { await p.locator("[data-truck3d] [data-view='side']").click(); await p.waitForTimeout(400); check("3d: view button turns the truck", await p.evaluate(() => document.querySelector("[data-truck3d] model-viewer").getCameraOrbit().theta) !== null); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  // reach map
  await p.locator("[data-reach]").scrollIntoViewIfNeeded(); await p.waitForTimeout(3200);
  check("reach map: demo drive to Tartu", (await p.locator("[data-route]").getAttribute("d"))?.startsWith("M") && (await p.locator("[data-km]").innerText()) === "190");
  await p.locator("[data-town][data-name='Kuressaare']").click(); await p.waitForTimeout(3000);
  check("reach map: town button + ferry note", (await p.locator("[data-place]").innerText()) === "Kuressaare" && (await p.locator("[data-note]").innerText()).includes("praami"));
  const mb = await p.locator(".reach-map").boundingBox();
  await p.mouse.click(mb.x + mb.width * 0.62, mb.y + mb.height * 0.45); await p.waitForTimeout(3000);
  check("reach map: click on map", (await p.locator("[data-place]").innerText()) !== "Kuressaare" && Number(await p.locator("[data-km]").innerText()) > 50);
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  // tabs
  await p.focus("[role=tab][aria-selected=true]");
  await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown");
  check("tabs: arrow keys", (await p.locator("[role=tab][aria-selected=true]").innerText()).toLowerCase().includes("ehitustehnika"));
  check("tabs: one visible panel, correct link", (await p.locator("[role=tabpanel]:not([hidden])").count()) === 1 && (await p.locator("[role=tabpanel]:not([hidden]) a", { hasText: "Loe lähemalt" }).getAttribute("href")) === "/ehitustehnika-vedu");
  // chapters
  await p.evaluate(() => { const el = document.querySelector("li[data-index='2']"); scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * 0.3); });
  await p.waitForTimeout(1500);
  check("chapters switch on scroll", await p.evaluate(() => { const ph = [...document.querySelectorAll("[data-sticky-photo]")]; return ph[2].classList.contains("opacity-100") && ph.filter((x) => x.classList.contains("opacity-100")).length === 1; }));
  check("chapter photo loaded", await p.evaluate(() => { const i = document.querySelectorAll("[data-sticky-photo] img")[2]; return i.complete && i.naturalWidth > 0; }));
  check("header turns solid on scroll", await p.evaluate(() => document.querySelector("header").classList.contains("backdrop-blur-xl")));
  await p.screenshot({ path: `${out}/chapters.png` });
  // fleet pins
  await p.locator("[data-fleet]").scrollIntoViewIfNeeded();
  await p.locator("[data-fleet-pin='0']").first().click();
  check("fleet: pin opens its card", (await p.locator("[data-fleet-panel]:not([hidden]) h3").innerText()).includes("Volvo"));
  await p.locator("[data-fleet-tab='3']").click();
  check("fleet: tab opens its card", (await p.locator("[data-fleet-panel]:not([hidden]) h3").innerText()).includes("Jeep") && (await p.locator("[data-fleet-panel]:not([hidden])").count()) === 1);
  await p.waitForTimeout(2000);
  check("fleet: photos load", await p.evaluate(() => [...document.querySelectorAll("[data-fleet] img")].filter((i) => i.offsetParent).every((i) => i.complete && i.naturalWidth > 0)));
  await p.close();
}
// Mobile menu
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); watch(p);
  await p.goto(base + "/teenused", { waitUntil: "networkidle" });
  await p.click("button[aria-controls=mobiilimenyy]");
  check("menu opens", await p.locator("#mobiilimenyy").isVisible());
  await p.keyboard.press("Escape");
  check("Escape closes menu", !(await p.locator("#mobiilimenyy").isVisible()));
  await p.click("button[aria-controls=mobiilimenyy]");
  await p.locator("#mobiilimenyy a", { hasText: "Kontakt" }).click();
  await p.waitForURL("**/kontakt");
  check("menu link navigates", true);
  check("form slot has fallback", await p.locator("[data-ghl-form-fallback]").isVisible());
  await p.close();
}
// Reduced motion
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const p = await ctx.newPage(); watch(p);
  await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(2000);
  check("reduced motion: no scroll parallax", await p.evaluate(() => !document.querySelector("[data-orbit]").style.getPropertyValue("--p")));
  check("reduced motion: film does not autoplay", await p.evaluate(() => [...document.querySelectorAll("video")].every((v) => v.paused)));
  await ctx.close();
}
await b.close();
console.log(results.join("\n"));
console.log(errors.length ? "CONSOLE ERRORS:\n" + [...new Set(errors)].join("\n") : "No console errors");
