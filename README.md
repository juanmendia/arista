# Arista

Arista es una aplicación mobile-first para el control de obras particulares en Argentina. Está pensada para Maestros Mayores de Obra, arquitectos independientes y constructores chicos que necesitan cargar el día de obra, seguir a la cuadrilla y mostrarle el avance al dueño sin depender del WhatsApp.

## Qué incluye

- Landing pública en `/`
- Registro e inicio de sesión con correo y contraseña
- App operativa en `/app`, con obras, asistencia, personal, liquidación y plan
- Roles `owner` (profesional) y `admin` (administración de la plataforma)
- Aislamiento por cuenta: cada profesional ve solo sus obras, trabajadores, asistencias, pagos y novedades
- Vista del dueño en `/o/[token]`, alimentada solo por `GET /api/public/obras/[token]`
- Onboarding con trial de 14 días
- Semilla opcional de una obra de demostración, sin credenciales embebidas

## Stack técnico

- Next.js 16 (App Router) y React 19
- TypeScript
- Tailwind CSS 4
- PostgreSQL en producción
- PGlite en desarrollo local, cuando `DATABASE_URL` está vacío
- Sesiones propias con cookie `HttpOnly`, `SameSite=Lax` y `Secure` en producción
- Contraseñas hasheadas con `scrypt`

## Cómo correrlo en local

Requisitos: Node.js 20 o superior.

```bash
npm install
cp .env.example .env
npm run dev
```

Abrí [http://127.0.0.1:3000](http://127.0.0.1:3000).

En local, si `DATABASE_URL` queda vacío, los datos se guardan en `.pglite/`. Esa carpeta no se versiona.

Para ver la obra de demostración y el link del dueño:

```bash
SEED_DEMO=true npm run dev
```

Después entrá a `/ver-obra-cliente`. Esa semilla no crea un usuario con contraseña.

Para crear el primer administrador, completá en `.env`:

```bash
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=<clave-de-al-menos-8-caracteres>
```

Esas variables son opcionales. Si quedan vacías, no se crea ningún administrador automático. El resto de las cuentas se registra desde `/registro`.

## Base de datos

Las migraciones están en `migrations/` y se aplican solas al arrancar.

- Desarrollo: PGlite, sin instalar Postgres.
- Producción: definí `DATABASE_URL` con la cadena de conexión de PostgreSQL.

Si usás un pooler, podés definir también `DATABASE_URL_UNPOOLED` para las migraciones.

Para aplicar migraciones a mano contra Postgres:

```bash
DATABASE_URL=postgresql://usuario:clave@host:5432/arista node scripts/migrate.mjs
```

## Scripts

```bash
npm run lint
npm run build
npm run start
npm run test:auth
npm run test:public
npm test
```

`npm run build` compila Next.js y, si hay `DATABASE_URL`, aplica las migraciones.

Los tests necesitan el servidor andando. En otra terminal:

```bash
SEED_DEMO=true npm run dev
npm test
```

Los tests crean cuentas efímeras en el momento. No usan usuarios ni claves fijas del repositorio.

## Despliegue en producción

1. Provisioná una base PostgreSQL.
2. Configurá las variables de entorno:
   - `DATABASE_URL` (obligatoria)
   - `SESSION_SECRET` (obligatoria; una clave larga y aleatoria)
   - `SEED_DEMO` y `SEED_ADMIN_*` solo si las necesitás
3. Instalá dependencias y compilá:

```bash
npm ci
npm run build
npm run start
```

El proceso de producción escucha con `next start`. Poné un reverse proxy con HTTPS adelante. Las cookies de sesión salen con `Secure` cuando `NODE_ENV=production`.

No subas `.env` ni bases locales al repositorio. Usá `.env.example` como plantilla.
