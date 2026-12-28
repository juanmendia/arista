"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/client";

type AdminData = {
  cuentas: {
    id: string;
    nombre_profesional: string;
    email: string;
    plan: string;
    estado: string;
    obras: number;
  }[];
  obras: {
    id: string;
    cuenta_id: string;
    nombre: string;
    cliente_nombre: string;
    estado: string;
  }[];
};

export default function AdminPage() {
  const router = useRouter();
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<AdminData>("/api/admin/cuentas")
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  async function abrir(cuentaId: string) {
    await api("/api/session/switch", {
      method: "POST",
      body: JSON.stringify({ cuenta_id: cuentaId }),
    });
    router.push("/app");
  }

  return (
    <AppShell>
      <h1 className="text-3xl font-semibold">Administración</h1>
      <p className="mt-1 text-muted">Todas las cuentas y obras de la plataforma.</p>
      {error ? <p className="mt-3 text-clay">{error}</p> : null}
      <div className="mt-4 space-y-3">
        {(data?.cuentas ?? []).map((cuenta) => (
          <article key={cuenta.id} className="rounded-2xl border border-line bg-card p-4">
            <p className="font-semibold">{cuenta.nombre_profesional}</p>
            <p className="text-sm text-muted">
              {cuenta.email} · {cuenta.plan} · {cuenta.estado} · {cuenta.obras} obras
            </p>
            <button
              onClick={() => abrir(cuenta.id)}
              className="tap mt-3 w-full rounded-2xl bg-graphite font-semibold text-white"
            >
              Inspeccionar cuenta
            </button>
          </article>
        ))}
      </div>
    </AppShell>
  );
}
