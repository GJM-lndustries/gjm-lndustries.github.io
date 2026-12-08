import { AREA_IDS, CATEGORIAS_MAT, CIENCIAS_COMPONENTES, COMPETENCIAS, INGLES_PARTES, TIPOS_TEXTO, TRAPS, type AreaId, type InglesParte } from "./types";

export interface BankFile {
  /** Área esperada según el nombre del archivo */
  area: AreaId;
  file: string;
  questions: unknown[];
}

const REQUIRED_STRINGS = [
  "id",
  "area",
  "competencia",
  "afirmacion",
  "enunciado",
  "answer",
  "explanation",
  "tip",
] as const;

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Largo mínimo del texto alternativo: obliga a describir la figura, no a rotularla. */
export const MIN_ALT_CHARS = 60;

/**
 * Revisa una figura SVG: alt obligatorio y descriptivo, SVG autocontenido y sin nada ejecutable
 * ni recursos externos (se muestra como <img>, pero igual no debe traer scripts ni enlaces).
 */
export function validateFigure(f: unknown, where: string): string[] {
  const errors: string[] = [];
  if (!isObj(f)) return [`${where}: "figure" no es un objeto`];
  if (!nonEmpty(f.alt)) errors.push(`${where}: la figura necesita texto alternativo ("alt")`);
  else if (f.alt.trim().length < MIN_ALT_CHARS) errors.push(`${where}: el "alt" de la figura es muy corto (mínimo ${MIN_ALT_CHARS} caracteres; describe la figura)`);
  if (!nonEmpty(f.svg)) return [...errors, `${where}: la figura necesita "svg"`];
  const svg = f.svg;
  if (!/^\s*<svg\b[^>]*\bxmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg)) errors.push(`${where}: el SVG debe empezar con <svg xmlns="http://www.w3.org/2000/svg" …>`);
  if (!/<svg\b[^>]*\bviewBox="[\d.\s-]+"/.test(svg)) errors.push(`${where}: el SVG necesita viewBox (así se ajusta al ancho)`);
  if (/<svg\b[^>]*\b(width|height)="\d/.test(svg.slice(0, svg.indexOf(">") + 1))) errors.push(`${where}: el SVG no debe fijar width/height (debe ser responsivo)`);
  if (/<\s*(script|foreignObject|image|iframe|use|style)\b/i.test(svg)) errors.push(`${where}: el SVG tiene etiquetas no permitidas`);
  if (/\son[a-z]+\s*=|javascript:|href\s*=|url\(\s*['"]?(?!#)/i.test(svg)) errors.push(`${where}: el SVG tiene eventos, enlaces o recursos externos`);
  return errors;
}

function nonEmpty(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

/**
 * Valida el banco completo. Devuelve una lista de errores legibles;
 * si está vacía, el banco es válido.
 */
export function validateBank(files: BankFile[], stimuli: unknown[]): string[] {
  const errors: string[] = [];
  const stimulusIds = new Set<string>();
  const usedStimuli = new Set<string>();

  stimuli.forEach((s, i) => {
    const where = `stimuli.json[${i}]`;
    if (!isObj(s)) return errors.push(`${where}: no es un objeto`);
    if (!nonEmpty(s.id)) errors.push(`${where}: falta "id"`);
    else if (stimulusIds.has(s.id)) errors.push(`${where}: id repetido "${s.id}"`);
    else stimulusIds.add(s.id);
    if (!AREA_IDS.includes(s.area as AreaId)) errors.push(`${where}: área inválida "${String(s.area)}"`);
    if (!nonEmpty(s.text)) errors.push(`${where}: falta "text"`);
    if (s.figure !== undefined) errors.push(...validateFigure(s.figure, `${where}.figure`));
  });

  const seen = new Map<string, string>();
  for (const { area, file, questions } of files) {
    questions.forEach((q, i) => {
      const where = `${file}[${i}]${isObj(q) && nonEmpty(q.id) ? ` (${q.id})` : ""}`;
      if (!isObj(q)) return errors.push(`${where}: no es un objeto`);

      for (const key of REQUIRED_STRINGS) {
        if (!nonEmpty(q[key])) errors.push(`${where}: falta el campo "${key}"`);
      }
      if (nonEmpty(q.id)) {
        const prev = seen.get(q.id);
        if (prev) errors.push(`${where}: id repetido (ya existe en ${prev})`);
        else seen.set(q.id, file);
      }
      if (q.area !== area) errors.push(`${where}: el área "${String(q.area)}" no coincide con el archivo (${area})`);
      if (nonEmpty(q.competencia) && !COMPETENCIAS[area].includes(q.competencia)) {
        errors.push(`${where}: competencia "${q.competencia}" no es válida para ${area}`);
      }
      if (![1, 2, 3].includes(q.difficulty as number)) errors.push(`${where}: "difficulty" debe ser 1, 2 o 3`);
      if (q.source !== "original" && q.source !== "proicfes-lecciones") {
        errors.push(`${where}: "source" debe ser "original" o "proicfes-lecciones"`);
      }
      if (typeof q.reviewed !== "boolean") errors.push(`${where}: "reviewed" debe ser true/false`);
      if (q.figure !== undefined) errors.push(...validateFigure(q.figure, `${where}.figure`));
      if (q.stimulusId !== undefined) {
        if (!nonEmpty(q.stimulusId) || !stimulusIds.has(q.stimulusId)) {
          errors.push(`${where}: stimulusId "${String(q.stimulusId)}" no existe en stimuli.json`);
        } else usedStimuli.add(q.stimulusId);
      }

      if (q.componente !== undefined && (area !== "ciencias-naturales" || !CIENCIAS_COMPONENTES.includes(q.componente as never))) {
        errors.push(`${where}: "componente" inválido (${String(q.componente)})`);
      }
      if (q.tipoTexto !== undefined && (area !== "lectura-critica" || !TIPOS_TEXTO.includes(q.tipoTexto as never))) {
        errors.push(`${where}: "tipoTexto" inválido (${String(q.tipoTexto)})`);
      }
      if (q.categoria !== undefined && (area !== "matematicas" || !CATEGORIAS_MAT.includes(q.categoria as never))) {
        errors.push(`${where}: "categoria" inválida (${String(q.categoria)})`);
      }
      if (q.parte !== undefined) {
        const parte = INGLES_PARTES[q.parte as InglesParte];
        if (area !== "ingles" || !parte) errors.push(`${where}: "parte" inválida (${String(q.parte)})`);
        else if (Array.isArray(q.options) && q.options.length !== parte.opciones) {
          errors.push(`${where}: la parte ${String(q.parte)} de Inglés lleva ${parte.opciones} opciones (tiene ${q.options.length})`);
        }
      }
      if (nonEmpty(q.answer) && nonEmpty(q.explanation) && /\b(opci[oó]n|respuesta)\s+(correcta\s+)?(es\s+)?(la\s+)?[A-H]\b/.test(q.explanation)) {
        errors.push(`${where}: la explicación no debe nombrar la letra de la respuesta (las opciones se pueden reordenar)`);
      }

      if (!Array.isArray(q.options) || q.options.length < 2) {
        errors.push(`${where}: debe tener al menos 2 opciones`);
        return;
      }
      if (q.options.length > 8) errors.push(`${where}: demasiadas opciones (${q.options.length})`);
      const optionIds = new Set<string>();
      const optionTexts = new Set<string>();
      q.options.forEach((o, j) => {
        if (!isObj(o) || !nonEmpty(o.id) || !nonEmpty(o.text)) {
          errors.push(`${where}: la opción ${j} necesita "id" y "text"`);
          return;
        }
        if (o.figure !== undefined) errors.push(...validateFigure(o.figure, `${where} opción ${String(o.id)}`));
        if (o.trampa !== undefined && !(String(o.trampa) in TRAPS)) errors.push(`${where}: trampa inválida "${String(o.trampa)}" en la opción ${String(o.id)}`);
        if (o.trampa !== undefined && !nonEmpty(o.porQueNo)) errors.push(`${where}: la opción ${String(o.id)} tiene trampa pero no "porQueNo"`);
        if ((o.trampa !== undefined || o.porQueNo !== undefined) && o.id === q.answer) errors.push(`${where}: la respuesta correcta no lleva trampa`);
        if (o.ejemplo !== undefined && (o.id === q.answer || q.parte !== 1)) errors.push(`${where}: "ejemplo" solo va en distractores de la parte 1 de Inglés`);
        if (optionIds.has(o.id)) errors.push(`${where}: opción repetida "${o.id}"`);
        optionIds.add(o.id);
        const t = o.text.trim().toLowerCase();
        if (optionTexts.has(t)) errors.push(`${where}: texto de opción repetido "${o.text}"`);
        optionTexts.add(t);
      });
      if (nonEmpty(q.answer) && !optionIds.has(q.answer)) {
        errors.push(`${where}: la respuesta "${q.answer}" no está entre las opciones`);
      }
    });
  }

  for (const id of stimulusIds) {
    if (!usedStimuli.has(id)) errors.push(`stimuli.json: el estímulo "${id}" no lo usa ninguna pregunta`);
  }
  return errors;
}
