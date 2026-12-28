-- Arista · esquema completo para el SQL Editor de Supabase
-- Pegá este archivo entero y ejecutalo una sola vez.
-- Es idempotente: se puede volver a correr sin romper datos existentes.
-- Alternativa: npm run db:migrate con DATABASE_URL / DATABASE_URL_UNPOOLED.

create table if not exists schema_migrations (
  name text primary key,
  applied_at timestamptz not null default now()
);

-- >>> 001_init.sql
create table if not exists usuarios (
  id text primary key,
  identity_sub text not null unique,
  email text not null default '',
  nombre text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists cuentas (
  id text primary key,
  usuario_id text not null references usuarios(id),
  plan text not null check (plan in ('trial', 'base_3', 'pro_8')),
  trial_ends_at timestamptz,
  estado text not null check (estado in ('activa', 'solo_lectura', 'pausada')),
  nombre_profesional text not null,
  whatsapp text not null,
  es_demo boolean not null default false,
  medio_pago text,
  created_at timestamptz not null default now()
);

create index if not exists cuentas_usuario_id_idx on cuentas (usuario_id);

create table if not exists obras (
  id text primary key,
  cuenta_id text not null references cuentas(id),
  nombre text not null,
  cliente_nombre text not null,
  direccion text not null default '',
  estado text not null check (estado in ('activa', 'finalizada')),
  public_token text not null unique,
  public_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists obras_cuenta_id_idx on obras (cuenta_id);
create index if not exists obras_public_token_idx on obras (public_token);

create table if not exists trabajadores (
  id text primary key,
  cuenta_id text not null references cuentas(id),
  nombre text not null,
  oficio text not null,
  modalidad text not null check (modalidad in ('jornal', 'hora', 'semanal')),
  valor_vigente integer not null,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists trabajadores_cuenta_id_idx on trabajadores (cuenta_id);

create table if not exists asistencias (
  id text primary key,
  obra_id text not null references obras(id),
  trabajador_id text not null references trabajadores(id),
  fecha date not null,
  estado text not null check (estado in ('presente', 'medio_dia', 'ausente')),
  valor_aplicado integer not null,
  nota text not null default '',
  unique (obra_id, trabajador_id, fecha)
);

create index if not exists asistencias_obra_fecha_idx on asistencias (obra_id, fecha);
create index if not exists asistencias_trabajador_fecha_idx on asistencias (trabajador_id, fecha);

create table if not exists movimientos_pago (
  id text primary key,
  trabajador_id text not null references trabajadores(id),
  obra_id text references obras(id),
  fecha date not null,
  tipo text not null check (tipo in ('adelanto', 'liquidacion')),
  monto integer not null,
  nota text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists movimientos_trabajador_fecha_idx on movimientos_pago (trabajador_id, fecha);

create table if not exists etapas (
  id text primary key,
  obra_id text not null references obras(id),
  nombre text not null,
  orden integer not null,
  porcentaje integer not null check (porcentaje >= 0 and porcentaje <= 100),
  estado text not null check (estado in ('pendiente', 'en_curso', 'terminada'))
);

create index if not exists etapas_obra_id_idx on etapas (obra_id, orden);

create table if not exists novedades (
  id text primary key,
  obra_id text not null references obras(id),
  etapa_id text references etapas(id),
  fecha date not null,
  texto text not null,
  visible_cliente boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists novedades_obra_id_idx on novedades (obra_id, fecha);

create table if not exists novedad_fotos (
  id text primary key,
  novedad_id text not null references novedades(id),
  data_url text not null,
  orden integer not null default 0
);

create index if not exists novedad_fotos_novedad_id_idx on novedad_fotos (novedad_id, orden);

insert into schema_migrations (name) values ('001_init.sql')
  on conflict (name) do nothing;

-- >>> 002_auth.sql
alter table usuarios alter column identity_sub drop not null;

alter table usuarios add column if not exists password_hash text;
alter table usuarios add column if not exists role text not null default 'owner';

create unique index if not exists usuarios_email_unique
  on usuarios (email)
  where email <> '';

create table if not exists sesiones (
  id text primary key,
  usuario_id text not null references usuarios(id),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sesiones_usuario_id_idx on sesiones (usuario_id);

insert into schema_migrations (name) values ('002_auth.sql')
  on conflict (name) do nothing;

-- >>> 003_login_intentos.sql
create table if not exists login_intentos (
  id text primary key,
  email text not null,
  ip text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists login_intentos_email_created_idx
  on login_intentos (email, created_at);

create index if not exists login_intentos_ip_created_idx
  on login_intentos (ip, created_at);

insert into schema_migrations (name) values ('003_login_intentos.sql')
  on conflict (name) do nothing;

-- >>> 004_fotos_storage.sql
alter table novedad_fotos add column if not exists storage_path text;

create index if not exists novedad_fotos_storage_path_idx
  on novedad_fotos (storage_path);

insert into schema_migrations (name) values ('004_fotos_storage.sql')
  on conflict (name) do nothing;
