import { describe, expect, it } from "vitest";
import { diagnosticEstimate, examDateLabel, examWindows, intentionSentence, pickDiagnostic, suggestedGoal, weeksUntil } from "./plan";
import { questionsByArea, getStimulus } from "@/data/questions";
import { AREA_IDS } from "@/data/questions/types";

describe("plan", () => {
  it("las próximas fechas dependen de hoy", () => {
    expect(examWindows(new Date("2026-10-14T12:00:00-05:00")).map(w => w.id)).toEqual(["2027-03", "2027-07", "nose"]);
    expect(examWindows(new Date("2027-02-10T12:00:00-05:00")).map(w => w.id)).toEqual(["2027-03", "2027-07", "nose"]);
    expect(examWindows(new Date("2027-05-10T12:00:00-05:00")).map(w => w.id)).toEqual(["2027-07", "2028-03", "nose"]);
    // Con fecha oficial (ICFES, 23-nov-2026): B el 18 de abril de 2027 y A el 22 de agosto de 2027.
    expect(examWindows(new Date("2027-04-10T12:00:00-05:00")).map(w => w.id)).toEqual(["2027-03", "2027-07", "nose"]);
    expect(examWindows(new Date("2027-04-19T12:00:00-05:00")).map(w => w.id)).toEqual(["2027-07", "2028-03", "nose"]);
    expect(examWindows(new Date("2027-08-10T12:00:00-05:00")).map(w => w.id)).toEqual(["2027-07", "2028-03", "nose"]);
    expect(examWindows(new Date("2026-12-08T12:00:00-05:00")).map(w => w.label)).toEqual(["18 de abril de 2027", "22 de agosto de 2027", "Todavía no sé"]);
    expect(weeksUntil("2027-07", new Date("2027-06-03T12:00:00-05:00"))).toBe(11);
    expect(weeksUntil("2028-03", new Date("2027-12-01T12:00:00-05:00"))).toBe(13); // sin fecha oficial: día 1 del mes
    expect(weeksUntil("nose")).toBeNull();
  });
  it("sugiere 300 salvo que ya se vea cerca o por encima", () => {
    expect(suggestedGoal(undefined)).toBe(300);
    expect(suggestedGoal("lt250")).toBe(300);
    expect(suggestedGoal("nose")).toBe(300);
    expect(suggestedGoal("350-400")).toBe(400);
  });
  it("arma la frase de intención", () => {
    expect(intentionSentence(5, "Al llegar del colegio")).toBe("Voy a estudiar 5 minutos al llegar del colegio.");
    expect(intentionSentence(10, "En el bus o en el camino")).toBe("Voy a estudiar 10 minutos en el bus o en el camino.");
  });
  it("la mini prueba tiene una pregunta por área", () => {
    const qs = pickDiagnostic(questionsByArea, id => getStimulus(id)?.text.length ?? 0);
    expect(qs.map(q => q.area)).toEqual(AREA_IDS);
  });
  it("el punto de partida es moderado y con rango", () => {
    const none = diagnosticEstimate(AREA_IDS.map(area => ({ area, correct: false })));
    const all = diagnosticEstimate(AREA_IDS.map(area => ({ area, correct: true })));
    expect(none.estimate).toBe(125);
    expect(all.estimate).toBe(375);
    expect(all.high - all.low).toBe(100);
  });
});

import { daysUntilExam } from "./plan";
describe("daysUntilExam", () => {
  it("cuenta días calendario en Bogotá hasta la fecha oficial del ICFES (2027) o hasta el 1 del mes", () => {
    expect(daysUntilExam("2027-07", new Date("2026-10-17T23:30:00-05:00"))).toBe(309); // A: 22-ago-2027
    expect(daysUntilExam("2027-08", new Date("2026-10-17T23:30:00-05:00"))).toBe(309); // formato viejo del A
    expect(daysUntilExam("2027-03", new Date("2026-10-17T23:30:00-05:00"))).toBe(183); // B: 18-abr-2027
    expect(daysUntilExam("2028-03", new Date("2027-12-31T12:00:00-05:00"))).toBe(61); // sin fecha oficial: 1-mar-2028
    expect(daysUntilExam("2026-11", new Date("2026-10-31T12:00:00-05:00"))).toBe(1);
  });
  it("null sin fecha o si ya pasó", () => {
    expect(daysUntilExam(undefined)).toBeNull();
    expect(daysUntilExam("nose")).toBeNull();
    expect(daysUntilExam("2026-03", new Date("2026-10-17T12:00:00-05:00"))).toBeNull();
  });
});

describe("fecha oficial 2027", () => {
  it("el día de la semana sale de la fecha (ambos domingos) y solo existe si es oficial", () => {
    expect(examDateLabel("2027-03")).toBe("domingo 18 de abril de 2027");
    expect(examDateLabel("2027-07")).toBe("domingo 22 de agosto de 2027");
    expect(examDateLabel("2028-03")).toBeNull();
    expect(examDateLabel("nose")).toBeNull();
  });
});
