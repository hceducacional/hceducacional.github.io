-- =========================================================
-- HC Instituto Educacional — Colaboradores (folha de frequência)
--   colab_pessoas   quem trabalha no polo: nome, cargo, unidade, localidade, admissão
--                   e o horário de costume (dias úteis e sábado), que preenche a folha sozinho
--                   horario = { "m": ["08:00","12:00"], "t": ["14:00","18:00"], "n": ["",""] }
--   colab_folhas    o que muda num mês para uma pessoa (falta, folga, atestado, férias,
--                   horário diferente); dias = { "15": { "tipo": "falta" }, "16": { "tipo": "horario", "m": [...], ... } }
--   colab_feriados  feriados e pontos facultativos, valem para todos
-- Tudo só para administradores. Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================

create table if not exists public.colab_pessoas (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null check (char_length(nome) between 2 and 160),
  cargo       text,
  unidade     text,
  localidade  text,
  admissao    date,
  horario     jsonb not null default '{"m":["08:00","12:00"],"t":["14:00","18:00"],"n":["",""]}'::jsonb,
  sabado      jsonb, -- null = não trabalha no sábado
  ativo       boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.colab_folhas (
  colaborador_id uuid not null references public.colab_pessoas (id) on delete cascade,
  mes            text not null check (mes ~ '^\d{4}-\d{2}$'),
  dias           jsonb not null default '{}'::jsonb,
  updated_at     timestamptz not null default now(),
  primary key (colaborador_id, mes)
);

create table if not exists public.colab_feriados (
  data  date primary key,
  nome  text not null default 'Feriado' check (char_length(nome) between 1 and 80)
);

do $$ declare t text; begin
  foreach t in array array['colab_pessoas','colab_folhas','colab_feriados'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "colaboradores: administradores" on public.%I', t);
    execute format('create policy "colaboradores: administradores" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
