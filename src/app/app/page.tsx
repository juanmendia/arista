"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/client";

type Session = {
  cuenta: null | {
    nombre_profesional: string;
    plan: string;
    estado: string;
    cupo: number;
    obras_activas: number;
    trial_dias: number | null;
    es_demo: boolean;
  };
};

type ObrasResponse = {
  obras: {
    id: string;
    nombre: string;
    cliente_nombre: string;
    direccion: string;
    estado: string;
    avance_global: number;
    public_token: string;
  }[];
  cupo: number;
  obras_activas: number;
};

export default function AppHomePage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [obras, setObras] = useState<ObrasResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    const s = await api<Session>("/api/session");
    setSession(s);
    if (s.cuenta) {
      setObras(await api<ObrasResponse>("/api/obras"));
    }
  }

  useEffect(() => {
    load()
      .catch((err: Error) => {
        if (err.message.includes("sesión")) router.push("/login");
        else setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return <main className="px-4 py-16 text-muted">Cargando…</main>;
  }

  if (!session?.cuenta) {
    return (
      <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center gap-4 px-4 py-10">
        <h1 className="text-3xl font-semibold text-graphite">Todavía no hay una cuenta activa</h1>
        <p className="text-muted">Si sos administración, elegí una cuenta. Si no, armá tu trial.</p>
        {error ? <p className="text-clay">{error}</p> : null}
        <Link
          href="/app/admin"
          className="tap grid place-items-center rounded-2xl bg-graphite font-semibold text-white"
        >
          Ir a administración
        </Link>
        <Link
          href="/app/onboarding"
          className="tap grid place-items-center rounded-2xl border border-line bg-card font-semibold"
        >
          Empezar trial 14 días
        </Link>
      </main>
    );
  }

  const banner =
    session.cuenta.estado !== "activa"
      ? "La cuenta está en solo lectura. Andá a Plan para reactivarla o elegir un plan."
      : session.cuenta.plan === "trial"
        ? `Trial: te quedan ${Math.max(session.cuenta.trial_dias ?? 0, 0)} días.`
        : null;

  return (
    <AppShell banner={banner}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{session.cuenta.nombre_profesional}</p>
          <h1 className="text-3xl font-semibold text-graphite">Tus obras</h1>
        </div>
        <span className="rounded-full bg-graphite px-3 py-1 text-sm font-semibold text-white">
          {obras?.obras_activas ?? 0}/{obras?.cupo ?? session.cuenta.cupo} obras
        </span>
      </div>

      <div className="mt-4 flex gap-2">
        <Link
          href="/app/obras/nueva"
          className="tap grid flex-1 place-items-center rounded-2xl bg-clay font-semibold text-white"
        >
          Nueva obra
        </Link>
        <Link
          href="/app/onboarding"
          className="tap grid place-items-center rounded-2xl border border-line bg-card px-4 font-semibold"
        >
          Onboarding
        </Link>
      </div>

      {error ? <p className="mt-3 text-clay">{error}</p> : null}

      <div className="mt-5 space-y-3">
        {(obras?.obras ?? []).map((obra) => (
          <article key={obra.id} className="rounded-3xl border border-line bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link href={`/app/obras/${obra.id}`} className="text-xl font-semibold text-graphite">
                  {obra.nombre}
                </Link>
                <p className="text-sm text-muted">
                  {obra.cliente_nombre} · {obra.estado === "activa" ? "Activa" : "Finalizada"}
                </p>
              </div>
              <p className="text-2xl font-semibold text-clay">{obra.avance_global}%</p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-clay"
                style={{ width: `${obra.avance_global}%` }}
              />
            </div>
            {obra.estado === "activa" ? (
              <div className="mt-4 grid grid-cols-3 gap-2">
                <Link
                  href={`/app/obras/${obra.id}/asistencia`}
                  className="tap grid place-items-center rounded-xl bg-paper text-sm font-semibold"
                >
                  Asistencia
                </Link>
                <Link
                  href={`/app/obras/${obra.id}/avance`}
                  className="tap grid place-items-center rounded-xl bg-paper text-sm font-semibold"
                >
                  Avance
                </Link>
                <Link
                  href={`/app/obras/${obra.id}/link`}
                  className="tap grid place-items-center rounded-xl bg-paper text-sm font-semibold"
                >
                  Link cliente
                </Link>
              </div>
            ) : (
              <Link
                href={`/app/obras/${obra.id}`}
                className="mt-4 inline-flex text-sm font-semibold text-steel"
              >
                Ver historial
              </Link>
            )}
          </article>
        ))}
      </div>
    </AppShell>
  );
}
