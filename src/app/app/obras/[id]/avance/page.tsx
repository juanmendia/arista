"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api, compressImage } from "@/lib/client";

type Etapa = { id: string; nombre: string; porcentaje: number };
type Novedad = {
  id: string;
  fecha: string;
  texto: string;
  visible_cliente: boolean;
  etapa_nombre: string | null;
  fotos: string[];
};

export default function AvancePage() {
  const { id } = useParams<{ id: string }>();
  const [avance, setAvance] = useState(0);
  const [etapas, setEtapas] = useState<Etapa[]>([]);
  const [novedades, setNovedades] = useState<Novedad[]>([]);
  const [texto, setTexto] = useState("");
  const [etapaId, setEtapaId] = useState("");
  const [visible, setVisible] = useState(true);
  const [fotos, setFotos] = useState<string[]>([]);
  const [soloLectura, setSoloLectura] = useState(false);
  const [msg, setMsg] = useState("");

  async function load() {
    const obra = await api<{
      avance_global: number;
      etapas: Etapa[];
      solo_lectura: boolean;
    }>(`/api/obras/${id}`);
    const nov = await api<{ novedades: Novedad[] }>(`/api/obras/${id}/novedades`);
    setAvance(obra.avance_global);
    setEtapas(obra.etapas);
    setSoloLectura(obra.solo_lectura);
    setNovedades(nov.novedades);
    if (!etapaId && obra.etapas[0]) setEtapaId(obra.etapas[0].id);
  }

  useEffect(() => {
    load().catch((err: Error) => setMsg(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function setPct(etapa: Etapa, porcentaje: number) {
    await api(`/api/etapas/${etapa.id}`, {
      method: "PATCH",
      body: JSON.stringify({ porcentaje }),
    });
    await load();
  }

  async function onFiles(files: FileList | null) {
    if (!files) return;
    const next: string[] = [];
    for (const file of Array.from(files).slice(0, 4)) {
      next.push(await compressImage(file));
    }
    setFotos(next);
  }

  async function guardarNovedad() {
    try {
      await api(`/api/obras/${id}/novedades`, {
        method: "POST",
        body: JSON.stringify({
          texto,
          etapa_id: etapaId || null,
          visible_cliente: visible,
          fotos,
        }),
      });
      setTexto("");
      setFotos([]);
      await load();
      setMsg("Novedad cargada.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "No se pudo cargar.");
    }
  }

  async function toggle(novedad: Novedad) {
    await api(`/api/novedades/${novedad.id}`, {
      method: "PATCH",
      body: JSON.stringify({ visible_cliente: !novedad.visible_cliente }),
    });
    await load();
  }

  return (
    <AppShell banner={soloLectura ? "Cuenta en solo lectura." : null}>
      <h1 className="text-3xl font-semibold">Avance</h1>
      <p className="mt-1 text-4xl font-semibold text-clay">{avance}%</p>
      <div className="mt-4 space-y-3">
        {etapas.map((etapa) => (
          <article key={etapa.id} className="rounded-3xl border border-line bg-card p-4">
            <div className="flex justify-between">
              <p className="font-semibold">{etapa.nombre}</p>
              <p>{etapa.porcentaje}%</p>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-1">
              {[0, 25, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  disabled={soloLectura}
                  onClick={() => setPct(etapa, pct)}
                  className={`tap rounded-xl text-sm font-semibold ${
                    etapa.porcentaje === pct ? "bg-graphite text-white" : "bg-paper"
                  }`}
                >
                  {pct}
                </button>
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={etapa.porcentaje}
              disabled={soloLectura}
              onChange={(e) => {
                const porcentaje = Number(e.target.value);
                setEtapas((prev) =>
                  prev.map((item) => (item.id === etapa.id ? { ...item, porcentaje } : item)),
                );
              }}
              onPointerUp={(e) => setPct(etapa, Number((e.target as HTMLInputElement).value))}
              className="mt-3 w-full accent-clay"
              aria-label={`Porcentaje de ${etapa.nombre}`}
            />
          </article>
        ))}
      </div>

      <section className="mt-8 space-y-3">
        <h2 className="text-xl font-semibold">Nueva novedad</h2>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="min-h-24 w-full rounded-2xl border border-line bg-card p-4"
          placeholder="Qué pasó hoy en la obra"
        />
        <select
          value={etapaId}
          onChange={(e) => setEtapaId(e.target.value)}
          className="tap w-full rounded-2xl border border-line bg-card px-4"
        >
          {etapas.map((etapa) => (
            <option key={etapa.id} value={etapa.id}>
              {etapa.nombre}
            </option>
          ))}
        </select>
        <label className="tap grid cursor-pointer place-items-center rounded-2xl border border-line bg-card font-semibold">
          {fotos.length ? `${fotos.length} foto${fotos.length === 1 ? "" : "s"} lista${fotos.length === 1 ? "" : "s"}` : "Agregar fotos"}
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => onFiles(e.target.files)}
          />
        </label>
        <button
          onClick={() => setVisible((v) => !v)}
          className={`tap w-full rounded-2xl font-semibold ${
            visible ? "bg-ok text-white" : "bg-graphite text-white"
          }`}
        >
          {visible ? "Visible para el cliente" : "Solo interno"}
        </button>
        <button
          onClick={guardarNovedad}
          disabled={soloLectura}
          className="tap w-full rounded-2xl bg-clay font-semibold text-white"
        >
          Guardar novedad
        </button>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-xl font-semibold">Novedades</h2>
        {novedades.map((novedad) => (
          <article key={novedad.id} className="rounded-2xl border border-line bg-card p-4">
            <p className="text-sm text-muted">
              {novedad.fecha}
              {novedad.etapa_nombre ? ` · ${novedad.etapa_nombre}` : ""}
            </p>
            <p className="mt-1">{novedad.texto}</p>
            <button
              disabled={soloLectura}
              onClick={() => toggle(novedad)}
              className="tap mt-3 w-full rounded-xl bg-paper text-sm font-semibold"
            >
              {novedad.visible_cliente ? "Visible para el cliente" : "Solo interno"} · tocar para cambiar
            </button>
          </article>
        ))}
      </section>
      {msg ? <p className="mt-3 text-sm text-steel">{msg}</p> : null}
    </AppShell>
  );
}
