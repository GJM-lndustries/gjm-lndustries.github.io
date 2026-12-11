/**
 * Evita que vuelvan a publicarse los datos personales de Julián que la versión en vivo v13
 * había quitado de las páginas legales: cédula, dirección y teléfono.
 * Revisa src/, public/ y, si ya existe, el sitio construido en dist/.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LEGAL, LEGAL_PAGINAS } from "../src/config/legal";

const ROOT = path.resolve(import.meta.dirname, "..");
const ESTE_ARCHIVO = path.resolve(import.meta.dirname, "datos-personales.test.ts");

// Patrones por estructura (no contienen ningún dato real): así esta prueba no revela lo que protege.
//  - cédula: número con puntos de 10 cifras que empieza por 1.0 o 1.1 (1.0xx.xxx.xxx) o un número largo después de «cédula» / «C.C.»
//  - dirección: nomenclatura urbana con número de placa (por ejemplo «Calle 12 Sur #45-67»)
//  - teléfono: celular colombiano (3xx xxx xxxx), con o sin indicativo +57
const PROHIBIDOS: { nombre: string; re: RegExp }[] = [
  {
    nombre: "cédula",
    re: /(?<![\d.])1\.[01]\d{2}\.\d{3}\.\d{3}(?![\d.])|(?:c[eé]dula|c\.\s?c\.?|\bcc\b)[^\n\d]{0,40}\d[\d.\s]{8,14}\d/i,
  },
  {
    nombre: "dirección",
    re: /\b(?:calle|carrera|cra|cr|cll|cl|kr|diagonal|diag|transversal|tv|avenida|av)\.?\s*\d+[a-z]?(?:\s+(?:bis|norte|sur|este|oeste|[nseo]))?\s*(?:#|no\.?|n[úu]mero)\s*\d+[a-z]?\s*[-–]\s*\d+/i,
  },
  { nombre: "teléfono", re: /(?<!\d)(?:\+?57[\s.-]?)?3\d{2}[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/ },
];

const EXT = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".html", ".css", ".txt", ".xml", ".svg", ".webmanifest", ".md", ""]);

function archivos(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  if (statSync(dir).isFile()) {
    out.push(dir);
    return out;
  }
  for (const nombre of readdirSync(dir)) {
    const p = path.join(dir, nombre);
    if (statSync(p).isDirectory()) archivos(p, out);
    else if (EXT.has(path.extname(nombre)) || nombre.startsWith("_")) out.push(p);
  }
  return out;
}

function buscar(dirs: string[]) {
  const hallazgos: string[] = [];
  for (const d of dirs) {
    for (const f of archivos(path.join(ROOT, d))) {
      if (path.resolve(f) === ESTE_ARCHIVO) continue;
      const texto = readFileSync(f, "utf8");
      for (const { nombre, re } of PROHIBIDOS) {
        if (re.test(texto)) hallazgos.push(`${nombre}: ${path.relative(ROOT, f)}`);
      }
    }
  }
  return hallazgos;
}

describe("datos personales del responsable", () => {
  it("no aparecen la cédula, la dirección ni el teléfono en src/ ni en public/", () => {
    expect(buscar(["src", "public", "index.html"])).toEqual([]);
  });

  it("no aparecen en el sitio construido (dist/), si existe", () => {
    if (!existsSync(path.join(ROOT, "dist"))) return;
    expect(buscar(["dist"])).toEqual([]);
  });

  it("la configuración legal no tiene cédula, dirección ni teléfono", () => {
    const claves = Object.keys(LEGAL.responsable);
    expect(claves).not.toContain("documento");
    expect(claves).not.toContain("direccion");
    expect(claves).not.toContain("telefono");
  });

  it("las versiones legales son las de la versión en vivo v13", () => {
    expect(LEGAL_PAGINAS["/tratamiento-de-datos"].version).toBe("1.2.2");
    expect(LEGAL_PAGINAS["/terminos"].version).toBe("1.2.1");
    expect(LEGAL_PAGINAS["/politica-de-privacidad"].version).toBe("1.1.1");
    expect(LEGAL_PAGINAS["/cookies"].version).toBe("1.1");
  });
});
