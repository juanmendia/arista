alter table novedad_fotos add column if not exists storage_path text;

create index if not exists novedad_fotos_storage_path_idx
  on novedad_fotos (storage_path);
