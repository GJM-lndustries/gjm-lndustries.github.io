/**
 * Modo cuadernillo: sesiones en papel simulado con hoja de respuestas.
 * Lógica pura (armar la sesión, contar marcadas y calificar), sin datos personales.
 */
import { AREA_IDS, type AreaId, type Question } from "@/data/questions/types";

export type CuadernilloSize = "corta" | "media";
export const CUADERNILLO_SIZES: Record<CuadernilloSize, { preguntas: number; minutos: number; label: string }> = {
  corta: { preguntas: 10, minutos: 15, label: "Sesión corta" },
  media: { preguntas: 20, minutos: 30, label: "Sesión media" },
};

export type CuadernilloArea = AreaId | "todas";

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * Arma la sesión. Con «todas» reparte las preguntas entre las 5 áreas (lo más parejo posible)
 * y luego las mezcla. Si un área no alcanza, completa con preguntas de las demás.
 */
export function buildCuadernillo(
  bank: Question[],
  size: CuadernilloSize,
  area: CuadernilloArea,
  rnd: () => number = Math.random
): Question[] {
  const n = CUADERNILLO_SIZES[size].preguntas;
  if (area !== "todas") return shuffle(bank.filter(q => q.area === area), rnd).slice(0, n);
  const areas = [...AREA_IDS] as AreaId[];
  const base = Math.floor(n / areas.length);
  let extra = n % areas.length;
  const picked: Question[] = [];
  for (const a of areas) {
    const take = base + (extra > 0 ? 1 : 0);
    if (extra > 0) extra--;
    picked.push(...shuffle(bank.filter(q => q.area === a), rnd).slice(0, take));
  }
  if (picked.length < n) {
    const ids = new Set(picked.map(q => q.id));
    picked.push(...shuffle(bank.filter(q => !ids.has(q.id)), rnd).slice(0, n - picked.length));
  }
  return shuffle(picked, rnd);
}

/** Opciones que se pueden marcar en la hoja (las del ejemplo de Inglés parte 1 no se marcan). */
export function markableOptions(q: Question) {
  return q.options.filter(o => !o.ejemplo);
}

export interface CuadernilloResult {
  total: number;
  correct: number;
  blank: number;
  perArea: { area: AreaId; total: number; correct: number }[];
}

/** answers: questionId -> id de opción marcada. */
export function gradeCuadernillo(questions: Question[], answers: Record<string, string>): CuadernilloResult {
  const perArea = new Map<AreaId, { area: AreaId; total: number; correct: number }>();
  let correct = 0;
  let blank = 0;
  for (const q of questions) {
    const a = answers[q.id];
    if (a == null) blank++;
    const ok = a === q.answer;
    if (ok) correct++;
    const row = perArea.get(q.area) ?? { area: q.area, total: 0, correct: 0 };
    row.total++;
    if (ok) row.correct++;
    perArea.set(q.area, row);
  }
  const order = [...AREA_IDS] as AreaId[];
  return {
    total: questions.length,
    correct,
    blank,
    perArea: [...perArea.values()].sort((x, y) => order.indexOf(x.area) - order.indexOf(y.area)),
  };
}

/** «mm:ss» a partir de segundos (nunca negativo). */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
