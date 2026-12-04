-- =========================================================
-- HC Instituto Educacional — Histórico de acesso (Secretaria)
-- 1) Toda vez que um usuário do site toca num botão de faculdade do
--    "Acesso rápido" (UNIFAVENI, UNISBA, EDUCA NEXUS...), fica gravado
--    o último toque: qual botão, dia e hora. Só o mais recente.
-- 2) Vínculo: liga a conta do site a um aluno da Secretaria (a mesma
--    pessoa). Os dados não se misturam; é só uma ligação.
-- Só administradores leem. O aluno só grava o próprio toque, via RPC.
-- Cole no SQL Editor do Supabase e clique em "Run".
-- =========================================================

-- último acesso de cada usuário do site
create table if not exists public.acesso_portal (
  user_id uuid primary key references auth.users (id) on delete cascade,
  botao   text not null check (char_length(botao) <= 60),
  em      timestamptz not null default now()
);
alter table public.acesso_portal enable row level security;
drop policy if exists "acesso portal: administradores leem" on public.acesso_portal;
create policy "acesso portal: administradores leem" on public.acesso_portal
  for select to authenticated using (public.is_admin());
grant select on public.acesso_portal to authenticated;

-- o aluno registra o próprio toque (sempre sobrescreve com o mais recente)
create or replace function public.registrar_acesso(p_botao text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.acesso_portal (user_id, botao, em)
  values (auth.uid(), left(trim(coalesce(p_botao, '')), 60), now())
  on conflict (user_id) do update set botao = excluded.botao, em = excluded.em;
end $$;
revoke all on function public.registrar_acesso(text) from public, anon;
grant execute on function public.registrar_acesso(text) to authenticated;

-- vínculo: conta do site ↔ aluno da Secretaria (um para um)
create table if not exists public.sec_vinculos (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  aluno_id   uuid not null unique references public.sec_alunos (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.sec_vinculos enable row level security;
drop policy if exists "vinculos: administradores" on public.sec_vinculos;
create policy "vinculos: administradores" on public.sec_vinculos
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, delete on public.sec_vinculos to authenticated;
