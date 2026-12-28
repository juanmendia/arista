export type PlanId = "trial" | "base_3" | "pro_8";
export type CuentaEstado = "activa" | "solo_lectura" | "pausada";

export const PLANES = {
  trial: {
    id: "trial" as const,
    nombre: "Trial 14 días",
    cupo: 1,
    precio: 0,
  },
  base_3: {
    id: "base_3" as const,
    nombre: "Plan Inicial",
    cupo: 3,
    precio: 99_000,
  },
  pro_8: {
    id: "pro_8" as const,
    nombre: "Plan Crecimiento",
    cupo: 8,
    precio: 149_000,
  },
};

export function cupoDe(plan: PlanId): number {
  return PLANES[plan].cupo;
}

export const PLANTILLAS = {
  obra_nueva: {
    id: "obra_nueva",
    nombre: "Obra nueva",
    etapas: [
      "Cimientos",
      "Mampostería",
      "Techos",
      "Instalaciones",
      "Revoques y terminaciones",
    ],
  },
  refaccion: {
    id: "refaccion",
    nombre: "Refacción",
    etapas: [
      "Demolición y preparación",
      "Instalaciones",
      "Albañilería",
      "Terminaciones",
      "Limpieza final",
    ],
  },
  ampliacion: {
    id: "ampliacion",
    nombre: "Ampliación",
    etapas: [
      "Cimientos",
      "Estructura",
      "Cerramientos",
      "Instalaciones",
      "Terminaciones",
    ],
  },
} as const;

export type PlantillaId = keyof typeof PLANTILLAS;
