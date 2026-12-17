// E2E: modo cuadernillo (/cuadernillo), botón de Google en /cuenta y precio del plan.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const BASE = process.env.BASE || "http://127.0.0.1:4173";
const SHOTS = process.env.SHOTS;
let pass = 0, fail = 0; const errors = [];
const check = (n, ok, extra = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${extra ? " — " + extra : ""}`); };
const CONSENT = { version: 1, date: "2026-10-01T00:00:00.000Z", necessary: true, analytics: false, ads: false };
const b = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
async function ctx(mobile) {
  const c = await b.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 900 }, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block" });
  await c.addInitScript(cs => { localStorage.setItem("proicfes_consent", JSON.stringify(cs)); localStorage.setItem("proicfes_install_dismissed", String(Date.now())); }, CONSENT);
  const page = await c.newPage();
  page.on("pageerror", e => errors.push(`${page.url()}: ${e.message}`));
  page.on("console", m => m.type() === "error" && !/404/.test(m.text()) && errors.push(`${page.url()}: ${m.text()}`));
  return { c, page };
}
async function shot(page, name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${name}.png` }); }

// Enlaces
for (const [ruta, mobile] of [["/inicio", true], ["/practica", true], ["/simulacro", false]]) {
  const { c, page } = await ctx(mobile);
  await page.goto(BASE + ruta, { waitUntil: "networkidle" });
  const l = page.getByTestId("enlace-cuadernillo");
  check(`${ruta}: enlace «Modo cuadernillo (hoja de respuestas)»`, (await l.count()) >= 1 && /Modo cuadernillo \(hoja de respuestas\)/.test(await l.first().innerText()));
  await c.close();
}

// Escritorio: cuadernillo + hoja lado a lado
{
  const { c, page } = await ctx(false);
  const resp = await page.goto(BASE + "/cuadernillo", { waitUntil: "networkidle" });
  check("/cuadernillo responde 200 y es noindex", resp.status() === 200 && (await page.getAttribute('meta[name="robots"]', "content")).startsWith("noindex"));
  check("encabezado de simulación, sin suplantar al ICFES", /Simulacro en papel · Cuadernillo ProICFES/.test(await page.locator("h1").innerText()) && /no afiliado al ICFES oficial/i.test(await page.locator("h1").locator("xpath=ancestor::header[1]").innerText()));
  const bg = await page.evaluate(() => { const el = document.querySelector('[style*="FAF8F3"], [style*="faf8f3"]'); return el ? getComputedStyle(el).backgroundColor : ""; });
  check("fondo papel marfil #FAF8F3", bg === "rgb(250, 248, 243)", bg);
  await page.getByTestId("cuadernillo-empezar").click();
  await page.getByTestId("cuadernillo-pregunta").waitFor();
  check("sesión corta: 10 filas en la hoja", (await page.getByTestId("hoja-fila").count()) === 10);
  check("escritorio: cuadernillo y hoja visibles a la vez", (await page.getByTestId("cuadernillo-panel").isVisible()) && (await page.getByTestId("hoja-panel").isVisible()));
  check("reloj sobrio visible", /Tiempo restante:\s*1[45]:\d\d/.test(await page.getByTestId("cuadernillo-reloj").innerText()));
  // marcar la primera burbuja de las filas 1, 2 y 3 desde la hoja
  for (const i of [0, 1, 2]) await page.getByTestId("hoja-fila").nth(i).locator("button[aria-pressed]").first().click();
  check("conteo de marcadas: 3 de 10", /Marcadas:\s*3\s*de 10/.test(await page.getByTestId("cuadernillo-marcadas").innerText()), await page.getByTestId("cuadernillo-marcadas").innerText());
  const filledBtn = page.getByTestId("hoja-fila").nth(0).locator('button[aria-pressed="true"]').first();
  await page.mouse.move(0, 0); // quitar el hover del clic anterior
  await page.waitForTimeout(500); // dejar terminar la transición de color
  const filled = await filledBtn.evaluate(el => getComputedStyle(el).backgroundColor);
  const rgb = (filled.match(/\d+/g) || []).map(Number);
  check("la burbuja marcada se rellena en tono grafito oscuro", rgb.length >= 3 && Math.max(...rgb.slice(0, 3)) < 100 && (await page.getByTestId("hoja-fila").nth(0).locator('button[aria-pressed="true"]').count()) === 1, filled);
  // saltar a la pregunta 5 tocando su fila
  await page.getByRole("button", { name: "Ir a la pregunta 5" }).click();
  check("tocar una fila de la hoja lleva a esa pregunta", /Pregunta 5 de 10/i.test(await page.getByTestId("cuadernillo-panel").innerText()));
  await shot(page, "01-cuadernillo-escritorio");
  await page.getByTestId("entregar-hoja").click();
  check("confirmación si quedan preguntas en blanco", /quedan 7 preguntas en blanco/.test(await page.getByRole("dialog").innerText()));
  await page.getByTestId("confirmar-entrega").click();
  await page.getByTestId("cuadernillo-resultado").waitFor();
  const res = await page.getByTestId("cuadernillo-resultado").innerText();
  check("resultado: total, tiempo usado y desglose por área", /de 10 correctas/.test(res) && /Tiempo usado/.test(res) && /En blanco: 7/.test(res) && (await page.locator("table tbody tr").count()) >= 1, res.split("\n").slice(0, 3).join(" | "));
  await page.getByTestId("cuadernillo-revision").first().waitFor({ timeout: 10000 }).catch(() => {});
  check("revisión pregunta por pregunta con explicación", (await page.getByTestId("cuadernillo-revision").count()) === 10 && (await page.getByTestId("cuadernillo-revision").getByText("Explicación", { exact: true }).count()) === 10);
  await c.close();
}

// Móvil
{
  const { c, page } = await ctx(true);
  await page.goto(BASE + "/cuadernillo", { waitUntil: "networkidle" });
  await page.getByTestId("tamano-media").click();
  await page.getByTestId("cuadernillo-empezar").click();
  await page.getByTestId("cuadernillo-pregunta").waitFor();
  check("móvil: sesión media con 20 preguntas", /de 20/.test(await page.getByTestId("cuadernillo-marcadas").innerText()));
  check("móvil: la hoja está oculta al inicio y hay acceso a ella", !(await page.getByTestId("hoja-panel").isVisible()) && (await page.getByTestId("abrir-hoja").isVisible()));
  await page.getByRole("button", { name: /^Opción A/ }).click();
  check("móvil: marcar un óvalo bajo la pregunta cuenta", /Marcadas:\s*1\s*de 20/.test(await page.getByTestId("cuadernillo-marcadas").innerText()));
  await shot(page, "02-cuadernillo-movil");
  await page.getByTestId("abrir-hoja").click();
  check("móvil: se abre la hoja de óvalos", await page.getByTestId("hoja-panel").isVisible());
  await shot(page, "03-hoja-respuestas-movil");
  await page.getByRole("button", { name: "Ir a la pregunta 3" }).click();
  check("móvil: tocar una fila vuelve al cuadernillo en esa pregunta", /Pregunta 3 de 20/i.test(await page.getByTestId("cuadernillo-panel").innerText()));
  await c.close();
}

// Google y precio
{
  const { c, page } = await ctx(true);
  await page.goto(BASE + "/cuenta", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  check("/cuenta: aparece «Continuar con Google»", (await page.getByRole("button", { name: "Continuar con Google" }).count()) >= 1);
  await page.goto(BASE + "/plan-abril", { waitUntil: "networkidle" });
  const t = await page.locator("main").innerText();
  check("/plan-abril: precio $14.900 al mes", /\$14\.900/.test(t) && !/\$120\.000|\$397\.000/.test(t));
  check("/plan-abril: menciona la entrada gratis", /reto diario/i.test(t));
  check("/plan-abril: sin pagos activos", /Todavía no recibimos pagos en línea/.test(t));
  await c.close();
}
await b.close();
check("sin errores de consola ni de página", errors.length === 0, errors.slice(0, 3).join(" | "));
console.log(`\nCuadernillo: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
