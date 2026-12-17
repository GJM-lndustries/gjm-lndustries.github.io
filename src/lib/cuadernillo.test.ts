import { describe, expect, it } from "vitest";
import { allQuestions } from "@/data/questions";
import { AREA_IDS } from "@/data/questions/types";
import { buildCuadernillo, CUADERNILLO_SIZES, formatClock, gradeCuadernillo, markableOptions } from "./cuadernillo";

/** Generador determinista para que la prueba no dependa del azar. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

describe("Modo cuadernillo", () => {
  it("la sesión corta tiene 10 preguntas y 15 minutos; la media, 20 y 30", () => {
    expect(CUADERNILLO_SIZES.corta).toMatchObject({ preguntas: 10, minutos: 15 });
    expect(CUADERNILLO_SIZES.media).toMatchObject({ preguntas: 20, minutos: 30 });
  });

  it("mezcla las 5 áreas sin repetir preguntas", () => {
    for (const size of ["corta", "media"] as const) {
      const qs = buildCuadernillo(allQuestions, size, "todas", seeded(7));
      expect(qs).toHaveLength(CUADERNILLO_SIZES[size].preguntas);
      expect(new Set(qs.map(q => q.id)).size).toBe(qs.length);
      expect(new Set(qs.map(q => q.area)).size).toBe(AREA_IDS.length);
    }
  });

  it("por área solo trae preguntas de esa área", () => {
    const qs = buildCuadernillo(allQuestions, "media", "ingles", seeded(3));
    expect(qs).toHaveLength(20);
    expect(qs.every(q => q.area === "ingles")).toBe(true);
  });

  it("la hoja no ofrece marcar la opción del ejemplo de Inglés", () => {
    const conEjemplo = allQuestions.find(q => q.options.some(o => o.ejemplo));
    if (conEjemplo) expect(markableOptions(conEjemplo).some(o => o.ejemplo)).toBe(false);
    expect(markableOptions(allQuestions[0]!).length).toBe(allQuestions[0]!.options.length);
  });

  it("califica aciertos, blancos y desglose por área", () => {
    const qs = buildCuadernillo(allQuestions, "corta", "todas", seeded(11));
    const answers: Record<string, string> = {};
    qs.forEach((q, i) => {
      if (i < 6) answers[q.id] = q.answer;
      else if (i < 8) answers[q.id] = markableOptions(q).find(o => o.id !== q.answer)!.id;
      // las dos últimas quedan en blanco
    });
    const r = gradeCuadernillo(qs, answers);
    expect(r.total).toBe(10);
    expect(r.correct).toBe(6);
    expect(r.blank).toBe(2);
    expect(r.perArea.reduce((s, a) => s + a.total, 0)).toBe(10);
    expect(r.perArea.reduce((s, a) => s + a.correct, 0)).toBe(6);
  });

  it("formatea el reloj", () => {
    expect(formatClock(900)).toBe("15:00");
    expect(formatClock(65)).toBe("01:05");
    expect(formatClock(-3)).toBe("00:00");
  });
});
