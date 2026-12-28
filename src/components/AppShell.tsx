"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Logo } from "./Logo";

const links = [
  { href: "/app", label: "Obras" },
  { href: "/app/personal", label: "Personal" },
  { href: "/app/plan", label: "Plan" },
];

export function AppShell({
  children,
  banner,
}: {
  children: React.ReactNode;
  banner?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sessionLabel, setSessionLabel] = useState("");
  const [role, setRole] = useState("");

  useEffect(() => {
    api<{
      viewer?: { name?: string; email?: string; role?: string };
      usuario?: { email?: string; role?: string };
    }>("/api/session")
      .then((data) => {
        const email = data.usuario?.email || data.viewer?.email || "";
        const nextRole = data.usuario?.role || data.viewer?.role || "";
        setRole(nextRole);
        setSessionLabel(email ? `${email} · ${nextRole === "admin" ? "admin" : "owner"}` : "");
      })
      .catch(() => undefined);
  }, []);

  async function salir() {
    await api("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-lg flex-col pb-24">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between">
          <Link href="/app">
            <Logo />
          </Link>
          <button onClick={salir} className="text-sm font-semibold text-clay">
            Cerrar sesión
          </button>
        </div>
        {sessionLabel ? (
          <p className="mt-2 text-xs text-muted">{sessionLabel}</p>
        ) : null}
        {role === "admin" ? (
          <Link href="/app/admin" className="mt-1 inline-block text-xs font-semibold text-steel">
            Administración
          </Link>
        ) : null}
      </header>
      {banner ? (
        <div className="mx-4 mt-3 rounded-2xl bg-amber-100 px-4 py-3 text-sm text-graphite">
          {banner}
        </div>
      ) : null}
      <div className="flex-1 px-4 py-4">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 backdrop-blur">
        <div className="mx-auto grid max-w-lg grid-cols-3">
          {links.map((link) => {
            const active =
              link.href === "/app"
                ? pathname === "/app" || pathname.startsWith("/app/obras")
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`tap grid place-items-center text-sm font-semibold ${
                  active ? "text-clay" : "text-muted"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
