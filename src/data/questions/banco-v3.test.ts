import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AREA_IDS, type AreaId, type Question } from "./types";
import { allQuestions, questionsByArea } from "./index";

const dir = path.resolve(import.meta.dirname);
const stimuli = JSON.parse(fs.readFileSync(path.join(dir, "stimuli.json"), "utf8")) as { id: string; area: AreaId; text: string }[];
const palabras = (t: string) => t.trim().split(/\s+/).length;
const v3 = (q: Question) => q.id.includes("-v3-");

describe("banco ampliado (contenido v3)", () => {
  it("no repite ids de preguntas ni de textos", () => {
    const ids = allQuestions.map(q => q.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    const sids = stimuli.map(s => s.id);
    expect(sids.filter((id, i) => sids.indexOf(id) !== i)).toEqual([]);
  });

  it("no repite enunciados dentro de la misma área sin un texto distinto", () => {
    const vistos = new Map<string, string>();
    const repetidos: string[] = [];
    for (const q of allQuestions) {
      const k = `${q.area}|${q.stimulusId ?? ""}|${q.enunciado.trim().toLowerCase()}`;
      if (vistos.has(k)) repetidos.push(`${q.id} = ${vistos.get(k)}`);
      else vistos.set(k, q.id);
    }
    expect(repetidos).toEqual([]);
  });

  it("cada área llega al mínimo de preguntas y las nuevas están repartidas", () => {
    const minimo: Record<AreaId, number> = { matematicas: 80, "lectura-critica": 60, "ciencias-naturales": 75, "sociales-ciudadanas": 75, ingles: 60 };
    for (const a of AREA_IDS) expect(questionsByArea[a].length, a).toBeGreaterThanOrEqual(minimo[a]);
    const nuevas = allQuestions.filter(v3);
    expect(nuevas.length).toBeGreaterThanOrEqual(150);
    for (const a of AREA_IDS) expect(nuevas.filter(q => q.area === a).length, `nuevas en ${a}`).toBeGreaterThanOrEqual(25);
  });

  it("las preguntas nuevas llevan el id de su área y mezclan las tres dificultades", () => {
    const prefijo: Record<AreaId, RegExp> = {
      matematicas: /^mat-v3-\d{3}$/, "lectura-critica": /^lc-v3-\d{3}$/, "ciencias-naturales": /^cn-v3-\d{3}$/,
      "sociales-ciudadanas": /^soc-v3-\d{3}$/, ingles: /^ing-v3-\d{3}$/,
    };
    for (const a of AREA_IDS) {
      const nuevas = questionsByArea[a].filter(v3);
      for (const q of nuevas) expect(q.id, q.id).toMatch(prefijo[a]);
      for (const d of [1, 2, 3]) expect(nuevas.filter(q => q.difficulty === d).length, `${a} dificultad ${d}`).toBeGreaterThanOrEqual(2);
    }
  });

  it("la respuesta correcta de las nuevas se reparte entre las letras (ninguna pasa del 40 %)", () => {
    for (const a of AREA_IDS) {
      const nuevas = questionsByArea[a].filter(v3);
      const conteo: Record<string, number> = {};
      for (const q of nuevas) conteo[q.answer] = (conteo[q.answer] ?? 0) + 1;
      expect(Math.max(...Object.values(conteo)) / nuevas.length, a).toBeLessThanOrEqual(0.4);
    }
  });

  it("cada pregunta nueva trae explicación, consejo y marca de revisión pendiente", () => {
    for (const q of allQuestions.filter(v3)) {
      expect(q.explanation.length, q.id).toBeGreaterThan(40);
      expect(q.tip.length, q.id).toBeGreaterThan(10);
      expect(q.source, q.id).toBe("original");
      expect(q.reviewed, q.id).toBe(false);
    }
  });
});

describe("Lectura crítica: textos de longitud realista", () => {
  const lc = stimuli.filter(s => s.area === "lectura-critica");
  const nuevos = lc.filter(s => s.id.includes("-v3-"));

  it("hay al menos 4 textos nuevos de 400 a 600 palabras con 5 a 8 preguntas cada uno", () => {
    expect(nuevos.length).toBeGreaterThanOrEqual(4);
    for (const s of nuevos) {
      expect(palabras(s.text), s.id).toBeGreaterThanOrEqual(400);
      expect(palabras(s.text), s.id).toBeLessThanOrEqual(600);
      const n = allQuestions.filter(q => q.stimulusId === s.id).length;
      expect(n, s.id).toBeGreaterThanOrEqual(5);
      expect(n, s.id).toBeLessThanOrEqual(8);
    }
  });

  it("los textos ampliados superan las 200 palabras", () => {
    for (const id of ["lc-st-aristoteles-amistad", "lc-st-kant-ilustracion", "lc-st-jornada-unica"]) {
      const s = lc.find(x => x.id === id);
      expect(s, id).toBeDefined();
      expect(palabras(s!.text), id).toBeGreaterThanOrEqual(200);
    }
  });

  it("al menos 6 textos tienen 200 palabras o más y ninguno pasa de 600", () => {
    expect(lc.filter(s => palabras(s.text) >= 200).length).toBeGreaterThanOrEqual(6);
    for (const s of lc) expect(palabras(s.text), s.id).toBeLessThanOrEqual(600);
  });

  it("los textos largos conservan las notas de autoría (originales, no copiados)", () => {
    for (const s of nuevos) expect(s.text, s.id).toMatch(/ProICFES/);
  });
});
