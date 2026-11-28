-- =========================================================
-- HC Instituto Educacional — Colaboradores: foto de perfil
-- A foto fica no bucket público "site", na pasta colaboradores/ (só administradores enviam).
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================
alter table public.colab_pessoas add column if not exists foto text;
