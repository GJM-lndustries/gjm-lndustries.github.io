// E2E SEO fase 1: enlaces de la portada, logo/«Inicio», acordeones en el HTML prerenderizado, sitemap y JSON-LD.
// BASE = servidor con dist (ghpages-server en 4173 por defecto). DIST = carpeta del build. SHOTS = capturas.
import { fileURLToPath } from "node:url";
import { readFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
const ROOT_DIR = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const DIST = process.env.DIST || `${ROOT_DIR}/dist`;
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const BASE = process.env.BASE || "http://127.0.0.1:4173";
const SHOTS = process.env.SHOTS;
let pass = 0, fail = 0; const errors = [];
const check = (n, ok, extra = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${extra ? " — " + extra : ""}`); };
const html = p => readFileSync(`${DIST}/${p === "/" ? "" : p.replace(/^\//, "") + "/"}index.html`, "utf8");
const hrefs = h => [...h.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m => m[1]);
const strip = h => h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");

// 1) HTML prerenderizado (lo que ve un buscador sin ejecutar JS)
const home = html("/");
const hh = hrefs(home);
for (const l of ["/matematicas", "/lectura", "/ciencias", "/sociales", "/ingles", "/cuando-y-cuanto-cuesta", "/lo-que-mas-pesa"]) {
  check(`portada prerenderizada enlaza a ${l}`, hh.includes(l));
}
for (const p of ["/practica", "/simulacro", "/matematicas", "/glosario", "/cuando-y-cuanto-cuesta"]) {
  const h = html(p);
  check(`${p}: logo y «Inicio» públicos apuntan a «/»`, hrefs(h).filter(x => x === "/").length >= 3 && !/<a [^>]*href="\/inicio"[^>]*aria-label="ProICFES/.test(h));
}
const glos = html("/glosario");
const nGlos = (glos.match(/Definición técnica:/g) || []).length;
check("glosario: las 47 definiciones están en el HTML", nGlos === 47, String(nGlos));
check("glosario: los paneles cerrados van ocultos (aria-hidden) en el HTML", (glos.match(/data-open="false"/g) || []).length === 47);
const tips = html("/tips");
check("tips: el contenido de los consejos está en el HTML", /descart/i.test(strip(tips)) && (tips.match(/data-open="false"/g) || []).length >= 20);
const cuesta = strip(html("/cuando-y-cuanto-cuesta"));
check("cuándo y cuánto cuesta: tarifas 2027 y fuente en el HTML", /\$75\.000/.test(cuesta) && /\$677\.000/.test(cuesta) && /Resolución 000566/.test(cuesta) && /\$338\.000/.test(cuesta));
const sm = readFileSync(`${DIST}/sitemap.xml`, "utf8");
const lastmods = [...sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(m => m[1]);
check("sitemap: cada URL tiene lastmod en formato AAAA-MM-DD", lastmods.length === (sm.match(/<loc>/g) || []).length && lastmods.every(d => /^\d{4}-\d{2}-\d{2}$/.test(d)));
check("sitemap: el lastmod no es el mismo en todas las rutas", new Set(lastmods).size > 1, [...new Set(lastmods)].join(", "));
check("sitemap: ninguna fecha futura", lastmods.every(d => d <= new Date().toISOString().slice(0, 10)));
const ld = JSON.parse(home.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)[1]);
const org = ld["@graph"].find(n => n["@type"] === "Organization");
check("JSON-LD: Organization con logo y sameAs de GitHub", org.logo?.url === "https://proicfes.com.co/icon-512.png" && JSON.stringify(org.sameAs) === '["https://github.com/GJM-lndustries"]');
for (const p of ["/", "/practica", "/simulacro", "/cuando-y-cuanto-cuesta", "/lo-que-mas-pesa", "/curso", "/glosario", "/tips"]) {
  const h = html(p);
  const t = h.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, "&");
  const d = h.match(/<meta name="description" content="([^"]*)"/)[1];
  check(`${p}: title ≤60 y description ≤155 en el HTML`, t.length <= 60 && d.length <= 155, `${t.length}/${d.length}`);
}

// 2) Navegador
const b = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const CONSENT = { version: 1, date: "2026-10-01T00:00:00.000Z", necessary: true, analytics: false, ads: false };
async function ctx({ progress, mobile = false } = {}) {
  const c = await b.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block" });
  await c.addInitScript(([cs, p]) => {
    localStorage.setItem("proicfes_consent", JSON.stringify(cs));
    localStorage.setItem("proicfes_install_dismissed", String(Date.now()));
    if (p && !sessionStorage.getItem("seeded")) { localStorage.setItem("proicfes_progress", JSON.stringify(p)); sessionStorage.setItem("seeded", "1"); }
  }, [CONSENT, progress ?? null]);
  const page = await c.newPage();
  page.on("pageerror", e => errors.push(`${page.url()}: ${e.message}`));
  page.on("console", m => m.type() === "error" && !/404/.test(m.text()) && errors.push(`${page.url()}: ${m.text()}`));
  return { c, page };
}
async function shot(page, name, full = true) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full }); }

{ // visitante nuevo
  const { c, page } = await ctx();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const area = page.getByRole("link", { name: /Matemáticas/ }).first();
  check("portada: tarjeta de área visible", await area.isVisible());
  await area.click();
  await page.waitForURL(/\/matematicas$/);
  check("portada → /matematicas", new URL(page.url()).pathname === "/matematicas");
  const logo = page.locator("aside a", { hasText: "ProICFES" }).first();
  check("visitante: el logo de una página interna lleva a «/»", (await logo.getAttribute("href")) === "/");
  check("visitante: «Inicio» del menú lleva a «/»", (await page.locator("aside nav a", { hasText: /^Inicio$/ }).first().getAttribute("href")) === "/");
  await logo.click();
  await page.waitForURL(u => u.pathname === "/");
  check("clic en el logo vuelve a la portada", (await page.getByRole("heading", { level: 1 }).count()) === 1 && (await page.getByText("Estudia por área").count()) === 1);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await shot(page, "portada-escritorio");
  await c.close();
}
{ // con progreso: el tablero sigue accesible
  const { c, page } = await ctx({ progress: { totalXp: 50, completedLessons: ["x"], hasCompletedOnboarding: true } });
  await page.goto(BASE + "/practica", { waitUntil: "networkidle" });
  const logo = page.locator("aside a", { hasText: "ProICFES" }).first();
  const inicio = page.locator("aside nav a", { hasText: /^Inicio$/ }).first();
  const lh = await logo.getAttribute("href"), ih = await inicio.getAttribute("href");
  check("con progreso: logo e «Inicio» llevan al tablero /inicio", lh === "/inicio" && ih === "/inicio", `${lh} ${ih}`);
  await c.close();
}
{ // acordeón del glosario: oculto al cargar, visible al abrir, sin romper el diseño
  const { c, page } = await ctx({ mobile: true });
  await page.goto(BASE + "/glosario", { waitUntil: "networkidle" });
  const panelId = await page.getByRole("button", { expanded: false }).first().getAttribute("aria-controls");
  const btn = page.locator(`[aria-controls="${panelId}"]`);
  const panel = page.locator(`[id="${panelId}"]`);
  check("glosario: panel cerrado no es visible", !(await panel.isVisible()));
  await btn.click();
  await page.waitForTimeout(500);
  check("glosario: al abrir se ve la definición", (await panel.isVisible()) && /definición técnica/i.test(await panel.innerText()));
  check("glosario: aria-expanded cambia a true", (await btn.getAttribute("aria-expanded")) === "true");
  await shot(page, "glosario-abierto-movil", false);
  await btn.click();
  await page.waitForTimeout(500);
  check("glosario: al cerrar vuelve a ocultarse", !(await panel.isVisible()));
  await page.goto(BASE + "/tips", { waitUntil: "networkidle" });
  const tpId = await page.getByRole("button", { expanded: false }).first().getAttribute("aria-controls");
  await page.locator(`[aria-controls="${tpId}"]`).click();
  await page.waitForTimeout(500);
  const tp = page.locator(`[id="${tpId}"]`);
  check("tips: al abrir la sección se ven los consejos", await tp.isVisible());
  const innerId = await tp.getByRole("button", { expanded: false }).first().getAttribute("aria-controls");
  await page.locator(`[aria-controls="${innerId}"]`).click();
  await page.waitForTimeout(500);
  check("tips: se abre un consejo", await page.locator(`[id="${innerId}"]`).isVisible());
  await shot(page, "tips-abierto-movil", false);
  await c.close();
}
{ // capturas de las páginas tocadas
  const { c, page } = await ctx();
  await page.goto(BASE + "/cuando-y-cuanto-cuesta", { waitUntil: "networkidle" });
  await shot(page, "cuando-y-cuanto-cuesta-escritorio");
  await c.close();
}
await b.close();
check("sin errores de consola ni de página", errors.length === 0, errors.slice(0, 3).join(" | "));
console.log(`\nSEO fase 1: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
