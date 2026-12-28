"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

export default function RegistroPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");

  async function crear() {
    setError("");
    try {
      await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password, nombre }),
      });
      router.push("/app/onboarding");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la cuenta.");
    }
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center gap-4 px-4 py-10">
      <h1 className="text-3xl font-semibold text-graphite">Crear cuenta</h1>
      <p className="text-muted">Registro con correo y contraseña. Después armás tu trial de 14 días.</p>
      <input
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        className="tap w-full rounded-2xl border border-line bg-card px-4"
        placeholder="Nombre"
      />
      <input
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="tap w-full rounded-2xl border border-line bg-card px-4"
        placeholder="Correo"
        autoComplete="username"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="tap w-full rounded-2xl border border-line bg-card px-4"
        placeholder="Contraseña de al menos 8 caracteres"
        autoComplete="new-password"
      />
      {error ? <p className="text-clay">{error}</p> : null}
      <button onClick={crear} className="tap rounded-2xl bg-clay font-semibold text-white">
        Crear cuenta
      </button>
      <Link href="/login" className="text-center text-sm font-semibold text-steel">
        Ya tengo cuenta
      </Link>
    </main>
  );
}
