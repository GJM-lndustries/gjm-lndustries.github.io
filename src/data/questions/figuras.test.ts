import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import FigureView from "@/components/FigureView";
import { MIN_ALT_CHARS, validateFigure } from "./validate";
import { allQuestions } from "./index";
import type { Figure } from "./types";

const read = (f: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, f), "utf8"));
const OK_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect x="0" y="0" width="100" height="60" fill="#fff"/></svg>';
const OK_ALT = "Gráfica de ejemplo con un rectángulo blanco que ocupa todo el cuadro, solo para la prueba.";

describe("figuras SVG", () => {
  it("acepta una figura bien formada", () => {
    expect(validateFigure({ svg: OK_SVG, alt: OK_ALT }, "x")).toEqual([]);
  });

  it("exige texto alternativo (falta o demasiado corto)", () => {
    expect(validateFigure({ svg: OK_SVG }, "x").join()).toMatch(/texto alternativo/);
    expect(validateFigure({ svg: OK_SVG, alt: "   " }, "x").join()).toMatch(/texto alternativo/);
    expect(validateFigure({ svg: OK_SVG, alt: "Gráfica" }, "x").join()).toMatch(new RegExp(`mínimo ${MIN_ALT_CHARS}`));
  });

  it("exige un SVG autocontenido, responsivo y sin nada ejecutable", () => {
    const bad = (svg: string) => validateFigure({ svg, alt: OK_ALT }, "x").join();
    expect(bad("<div>no es svg</div>")).toMatch(/empezar con <svg/);
    expect(bad('<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>')).toMatch(/viewBox/);
    expect(bad(OK_SVG.replace("<svg ", '<svg width="300" '))).toMatch(/width\/height/);
    expect(bad(OK_SVG.replace("<rect", "<script>alert(1)</script><rect"))).toMatch(/no permitidas/);
    expect(bad(OK_SVG.replace("<rect", '<rect onclick="x()"'))).toMatch(/eventos, enlaces/);
    expect(bad(OK_SVG.replace("<rect", '<a href="https://x.co"><rect'))).toMatch(/eventos, enlaces/);
    expect(bad(OK_SVG.replace("<rect", '<image href="https://x.co/a.png"/><rect'))).toMatch(/no permitidas/);
  });

  it("toda figura del banco (estímulo, enunciado u opción) pasa la validación y trae alt", () => {
    const stimuli = read("stimuli.json") as { id: string; figure?: Figure }[];
    const figuras: { where: string; f: Figure }[] = [];
    for (const s of stimuli) if (s.figure) figuras.push({ where: s.id, f: s.figure });
    for (const q of allQuestions) {
      if (q.figure) figuras.push({ where: q.id, f: q.figure });
      for (const o of q.options) if (o.figure) figuras.push({ where: `${q.id}/${o.id}`, f: o.figure });
    }
    for (const { where, f } of figuras) {
      expect(validateFigure(f, where), where).toEqual([]);
      expect(f.alt.trim().length, where).toBeGreaterThanOrEqual(MIN_ALT_CHARS);
    }
  });

  it("las opciones con figura la llevan todas (no se mezcla una con figura y otra sin ella)", () => {
    for (const q of allQuestions) {
      const con = q.options.filter(o => o.figure).length;
      expect(con === 0 || con === q.options.length, q.id).toBe(true);
    }
  });

  it("el componente muestra la figura como imagen con su alt y se ajusta al ancho", () => {
    const html = renderToStaticMarkup(createElement(FigureView, { figure: { svg: OK_SVG, alt: OK_ALT } }));
    expect(html).toContain(`alt="${OK_ALT}"`);
    expect(html).toContain("data:image/svg+xml");
    expect(html).toMatch(/w-full/);
  });
});
