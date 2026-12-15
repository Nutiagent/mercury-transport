// Builds the GoHighLevel (GHL) export from the prerendered Next.js pages.
// Usage: npm run build && node scripts/build-ghl.mjs
//   ASSET_BASE  where ghl/dist/mercury.css|js are served from (default: jsDelivr from the GitHub repo)
//   MEDIA_BASE  where public/media/* are served from (default: jsDelivr from the GitHub repo)
// Output in ghl/dist/: head.html, head-inline.html, pages/*.html (paste into GHL), preview/*.html (local test).
import fs from "fs";
import path from "path";
import ts from "typescript";

const root = process.cwd();
const app = path.join(root, ".next/server/app");
const out = path.join(root, "ghl/dist");
const REPO = process.env.CDN_REPO || "Nutiagent/mercury-transport@main";
const ASSET_BASE = process.env.ASSET_BASE || `https://cdn.jsdelivr.net/gh/${REPO}/ghl/dist/`;
const MEDIA_BASE = process.env.MEDIA_BASE || `https://cdn.jsdelivr.net/gh/${REPO}/public/media/`;
const PUBLIC_BASE = process.env.PUBLIC_BASE || `https://cdn.jsdelivr.net/gh/${REPO}/public/`;
// The live domain of the GHL site, used in structured data (JSON-LD). Set it before the final export.
const SITE_URL = (process.env.SITE_URL || "https://SINU-DOMEEN.ee").replace(/\/$/, "");
if (!process.env.SITE_URL) console.warn("! SITE_URL not set: JSON-LD uses the placeholder https://SINU-DOMEEN.ee");

// Next route -> GHL page path. GHL website pages use single-level paths.
const pages = [
  { file: "index.html", route: "/", ghl: "/", name: "avaleht" },
  { file: "teenused.html", route: "/teenused", ghl: "/teenused", name: "teenused" },
  { file: "ettevottest.html", route: "/ettevottest", ghl: "/ettevottest", name: "ettevottest" },
  { file: "kontakt.html", route: "/kontakt", ghl: "/kontakt", name: "kontakt" },
  { file: "privaatsus.html", route: "/privaatsus", ghl: "/privaatsus", name: "privaatsus" },
];
// The preview wraps each block like a GHL page does (padded, centered, transformed section + GHL's own unlayered
// CSS), so the tests catch GHL layout clashes locally.
const GHL_SIM_CSS = `<style>.w-full{width:100%}.flex{display:flex}a{color:#188bf6}.c-custom-code a,.c-custom-code a:visited{color:#188bf6}</style>`;
const ghlSim = (body) =>
  `<div class="hl_page-creator--section"><div class="c-section c-wrapper" style="padding:60px 0;transform:translateZ(0)"><div class="inner" style="max-width:1170px;margin:0 auto;padding:0 75px"><div class="c-row"><div class="c-column"><div class="c-custom-code">${body}</div></div></div></div></div></div>`;
// GHL can paint the block before the head CSS arrives. Unstyled, the photos render at full size, and phones
// (notably the WhatsApp and iOS browsers) then zoom the whole page out and keep it zoomed. Keep the block hidden
// and clipped until mercury.css shows it (with a 4 s fallback in case the CSS never loads).
const CRITICAL = `<style>@keyframes mercury-show{to{visibility:visible}}#mercury-root{visibility:hidden;animation:mercury-show 0s 4s forwards;overflow-x:clip;max-width:100vw}#mercury-root img,#mercury-root video{max-width:100%}</style>\n`;
const routeMap = new Map(pages.map((p) => [p.route, p.ghl]));

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=JetBrains+Mono:wght@400..700&display=swap">`;

// Placeholder for the GHL form on the contact page. Replace the comment with the GHL form embed code.
const FORM_SLOT = `<!-- GHL_FORM_START: paste the GHL form embed code here (Sites → Forms → Integrate → Embed) -->
<div class="grid gap-4 border border-dashed border-line p-6 text-bone-dim" data-ghl-form-fallback>
  <p class="label text-steel">Päringuvorm</p>
  <p>Kirjuta meile või helista. Vastame esimesel võimalusel.</p>
  <div class="flex flex-wrap gap-3">
    <a href="tel:+37256855138" class="inline-flex min-h-12 items-center gap-2 bg-signal px-5 font-semibold text-ink">Helista +372 5685 5138</a>
    <a href="mailto:mercuryveod@gmail.com?subject=Hinnap%C3%A4ring" class="inline-flex min-h-12 items-center border border-line px-5 font-semibold text-bone">mercuryveod@gmail.com</a>
  </div>
</div>
<!-- GHL_FORM_END -->`;

/** Returns [start, end) of the element that opens at index i (simple div-depth walk). */
function elementRange(html, i) {
  const re = /<(\/?)div\b[^>]*>/g;
  re.lastIndex = i;
  let depth = 0, m;
  while ((m = re.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return [i, re.lastIndex];
  }
  throw new Error("unbalanced div");
}

function transformBody(html, page) {
  let b = html.slice(html.indexOf("<body"));
  b = b.slice(b.indexOf(">") + 1, b.lastIndexOf("</body>"));
  // drop Next runtime scripts, keep JSON-LD
  b = b.replace(/<script(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/g, "");
  b = b.replace(/<div hidden="">[\s\S]*?<\/div>/, "");
  b = b.replace(/<!--\/?\$-->|<!-- -->/g, "");
  b = b.replace(/<next-route-announcer[\s\S]*?<\/next-route-announcer>/g, "");
  // next/image -> plain image
  b = b.replace(/\s(srcSet|srcset)="\/_next\/image[^"]*"/g, "");
  b = b.replace(/\/_next\/image\?url=%2Fmedia%2F([^&"]+)(&amp;|&)w=\d+(&amp;|&)q=\d+/g, (_, f) => MEDIA_BASE + decodeURIComponent(f));
  b = b.replace(/\ssizes="100vw"/g, "");
  b = b.replace(/(["\s,])\/media\//g, `$1${MEDIA_BASE}`);
  // absolute URLs in JSON-LD: build origin -> live GHL domain and paths
  const origin = (html.match(/"url":"(https?:\/\/[^"/]+)/) || [])[1];
  if (origin) {
    b = b.split(`${origin}/og.jpg`).join(`${PUBLIC_BASE}og.jpg`).split(`${origin}/icon.svg`).join(`${PUBLIC_BASE}icon.svg`);
    b = b.replace(new RegExp(origin.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + "(/[^\"#]*)?", "g"), (m, p = "") => SITE_URL + (routeMap.get(p.replace(/\/$/, "") || "/") ?? p));
  }
  // internal links
  b = b.replace(/href="(\/[^"#?]*)([?#][^"]*)?"/g, (m, p, rest = "") => {
    const t = routeMap.get(p);
    return t ? `href="${t}${rest}"` : m;
  });
  if (page.name === "kontakt") {
    const i = b.indexOf('<div class="mt-10" data-ghl-slot="quote-form"');
    if (i < 0) throw new Error("quote form slot not found");
    const [s, e] = elementRange(b, i);
    b = b.slice(0, s) + `<div class="mt-10" data-ghl-slot="quote-form">\n${FORM_SLOT}\n</div>` + b.slice(e);
  }
  if (page.name === "privaatsus") {
    // Privacy text for the GHL version (owner asked not to name the platform)
    const before = b;
    b = b.replace(/Vormi andmed saadetakse meie serverist[^<]*/, "Vormi andmeid kasutame ainult sinu päringule vastamiseks. Kirjastiilid laaditakse Google Fontsist ning pildid ja videod sisuedastusvõrkudest. Need teenused näevad tehniliselt sinu IP-aadressi.");
    b = b.replace(/Veebileht ei kasuta reklaami- ega jälgimisküpsiseid\.[^<]*/, "Veebileht võib kasutada lehe toimimiseks vajalikke küpsiseid. Reklaami- ega jälgimisküpsiseid me ise ei lisa ja külastusstatistikat praegu ei koguta.");
    if (b === before) throw new Error("privacy text not replaced");
  }
  if (/\/_next\//.test(b)) throw new Error(`${page.name}: leftover /_next/ reference`);
  return `<!-- Mercury Transport · ${page.ghl} · generated by scripts/build-ghl.mjs; do not edit by hand -->\n${CRITICAL}<div id="mercury-root">\n${b.trim()}\n</div>\n`;
}

function meta(html) {
  const get = (re) => (html.match(re) || [])[1] || "";
  return {
    title: get(/<title>([^<]*)<\/title>/),
    description: get(/<meta name="description" content="([^"]*)"/),
  };
}

// jsDelivr refuses a GitHub repo whose files total over 50 MB (403 "Package size exceeded"), which would leave GHL unstyled.
try {
  const { execSync } = await import("child_process");
  const bytes = execSync("git ls-tree -r -l HEAD", { encoding: "utf8" }).split("\n").reduce((n, l) => n + (Number(l.split(/\s+/)[3]) || 0), 0);
  if (bytes > 45 * 1048576) console.warn(`! Repo is ${(bytes / 1048576).toFixed(1)} MB; jsDelivr stops serving it above 50 MB`);
} catch {}
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "pages"), { recursive: true });
fs.mkdirSync(path.join(out, "preview"), { recursive: true });

// CSS: the compiled Tailwind file, minus self-hosted @font-face rules (Google Fonts are used instead)
const index = fs.readFileSync(path.join(app, "index.html"), "utf8");
const cssFiles = [...index.matchAll(/<link rel="stylesheet" href="(\/_next\/[^"]+\.css)"/g)].map((m) => m[1]);
let css = cssFiles.map((f) => fs.readFileSync(path.join(root, ".next", f.replace("/_next/", "")), "utf8")).join("\n");
css = css.replace(/@font-face\s*{[^}]*}/g, "");
// GHL loads its own, unlayered CSS. Tailwind puts utilities in @layer, and any unlayered rule beats a layered one,
// so GHL styles were overriding ours (stretched buttons). Unwrap the layers and scope the utilities and the site's own
// rules under #mercury-root: every scoped rule gains the same ID weight, so their order among themselves is unchanged.
{
  const postcss = (await import("postcss")).default;
  const tree = postcss.parse(css);
  const GLOBAL = /^(:root|html|body|\*|::selection|::backdrop|#mercury-root|\.hl_)/;
  const prefix = (r) => {
    if (r.parent && r.parent.type === "rule") return; // nested rules (&:hover) inherit the parent's scope
    if (r.parent && r.parent.type === "atrule" && /keyframes$/.test(r.parent.name)) return;
    r.selectors = r.selectors.map((sel) => (GLOBAL.test(sel.trim()) ? sel : `#mercury-root ${sel.trim()}`));
  };
  const scope = (node) => (node.type === "rule" ? prefix(node) : node.walkRules(prefix));
  // Only the top-level nodes after the layers are the site's own rules; base/theme stay global.
  for (const n of [...tree.nodes]) {
    if (n.type === "atrule" && n.name === "layer") {
      if (!n.nodes) { n.remove(); continue; }
      if (n.params === "utilities" || n.params === "components") scope(n);
      n.replaceWith(n.nodes);
    } else if (n.type === "rule" || (n.type === "atrule" && (n.name === "media" || n.name === "supports"))) {
      scope(n);
    }
  }
  css = tree.toString();
}
css += `
/* GHL wrapper reset: let the page own the full width */
#mercury-root{visibility:visible!important;animation:none!important}
html,body{overflow-x:clip}
/* GHL (and iOS Safari for phone numbers) colour links blue; give links their own colour back. (1,0,2) beats GHL's
   element and single-id rules but stays below our scoped utilities (1,1,0), so text-* classes still apply. */
html body #mercury-root :where(a,a:link,a:visited,a:hover,a:active,a:focus){color:inherit;text-decoration-color:currentColor;-webkit-tap-highlight-color:transparent}
html body #mercury-root :where(a[href^="tel:"]){color:inherit}
#mercury-root{display:block;width:100%;background:var(--color-ink);color:var(--color-bone)}
.hl_page-preview--content .c-custom-code, .hl_page-preview--content .c-custom-code > div{padding:0!important;margin:0!important;max-width:none!important}
`;
fs.writeFileSync(path.join(out, "mercury.css"), css);
// Shared DOM modules (also used by the Next site): transpile each and expose its init function on window
const shared = [
  ["src/lib/reachMap.ts", "initReachMap", "MercuryReach"],
  ["src/lib/orbitHero.ts", "initOrbitHero", "MercuryOrbit"],
  ["src/lib/heroClock.ts", "initHeroClock", "MercuryClock"],
  ["src/lib/truck3d.ts", "initTruck3d", "MercuryTruck3d"],
  ["src/lib/tilt.ts", "initTilt", "MercuryTilt"],
];
const sharedJs = shared
  .map(([file, fn, global]) => {
    const js = ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS } }).outputText;
    return `/* generated from ${file} */\n(function () {\n  var exports = {};\n${js}\n  window.${global} = exports.${fn};\n})();\n`;
  })
  .join("\n");
fs.writeFileSync(path.join(out, "mercury.js"), sharedJs + fs.readFileSync(path.join(root, "ghl/src/mercury.js"), "utf8"));
const js = fs.readFileSync(path.join(out, "mercury.js"), "utf8");

fs.writeFileSync(
  path.join(out, "head.html"),
  `<!-- Mercury Transport: paste into GHL → Website → Settings → Head tracking code (once, for all pages) -->\n<meta name="format-detection" content="telephone=no">\n${FONTS}\n<link rel="stylesheet" href="${ASSET_BASE}mercury.css">\n<script defer src="${ASSET_BASE}mercury.js"></script>\n`,
);
fs.writeFileSync(
  path.join(out, "head-inline.html"),
  `<!-- Mercury Transport: self-contained alternative to head.html (no CDN for CSS/JS) -->\n${FONTS}\n<style>${css}</style>\n<script>${js}</script>\n`,
);

const report = [];
for (const p of pages) {
  const html = fs.readFileSync(path.join(app, p.file), "utf8");
  const body = transformBody(html, p);
  fs.writeFileSync(path.join(out, "pages", `${p.name}.html`), body);
  const m = meta(html);
  report.push({ page: p.name, path: p.ghl, title: m.title, description: m.description, bytes: body.length });
  // Local preview (serve with scripts/serve-ghl.mjs): same body, local CSS/JS and media
  const local = body.split(MEDIA_BASE).join("/media/");
  fs.writeFileSync(
    path.join(out, "preview", `${p.name}.html`),
    `<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${m.title}</title>${FONTS}<link rel="stylesheet" href="/mercury.css"><script defer src="/mercury.js"></script>${GHL_SIM_CSS}</head><body style="margin:0">${ghlSim(local)}</body></html>`,
  );
}
fs.writeFileSync(path.join(out, "pages.json"), JSON.stringify(report, null, 2));
console.log(report.map((r) => `${r.path.padEnd(22)} ${String(r.bytes).padStart(7)} B  ${r.title}`).join("\n"));
console.log(`\nASSET_BASE ${ASSET_BASE}\nMEDIA_BASE ${MEDIA_BASE}`);
