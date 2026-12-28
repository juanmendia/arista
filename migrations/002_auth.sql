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
