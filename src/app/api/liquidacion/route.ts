export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { addDays, startOfWeekMonday, todayAR, weekDays } from "@/lib/dates";
import { requireCuenta } from "@/lib/guard";
import { diasDe, montoDia, type AsistenciaEstado, type Modalidad } from "@/lib/payroll";
import { noStore } from "@/lib/session";
import { formatARS } from "@/lib/money";

export async function GET(request: Request) {
  const auth = await requireCuenta(request);
  if (auth instanceof Response) return auth;
  const url = new URL(request.url);
  const lunes = startOfWeekMonday(url.searchParams.get("semana") || todayAR());
  const domingo = addDays(lunes, 6);
  const dias = weekDays(lunes);

  const trabajadores = await sql<{
    id: string;
    nombre: string;
    oficio: string;
    modalidad: Modalidad;
    valor_vigente: number;
    activo: boolean;
  }>(
    `select id, nombre, oficio, modalidad, valor_vigente, activo
     from trabajadores where cuenta_id = $1 order by nombre`,
    [auth.cuenta.id],
  );

  const filas = [];
  for (const t of trabajadores) {
    const marcas = await sql<{
      fecha: string;
      estado: AsistenciaEstado;
      valor_aplicado: number;
      obra_id: string;
    }>(
      `select a.fecha::text as fecha, a.estado, a.valor_aplicado, a.obra_id
       from asistencias a
       join obras o on o.id = a.obra_id
       where a.trabajador_id = $1 and o.cuenta_id = $2 and a.fecha between $3 and $4
       order by a.fecha`,
      [t.id, auth.cuenta.id, lunes, domingo],
    );
    const pagos = await sql<{ tipo: string; monto: number; fecha: string; nota: string }>(
      `select tipo, monto, fecha::text as fecha, nota
       from movimientos_pago
       where trabajador_id = $1 and fecha between $2 and $3
       order by fecha`,
      [t.id, lunes, domingo],
    );
    let diasTrabajados = 0;
    let subtotal = 0;
    for (const marca of marcas) {
      diasTrabajados += diasDe(marca.estado);
      subtotal += montoDia(t.modalidad, Number(marca.valor_aplicado), marca.estado);
    }
    const adelantos = pagos
      .filter((p) => p.tipo === "adelanto")
      .reduce((acc, p) => acc + Number(p.monto), 0);
    const liquidado = pagos
      .filter((p) => p.tipo === "liquidacion")
      .reduce((acc, p) => acc + Number(p.monto), 0);
    const saldo = subtotal - adelantos - liquidado;
    filas.push({
      trabajador_id: t.id,
      nombre: t.nombre,
      oficio: t.oficio,
      modalidad: t.modalidad,
      dias_trabajados: diasTrabajados,
      subtotal,
      adelantos,
      liquidado,
      saldo,
      marcas: marcas.map((m) => ({
        fecha: String(m.fecha).slice(0, 10),
        estado: m.estado,
        valor_aplicado: Number(m.valor_aplicado),
      })),
      pagos,
    });
  }

  const resumen = filas
    .filter((f) => f.dias_trabajados > 0 || f.adelantos > 0)
    .map(
      (f) =>
        `${f.nombre} (${f.oficio}): ${f.dias_trabajados} día${f.dias_trabajados === 1 ? "" : "s"} · subtotal ${formatARS(f.subtotal)} · adelantos ${formatARS(f.adelantos)} · saldo ${formatARS(f.saldo)}`,
    )
    .join("\n");

  const texto = `Liquidación semana ${lunes} al ${domingo}\n${auth.cuenta.nombre_profesional}\n\n${resumen || "Sin movimientos esta semana."}\n\nTotal a pagar: ${formatARS(filas.reduce((acc, f) => acc + Math.max(f.saldo, 0), 0))}`;

  return Response.json(
    {
      lunes,
      domingo,
      dias,
      filas,
      texto_whatsapp: texto,
      solo_lectura: auth.cuenta.estado !== "activa",
    },
    { headers: noStore() },
  );
}
