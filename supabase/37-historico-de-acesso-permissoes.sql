-- =========================================================
-- HC Instituto Educacional — Histórico de acesso: permissões
-- Complemento do script 36: libera a leitura das tabelas para quem
-- está logado (as regras do 36 continuam deixando só administradores).
-- Cole no SQL Editor do Supabase e clique em "Run".
-- =========================================================
grant select on public.acesso_portal to authenticated;
grant select, insert, delete on public.sec_vinculos to authenticated;
