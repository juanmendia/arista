import Link from "next/link";
import { Logo } from "@/components/Logo";

const faqs = [
  {
    q: "¿Necesito saber de tecnología?",
    a: "No. Si usás WhatsApp, usás Arista. Cargás el día en dos minutos desde el celular: asistencia, fotos y listo.",
  },
  {
    q: "¿Qué pasa al día 14?",
    a: "Se termina el trial. La cuenta pasa a solo lectura: ves todo, pero no cargás más hasta elegir un plan. No pedimos tarjeta para probar.",
  },
  {
    q: "¿El dueño tiene que instalar una app?",
    a: "No. Le mandás un link privado y ve el avance, las etapas y las fotos que vos marcaste como visibles. Nada de jornales ni de la cuadrilla.",
  },
  {
    q: "¿Sirve para cualquier obra particular?",
    a: "Sí. Obra nueva, refacción o ampliación. Está pensada para MMO, arquitectos independientes y constructores chicos de toda Argentina.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Logo />
          <Link
            href="/login"
            className="tap inline-flex items-center rounded-full bg-graphite px-4 text-sm font-semibold text-white"
          >
            Iniciar sesión
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-16 px-4 py-8 pb-20">
        <section className="grid gap-8 md:grid-cols-[1.15fr_0.85fr] md:items-center">
          <div className="space-y-5">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-clay">
              Para Maestros Mayores de Obra, arquitectos independientes y constructores de
              toda Argentina.
            </p>
            <h1 className="text-4xl font-semibold leading-tight text-graphite md:text-5xl">
              Ordená tu obra, controlá a tu gente y mostrale los avances al dueño sin vivir
              pegado al WhatsApp.
            </h1>
            <p className="max-w-xl text-lg leading-7 text-muted">
              Arista es la plataforma simple para llevar tus obras particulares desde el
              celular. Cargás el día a día en dos minutos y tu cliente ve el progreso real
              en su propia vista online.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login"
                className="tap inline-flex items-center justify-center rounded-2xl bg-clay px-5 text-base font-semibold text-white"
              >
                Iniciar sesión
              </Link>
              <Link
                href="/registro"
                className="tap inline-flex items-center justify-center rounded-2xl border border-graphite/20 bg-card px-5 text-base font-semibold text-graphite"
              >
                Probar 14 días gratis
              </Link>
              <Link
                href="/ver-obra-cliente"
                className="tap inline-flex items-center justify-center rounded-2xl border border-graphite/20 bg-card px-5 text-base font-semibold text-graphite"
              >
                Ver cómo ve la obra tu cliente
              </Link>
            </div>
            <p className="text-sm text-muted">Setup $0 · sin tarjeta</p>
          </div>

          <PhonePreview />
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            {
              n: "1",
              t: "Control de personal y jornales en obra",
              d: "Asistencia en dos toques, adelantos y liquidación semanal con el valor del día, no el de mañana.",
            },
            {
              n: "2",
              t: "Avance de obra simple con fotos",
              d: "Etapas, porcentaje y novedades. Vos decidís qué ve el dueño y qué queda interno.",
            },
            {
              n: "3",
              t: "Vista online privada para el dueño de la obra",
              d: "Un link que copiás y mandás. El cliente ve el progreso real, sin instalar nada.",
            },
          ].map((pilar) => (
            <article key={pilar.n} className="rounded-3xl border border-line bg-card p-5">
              <span className="text-sm font-semibold text-clay">Pilar {pilar.n}</span>
              <h2 className="mt-2 text-xl font-semibold text-graphite">{pilar.t}</h2>
              <p className="mt-2 text-muted">{pilar.d}</p>
            </article>
          ))}
        </section>

        <section className="rounded-[2rem] bg-graphite px-5 py-8 text-white md:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-amber-200">
            Así ve la obra tu cliente
          </p>
          <h2 className="mt-2 text-3xl font-semibold">Vivienda Familia Gómez</h2>
          <p className="mt-2 max-w-2xl text-white/75">
            El dueño entra al link y ve el avance global, las etapas y las novedades
            marcadas como visibles. No ve jornales, adelantos ni notas internas.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-3xl bg-white/8 p-5">
              <p className="text-sm text-white/70">Avance global</p>
              <p className="mt-1 text-5xl font-semibold">67%</p>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/15">
                <div className="h-full w-[67%] rounded-full bg-clay" />
              </div>
            </div>
            <ul className="space-y-3">
              {[
                ["Cimientos", 100],
                ["Mampostería", 100],
                ["Techos", 80],
                ["Instalaciones", 45],
                ["Revoques y terminaciones", 10],
              ].map(([nombre, pct]) => (
                <li key={String(nombre)} className="rounded-2xl bg-white/8 px-4 py-3">
                  <div className="flex items-center justify-between text-sm">
                    <span>{nombre}</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-amber-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-3xl font-semibold text-graphite">Planes en pesos</h2>
          <p className="mt-2 text-muted">
            Setup $0 en todos. Actualización trimestral por IPC (INDEC), avisada con 15
            días de anticipación. Sin permanencia.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <PlanCard
              title="Trial 14 días gratis"
              price="$0"
              detail="1 obra activa · setup $0 · sin tarjeta"
            />
            <PlanCard
              title="Plan Inicial"
              price="$99.000"
              detail="hasta 3 obras activas · setup $0"
              featured
            />
            <PlanCard
              title="Plan Crecimiento"
              price="$149.000"
              detail="hasta 8 obras activas · setup $0"
            />
          </div>
        </section>

        <section>
          <h2 className="text-3xl font-semibold text-graphite">Preguntas frecuentes</h2>
          <div className="mt-5 space-y-3">
            {faqs.map((item) => (
              <details key={item.q} className="rounded-2xl border border-line bg-card px-4 py-3">
                <summary className="tap cursor-pointer list-none font-semibold text-graphite">
                  {item.q}
                </summary>
                <p className="pb-2 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">
        Arista · prototipo privado para obras particulares en Argentina
      </footer>
    </div>
  );
}

function PlanCard({
  title,
  price,
  detail,
  featured = false,
}: {
  title: string;
  price: string;
  detail: string;
  featured?: boolean;
}) {
  return (
    <article
      className={`rounded-3xl border p-5 ${
        featured ? "border-clay bg-clay text-white" : "border-line bg-card"
      }`}
    >
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-3 text-3xl font-semibold">
        {price}
        {price !== "$0" ? <span className="text-base font-medium"> ARS/mes</span> : null}
      </p>
      <p className={`mt-2 ${featured ? "text-white/85" : "text-muted"}`}>{detail}</p>
    </article>
  );
}

function PhonePreview() {
  return (
    <div className="mx-auto w-full max-w-[280px] rounded-[2rem] border border-line bg-graphite p-3 shadow-xl">
      <div className="rounded-[1.5rem] bg-paper p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-clay">Hoy en obra</p>
        <p className="mt-1 text-lg font-semibold text-graphite">Vivienda Familia Gómez</p>
        <p className="text-sm text-muted">Santa Rosa · 67%</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {["P", "½", "A"].map((label) => (
            <div
              key={label}
              className="grid h-12 place-items-center rounded-xl bg-white text-lg font-semibold text-graphite shadow-sm"
            >
              {label}
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-2xl bg-white p-3">
          <p className="text-sm font-semibold">Techos</p>
          <div className="mt-2 h-2 rounded-full bg-line">
            <div className="h-full w-4/5 rounded-full bg-clay" />
          </div>
        </div>
      </div>
    </div>
  );
}
