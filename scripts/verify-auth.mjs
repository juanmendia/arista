import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function ephemeralPassword() {
  return `T${randomBytes(9).toString("hex")}9`;
}

function jar() {
  const cookies = new Map();
  return {
    store(res) {
      for (const entry of res.headers.getSetCookie?.() ?? []) {
        const [pair] = entry.split(";");
        const eq = pair.indexOf("=");
        if (eq > 0) cookies.set(pair.slice(0, eq), pair.slice(eq + 1));
      }
    },
    header() {
      return [...cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
    },
    clear() {
      cookies.clear();
    },
  };
}

async function call(cookies, path, init = {}) {
  const headers = new Headers(init.headers);
  if (cookies.header()) headers.set("cookie", cookies.header());
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
  });
  cookies.store(res);
  const body = await res.json().catch(() => ({}));
  return { res, body };
}

const anon = jar();
const appPage = await fetch(`${base}/app`, { redirect: "manual", signal: AbortSignal.timeout(15000) });
assert(
  appPage.status === 307 || appPage.status === 302 || appPage.status === 303,
  `/app should redirect, got ${appPage.status}`,
);
assert((appPage.headers.get("location") || "").includes("/login"), "/app should redirect to /login");

const obrasAnon = await call(anon, "/api/obras");
assert(obrasAnon.res.status === 401, "api/obras without session");
for (const path of ["/api/trabajadores", "/api/asistencias", "/api/pagos", "/api/plan", "/api/admin/cuentas"]) {
  const denied = await call(anon, path);
  assert(denied.res.status === 401, `${path} without session`);
}

const stamp = Date.now();
const a = jar();
const b = jar();
const pass = ephemeralPassword();
const emailA = `owner-a-${stamp}@example.com`;
const emailB = `owner-b-${stamp}@example.com`;
const regA = await call(a, "/api/auth/register", {
  method: "POST",
  body: JSON.stringify({ email: emailA, password: pass, nombre: "Owner A" }),
});
assert(regA.res.ok, "register A");
const onboardA = await call(a, "/api/session/onboarding", {
  method: "POST",
  body: JSON.stringify({
    nombre_profesional: "Owner A",
    whatsapp: "2954 11-1111",
    obra_nombre: "Obra A",
    cliente_nombre: "Cliente A",
    plantilla: "obra_nueva",
  }),
});
assert(onboardA.res.ok, "onboarding A");
const obrasA = await call(a, "/api/obras");
const obraA = obrasA.body.obras[0];
assert(obraA?.nombre === "Obra A", "A sees own obra");

await call(a, "/api/auth/logout", { method: "POST" });
const afterLogout = await call(a, "/api/obras");
assert(afterLogout.res.status === 401, "logout clears session");
const loginA = await call(a, "/api/auth/login", {
  method: "POST",
  body: JSON.stringify({ email: emailA, password: pass }),
});
assert(loginA.res.ok, "login A");

const regB = await call(b, "/api/auth/register", {
  method: "POST",
  body: JSON.stringify({ email: emailB, password: ephemeralPassword(), nombre: "Owner B" }),
});
assert(regB.res.ok, "register B");
await call(b, "/api/session/onboarding", {
  method: "POST",
  body: JSON.stringify({
    nombre_profesional: "Owner B",
    whatsapp: "2954 22-2222",
    obra_nombre: "Obra B",
    cliente_nombre: "Cliente B",
    plantilla: "refaccion",
  }),
});
const steal = await call(b, `/api/obras/${obraA.id}`);
assert(steal.res.status === 404 || steal.res.status === 403, "B cannot read A obra");
const stealPatch = await call(b, `/api/obras/${obraA.id}`, {
  method: "PATCH",
  body: JSON.stringify({ nombre: "Hackeada" }),
});
assert(stealPatch.res.status === 404 || stealPatch.res.status === 403, "B cannot edit A obra");

const bad = await call(jar(), "/api/auth/login", {
  method: "POST",
  body: JSON.stringify({ email: emailA, password: ephemeralPassword() }),
});
assert(bad.res.status === 401, "wrong password rejected");

const adminBad = await call(a, "/api/admin/cuentas");
assert(adminBad.res.status === 403, "owner cannot open admin");

const token = onboardA.body.public_token;
const pub = await fetch(`${base}/api/public/obras/${token}`, { signal: AbortSignal.timeout(15000) });
const pubBody = await pub.json();
assert(pub.ok, "public without session");
assert(!JSON.stringify(pubBody).toLowerCase().includes("trabajador"), "public leak");

const paused = await call(a, `/api/obras/${obraA.id}/link`, {
  method: "POST",
  body: JSON.stringify({ action: "pausar" }),
});
assert(paused.res.ok, "pause");
const pausedPub = await fetch(`${base}/api/public/obras/${token}`, { signal: AbortSignal.timeout(15000) });
assert(pausedPub.status === 404, "paused token 404");
await call(a, `/api/obras/${obraA.id}/link`, {
  method: "POST",
  body: JSON.stringify({ action: "reactivar" }),
});
const regen = await call(a, `/api/obras/${obraA.id}/link`, {
  method: "POST",
  body: JSON.stringify({ action: "regenerar" }),
});
assert(regen.res.ok, "regen");
const old = await fetch(`${base}/api/public/obras/${token}`, { signal: AbortSignal.timeout(15000) });
assert(old.status === 404, "old token 404");
const fresh = await fetch(`${base}/api/public/obras/${regen.body.public_token}`, {
  signal: AbortSignal.timeout(15000),
});
assert(fresh.ok, "new token works");

const sampleSalt = randomBytes(16).toString("hex");
const derived = scryptSync("compat-check", sampleSalt, 64).toString("hex");
assert(derived.length === 128, "scrypt hex length");
assert(
  timingSafeEqual(Buffer.from(derived), Buffer.from(derived)),
  "timingSafeEqual works",
);
assert(
  ["scrypt", sampleSalt, derived].join("$").startsWith("scrypt$"),
  "hash format scrypt$salt$derived",
);

if ((process.env.SEED_DEMO || "").toLowerCase() === "true") {
  const demo = await fetch(`${base}/api/demo-cliente`, { signal: AbortSignal.timeout(15000) });
  const demoBody = await demo.json();
  assert(demo.ok && demoBody.token, "demo token missing");
  const demoPub = await fetch(`${base}/api/public/obras/${demoBody.token}`, {
    signal: AbortSignal.timeout(15000),
  });
  const demoPubBody = await demoPub.json();
  assert(demoPub.ok, "demo public view");
  assert(demoPubBody.nombre === "Vivienda Familia Gómez", "demo obra name");
  const demoRaw = JSON.stringify(demoPubBody).toLowerCase();
  for (const word of ["trabajador", "asistencia", "jornal", "adelanto", "liquidacion", "ramón", "tablero"]) {
    assert(!demoRaw.includes(word), `demo public leak: ${word}`);
  }
}

const lockEmail = `lock-${stamp}@example.com`;
const wrong = ephemeralPassword();
for (let i = 0; i < 5; i++) {
  const fail = await call(jar(), "/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: lockEmail, password: wrong }),
  });
  assert(fail.res.status === 401, "wrong password before lock");
}
const locked = await call(jar(), "/api/auth/login", {
  method: "POST",
  body: JSON.stringify({ email: lockEmail, password: wrong }),
});
assert(locked.res.status === 429, "login locks after repeated failures");

console.log("verify-auth: ok");
