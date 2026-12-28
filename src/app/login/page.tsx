"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function entrar() {
    setError("");
    try {
      const data = await api<{ role: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.push(data.role === "admin" ? "/app/admin" : "/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo entrar.");
    }
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center gap-4 px-4 py-10">
      <h1 className="text-3xl font-semibold text-graphite">Iniciar sesión</h1>
      <p className="text-muted">Entrá con tu correo y contraseña de Arista.</p>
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
        placeholder="Contraseña"
        autoComplete="current-password"
      />
      {error ? <p className="text-clay">{error}</p> : null}
      <button onClick={entrar} className="tap rounded-2xl bg-clay font-semibold text-white">
        Entrar
      </button>
      <Link href="/registro" className="text-center text-sm font-semibold text-steel">
        Crear cuenta y probar 14 días
      </Link>
      <Link href="/" className="text-center text-sm text-muted">
        Volver al inicio
      </Link>
    </main>
  );
}
