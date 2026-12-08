import { describe, expect, it } from "vitest";
import { allQuestions } from "./index";
import type { Question } from "./types";

/**
 * Preguntas «Sí, porque / No, porque» (validar una afirmación o un procedimiento).
 * En los cuadernillos oficiales: 2 opciones empiezan con «Sí» y 2 con «No», todas con la misma
 * fórmula, y la correcta queda en cualquier letra. Aquí se evita que la forma delate la respuesta.
 */
const PATRON = /^(Sí|No), porque /;
const esSiNo = (q: Question) => q.options.filter(o => /^(Sí|No)[,:]/.test(o.text)).length >= 3;
const siNo = allQuestions.filter(esSiNo);
const correcta = (q: Question) => q.options.find(o => o.id === q.answer)!;

describe("preguntas Sí/No", () => {
  it("hay Sí/No en Matemáticas, Lectura y Ciencias (mínimo 2 en Ciencias)", () => {
    expect(siNo.filter(q => q.area === "matematicas").length).toBeGreaterThanOrEqual(9);
    expect(siNo.filter(q => q.area === "lectura-critica").length).toBeGreaterThanOrEqual(2);
    expect(siNo.filter(q => q.area === "ciencias-naturales").length).toBeGreaterThanOrEqual(2);
  });

  it("las 4 opciones usan la misma fórmula «Sí, porque …» / «No, porque …», dos y dos", () => {
    for (const q of siNo) {
      expect(q.options, q.id).toHaveLength(4);
      for (const o of q.options) expect(o.text, `${q.id}/${o.id}`).toMatch(PATRON);
      expect(q.options.filter(o => o.text.startsWith("Sí")).length, q.id).toBe(2);
      expect(q.options.filter(o => o.text.startsWith("No")).length, q.id).toBe(2);
    }
  });

  it("la correcta no se delata con «Sí:» / «No:» (ni con ser la única opción con dos puntos)", () => {
    const delatadas: string[] = [];
    for (const q of allQuestions) {
      if (q.options.length < 3 || q.options.length > 4) continue;
      const c = correcta(q);
      if (/^(Sí|No):/.test(c.text)) delatadas.push(q.id);
      else if (c.text.includes(":") && q.options.every(o => o.id === q.answer || !o.text.includes(":"))) delatadas.push(q.id);
    }
    expect(delatadas).toEqual([]);
  });

  it("ninguna opción de Sí/No usa «Sí:» o «No:» (todas llevan «, porque»)", () => {
    for (const q of siNo) for (const o of q.options) expect(o.text, `${q.id}/${o.id}`).not.toMatch(/^(Sí|No):/);
  });

  it("la letra correcta varía: ninguna pasa del 40 % de las Sí/No", () => {
    const por: Record<string, number> = {};
    for (const q of siNo) por[q.answer] = (por[q.answer] ?? 0) + 1;
    for (const [letra, n] of Object.entries(por)) expect(n / siNo.length, `letra ${letra}`).toBeLessThanOrEqual(0.4);
    expect(Object.keys(por).length).toBeGreaterThanOrEqual(4);
  });

  it("la correcta es «Sí» y «No» con proporciones razonables (entre 30 % y 70 %)", () => {
    const si = siNo.filter(q => correcta(q).text.startsWith("Sí")).length;
    expect(si / siNo.length).toBeGreaterThanOrEqual(0.3);
    expect(si / siNo.length).toBeLessThanOrEqual(0.7);
  });
});
