"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/client";
import { formatARS } from "@/lib/money";

type Trabajador = {
  id: string;
  nombre: string;
  oficio: string;
  modalidad: string;
  valor_vigente: number;
  activo: boolean;
};

export default function PersonalPage() {
  const [items, setItems] = useState<Trabajador[]>([]);
  const [soloLectura, setSoloLectura] = useState(false);
  const [nombre, setNombre] = useState("");
  const [oficio, setOficio] = useState("");
  const [modalidad, setModalidad] = useState("jornal");
  const [valor, setValor] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const data = await api<{ trabajadores: Trabajador[]; solo_lectura: boolean }>(
      "/api/trabajadores",
    );
    setItems(data.trabajadores);
    setSoloLectura(data.solo_lectura);
  }

  useEffect(() => {
    load().catch((err: Error) => setMsg(err.message));
  }, []);

  async function alta() {
    try {
      await api("/api/trabajadores", {
        method: "POST",
        body: JSON.stringify({
          nombre,
          oficio,
          modalidad,
          valor_vigente: Number(valor),
        }),
      });
      setNombre("");
      setOficio("");
      setValor("");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "No se pudo cargar.");
    }
  }

  return (
    <AppShell banner={soloLectura ? "Cuenta en solo lectura." : null}>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Personal</h1>
        <Link href="/app/personal/liquidacion" className="text-sm font-semibold text-clay">
          Liquidación
        </Link>
      </div>
      <div className="mt-4 space-y-3 rounded-3xl border border-line bg-card p-4">
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="tap w-full rounded-2xl border border-line px-4"
          placeholder="Nombre"
        />
        <input
          value={oficio}
          onChange={(e) => setOficio(e.target.value)}
          className="tap w-full rounded-2xl border border-line px-4"
          placeholder="Oficio"
        />
        <select
          value={modalidad}
          onChange={(e) => setModalidad(e.target.value)}
          className="tap w-full rounded-2xl border border-line px-4"
        >
          <option value="jornal">Jornal</option>
          <option value="hora">Hora</option>
          <option value="semanal">Semanal</option>
        </select>
        <input
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          className="tap w-full rounded-2xl border border-line px-4"
          placeholder="Valor en ARS"
          inputMode="numeric"
        />
        <button
          onClick={alta}
          disabled={soloLectura}
          className="tap w-full rounded-2xl bg-clay font-semibold text-white"
        >
          Alta rápida
        </button>
      </div>
      {msg ? <p className="mt-3 text-sm text-clay">{msg}</p> : null}
      <div className="mt-5 space-y-3">
        {items.map((item) => (
          <article key={item.id} className="rounded-2xl border border-line bg-card p-4">
            <p className="font-semibold">{item.nombre}</p>
            <p className="text-sm text-muted">
              {item.oficio} · {item.modalidad} · {formatARS(item.valor_vigente)}
            </p>
          </article>
        ))}
      </div>
    </AppShell>
  );
}
