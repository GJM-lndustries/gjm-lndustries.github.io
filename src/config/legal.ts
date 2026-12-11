/**
 * Datos del Responsable del Tratamiento y de las políticas legales.
 *
 * Se usan en /tratamiento-de-datos, /politica-de-privacidad, /terminos y /cookies. Si algún valor
 * vuelve a quedar como [MARCADOR], el sitio lo resalta y `pnpm build` muestra una advertencia.
 * (Decreto 1377 de 2013, compilado en el Decreto 1074 de 2015, art. 2.2.2.25.3.1: la política debe
 * indicar nombre o razón social, domicilio, dirección, correo electrónico y teléfono del Responsable.
 * La versión en vivo v13 dejó la dirección y el teléfono «en actualización» y quitó la cédula;
 * aquí se mantiene así por decisión de Julián.)
 */
/**
 * FECHA DE LANZAMIENTO (AAAA-MM-DD): fecha de entrada en vigencia de todas las políticas
 * (publicación en proicfes.com.co).
 */
export const FECHA_LANZAMIENTO = "2026-10-05";

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/** «2026-10-05» → «5 de octubre de 2026» (sin zona horaria: no depende del reloj ni del navegador). */
export function fechaLarga(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} de ${MESES[Number(m[2]) - 1]} de ${m[1]}`;
}

export const LEGAL = {
  responsable: {
    /** Persona natural responsable del tratamiento (titular de la marca GJM lndustries). */
    nombre: "Gelmis Julian Muñoz Chacón",
    /** Ciudad de domicilio (también define la jurisdicción de los Términos). */
    ciudad: "Cali, Valle del Cauca",
    /**
     * Correo para consultas, reclamos, notificaciones y solicitudes de datos personales.
     * Como en la versión en vivo v13, la dirección y el teléfono figuran «en actualización»
     * y se remite a este correo: no se publican la cédula, la dirección ni el teléfono.
     */
    correo: "gjmindustries@proicfes.com.co",
  },
  /** Texto de la fecha de la primera versión; sale de FECHA_LANZAMIENTO (no editar aquí). */
  fechaVigencia: fechaLarga(FECHA_LANZAMIENTO),
  /** Versión de la Política de Tratamiento de Datos (la que se guarda con la autorización de cuenta). */
  version: "1.2.2",
} as const;

/**
 * Versión y fecha de vigencia de cada página legal, iguales a las de la versión en vivo v13
 * (respaldo en la rama en-vivo-v13-build).
 */
export const LEGAL_PAGINAS = {
  "/tratamiento-de-datos": {
    version: "1.2.2",
    vigente: "26 de noviembre de 2026",
  },
  "/terminos": { version: "1.2.1", vigente: "26 de noviembre de 2026" },
  "/politica-de-privacidad": {
    version: "1.1.1",
    vigente: "26 de noviembre de 2026",
  },
  "/cookies": { version: "1.1", vigente: "29 de octubre de 2026" },
} as const;

export type LegalPath = keyof typeof LEGAL_PAGINAS;

export const PLACEHOLDER_RE = /^\[.+\]$/;

/** Campos de LEGAL que aún tienen el texto de ejemplo entre corchetes. */
export function pendingLegalPlaceholders(): string[] {
  const values = [...Object.values(LEGAL.responsable), LEGAL.fechaVigencia];
  return values.filter(v => PLACEHOLDER_RE.test(v));
}
