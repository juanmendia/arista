"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, copyText } from "@/lib/client";
import { PLANTILLAS, type PlantillaId } from "@/lib/plans";
import { waShare } from "@/lib/whatsapp";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [nombre, setNombre] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [obra, setObra] = useState("");
  const [cliente, setCliente] = useState("");
  const [direccion, setDireccion] = useState("");
  const [plantilla, setPlantilla] = useState<PlantillaId>("obra_nueva");
  const [etapas, setEtapas] = useState<string[]>([...PLANTILLAS.obra_nueva.etapas]);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const link = useMemo(() => {
    if (!token || typeof window === "undefined") return "";
    return `${window.location.origin}/o/${token}`;
  }, [token]);

  function elegirPlantilla(id: PlantillaId) {
    setPlantilla(id);
    setEtapas([...PLANTILLAS[id].etapas]);
  }

  async function crear() {
    setSaving(true);
    setError("");
    try {
      const data = await api<{ public_token: string }>("/api/session/onboarding", {
        method: "POST",
        body: JSON.stringify({
          nombre_profesional: nombre,
          whatsapp,
          obra_nombre: obra,
          cliente_nombre: cliente,
          direccion,
          plantilla,
          etapas,
        }),
      });
      setToken(data.public_token);
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col gap-5 px-4 py-8">
      <p className="text-sm font-semibold text-clay">Trial 14 días · paso {Math.min(step, 3)} de 3</p>
      {step === 1 ? (
        <>
          <h1 className="text-3xl font-semibold">Tus datos</h1>
          <label className="block text-sm font-medium">
            Nombre profesional
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="tap mt-1 w-full rounded-2xl border border-line bg-card px-4"
              placeholder="Ej. Obras Martínez · MMO"
            />
          </label>
          <label className="block text-sm font-medium">
            WhatsApp
            <input
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="tap mt-1 w-full rounded-2xl border border-line bg-card px-4"
              placeholder="2954 55-0000"
            />
          </label>
          <button
            onClick={() => setStep(2)}
            disabled={!nombre.trim() || !whatsapp.trim()}
            className="tap rounded-2xl bg-clay font-semibold text-white disabled:opacity-50"
          >
            Seguir
          </button>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <h1 className="text-3xl font-semibold">Tu primera obra</h1>
          <input
            value={obra}
            onChange={(e) => setObra(e.target.value)}
            className="tap w-full rounded-2xl border border-line bg-card px-4"
            placeholder="Nombre de la obra"
          />
          <input
            value={cliente}
            onChange={(e) => setCliente(e.target.value)}
            className="tap w-full rounded-2xl border border-line bg-card px-4"
            placeholder="Dueño de la obra"
          />
          <input
            value={direccion}
            onChange={(e) => setDireccion(e.target.value)}
            className="tap w-full rounded-2xl border border-line bg-card px-4"
            placeholder="Dirección"
          />
          <button
            onClick={() => setStep(3)}
            disabled={!obra.trim() || !cliente.trim()}
            className="tap rounded-2xl bg-clay font-semibold text-white disabled:opacity-50"
          >
            Seguir
          </button>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <h1 className="text-3xl font-semibold">Etapas de la obra</h1>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(PLANTILLAS) as PlantillaId[]).map((id) => (
              <button
                key={id}
                onClick={() => elegirPlantilla(id)}
                className={`tap rounded-2xl px-2 text-sm font-semibold ${
                  plantilla === id ? "bg-graphite text-white" : "bg-card border border-line"
                }`}
              >
                {PLANTILLAS[id].nombre}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {etapas.map((etapa, index) => (
              <input
                key={index}
                value={etapa}
                onChange={(e) =>
                  setEtapas((prev) => prev.map((item, i) => (i === index ? e.target.value : item)))
                }
                className="tap w-full rounded-2xl border border-line bg-card px-4"
              />
            ))}
          </div>
          {error ? <p className="text-clay">{error}</p> : null}
          <button
            onClick={crear}
            disabled={saving}
            className="tap rounded-2xl bg-clay font-semibold text-white"
          >
            {saving ? "Creando…" : "Crear obra y trial"}
          </button>
        </>
      ) : null}

      {step === 4 ? (
        <>
          <h1 className="text-3xl font-semibold">Mandale el link al dueño</h1>
          <p className="text-muted">
            Copiá el link o compartilo por WhatsApp. El dueño ve el avance, no los jornales.
          </p>
          <p className="break-all rounded-2xl bg-card p-4 text-sm">{link}</p>
          <button
            onClick={() => copyText(link)}
            className="tap rounded-2xl bg-graphite font-semibold text-white"
          >
            Copiar link
          </button>
          <a
            href={waShare(`Hola, te dejo el avance de la obra: ${link}`)}
            className="tap grid place-items-center rounded-2xl bg-ok font-semibold text-white"
          >
            Compartir por WhatsApp
          </a>
          <button
            onClick={() => router.push("/app")}
            className="tap rounded-2xl border border-line bg-card font-semibold"
          >
            Ir a mis obras
          </button>
        </>
      ) : null}
    </main>
  );
}
