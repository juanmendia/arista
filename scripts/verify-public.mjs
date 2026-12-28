import { randomBytes } from "node:crypto";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const cookies = new Map();

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function storeCookies(res) {
  const raw = res.headers.getSetCookie?.() ?? [];
  for (const entry of raw) {
    const [pair] = entry.split(";");
    const eq = pair.indexOf("=");
    if (eq > 0) cookies.set(pair.slice(0, eq), pair.slice(eq + 1));
  }
}

function cookieHeader() {
  return [...cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

async function json(path, init = {}) {
  const headers = new Headers(init.headers);
  if (cookies.size) headers.set("cookie", cookieHeader());
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const res = await fetch(`${base}${path}`, { ...init, headers });
  storeCookies(res);
  const body = await res.json().catch(() => ({}));
  return { res, body };
}

const forbidden = [
  "trabajador",
  "asistencia",
  "jornal",
  "adelanto",
  "liquidacion",
  "valor_aplicado",
  "valor_vigente",
  "visible_cliente",
  "nota interna",
  "Ramón",
  "Diego",
  "tablero",
];

const unauth = await fetch(`${base}/api/obras`);
assert(unauth.status === 401, `expected 401 without session, got ${unauth.status}`);

let token = "";
if ((process.env.SEED_DEMO || "").toLowerCase() === "true") {
  const demo = await json("/api/demo-cliente");
  assert(demo.res.ok && demo.body.token, "missing demo token");
  token = demo.body.token;
} else {
  const stamp = Date.now();
  const password = `T${randomBytes(9).toString("hex")}9`;
  const registered = await json("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      email: `public-${stamp}@example.com`,
      password,
      nombre: "Public Test",
    }),
  });
  assert(registered.res.ok, "register for public test");
  const onboard = await json("/api/session/onboarding", {
    method: "POST",
    body: JSON.stringify({
      nombre_profesional: "Public Test",
      whatsapp: "2954 11-0000",
      obra_nombre: "Vivienda Familia Gómez",
      cliente_nombre: "Familia Gómez",
      plantilla: "obra_nueva",
    }),
  });
  assert(onboard.res.ok && onboard.body.public_token, "onboarding for public test");
  token = onboard.body.public_token;
}

const pub = await fetch(`${base}/api/public/obras/${token}`);
const pubBody = await pub.json();
assert(pub.ok, `public endpoint failed: ${pub.status}`);
const raw = JSON.stringify(pubBody).toLowerCase();
for (const word of forbidden) {
  assert(!raw.includes(word.toLowerCase()), `public payload leaked: ${word}`);
}
if ((process.env.SEED_DEMO || "").toLowerCase() === "true") {
  assert(pubBody.nombre === "Vivienda Familia Gómez", "wrong obra name");
  assert(pubBody.novedades.length === 2, `expected 2 public novedades, got ${pubBody.novedades.length}`);
  const foto = pubBody.novedades.flatMap((n) => n.fotos ?? [])[0];
  assert(foto, "public demo should include a photo");
  const fotoUrl = foto.startsWith("http") || foto.startsWith("data:") ? foto : `${base}${foto}`;
  if (!foto.startsWith("data:")) {
    const fotoRes = await fetch(fotoUrl);
    assert(fotoRes.ok, `public photo failed: ${fotoRes.status}`);
    assert((fotoRes.headers.get("content-type") || "").startsWith("image/"), "public photo content-type");
  }
}

console.log("verify-public: ok");
