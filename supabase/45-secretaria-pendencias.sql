-- =========================================================
-- HC Instituto Educacional — Secretaria: novas situações de matrícula
-- Pendência financeira, acadêmica e financeira/acadêmica.
-- Rodar uma vez no SQL Editor do Supabase (depois do 22).
-- =========================================================
alter table public.sec_matriculas drop constraint if exists sec_matriculas_status_check;
alter table public.sec_matriculas add constraint sec_matriculas_status_check
  check (status in ('ativo', 'concluido', 'cancelado', 'trancado', 'pendente', 'pend_fin', 'pend_acad', 'pend_fin_acad'));
