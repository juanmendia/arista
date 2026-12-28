# Arista

Arista es una aplicación mobile-first para el control de obras particulares en Argentina. Está pensada para Maestros Mayores de Obra, arquitectos independientes y constructores chicos que necesitan cargar el día de obra, seguir a la cuadrilla y mostrarle el avance al dueño sin depender del WhatsApp.

## Qué incluye

- Landing pública en `/`
- Registro e inicio de sesión con correo y contraseña
- App operativa en `/app`, con obras, asistencia, personal, liquidación y plan
- Roles `owner` (profesional) y `admin` (administración de la plataforma)
- Aislamiento por cuenta: cada profesional ve solo sus obras, trabajadores, asistencias, pagos y novedades
- Vista del dueño en `/o/[token]`, alimentada solo por `GET /api/public/obras/[token]`
- Fotos de avance en Supabase Storage en producción, y en `uploads/` durante el desarrollo local
- Onboarding con trial de 14 días
- Semilla opcional de una obra de demostración, sin credenciales embebidas

## Stack técnico

- Next.js 16 (App Router) y React 19
- TypeScript
- Tailwind CSS 4
- PostgreSQL / Supabase en producción
- PGlite en desarrollo local, cuando `DATABASE_URL` está vacío
- Supabase Storage para las fotos de obra en Vercel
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

Si no hay credenciales de Supabase Storage, las fotos de desarrollo se guardan en `uploads/`. Esa carpeta tampoco se versiona.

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

Las migraciones incrementales están en `migrations/`:

1. `001_init.sql`
2. `002_auth.sql`
3. `003_login_intentos.sql`
4. `004_fotos_storage.sql`

En desarrollo local se aplican solas al arrancar.

En producción la app también intenta aplicarlas al primer uso, usando `DATABASE_URL_UNPOOLED` si está definida. Igual conviene correrlas a mano o pegar el SQL en Supabase antes de abrir el sitio.

Para aplicar migraciones contra Postgres o Supabase:

```bash
npm run db:migrate
```

Ese comando exige `DATABASE_URL`. Si definís `DATABASE_URL_UNPOOLED`, las migraciones usan esa conexión (directa o session pooler, puerto 5432). El runtime de Vercel usa `DATABASE_URL` (transaction pooler, puerto 6543).

Para pegar el esquema en el **SQL Editor de Supabase**, abrí `migrations/supabase.sql`, copiá todo el archivo y ejecutalo. Es idempotente.

## Despliegue en Vercel + Supabase

Objetivo: importar el repo y desplegar con las variables de entorno, sin disco local.

### 1. Crear el proyecto en Supabase

1. Entrá a [https://supabase.com](https://supabase.com) y creá un proyecto.
2. En **Project Settings → Database**, copiá:
   - **Transaction pooler** (puerto 6543) → `DATABASE_URL`
   - **Direct connection** o **Session pooler** (puerto 5432) → `DATABASE_URL_UNPOOLED`
3. En **Project Settings → API**, copiá:
   - **Project URL** → `SUPABASE_URL`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (solo servidor; no la pongas en el cliente)

Usá SSL. Las cadenas de Supabase ya lo piden. No hace falta instalar Postgres en Vercel.

### 2. Crear el bucket de fotos

1. En Supabase, abrí **Storage**.
2. Creá un bucket **privado** llamado `arista-fotos` (o el nombre que vayas a poner en `SUPABASE_STORAGE_BUCKET`).
3. No hace falta hacerlo público: la app firma o sirve las fotos desde el servidor. `/o/[token]` solo muestra fotos de novedades marcadas como visibles para el dueño.

Si el bucket no existe, la app intenta crearlo en el primer upload con la service role. Crearlo a mano igual es más predecible.

### 3. Correr la migración SQL

Opción recomendada, en el SQL Editor de Supabase:

1. Abrí **SQL Editor**.
2. Pegá el contenido completo de `migrations/supabase.sql`.
3. Ejecutá el script.

Opción por terminal, con la conexión directa:

```bash
DATABASE_URL_UNPOOLED='postgresql://...' DATABASE_URL='postgresql://...' npm run db:migrate
```

### 4. Importar el repo en Vercel

1. En [https://vercel.com](https://vercel.com) elegí **Add New → Project**.
2. Importá este repositorio.
3. Framework: Next.js. Dejá el build en `npm run build` y el output por defecto.
4. Cargá estas variables de entorno:

| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `DATABASE_URL` | Sí | Postgres de Supabase, transaction pooler, puerto 6543 |
| `DATABASE_URL_UNPOOLED` | Recomendada | Conexión directa o session pooler, puerto 5432, para migraciones |
| `SESSION_SECRET` | Sí | Clave larga y aleatoria para la cookie de sesión |
| `SUPABASE_URL` | Sí | Project URL de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Sí | Service role, solo servidor |
| `SUPABASE_STORAGE_BUCKET` | Sí | `arista-fotos`, o el nombre del bucket que creaste |
| `SEED_DEMO` | No | `true` solo si querés la obra de demostración |
| `SEED_ADMIN_EMAIL` | No | Correo del primer admin |
| `SEED_ADMIN_PASSWORD` | No | Clave del primer admin, mínimo 8 caracteres |

5. Desplegá.

En Vercel no hay disco persistente: la app no usa `.pglite` ni `uploads/`. Si falta `DATABASE_URL` o las credenciales de Storage, falla con un mensaje claro.

`npm run build` en Vercel compila Next.js y, si `DATABASE_URL` está definida, aplica migraciones pendientes.

## Scripts

```bash
npm run lint
npm run build
npm run start
npm run db:migrate
npm run test:unit
npm run test:auth
npm run test:public
npm test
```

Los tests de integración necesitan el servidor andando. En otra terminal:

```bash
SEED_DEMO=true npm run dev
npm test
```

Los tests crean cuentas efímeras en el momento. No usan usuarios ni claves fijas del repositorio.

No subas `.env` ni bases locales al repositorio. Usá `.env.example` como plantilla.
