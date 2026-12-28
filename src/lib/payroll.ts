export type Modalidad = "jornal" | "hora" | "semanal";
export type AsistenciaEstado = "presente" | "medio_dia" | "ausente";

export function diasDe(estado: AsistenciaEstado): number {
  if (estado === "presente") return 1;
  if (estado === "medio_dia") return 0.5;
  return 0;
}

export function montoDia(
  modalidad: Modalidad,
  valorAplicado: number,
  estado: AsistenciaEstado,
): number {
  const dias = diasDe(estado);
  if (dias === 0) return 0;
  if (modalidad === "jornal") return Math.round(valorAplicado * dias);
  if (modalidad === "hora") return Math.round(valorAplicado * 8 * dias);
  return Math.round((valorAplicado / 6) * dias);
}

export function estadoEtapa(porcentaje: number): "pendiente" | "en_curso" | "terminada" {
  if (porcentaje <= 0) return "pendiente";
  if (porcentaje >= 100) return "terminada";
  return "en_curso";
}

export function avanceGlobal(porcentajes: number[]): number {
  if (porcentajes.length === 0) return 0;
  const suma = porcentajes.reduce((acc, n) => acc + n, 0);
  return Math.round(suma / porcentajes.length);
}
