"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api, copyText } from "@/lib/client";
import { addDays, startOfWeekMonday, todayAR } from "@/lib/dates";
import { formatARS } from "@/lib/money";
import { waShare } from "@/lib/whatsapp";

type Fila = {
  trabajador_id: string;
  nombre: string;
  oficio: string;
  dias_trabajados: number;
  subtotal: number;
  adelantos: number;
  liquidado: number;
  saldo: number;
};

export default function LiquidacionPage() {
  const [semana, setSemana] = useState(startOfWeekMonday(todayAR()));
  const [filas, setFilas] = useState<Fila[]>([]);
  const [texto, setTexto] = useState("");
  const [soloLectura, setSoloLectura] = useState(false);
  const [msg, setMsg] = useState("");
  const [monto, setMonto] = useState<Record<string, string>>({});

  async function load(next = semana) {
    const data = await api<{
      lunes: string;
      filas: Fila[];
      texto_whatsapp: string;
      solo_lectura: boolean;
    }>(`/api/liquidacion?semana=${next}`);
    setSemana(data.lunes);
    setFilas(data.filas);
    setTexto(data.texto_whatsapp);
    setSoloLectura(data.solo_lectura);
  }

  useEffect(() => {
    load().catch((err: Error) => setMsg(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function pagar(trabajadorId: string, tipo: "adelanto" | "liquidacion") {
    try {
      await api("/api/pagos", {
        method: "POST",
        body: JSON.stringify({
          trabajador_id: trabajadorId,
          tipo,
          monto: Number(monto[trabajadorId] || 0),
        }),
      });
      setMonto((prev) => ({ ...prev, [trabajadorId]: "" }));
      await load();
      setMsg(tipo === "adelanto" ? "Adelanto registrado." : "Liquidación registrada.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "No se pudo registrar.");
    }
  }

  return (
    <AppShell banner={soloLectura ? "Cuenta en solo lectura." : null}>
      <h1 className="text-3xl font-semibold">Liquidación semanal</h1>
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => {
            const prev = addDays(semana, -7);
            setSemana(prev);
            load(prev).catch((err: Error) => setMsg(err.message));
          }}
          className="tap flex-1 rounded-2xl border border-line bg-card font-semibold"
        >
          Semana anterior
        </button>
        <button
          onClick={() => {
            const next = addDays(semana, 7);
            setSemana(next);
            load(next).catch((err: Error) => setMsg(err.message));
          }}
          className="tap flex-1 rounded-2xl border border-line bg-card font-semibold"
        >
          Semana siguiente
        </button>
      </div>
      <p className="mt-2 text-sm text-muted">Semana desde el {semana}</p>

      <div className="mt-4 space-y-3">
        {filas.map((fila) => (
          <article key={fila.trabajador_id} className="rounded-3xl border border-line bg-card p-4">
            <p className="font-semibold">{fila.nombre}</p>
            <p className="text-sm text-muted">{fila.oficio}</p>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div>Días: {fila.dias_trabajados}</div>
              <div>Subtotal: {formatARS(fila.subtotal)}</div>
              <div>Adelantos: {formatARS(fila.adelantos)}</div>
              <div className="font-semibold">Saldo: {formatARS(fila.saldo)}</div>
            </dl>
            <input
              value={monto[fila.trabajador_id] ?? ""}
              onChange={(e) =>
                setMonto((prev) => ({ ...prev, [fila.trabajador_id]: e.target.value }))
              }
              className="tap mt-3 w-full rounded-2xl border border-line px-4"
              placeholder="Monto"
              inputMode="numeric"
            />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                disabled={soloLectura}
                onClick={() => pagar(fila.trabajador_id, "adelanto")}
                className="tap rounded-2xl bg-paper font-semibold"
              >
                + Adelanto
              </button>
              <button
                disabled={soloLectura}
                onClick={() => pagar(fila.trabajador_id, "liquidacion")}
                className="tap rounded-2xl bg-graphite font-semibold text-white"
              >
                Registrar liquidación
              </button>
            </div>
          </article>
        ))}
      </div>

      <button
        onClick={() => copyText(texto).then(() => setMsg("Resumen copiado."))}
        className="tap mt-5 w-full rounded-2xl bg-clay font-semibold text-white"
      >
        Copiar resumen por WhatsApp
      </button>
      <a
        href={waShare(texto)}
        className="tap mt-3 grid place-items-center rounded-2xl bg-ok font-semibold text-white"
      >
        Compartir resumen por WhatsApp
      </a>
      {msg ? <p className="mt-3 text-sm text-steel">{msg}</p> : null}
    </AppShell>
  );
}
