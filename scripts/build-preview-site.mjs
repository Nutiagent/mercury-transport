// Builds a static preview of the GHL export for GitHub Pages (or any static host under a sub-path).
// Usage: node scripts/build-ghl.mjs && BASE=/mercury-transport/ node scripts/build-preview-site.mjs out-preview
// The preview is marked noindex so it never competes with the real site in search.
import fs from "fs";
import path from "path";
const root = process.cwd();
const out = path.resolve(process.argv[2] || "out-preview");
const BASE = process.env.BASE || "/mercury-transport/";
// FLAT=1: plain files with relative links (index.html, teenused.html, …) that open straight from disk
const FLAT = !!process.env.FLAT;
const dist = path.join(root, "ghl/dist");
const pages = JSON.parse(fs.readFileSync(path.join(dist, "pages.json"), "utf8"));
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(root, "public/media"), path.join(out, "media"), { recursive: true });
fs.copyFileSync(path.join(dist, "mercury.css"), path.join(out, "mercury.css"));
fs.copyFileSync(path.join(dist, "mercury.js"), path.join(out, "mercury.js"));
for (const f of ["og.jpg", "icon.svg"]) fs.copyFileSync(path.join(root, "public", f), path.join(out, f));
const paths = new Set(pages.map((p) => p.path));
for (const p of pages) {
  let html = fs.readFileSync(path.join(dist, "preview", `${p.page}.html`), "utf8");
  const base = FLAT ? "" : BASE;
  const pageUrl = (u) => (FLAT ? (u === "/" ? "index.html" : `${u.slice(1)}.html`) : `${BASE}${u === "/" ? "" : u.slice(1) + "/"}`);
  // Drop the hostile GHL test CSS that build-ghl puts in its local preview (it turns links blue on purpose)
  html = html.replace(/<style>\.w-full\{width:100%\}[^<]*<\/style>/, "");
  html = html.replace(/(href|src)="\/(mercury\.(css|js))"/g, `$1="${base}$2"`);
  html = html.replace(/(["\s,])\/media\//g, `$1${base}media/`);
  html = html.replace(/href="(\/[^"#?]*)([?#][^"]*)?"/g, (m, u, rest = "") => (paths.has(u) ? `href="${pageUrl(u)}${rest}"` : m));
  html = html.replace("<head>", `<head><meta name="robots" content="noindex"><meta name="format-detection" content="telephone=no"><link rel="icon" href="${base}icon.svg">`);
  if (FLAT) {
    fs.writeFileSync(path.join(out, p.path === "/" ? "index.html" : `${p.path.slice(1)}.html`), html);
    continue;
  }
  const dir = p.path === "/" ? out : path.join(out, p.path.slice(1));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
}
if (!FLAT) {
  fs.writeFileSync(path.join(out, ".nojekyll"), "");
  fs.writeFileSync(path.join(out, "404.html"), fs.readFileSync(path.join(out, "index.html"), "utf8"));
}
console.log(`preview built in ${out} for base ${BASE}`);
