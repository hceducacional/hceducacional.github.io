-- =========================================================
-- HC Instituto Educacional — Secretaria: situação acadêmica
-- Atividades de cada período da matrícula: avaliação presencial, atividades
-- na plataforma e estágio (ou "não se aplica"). Ficam em sec_matriculas.atividades,
-- um item por período, pela data em que o período começou:
--   { "2026-12-01": { "avaliacao": "2027-02-10", "plataforma": "2027-02-12", "estagio": "na" } }
-- (data = quando foi marcado como feito; "na" = estágio não se aplica)
-- Precisa do script 22 antes.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================

alter table public.sec_matriculas add column if not exists atividades jsonb not null default '{}'::jsonb;
grant select (atividades), insert (atividades), update (atividades) on public.sec_matriculas to authenticated;

notify pgrst, 'reload schema';
