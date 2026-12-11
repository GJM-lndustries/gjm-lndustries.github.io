/**
 * Fechas y tarifas oficiales del Saber 11 (fuente: icfes.gov.co).
 * Calendarios A y B de 2027: publicados por el ICFES el 23 de noviembre de 2026 (comunicado) y en su
 * página de cronograma (actualizada el 25 de noviembre).
 * Tarifas 2027: Resolución 000566 del 23 de noviembre de 2026, verificadas el 11 de diciembre de 2026 en la
 * página de tarifas del ICFES (actualizada el 9-dic-2026) y en el PDF de la resolución. El ICFES las expresó con
 * el valor de la UVB de 2026 ($12.110) porque Hacienda aún no había fijado el de 2027: REVISAR si cambian.
 * Cambia `CHECKED_AT` cada vez que se revise.
 */
export const CHECKED_AT = "2026-12-11";
export const CHECKED_LABEL = "11 de diciembre de 2026";

export const SOURCES = {
  tarifas: { label: "ICFES, tarifas examen Saber 11", url: "https://www.icfes.gov.co/evaluaciones-icfes/saber-11/tarifas-examen-saber-11/" },
  resolucionTarifas: { label: "Resolución 000629 del 11 de noviembre de 2025 (PDF)", url: "https://www.icfes.gov.co/wp-content/uploads/2025/11/20251111-000629-resoluciones.pdf" },
  resolucionTarifas2027: { label: "Resolución 000566 del 23 de noviembre de 2026 (PDF)", url: "https://www.icfes.gov.co/wp-content/uploads/2026/12/231126__Resolucion_Tarifas_Icfes_2027_261123_193025.pdf" },
  cronograma: { label: "ICFES, cronograma examen Saber 11", url: "https://www.icfes.gov.co/evaluaciones-icfes/cronograma-de-evaluaciones/cronograma-examen-saber-11/" },
  calendario2027: { label: "ICFES, Icfes publica calendario de pruebas de Estado para 2027 (23-nov-2026)", url: "https://www.icfes.gov.co/icfes-publica-calendario-de-pruebas-de-estado-para-2027/" },
  calendarioB2027Pdf: { label: "Calendario Saber 11 primer semestre 2027 (PDF)", url: "https://www.icfes.gov.co/wp-content/uploads/2026/11/V1_2027_Calendario11B.pdf" },
  calendarioA2027Pdf: { label: "Calendario Saber 11 segundo semestre 2027 (PDF)", url: "https://www.icfes.gov.co/wp-content/uploads/2026/11/V1_2027_Calendario11A.pdf" },
  calendarioA2026: { label: "Calendario Saber 11 segundo semestre 2026 (PDF)", url: "https://www.icfes.gov.co/wp-content/uploads/2026/05/calendario-2026-11A-v2.pdf" },
  inscripcion: { label: "ICFES, trámite de inscripción Saber 11", url: "https://www.icfes.gov.co/atencion-y-servicios-a-la-ciudadania/tramites/inscripcion-aplicacion-y-resultados-del-examen-de-estado-de-la-educacion-media-saber-11/" },
  preSaber: { label: "ICFES, acerca del examen Pre Saber", url: "https://www.icfes.gov.co/evaluaciones-icfes/acerca-del-examen-prueba-pre-saber/" },
  validacion: { label: "ICFES, acerca de Validación del Bachillerato", url: "https://www.icfes.gov.co/evaluaciones-icfes/1-acerca-del-examen-validacion-del-bachillerato-academico/" },
  guia2026: { label: "Guía de orientación Saber 11 2026 (PDF)", url: "https://www.icfes.gov.co/wp-content/uploads/2026/03/17-marzo-guia-de-orientacion-saber-11-2026-2.pdf" },
} as const;

export interface Fee {
  poblacion: string;
  detalle?: string;
  ordinaria: number;
  extraordinaria: number;
}

/**
 * Tarifas 2027 del Saber 11 (Resolución 000566 del 23 de noviembre de 2026). La extraordinaria es 1,5 veces la
 * ordinaria en UVB (≈ 50 % más). Valores copiados de la tabla oficial; no los recalcules.
 */
export const FEES_2027: Fee[] = [
  { poblacion: "Colegio público", ordinaria: 75000, extraordinaria: 113000 },
  { poblacion: "Privado rango I", detalle: "pensión hasta $98.000", ordinaria: 75000, extraordinaria: 113000 },
  { poblacion: "Privado rango II", detalle: "pensión de $98.001 a $176.000", ordinaria: 98000, extraordinaria: 148000 },
  { poblacion: "Privado rango III", detalle: "pensión de $176.001 a $283.000", ordinaria: 100000, extraordinaria: 149000 },
  { poblacion: "Privado rango IV", detalle: "pensión de $283.001 a $505.000", ordinaria: 105000, extraordinaria: 158000 },
  { poblacion: "Privado rango V", detalle: "pensión de $505.001 a $1.500.000", ordinaria: 126000, extraordinaria: 189000 },
  { poblacion: "Privado rango VI", detalle: "pensión de más de $1.500.000", ordinaria: 150000, extraordinaria: 226000 },
  { poblacion: "Bachiller graduado", detalle: "de la 1.ª a la 4.ª inscripción", ordinaria: 150000, extraordinaria: 226000 },
  { poblacion: "Bachiller graduado", detalle: "desde la 5.ª inscripción", ordinaria: 451000, extraordinaria: 677000 },
];

/** Tarifa extemporánea 2027 del Saber 11 (misma resolución). */
export const FEE_EXTEMPORANEA_2027 = 338000;

/** Tarifas 2026 (Resolución 000629 de 2025). Extraordinaria = 50 % más. Se dejan como referencia. */
export const FEES_2026: Fee[] = [
  { poblacion: "Colegio público", ordinaria: 72000, extraordinaria: 108000 },
  { poblacion: "Privado rango I", detalle: "pensión hasta $98.000", ordinaria: 72000, extraordinaria: 108000 },
  { poblacion: "Privado rango II", detalle: "pensión de $98.000 a $176.000", ordinaria: 94000, extraordinaria: 141000 },
  { poblacion: "Privado rango III", detalle: "pensión de $176.001 a $283.000", ordinaria: 95000, extraordinaria: 142000 },
  { poblacion: "Privado rango IV", detalle: "pensión de $283.001 a $505.000", ordinaria: 100000, extraordinaria: 151000 },
  { poblacion: "Privado rango V", detalle: "pensión de $505.001 a $1.500.000", ordinaria: 120000, extraordinaria: 180000 },
  { poblacion: "Privado rango VI", detalle: "pensión de más de $1.500.000", ordinaria: 143000, extraordinaria: 215000 },
  { poblacion: "Bachiller graduado", detalle: "de la 1.ª a la 4.ª inscripción", ordinaria: 143000, extraordinaria: 215000 },
  { poblacion: "Bachiller graduado", detalle: "desde la 5.ª inscripción", ordinaria: 430000, extraordinaria: 646000 },
];

export interface Aplicacion {
  id: string;
  nombre: string;
  registroOrdinario: string;
  registroExtraordinario: string;
  citaciones: string;
  aplicacion: string;
  resultados: string;
}

/** Calendario oficial 2026 (cronograma del ICFES). */
export const CALENDARIO_2026: Aplicacion[] = [
  {
    id: "B-2026",
    nombre: "Calendario B 2026",
    registroOrdinario: "4 de noviembre al 19 de diciembre de 2025",
    registroExtraordinario: "22 de diciembre de 2025 al 16 de enero de 2026",
    citaciones: "27 de febrero de 2026",
    aplicacion: "Domingo 15 de marzo de 2026",
    resultados: "15 de mayo de 2026",
  },
  {
    id: "A-2026",
    nombre: "Calendario A 2026",
    registroOrdinario: "9 de marzo al 1 de mayo de 2026",
    registroExtraordinario: "4 al 22 de mayo de 2026",
    citaciones: "10 de julio de 2026",
    aplicacion: "Domingo 26 de julio de 2026",
    resultados: "25 de septiembre de 2026",
  },
];

/** Calendarios 2027 (comunicado del ICFES del 23-nov-2026 y cronograma actualizado el 25-nov-2026). */
export const CALENDARIO_2027: Aplicacion[] = [
  {
    id: "B-2027",
    nombre: "Calendario B 2027 (primer semestre)",
    registroOrdinario: "1 de diciembre de 2026 al 29 de enero de 2027",
    registroExtraordinario: "1 al 12 de febrero de 2027",
    citaciones: "2 de abril de 2027",
    aplicacion: "Domingo 18 de abril de 2027",
    resultados: "11 de junio de 2027",
  },
  {
    id: "A-2027",
    nombre: "Calendario A 2027 (segundo semestre)",
    registroOrdinario: "15 de marzo al 30 de abril de 2027",
    registroExtraordinario: "3 al 21 de mayo de 2027",
    citaciones: "6 de agosto de 2027",
    aplicacion: "Domingo 22 de agosto de 2027",
    resultados: "22 de octubre de 2027",
  },
];

/**
 * Fecha oficial del examen (AAAA-MM-DD) por «ventana» del plan. Las ventanas se llaman por el mes
 * aproximado con el que se guardaron (calendario B = «AAAA-03», calendario A = «AAAA-07»; «AAAA-08» es el
 * formato viejo del A; «2027-04» se acepta por si se guarda con el mes real). Sin entrada = la fecha
 * todavía no es oficial y se cuenta hasta el primer día del mes.
 */
export const EXAM_DATES_OFFICIAL: Record<string, string> = {
  "2027-03": "2027-04-18",
  "2027-04": "2027-04-18",
  "2027-07": "2027-08-22",
  "2027-08": "2027-08-22",
};

export const formatCOP = (n: number) => `$${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
