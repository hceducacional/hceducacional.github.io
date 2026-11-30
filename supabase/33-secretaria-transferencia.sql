-- =========================================================
-- HC Instituto Educacional — Secretaria: aluno transferido
-- Acrescenta na ficha do aluno (sec_alunos) a marcação de transferência
-- e o polo para onde ele foi.
-- Precisa do script 22 antes.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================

alter table public.sec_alunos add column if not exists transferido boolean not null default false;
alter table public.sec_alunos add column if not exists transferido_polo text check (transferido_polo is null or char_length(transferido_polo) <= 160);

notify pgrst, 'reload schema';
