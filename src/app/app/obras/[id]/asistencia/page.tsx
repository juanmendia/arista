"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/client";
import { formatARS } from "@/lib/money";

type Item = {
  id: string;
  nombre: string;
  oficio: string;
  valor_vigente: number;
  estado: "presente" | "medio_dia" | "ausente" | null;
};

export default function AsistenciaPage() {
  const { id } = useParams<{ id: string }>();
  const [fecha, setFecha] = useState("");
  const [obra, setObra] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [soloLectura, setSoloLectura] = useState(false);
  const [msg, setMsg] = useState("");

  async function load(nextFecha?: string) {
    const q = nextFecha ? `?fecha=${nextFecha}` : "";
    const data = await api<{
      fecha: string;
      obra: { nombre: string };
      trabajadores: Item[];
      solo_lectura: boolean;
    }>(`/api/obras/${id}/asistencia${q}`);
    setFecha(data.fecha);
    setObra(data.obra.nombre);
    setItems(data.trabajadores);
    setSoloLectura(data.solo_lectura);
  }

  useEffect(() => {
    load().catch((err: Error) => setMsg(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function marcar(trabajadorId: string, estado: Item["estado"]) {
    setItems((prev) =>
      prev.map((item) => (item.id === trabajadorId ? { ...item, estado } : item)),
    );
  }

  async function guardar() {
    try {
      await api(`/api/obras/${id}/asistencia`, {
        method: "PUT",
        body: JSON.stringify({
          fecha,
          items: items
            .filter((item) => item.estado)
            .map((item) => ({ trabajador_id: item.id, estado: item.estado })),
        }),
      });
      setMsg("Día guardado.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "No se pudo guardar.");
    }
  }

  return (
    <AppShell banner={soloLectura ? "Cuenta en solo lectura." : null}>
      <p className="text-sm text-muted">{obra}</p>
      <h1 className="text-3xl font-semibold">Asistencia</h1>
      <input
        type="date"
        value={fecha}
        onChange={(e) => {
          setFecha(e.target.value);
          load(e.target.value).catch((err: Error) => setMsg(err.message));
        }}
        className="tap mt-3 w-full rounded-2xl border border-line bg-card px-4"
      />
      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <article key={item.id} className="rounded-3xl border border-line bg-card p-4">
            <p className="font-semibold">{item.nombre}</p>
            <p className="text-sm text-muted">
              {item.oficio} · {formatARS(item.valor_vigente)}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  ["presente", "P", "Presente"],
                  ["medio_dia", "½", "Medio día"],
                  ["ausente", "A", "Ausente"],
                ] as const
              ).map(([estado, corto, label]) => (
                <button
                  key={estado}
                  disabled={soloLectura}
                  onClick={() => marcar(item.id, estado)}
                  className={`tap rounded-2xl text-lg font-semibold ${
                    item.estado === estado ? "bg-graphite text-white" : "bg-paper"
                  }`}
                  aria-label={label}
                >
                  {corto}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
      {msg ? <p className="mt-3 text-sm text-steel">{msg}</p> : null}
      <button
        onClick={guardar}
        disabled={soloLectura}
        className="tap mt-4 w-full rounded-2xl bg-clay font-semibold text-white disabled:opacity-50"
      >
        Guardar día
      </button>
    </AppShell>
  );
}
