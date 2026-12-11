import { describe, expect, it } from "vitest";
import { CALENDARIO_2027, FEES_2026, FEES_2027, FEE_EXTEMPORANEA_2027, SOURCES } from "./examInfo";

describe("Tarifas 2027 (Resolución 000566 del 23-nov-2026)", () => {
  it("coinciden con la tabla oficial del ICFES", () => {
    const tabla = FEES_2027.map(f => [f.poblacion, f.detalle ?? "", f.ordinaria, f.extraordinaria]);
    expect(tabla).toEqual([
      ["Colegio público", "", 75000, 113000],
      ["Privado rango I", "pensión hasta $98.000", 75000, 113000],
      ["Privado rango II", "pensión de $98.001 a $176.000", 98000, 148000],
      ["Privado rango III", "pensión de $176.001 a $283.000", 100000, 149000],
      ["Privado rango IV", "pensión de $283.001 a $505.000", 105000, 158000],
      ["Privado rango V", "pensión de $505.001 a $1.500.000", 126000, 189000],
      ["Privado rango VI", "pensión de más de $1.500.000", 150000, 226000],
      ["Bachiller graduado", "de la 1.ª a la 4.ª inscripción", 150000, 226000],
      ["Bachiller graduado", "desde la 5.ª inscripción", 451000, 677000],
    ]);
    expect(FEE_EXTEMPORANEA_2027).toBe(338000);
  });

  it("la extraordinaria cuesta cerca de un 50 % más que la ordinaria", () => {
    for (const f of FEES_2027) {
      const ratio = f.extraordinaria / f.ordinaria;
      expect(ratio, f.poblacion).toBeGreaterThan(1.48);
      expect(ratio, f.poblacion).toBeLessThan(1.52);
    }
  });

  it("2027 es más caro que 2026 en cada fila y cita la resolución oficial", () => {
    FEES_2027.forEach((f, i) => expect(f.ordinaria).toBeGreaterThan(FEES_2026[i].ordinaria));
    expect(SOURCES.resolucionTarifas2027.url).toMatch(/^https:\/\/www\.icfes\.gov\.co\/wp-content\/uploads\/2026\/12\/.*\.pdf$/);
  });

  it("los calendarios 2027 siguen publicados", () => {
    expect(CALENDARIO_2027.map(c => c.aplicacion)).toEqual(["Domingo 18 de abril de 2027", "Domingo 22 de agosto de 2027"]);
  });
});
