"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api, copyText } from "@/lib/client";
import { waShare } from "@/lib/whatsapp";

export default function LinkClientePage() {
  const { id } = useParams<{ id: string }>();
  const [token, setToken] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [nombre, setNombre] = useState("");
  const [msg, setMsg] = useState("");
  const [soloLectura, setSoloLectura] = useState(false);

  const link = useMemo(() => {
    if (!token || typeof window === "undefined") return "";
    return `${window.location.origin}/o/${token}`;
  }, [token]);

  async function load() {
    const data = await api<{
      obra: { nombre: string; public_token: string; public_enabled: boolean };
      solo_lectura: boolean;
    }>(`/api/obras/${id}`);
    setNombre(data.obra.nombre);
    setToken(data.obra.public_token);
    setEnabled(data.obra.public_enabled);
    setSoloLectura(data.solo_lectura);
  }

  useEffect(() => {
    load().catch((err: Error) => setMsg(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function accion(action: "pausar" | "reactivar" | "regenerar") {
    const data = await api<{ public_token: string; public_enabled: boolean }>(
      `/api/obras/${id}/link`,
      { method: "POST", body: JSON.stringify({ action }) },
    );
    setToken(data.public_token);
    setEnabled(data.public_enabled);
    setMsg(
      action === "regenerar"
        ? "Token nuevo. El link anterior ya no sirve."
        : action === "pausar"
          ? "Link pausado."
          : "Link reactivado.",
    );
  }

  return (
    <AppShell banner={soloLectura ? "Cuenta en solo lectura." : null}>
      <h1 className="text-3xl font-semibold">Link del dueño</h1>
      <p className="mt-1 text-muted">{nombre}</p>
      <p className="mt-4 break-all rounded-2xl bg-card p-4 text-sm">{link || "…"}</p>
      <p className="mt-2 text-sm text-muted">
        {enabled ? "El link está activo." : "El link está pausado."}
      </p>
      <div className="mt-4 grid gap-3">
        <button
          onClick={() => copyText(link).then(() => setMsg("Link copiado."))}
          className="tap rounded-2xl bg-graphite font-semibold text-white"
        >
          Copiar link
        </button>
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className="tap grid place-items-center rounded-2xl border border-line bg-card font-semibold"
        >
          Abrir en otra pestaña
        </a>
        <a
          href={waShare(`Hola, te dejo el avance de la obra ${nombre}: ${link}`)}
          className="tap grid place-items-center rounded-2xl bg-ok font-semibold text-white"
        >
          Compartir por WhatsApp
        </a>
        <button
          disabled={soloLectura}
          onClick={() => accion(enabled ? "pausar" : "reactivar")}
          className="tap rounded-2xl border border-line bg-card font-semibold"
        >
          {enabled ? "Pausar link" : "Reactivar link"}
        </button>
        <button
          disabled={soloLectura}
          onClick={() => accion("regenerar")}
          className="tap rounded-2xl bg-clay font-semibold text-white"
        >
          Regenerar token
        </button>
      </div>
      {msg ? <p className="mt-3 text-sm text-steel">{msg}</p> : null}
    </AppShell>
  );
}
