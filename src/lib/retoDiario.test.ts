import { describe, expect, it } from "vitest";
import { allQuestions } from "@/data/questions";
import { AREA_IDS } from "@/data/questions/types";
import {
  dailyQuestions,
  emptyRetoDiario,
  finishRetoDiario,
  loadRetoDiario,
  retosTerminados,
  RETO_DIARIO_KEY,
  RETO_DIARIO_SIZE,
  saveRetoDiario,
  type RetoDiarioState,
} from "./retoDiario";
import { completeDailyChallenge, defaultStreakState, bogotaDateString } from "./streaks";

const ids = (d: string) => dailyQuestions(allQuestions, d).map(q => q.id);

function memStorage(initial?: string) {
  const m = new Map<string, string>();
  if (initial) m.set(RETO_DIARIO_KEY, initial);
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

describe("Reto diario: 5 preguntas con semilla por fecha", () => {
  it("el banco tiene 364 preguntas", () => {
    expect(allQuestions.length).toBe(364);
  });

  it("da 5 preguntas distintas, una de cada área", () => {
    const qs = dailyQuestions(allQuestions, "2026-12-17");
    expect(qs).toHaveLength(RETO_DIARIO_SIZE);
    expect(new Set(qs.map(q => q.id)).size).toBe(RETO_DIARIO_SIZE);
    expect(new Set(qs.map(q => q.area)).size).toBe(AREA_IDS.length);
  });

  it("es determinista: la misma fecha da las mismas preguntas en el mismo orden", () => {
    expect(ids("2026-12-17")).toEqual(ids("2026-12-17"));
    expect(ids("2027-04-18")).toEqual(ids("2027-04-18"));
  });

  it("cambia de un día a otro", () => {
    const days = Array.from({ length: 30 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`).filter(d => Number(d.slice(-2)) <= 31);
    const sets = days.map(d => ids(d).join(","));
    // En 30 días seguidos casi todos los retos son distintos.
    expect(new Set(sets).size).toBeGreaterThanOrEqual(27);
    expect(ids("2026-12-17")).not.toEqual(ids("2026-12-18"));
  });

  it("no depende del orden del banco", () => {
    const rev = [...allQuestions].reverse();
    expect(dailyQuestions(rev, "2026-12-17").map(q => q.id)).toEqual(ids("2026-12-17"));
  });
});

describe("Reto diario: guardado y resultado", () => {
  it("guarda y recupera las respuestas del día", () => {
    const st = memStorage();
    const s: RetoDiarioState = { ...emptyRetoDiario("2026-12-17"), answers: { a: "A" } };
    saveRetoDiario(s, st);
    expect(loadRetoDiario("2026-12-17", st).answers).toEqual({ a: "A" });
  });

  it("al cambiar el día se reinician las respuestas pero se conserva el historial", () => {
    const st = memStorage(JSON.stringify({ date: "2026-12-16", answers: { a: "A" }, finished: true, history: [{ date: "2026-12-16", correct: 4, total: 5, perfect: false }] }));
    const s = loadRetoDiario("2026-12-17", st);
    expect(s.date).toBe("2026-12-17");
    expect(s.answers).toEqual({});
    expect(s.finished).toBe(false);
    expect(s.history).toHaveLength(1);
  });

  it("tolera datos dañados o sin almacenamiento", () => {
    expect(loadRetoDiario("2026-12-17", memStorage("{no es json")).answers).toEqual({});
    expect(loadRetoDiario("2026-12-17", null).date).toBe("2026-12-17");
  });

  it("calcula el resultado y no lo cuenta dos veces", () => {
    const qs = dailyQuestions(allQuestions, "2026-12-17");
    const answers: Record<string, string> = {};
    qs.forEach((q, i) => (answers[q.id] = i < 3 ? q.answer : q.options.find(o => o.id !== q.answer)!.id));
    const s = finishRetoDiario({ ...emptyRetoDiario("2026-12-17"), answers }, qs);
    expect(s.finished).toBe(true);
    expect(s.history[0]).toMatchObject({ date: "2026-12-17", correct: 3, total: 5, perfect: false });
    expect(finishRetoDiario(s, qs).history).toHaveLength(1);
    expect(retosTerminados(s)).toBe(1);
  });
});

describe("Racha: el reto diario cumple el día", () => {
  const now = new Date("2026-12-17T15:00:00-05:00");

  it("terminar el reto diario marca el día como cumplido y suma la racha", () => {
    const s0 = defaultStreakState(now);
    expect(s0.today.completed).toBe(false);
    const s1 = completeDailyChallenge(s0, now);
    expect(s1.today.completed).toBe(true);
    expect(s1.current).toBe(1);
    expect(s1.days).toContain(bogotaDateString(now));
  });

  it("si el día ya estaba cumplido no lo cuenta dos veces", () => {
    const s1 = completeDailyChallenge(defaultStreakState(now), now);
    const s2 = completeDailyChallenge(s1, now);
    expect(s2.current).toBe(1);
    expect(s2.days).toHaveLength(1);
  });

  it("al día siguiente la racha sigue si se cumple otra vez", () => {
    const s1 = completeDailyChallenge(defaultStreakState(now), now);
    const next = new Date("2026-12-18T15:00:00-05:00");
    const s2 = completeDailyChallenge(s1, next);
    expect(s2.current).toBe(2);
  });
});
