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
  if (u.endsWith(".mp4")) return r.fulfill({ status: 302, headers: { location: base + "/media/hq-film-720.mp4", "access-control-allow-origin": "*" } });
  if (u.endsWith(".jpg")) return r.fulfill({ path: "public/media/hq-film-poster.jpg", contentType: "image/jpeg" });
  return r.abort();
});
const watch = (p) => { stub(p); p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && !(OFFLINE && /Failed to fetch|ERR_FAILED/.test(m.text())) && errors.push(m.text())); };

// Every page at three widths: renders, no overflow
for (const w of [390, 768, 1440]) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 } });
  for (const r of ["/", "/teenused", "/ettevottest", "/kontakt", "/privaatsus"]) {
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

// Desktop interactions
{
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); watch(p);
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.waitForTimeout(2800);
  await p.waitForTimeout(2800);
  check("GHL frame: page fills the full window width", await p.evaluate(() => { const r = document.getElementById("mercury-root").getBoundingClientRect(); return r.left === 0 && Math.abs(r.width - document.documentElement.clientWidth) < 1; }));
  check("GHL frame: hero buttons are not stretched", await p.evaluate(() => [...document.querySelectorAll("[data-film-hero] .flex-wrap > a")].every((a) => a.getBoundingClientRect().width < 500)));
  await p.evaluate(() => window.scrollTo(0, 1200)); await p.waitForTimeout(300);
  check("GHL frame: header stays at the top of the window", await p.evaluate(() => Math.abs(document.querySelector("header").getBoundingClientRect().top) < 1));
  await p.evaluate(() => window.scrollTo(0, 0));
  check("GHL frame: no blue GHL link colour", await p.evaluate(() => [...document.querySelectorAll("#mercury-root a")].every((a) => getComputedStyle(a).color !== "rgb(24, 139, 246)")));
  check("hero: brand film first, with h1 and call", await p.evaluate(() => { const h = document.querySelector("main [data-filmband], [data-filmband]"); return h.hasAttribute("data-film-hero") && !!h.querySelector("h1") && !!h.querySelector("a[href^='tel:']") && h.querySelector("video").dataset.srcDesktop.includes("hq-film-1080"); }));
  await p.waitForFunction(() => { const v = document.querySelector("[data-film-hero] video"); return v && !v.paused && v.currentTime > 0.3; }, null, { timeout: 30000 }).catch(() => {});
  check("hero: film plays at once", await p.evaluate(() => !document.querySelector("[data-film-hero] video").paused));
  check("hero: live Tallinn clock", await p.evaluate(() => document.querySelector("[data-film-hero]").classList.contains("is-live") && /Tallinnas on kell \d\d:\d\d/.test(document.querySelector("[data-clock]").textContent)));
  // film band
  await p.locator("[data-filmband]").first().scrollIntoViewIfNeeded();
  await p.waitForFunction(() => { const v = document.querySelector("[data-filmband-video]"); return v && !v.paused && v.currentTime > 0.3; }, null, { timeout: 30000 }).catch(() => {});
  check("film band plays when on screen", await p.evaluate(() => !document.querySelector("[data-filmband-video]").paused));
  await p.locator("[data-filmband-toggle]").first().click();
  check("film band pause button", await p.evaluate(() => document.querySelector("[data-filmband-video]").paused));
  check("home has brand film (top) + Volvo film (below)", await p.evaluate(() => { const v = [...document.querySelectorAll("[data-filmband-video]")]; return v.length === 2 && v[0].dataset.srcDesktop.includes("film-1080") && v[1].dataset.srcDesktop.includes("8f59316f"); }));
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
  // chapters
  await p.goto(base + "/", { waitUntil: "networkidle" });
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
// Service details open from a hash link
{
  const p = await b.newPage(); watch(p);
  await p.goto(base + "/teenused#puksiirabi", { waitUntil: "networkidle" });
  check("teenused#puksiirabi opens its details", await p.evaluate(() => document.querySelector("#puksiirabi [data-service-details]")?.open === true));
  check("other services stay closed", await p.evaluate(() => document.querySelector("#haagisveod [data-service-details]")?.open === false));
  await p.close();
}
// Reduced motion
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const p = await ctx.newPage(); watch(p);
  await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(2000);
  check("reduced motion: film does not autoplay", await p.evaluate(() => [...document.querySelectorAll("video")].every((v) => v.paused)));
  await ctx.close();
}
await b.close();
console.log(results.join("\n"));
console.log(errors.length ? "CONSOLE ERRORS:\n" + [...new Set(errors)].join("\n") : "No console errors");
