-- =========================================================
-- HC Instituto Educacional — Semipresencial (frequência e atividades)
-- Os alunos são as matrículas da Secretaria marcadas como "semipresencial".
--   sec_matriculas.semipresencial  marca a matrícula (aparece na chamada)
--   semi_aulas      um dia de encontro; "finalizada" = quem não veio levou falta
--   semi_presencas  presença/falta de cada matrícula em cada dia
--                   (origem: chamada feita pela equipe ou check-in por CPF)
--   semi_disciplinas  cartões das atividades: curso + período + cor
--   semi_atividades   links de uma disciplina num dia de encontro
--                     links = [{ "t": "título opcional", "u": "https://..." }, ...]
-- Tudo só para administradores (o tablet do check-in fica logado num administrador).
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================

alter table public.sec_matriculas add column if not exists semipresencial boolean not null default false;
grant select (semipresencial), insert (semipresencial), update (semipresencial) on public.sec_matriculas to authenticated;
create index if not exists sec_matriculas_semi on public.sec_matriculas (semipresencial) where semipresencial;

create table if not exists public.semi_aulas (
  data          date primary key,
  finalizada    boolean not null default false,
  finalizada_em timestamptz,
  created_at    timestamptz not null default now()
);

create table if not exists public.semi_presencas (
  data           date not null,
  matricula_id   uuid not null references public.sec_matriculas (id) on delete cascade,
  presente       boolean not null default true,
  origem         text not null default 'chamada' check (origem in ('chamada','checkin','automatica')),
  registrado_em  timestamptz not null default now(),
  registrado_por uuid references auth.users (id) on delete set null default auth.uid(),
  primary key (data, matricula_id)
);
create index if not exists semi_presencas_mat on public.semi_presencas (matricula_id);

create table if not exists public.semi_disciplinas (
  id         uuid primary key default gen_random_uuid(),
  curso_id   uuid references public.sec_cursos (id) on delete set null,
  nome       text check (nome is null or char_length(nome) between 1 and 120), -- quando não há curso ligado
  periodo    int check (periodo between 1 and 20),
  cor        text not null default 'verde',
  ativo      boolean not null default true,
  ordem      int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.semi_atividades (
  id            uuid primary key default gen_random_uuid(),
  disciplina_id uuid not null references public.semi_disciplinas (id) on delete cascade,
  data          date not null,
  links         jsonb not null default '[]'::jsonb,
  updated_at    timestamptz not null default now(),
  unique (disciplina_id, data)
);
create index if not exists semi_atividades_data on public.semi_atividades (data);

do $$ declare t text; begin
  foreach t in array array['semi_aulas','semi_presencas','semi_disciplinas','semi_atividades'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "semipresencial: administradores" on public.%I', t);
    execute format('create policy "semipresencial: administradores" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
