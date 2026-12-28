"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/client";
import { PLANTILLAS, type PlantillaId } from "@/lib/plans";

export default function NuevaObraPage() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [cliente, setCliente] = useState("");
  const [direccion, setDireccion] = useState("");
  const [plantilla, setPlantilla] = useState<PlantillaId>("obra_nueva");
  const [error, setError] = useState("");

  async function crear() {
    try {
      const data = await api<{ id: string }>("/api/obras", {
        method: "POST",
        body: JSON.stringify({
          nombre,
          cliente_nombre: cliente,
          direccion,
          plantilla,
        }),
      });
      router.push(`/app/obras/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear.");
    }
  }

  return (
    <AppShell>
      <h1 className="text-3xl font-semibold">Nueva obra</h1>
      <div className="mt-4 space-y-3">
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="tap w-full rounded-2xl border border-line bg-card px-4"
          placeholder="Nombre de la obra"
        />
        <input
          value={cliente}
          onChange={(e) => setCliente(e.target.value)}
          className="tap w-full rounded-2xl border border-line bg-card px-4"
          placeholder="Dueño"
        />
        <input
          value={direccion}
          onChange={(e) => setDireccion(e.target.value)}
          className="tap w-full rounded-2xl border border-line bg-card px-4"
          placeholder="Dirección"
        />
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(PLANTILLAS) as PlantillaId[]).map((id) => (
            <button
              key={id}
              onClick={() => setPlantilla(id)}
              className={`tap rounded-2xl text-sm font-semibold ${
                plantilla === id ? "bg-graphite text-white" : "border border-line bg-card"
              }`}
            >
              {PLANTILLAS[id].nombre}
            </button>
          ))}
        </div>
        {error ? <p className="text-clay">{error}</p> : null}
        <button onClick={crear} className="tap w-full rounded-2xl bg-clay font-semibold text-white">
          Crear obra
        </button>
      </div>
    </AppShell>
  );
}
