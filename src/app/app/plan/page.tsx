"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/client";
import { formatARS } from "@/lib/money";

type PlanData = {
  cuenta: {
    plan: string;
    estado: string;
    trial_ends_at: string | null;
    medio_pago: string | null;
    nombre_profesional: string;
  };
  plan: { nombre: string; cupo: number; precio: number };
  obras_activas: number;
  trial_dias: number | null;
};

export default function PlanPage() {
  const [data, setData] = useState<PlanData | null>(null);
  const [medio, setMedio] = useState("mercado_pago");
  const [msg, setMsg] = useState("");

  async function load() {
    setData(await api<PlanData>("/api/plan"));
  }

  useEffect(() => {
    load().catch((err: Error) => setMsg(err.message));
  }, []);

  async function accion(body: object) {
    try {
      await api("/api/plan", { method: "POST", body: JSON.stringify(body) });
      await load();
      setMsg("Listo.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "No se pudo actualizar.");
    }
  }

  if (!data) {
    return (
      <AppShell>
        <p>{msg || "Cargando plan…"}</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <h1 className="text-3xl font-semibold">Plan y trial</h1>
      <p className="mt-1 text-muted">{data.cuenta.nombre_profesional}</p>
      <section className="mt-4 rounded-3xl border border-line bg-card p-4">
        <p className="text-sm text-muted">Estado</p>
        <p className="text-xl font-semibold">
          {data.plan.nombre} · {data.cuenta.estado.replace("_", " ")}
        </p>
        <p className="mt-2 text-sm">
          Cupo: {data.obras_activas}/{data.plan.cupo} obras activas
        </p>
        {data.cuenta.plan === "trial" ? (
          <p className="mt-1 text-sm">
            Días restantes del trial: {Math.max(data.trial_dias ?? 0, 0)} de 14
          </p>
        ) : null}
        <p className="mt-3 text-sm text-muted">
          Cobro simulado para el piloto. Setup $0. Actualización trimestral por IPC
          (INDEC) avisada con 15 días. Sin permanencia.
        </p>
      </section>

      <section className="mt-5 space-y-3">
        <label className="block text-sm font-medium">
          Medio de pago simulado
          <select
            value={medio}
            onChange={(e) => setMedio(e.target.value)}
            className="tap mt-1 w-full rounded-2xl border border-line bg-card px-4"
          >
            <option value="mercado_pago">Mercado Pago Suscripciones</option>
            <option value="transferencia">Transferencia bancaria</option>
          </select>
        </label>
        <button
          onClick={() => accion({ action: "cambiar_plan", plan: "base_3", medio_pago: medio })}
          className="tap w-full rounded-2xl bg-clay font-semibold text-white"
        >
          Plan Inicial {formatARS(99000)}/mes · hasta 3 obras
        </button>
        <button
          onClick={() => accion({ action: "cambiar_plan", plan: "pro_8", medio_pago: medio })}
          className="tap w-full rounded-2xl bg-graphite font-semibold text-white"
        >
          Plan Crecimiento {formatARS(149000)}/mes · hasta 8 obras
        </button>
      </section>

      <section className="mt-6 space-y-3 rounded-3xl border border-dashed border-line p-4">
        <p className="font-semibold">Botones de prueba del piloto</p>
        <button
          onClick={() => accion({ action: "vencer_trial" })}
          className="tap w-full rounded-2xl border border-line bg-card font-semibold"
        >
          Simular trial vencido → solo lectura
        </button>
        <button
          onClick={() => accion({ action: "reactivar" })}
          className="tap w-full rounded-2xl border border-line bg-card font-semibold"
        >
          Volver a activar
        </button>
      </section>
      {msg ? <p className="mt-3 text-sm text-steel">{msg}</p> : null}
    </AppShell>
  );
}
