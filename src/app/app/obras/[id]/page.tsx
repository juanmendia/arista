"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/client";

type Data = {
  obra: {
    id: string;
    nombre: string;
    cliente_nombre: string;
    direccion: string;
    estado: string;
  };
  avance_global: number;
  solo_lectura: boolean;
};

export default function ObraPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Data>(`/api/obras/${id}`)
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, [id]);

  async function finalizar() {
    await api(`/api/obras/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ estado: "finalizada" }),
    });
    router.push("/app");
  }

  if (!data) {
    return (
      <AppShell>
        <p className="text-muted">{error || "Cargando obra…"}</p>
      </AppShell>
    );
  }

  return (
    <AppShell banner={data.solo_lectura ? "Cuenta en solo lectura." : null}>
      <p className="text-sm text-muted">{data.obra.cliente_nombre}</p>
      <h1 className="text-3xl font-semibold">{data.obra.nombre}</h1>
      <p className="text-muted">{data.obra.direccion}</p>
      <p className="mt-4 text-4xl font-semibold text-clay">{data.avance_global}%</p>
      <div className="mt-5 grid gap-3">
        <Link href={`/app/obras/${id}/asistencia`} className="tap grid place-items-center rounded-2xl bg-clay font-semibold text-white">
          Asistencia del día
        </Link>
        <Link href={`/app/obras/${id}/avance`} className="tap grid place-items-center rounded-2xl bg-graphite font-semibold text-white">
          Avance y fotos
        </Link>
        <Link href={`/app/obras/${id}/link`} className="tap grid place-items-center rounded-2xl border border-line bg-card font-semibold">
          Link para el dueño
        </Link>
        <Link href="/app/personal/liquidacion" className="tap grid place-items-center rounded-2xl border border-line bg-card font-semibold">
          Liquidación semanal
        </Link>
      </div>
      {data.obra.estado === "activa" && !data.solo_lectura ? (
        <button onClick={finalizar} className="tap mt-6 w-full rounded-2xl text-sm font-semibold text-muted">
          Finalizar obra y liberar cupo
        </button>
      ) : null}
    </AppShell>
  );
}
