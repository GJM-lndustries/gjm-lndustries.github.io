/**
 * Reto diario de 5 preguntas: las mismas para todos durante un día (America/Bogota),
 * elegidas con una semilla que depende solo de la fecha. Una pregunta por área.
 * El avance se guarda en este dispositivo (localStorage). No guarda datos personales.
 */
import { bogotaDateString } from "./streaks";
import { AREA_IDS, type AreaId, type Question } from "@/data/questions/types";

export const RETO_DIARIO_SIZE = 5;
export const RETO_DIARIO_KEY = "proicfes_reto_diario";
/** Cuántos días de historial se conservan. */
const MAX_HISTORY = 120;

/** Hash de texto a entero de 32 bits (FNV-1a). */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Generador pseudoaleatorio determinista (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * Las 5 preguntas del día: una por área, en orden de área rotado según la fecha.
 * Determinista: misma fecha y mismo banco = mismas preguntas en el mismo orden.
 */
export function dailyQuestions(bank: Question[], date: string = bogotaDateString()): Question[] {
  const rnd = mulberry32(hashString(`proicfes-reto-${date}`));
  const picked: Question[] = [];
  for (const area of AREA_IDS as readonly AreaId[]) {
    // Orden estable por id antes de barajar, para no depender del orden del archivo.
    const pool = bank.filter(q => q.area === area).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    if (pool.length) picked.push(pool[Math.floor(rnd() * pool.length)]!);
  }
  // Si faltara alguna área, se completa con otras preguntas del banco.
  if (picked.length < RETO_DIARIO_SIZE) {
    const rest = seededShuffle(bank.filter(q => !picked.includes(q)).sort((a, b) => (a.id < b.id ? -1 : 1)), rnd);
    picked.push(...rest.slice(0, RETO_DIARIO_SIZE - picked.length));
  }
  return seededShuffle(picked, rnd).slice(0, RETO_DIARIO_SIZE);
}

export interface RetoDiarioResult {
  date: string;
  correct: number;
  total: number;
  /** true si acertó las 5. */
  perfect: boolean;
}

export interface RetoDiarioState {
  /** Día del intento en curso. */
  date: string;
  /** questionId -> opción elegida. */
  answers: Record<string, string>;
  finished: boolean;
  /** Resultados de días anteriores (y del actual si terminó). */
  history: RetoDiarioResult[];
}

export function emptyRetoDiario(date: string): RetoDiarioState {
  return { date, answers: {}, finished: false, history: [] };
}

/** Lee el estado guardado y lo pone al día si cambió la fecha. */
export function loadRetoDiario(today: string, storage: Pick<Storage, "getItem"> | null = typeof localStorage === "undefined" ? null : localStorage): RetoDiarioState {
  let s = emptyRetoDiario(today);
  try {
    const raw = storage?.getItem(RETO_DIARIO_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<RetoDiarioState>;
      s = {
        date: typeof p.date === "string" ? p.date : today,
        answers: p.answers && typeof p.answers === "object" ? p.answers : {},
        finished: !!p.finished,
        history: Array.isArray(p.history) ? p.history.filter(h => h && typeof h.date === "string") : [],
      };
    }
  } catch {
    /* almacenamiento no disponible o dañado: se empieza de cero */
  }
  if (s.date !== today) return { ...s, date: today, answers: {}, finished: false };
  return s;
}

export function saveRetoDiario(s: RetoDiarioState, storage: Pick<Storage, "setItem"> | null = typeof localStorage === "undefined" ? null : localStorage): void {
  try {
    storage?.setItem(RETO_DIARIO_KEY, JSON.stringify({ ...s, history: s.history.slice(-MAX_HISTORY) }));
  } catch {
    /* sin almacenamiento: el reto sigue funcionando en memoria */
  }
}

/** Registra el resultado del día (una sola vez por fecha). */
export function finishRetoDiario(s: RetoDiarioState, questions: Question[]): RetoDiarioState {
  if (s.finished) return s;
  const correct = questions.filter(q => s.answers[q.id] === q.answer).length;
  const result: RetoDiarioResult = { date: s.date, correct, total: questions.length, perfect: correct === questions.length };
  return { ...s, finished: true, history: [...s.history.filter(h => h.date !== s.date), result] };
}

/** Días distintos en que se terminó el reto diario. */
export function retosTerminados(s: RetoDiarioState): number {
  return new Set(s.history.map(h => h.date)).size;
}
