-- =========================================================
-- HC Instituto Educacional — Missão do Hall (mini evento do Overclock Match, aba Arquivos)
-- Para quem já está no Hall da Fama: cada missão pede um número de Fases Infinitas
-- concluídas (5 estrelas ou mais, as mesmas que dão bytes) e paga um prêmio em BYTES,
-- que soma no armazenamento e no ranking do Hall.
--
-- Missão n: pede 3, 5, 7 … até 15 fases; paga 64 KB, 128 KB, 192 KB … até 1 MB.
-- Conta só as fases feitas DEPOIS de a missão aparecer para o jogador (ev_base).
-- O jogador só lê; o prêmio só entra pela função hall_missao_receber, que confere tudo.
-- Precisa do script 42 antes. Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================

alter table public.jogo_hall add column if not exists ev_n int not null default 1;   -- número da missão atual
alter table public.jogo_hall add column if not exists ev_base int;                   -- "partidas" quando a missão começou

-- quantas fases a missão n pede e quantos bytes paga
create or replace function public.hall_missao_pede(n int) returns int
language sql immutable as $$ select least(15, 3 + 2 * (greatest(n, 1) - 1)) $$;
create or replace function public.hall_missao_paga(n int) returns bigint
language sql immutable as $$ select least(1024, 64 * greatest(n, 1))::bigint * 1024 $$;

-- estado da missão: número, fases feitas, fases pedidas e prêmio (em bytes)
create or replace function public.hall_missao(cod text)
returns table (n int, feitas int, pede int, paga bigint)
language plpgsql volatile security definer set search_path = public as $$
declare h public.jogo_hall;
begin
  if not public.hall_pode() then raise exception 'Só alunos de Informática jogam.' using errcode = '42501'; end if;
  select * into h from public.jogo_hall g where g.user_id = auth.uid() and g.cod = hall_missao.cod for update;
  if h.user_id is null then raise exception 'Entre no Hall da Fama para liberar a missão.' using errcode = '42501'; end if;
  if h.ev_base is null then -- primeira vez: começa a contar a partir de agora
    update public.jogo_hall g set ev_base = g.partidas where g.user_id = auth.uid() and g.cod = hall_missao.cod returning * into h;
  end if;
  return query select h.ev_n, least(greatest(h.partidas - h.ev_base, 0), public.hall_missao_pede(h.ev_n)),
    public.hall_missao_pede(h.ev_n), public.hall_missao_paga(h.ev_n);
end $$;

-- recebe o prêmio da missão completa: soma os bytes e abre a próxima missão
create or replace function public.hall_missao_receber(cod text)
returns table (bytes bigint, ganho bigint, posicao int, n int)
language plpgsql volatile security definer set search_path = public as $$
declare h public.jogo_hall; g bigint;
begin
  if not public.hall_pode() then raise exception 'Só alunos de Informática jogam.' using errcode = '42501'; end if;
  select * into h from public.jogo_hall x where x.user_id = auth.uid() and x.cod = hall_missao_receber.cod for update;
  if h.user_id is null or h.ev_base is null or h.partidas - h.ev_base < public.hall_missao_pede(h.ev_n) then
    raise exception 'A missão ainda não está completa.' using errcode = '42501';
  end if;
  g := public.hall_missao_paga(h.ev_n);
  update public.jogo_hall x set bytes = x.bytes + g, ev_n = x.ev_n + 1, ev_base = x.partidas, updated_at = now()
    where x.user_id = auth.uid() and x.cod = hall_missao_receber.cod returning * into h;
  return query select h.bytes, g, (select count(*)::int + 1 from public.jogo_hall o where o.cod = hall_missao_receber.cod and o.bytes > h.bytes), h.ev_n;
end $$;

revoke all on function public.hall_missao(text) from public, anon;
revoke all on function public.hall_missao_receber(text) from public, anon;
grant execute on function public.hall_missao(text) to authenticated;
grant execute on function public.hall_missao_receber(text) to authenticated;

notify pgrst, 'reload schema';
