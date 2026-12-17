// E2E gamificación: reto diario de 5 preguntas (mismas para todos), resultado, racha y progreso por área.
// BASE = servidor con dist (4173). SHOTS = carpeta de capturas (opcional).
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const BASE = process.env.BASE || "http://127.0.0.1:4173";
const SHOTS = process.env.SHOTS;
let pass = 0, fail = 0; const errors = [];
const check = (n, ok, extra = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${extra ? " — " + extra : ""}`); };
const CONSENT = { version: 1, date: "2026-10-01T00:00:00.000Z", necessary: true, analytics: false, ads: false };
const b = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--disable-dev-shm-usage"] });

async function ctx(mobile = true) {
  const c = await b.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, serviceWorkers: "block" });
  await c.clock.install({ time: new Date("2026-12-17T15:00:00-05:00") });
  await c.addInitScript(cs => {
    localStorage.setItem("proicfes_consent", JSON.stringify(cs));
    localStorage.setItem("proicfes_install_dismissed", String(Date.now()));
  }, CONSENT);
  const page = await c.newPage();
  page.on("pageerror", e => errors.push(`${page.url()}: ${e.message}`));
  page.on("console", m => m.type() === "error" && !/404/.test(m.text()) && errors.push(`${page.url()}: ${m.text()}`));
  return { c, page };
}
async function shot(page, name, full = false) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full }); }

async function play(page, pick) {
  const seen = [];
  for (let i = 0; i < 5; i++) {
    const opts = page.locator('[aria-label="Opciones de respuesta"] button:not([disabled])');
    await opts.first().waitFor();
    seen.push((await page.locator("main").innerText()).slice(0, 0) + (await page.locator('[aria-label="Opciones de respuesta"]').innerText()));
    const n = await opts.count();
    await opts.nth(pick(i, n)).click();
    await page.getByTestId("reto-diario-siguiente").click();
  }
  return seen;
}

// 1) Inicio muestra la entrada, la racha, el protector y el progreso por área
{
  const { c, page } = await ctx();
  await page.goto(BASE + "/inicio", { waitUntil: "networkidle" });
  check("inicio: tarjeta del reto diario", await page.getByTestId("reto-diario-card").isVisible());
  check("inicio: racha visible", await page.getByTestId("racha-chip").isVisible());
  check("inicio: protector de racha visible", /Protector de racha/.test(await page.getByTestId("protector-chip").innerText()));
  const areas = page.getByTestId("progreso-areas");
  check("inicio: progreso por área con 5 barras", (await areas.getByRole("progressbar").count()) === 5);
  check("inicio: meta semanal visible", await page.getByTestId("semana").isVisible());
  const txt = await page.locator("main").innerText();
  check("inicio: sin mensajes de culpa", !/perdiste|vas a perder|no pierdas|abandonaste/i.test(txt));
  await shot(page, "01-inicio-movil", true);
  await c.close();
}

// 2) Dos estudiantes distintos reciben las mismas preguntas el mismo día
const runs = [];
for (const who of ["a", "b"]) {
  const { c, page } = await ctx();
  await page.goto(BASE + "/reto-diario", { waitUntil: "networkidle" });
  check(`[${who}] reto diario abre con «Pregunta 1 de 5»`, /Pregunta 1 de 5/.test(await page.getByTestId("reto-diario-progreso").innerText()));
  if (who === "a") await shot(page, "02-reto-diario-movil");
  const seen = await play(page, (i, n) => (who === "a" ? 0 : n - 1));
  runs.push(seen);
  await page.getByTestId("reto-diario-resultado").waitFor();
  const res = await page.getByTestId("reto-diario-resultado").innerText();
  check(`[${who}] muestra el resultado sobre 5`, /Acertaste\s+\d\s+de 5/.test(res), res.split("\n")[0]);
  check(`[${who}] muestra el repaso con explicación de las 5 preguntas`, (await page.getByTestId("reto-diario-repaso").count()) === 5);
  if (who === "a") {
    await shot(page, "03-reto-diario-resultado-movil", true);
    const streak = JSON.parse(await page.evaluate(() => localStorage.getItem("proicfes_progress")) || "{}").streakState;
    check("terminar el reto diario cumple el día de la racha", streak?.today?.completed === true && streak?.current >= 1, JSON.stringify({ c: streak?.current, d: streak?.today?.completed }));
    const saved = JSON.parse(await page.evaluate(() => localStorage.getItem("proicfes_reto_diario")) || "{}");
    check("el resultado queda guardado en el dispositivo", saved.finished === true && saved.history?.length === 1);
    await page.reload({ waitUntil: "networkidle" });
    check("al recargar sigue mostrando el resultado de hoy", (await page.getByTestId("reto-diario-resultado").count()) === 1);
    await page.goto(BASE + "/inicio", { waitUntil: "networkidle" });
    check("inicio: la tarjeta dice que el reto de hoy está terminado", /terminado/.test(await page.getByTestId("reto-diario-enlace").innerText()));
  }
  await c.close();
}
check("dos estudiantes distintos ven las mismas 5 preguntas el mismo día", JSON.stringify(runs[0]) === JSON.stringify(runs[1]));

// 3) Escritorio
{
  const { c, page } = await ctx(false);
  await page.goto(BASE + "/inicio", { waitUntil: "networkidle" });
  check("escritorio: inicio con reto diario y progreso por área", (await page.getByTestId("reto-diario-card").isVisible()) && (await page.getByTestId("progreso-areas").isVisible()));
  await c.close();
}
await b.close();
check("sin errores de consola ni de página", errors.length === 0, errors.slice(0, 3).join(" | "));
console.log(`\nGamificación: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
