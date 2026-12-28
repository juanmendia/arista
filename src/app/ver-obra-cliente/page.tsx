"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

export default function VerObraClientePage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ token: string }>("/api/demo-cliente")
      .then((data) => router.replace(`/o/${data.token}`))
      .catch((err: Error) => setError(err.message));
  }, [router]);

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-16">
      <p className="text-lg text-graphite">
        {error || "Abriendo la vista del dueño…"}
      </p>
    </main>
  );
}
