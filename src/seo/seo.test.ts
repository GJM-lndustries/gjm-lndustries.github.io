import { describe, expect, it } from "vitest";
import { SITE, absoluteUrl } from "@/config/site";
import { FAQ } from "@/data/faq";
import { weightedGlobalScore } from "@/lib/score";
import { buildJsonLd } from "./jsonld";
import { renderHeadTags } from "./head";
import { BANK_TOTAL } from "@/data/questions/meta";
import { ROUTES, findRoute } from "./routes";

describe("SEO de rutas", () => {
  it("cada ruta tiene título y descripción únicos y de longitud razonable", () => {
    const titles = new Set(ROUTES.map(r => r.title));
    const descriptions = new Set(ROUTES.map(r => r.description));
    expect(titles.size).toBe(ROUTES.length);
    expect(descriptions.size).toBe(ROUTES.length);
    for (const r of ROUTES.filter(r => !r.noindex)) {
      expect(r.title.length, r.path).toBeLessThanOrEqual(60);
      expect(r.description.length, r.path).toBeGreaterThanOrEqual(110);
      expect(r.description.length, r.path).toBeLessThanOrEqual(155);
    }
  });

  it("cada ruta indexable tiene una fecha «updated» real (AAAA-MM-DD, no futura) para el lastmod del sitemap", () => {
    const hoy = new Date().toISOString().slice(0, 10);
    for (const r of ROUTES.filter(r => !r.noindex)) {
      expect(r.updated, r.path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(r.updated!)), r.path).toBe(false);
      expect(r.updated! <= hoy, `${r.path}: updated en el futuro`).toBe(true);
      expect(r.updated! >= "2026-01-01", r.path).toBe(true);
    }
    // No todas las rutas deben tener la misma fecha: sería un lastmod de relleno.
    const fechas = new Set(ROUTES.filter(r => !r.noindex).map(r => r.updated));
    expect(fechas.size).toBeGreaterThan(1);
  });

  it("la home dice cuántas preguntas tiene el banco sin números escritos a mano", () => {
    expect(findRoute("/")!.description).toContain(String(BANK_TOTAL));
  });

  it("Organization lleva logo (imagen 512 px) y sameAs solo con URL verificadas", () => {
    const graph = buildJsonLd(findRoute("/")!)["@graph"] as Record<string, any>[];
    const org = graph.find(n => n["@type"] === "Organization")!;
    expect(org.name).toBe("GJM lndustries");
    expect(org.logo).toMatchObject({ "@type": "ImageObject", url: `${SITE.url}/icon-512.png`, width: 512, height: 512 });
    expect(org.sameAs).toEqual(["https://github.com/GJM-lndustries"]);
    expect(JSON.stringify(org.sameAs)).not.toMatch(/linkedin/i);
  });

  it("usa la URL central del sitio sin barra final", () => {
    expect(SITE.url).toMatch(/^https:\/\/[^/]+$/);
    expect(absoluteUrl("/")).toBe(`${SITE.url}/`);
    expect(absoluteUrl("/practica")).toBe(`${SITE.url}/practica`);
    expect(findRoute("/practica/")?.path).toBe("/practica");
  });

  it("genera canonical, hreflang y JSON-LD válido para cada ruta", () => {
    for (const r of ROUTES) {
      const head = renderHeadTags(r);
      if (r.noindex) {
        expect(head).toContain('content="noindex, follow"');
        expect(head).not.toContain('rel="canonical"');
      } else {
        expect(head).toContain(`<link rel="canonical" href="${absoluteUrl(r.path)}" />`);
        expect(head).toContain(`hreflang="${SITE.lang}"`);
      }
      const ld = JSON.parse(JSON.stringify(buildJsonLd(r)));
      expect(ld["@context"]).toBe("https://schema.org");
      expect(Array.isArray(ld["@graph"])).toBe(true);
    }
  });

  it("la FAQPage incluye todas las preguntas frecuentes", () => {
    const faq = ROUTES.find(r => r.kind === "faq")!;
    const graph = buildJsonLd(faq)["@graph"] as Record<string, unknown>[];
    const page = graph.find(n => Array.isArray(n["@type"]) && (n["@type"] as string[]).includes("FAQPage"))!;
    expect((page.mainEntity as unknown[]).length).toBe(FAQ.length);
  });

  it("el ejemplo de cálculo de la FAQ coincide con la fórmula oficial", () => {
    const global = weightedGlobalScore({
      matematicas: 60,
      "lectura-critica": 60,
      "ciencias-naturales": 60,
      "sociales-ciudadanas": 60,
      ingles: 50,
    });
    expect(global).toBe(296);
    expect(FAQ.find(f => f.id === "como-se-calcula-el-puntaje")!.answer.join(" ")).toContain("296");
  });
});
