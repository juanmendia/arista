export function formatARS(value: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);
}

export function parseARS(input: string): number {
  const cleaned = input.replace(/[^\d]/g, "");
  return cleaned ? Number(cleaned) : 0;
}
