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
