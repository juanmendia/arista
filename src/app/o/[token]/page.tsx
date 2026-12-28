"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { waLink } from "@/lib/whatsapp";

type PublicObra = {
  nombre: string;
  profesional_nombre: string;
  whatsapp: string;
  avance_global: number;
  etapas: { nombre: string; orden: number; porcentaje: number; estado: string }[];
  novedades: {
    fecha: string;
    texto: string;
    etapa_nombre: string | null;
    fotos: string[];
  }[];
};

export default function VistaDuenoPage() {
  const params = useParams<{ token: string }>();
  const [obra, setObra] = useState<PublicObra | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/public/obras/${params.token}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Este link no está disponible.");
        return res.json() as Promise<PublicObra>;
      })
      .then(setObra)
      .catch((err: Error) => setError(err.message));
  }, [params.token]);

  if (error) {
    return (
      <main className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-16">
        <h1 className="text-2xl font-semibold text-graphite">Link no disponible</h1>
        <p className="mt-2 text-muted">{error}</p>
      </main>
    );
  }

  if (!obra) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-muted">Cargando la obra…</main>
    );
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col gap-5 px-4 py-6 pb-16">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-clay">
        Vista del dueño
      </p>
      <h1 className="text-3xl font-semibold text-graphite">{obra.nombre}</h1>
      <p className="text-muted">A cargo de {obra.profesional_nombre}</p>
      <a
        href={waLink(obra.whatsapp, `Hola, te escribo por la obra ${obra.nombre}.`)}
        className="tap inline-flex items-center justify-center rounded-2xl bg-ok px-4 font-semibold text-white"
      >
        Escribir por WhatsApp
      </a>

      <section className="rounded-3xl bg-graphite p-5 text-white">
        <p className="text-sm text-white/70">Avance global</p>
        <p className="text-5xl font-semibold">{obra.avance_global}%</p>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-clay"
            style={{ width: `${obra.avance_global}%` }}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Etapas</h2>
        {obra.etapas.map((etapa) => (
          <article key={etapa.orden} className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{etapa.nombre}</p>
              <p className="text-sm text-muted">{etapa.porcentaje}%</p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-steel"
                style={{ width: `${etapa.porcentaje}%` }}
              />
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Novedades</h2>
        {obra.novedades.length === 0 ? (
          <p className="text-muted">Todavía no hay novedades para mostrar.</p>
        ) : (
          obra.novedades.map((novedad, index) => (
            <article key={`${novedad.fecha}-${index}`} className="rounded-2xl border border-line bg-card p-4">
              <p className="text-sm text-muted">
                {novedad.fecha}
                {novedad.etapa_nombre ? ` · ${novedad.etapa_nombre}` : ""}
              </p>
              <p className="mt-2">{novedad.texto}</p>
              {novedad.fotos.length > 0 ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {novedad.fotos.map((foto, fotoIndex) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${novedad.fecha}-${index}-${fotoIndex}`}
                      src={foto}
                      alt=""
                      className="h-28 w-full rounded-xl object-cover"
                    />
                  ))}
                </div>
              ) : null}
            </article>
          ))
        )}
      </section>
    </main>
  );
}
