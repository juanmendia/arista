import { readFile } from "node:fs/promises";
import { sqlCore as sql } from "./db-core";
import { addDays, startOfWeekMonday, todayAR } from "./dates";
import { newId, newPublicToken } from "./ids";
import { estadoEtapa } from "./payroll";
import type { Usuario } from "./session";

async function svgDataUrl(name: string): Promise<string> {
  const svg = await readFile(`public/seed/${name}.svg`, "utf8");
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export async function ensureDemoCuenta(usuario: Usuario): Promise<string> {
  const existing = await sql<{ id: string }>(
    "select id from cuentas where usuario_id = $1 and es_demo = true",
    [usuario.id],
  );
  if (existing[0]) return existing[0].id;

  const cuentaId = newId();
  const obraId = newId();
  const trialEnds = new Date(Date.now() + 14 * 86_400_000).toISOString();
  const token = newPublicToken();

  await sql(
    `insert into cuentas (id, usuario_id, plan, trial_ends_at, estado, nombre_profesional, whatsapp, es_demo)
     values ($1, $2, 'trial', $3, 'activa', $4, $5, true)`,
    [cuentaId, usuario.id, trialEnds, "Obras Martínez · MMO", "2954 55-2180"],
  );

  await sql(
    `insert into obras (id, cuenta_id, nombre, cliente_nombre, direccion, estado, public_token, public_enabled)
     values ($1, $2, $3, $4, $5, 'activa', $6, true)`,
    [
      obraId,
      cuentaId,
      "Vivienda Familia Gómez",
      "Familia Gómez",
      "Av. San Martín 1840, Santa Rosa, La Pampa",
      token,
    ],
  );

  const etapas = [
    ["Cimientos", 1, 100],
    ["Mampostería", 2, 100],
    ["Techos", 3, 80],
    ["Instalaciones", 4, 45],
    ["Revoques y terminaciones", 5, 10],
  ] as const;
  const etapaIds: string[] = [];
  for (const [nombre, orden, porcentaje] of etapas) {
    const id = newId();
    etapaIds.push(id);
    await sql(
      `insert into etapas (id, obra_id, nombre, orden, porcentaje, estado)
       values ($1, $2, $3, $4, $5, $6)`,
      [id, obraId, nombre, orden, porcentaje, estadoEtapa(porcentaje)],
    );
  }

  const trabajadores = [
    ["Ramón Sosa", "Oficial albañil", "jornal", 48000],
    ["Diego Pereyra", "Ayudante", "jornal", 32000],
    ["Martín Quiroga", "Electricista", "jornal", 52000],
    ["Luis Ferreyra", "Plomero", "jornal", 50000],
  ] as const;
  const trabajadorIds: string[] = [];
  for (const [nombre, oficio, modalidad, valor] of trabajadores) {
    const id = newId();
    trabajadorIds.push(id);
    await sql(
      `insert into trabajadores (id, cuenta_id, nombre, oficio, modalidad, valor_vigente, activo)
       values ($1, $2, $3, $4, $5, $6, true)`,
      [id, cuentaId, nombre, oficio, modalidad, valor],
    );
  }

  const monday = startOfWeekMonday(todayAR());
  const week = [0, 1, 2, 3, 4].map((d) => addDays(monday, d));
  const pattern: Record<number, Array<"presente" | "medio_dia" | "ausente">> = {
    0: ["presente", "presente", "presente", "presente", "medio_dia"],
    1: ["presente", "presente", "presente", "ausente", "presente"],
    2: ["presente", "medio_dia", "ausente", "presente", "presente"],
    3: ["presente", "presente", "presente", "presente", "ausente"],
  };
  for (let t = 0; t < trabajadorIds.length; t++) {
    for (let d = 0; d < week.length; d++) {
      const estado = pattern[t][d];
      await sql(
        `insert into asistencias (id, obra_id, trabajador_id, fecha, estado, valor_aplicado, nota)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [
          newId(),
          obraId,
          trabajadorIds[t],
          week[d],
          estado,
          trabajadores[t][3],
          estado === "ausente" ? "Faltó con aviso" : "",
        ],
      );
    }
  }

  await sql(
    `insert into movimientos_pago (id, trabajador_id, obra_id, fecha, tipo, monto, nota)
     values ($1, $2, $3, $4, 'adelanto', $5, $6)`,
    [newId(), trabajadorIds[0], obraId, addDays(monday, 1), 40000, "Adelanto de mitad de semana"],
  );
  await sql(
    `insert into movimientos_pago (id, trabajador_id, obra_id, fecha, tipo, monto, nota)
     values ($1, $2, $3, $4, 'adelanto', $5, $6)`,
    [newId(), trabajadorIds[1], obraId, addDays(monday, 2), 20000, "Adelanto para el almacén"],
  );

  const fotos = {
    cimientos: await svgDataUrl("cimientos"),
    mamposteria: await svgDataUrl("mamposteria"),
    techos: await svgDataUrl("techos"),
    instalaciones: await svgDataUrl("instalaciones"),
  };

  const novedades = [
    {
      etapa: etapaIds[1],
      fecha: addDays(monday, 0),
      texto: "Cerramos la mampostería de planta baja. Quedó escuadra y plomo, listo para encadenado.",
      visible: true,
      fotos: [fotos.mamposteria, fotos.cimientos],
    },
    {
      etapa: etapaIds[2],
      fecha: addDays(monday, 2),
      texto: "Arrancamos la estructura del techo. Hoy quedó el 80% de las cabreadas y la cumbrera.",
      visible: true,
      fotos: [fotos.techos],
    },
    {
      etapa: etapaIds[3],
      fecha: addDays(monday, 3),
      texto: "Nota interna: el electricista pidió correr el tablero 40 cm. No se lo mostramos al dueño hasta confirmar con él.",
      visible: false,
      fotos: [fotos.instalaciones],
    },
  ];

  for (const novedad of novedades) {
    const id = newId();
    await sql(
      `insert into novedades (id, obra_id, etapa_id, fecha, texto, visible_cliente)
       values ($1, $2, $3, $4, $5, $6)`,
      [id, obraId, novedad.etapa, novedad.fecha, novedad.texto, novedad.visible],
    );
    for (let i = 0; i < novedad.fotos.length; i++) {
      await sql(
        "insert into novedad_fotos (id, novedad_id, data_url, orden) values ($1, $2, $3, $4)",
        [newId(), id, novedad.fotos[i], i],
      );
    }
  }

  return cuentaId;
}
