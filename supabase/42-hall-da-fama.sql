-- =========================================================
-- HC Instituto Educacional — Hall da Fama (Jogos para celular)
-- Área especial no mapa do jogo para quem terminou todas as fases publicadas.
-- Lá o jogador joga "Fases Infinitas" (uma fase já existente, sorteada) e ganha
-- BYTES, o armazenamento dele: 1024 bytes = 1 KB, 1024 KB = 1 MB, 1024 MB = 1 GB.
--
-- Tabela jogo_hall: uma linha por jogador e jogo, com o TOTAL em bytes (bigint),
-- a fase sorteada no momento e as últimas fases jogadas (para não repetir).
-- O jogador só LÊ a própria linha; toda gravação passa pelas funções abaixo,
-- que conferem a fase sorteada e o máximo de bytes por fase (29 KB).
--
-- Recompensa (5 estrelas ou mais): cada estrela 1024 bytes (5 = 5 KB),
-- Megastar +8 KB, Ultrastar +16 KB. Máximo 29 KB por fase.
-- Precisa dos scripts 07, 08 e 31 antes.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================

create table if not exists public.jogo_hall (
  user_id uuid not null references auth.users(id) on delete cascade,
  cod text not null,
  bytes bigint not null default 0 check (bytes >= 0),
  fase int,                              -- fase infinita sorteada agora (null = sortear na próxima)
  sorteada_em timestamptz,
  ultimas int[] not null default '{}',   -- últimas fases jogadas (mais recente primeiro)
  visto boolean not null default false,  -- já viu a animação "Acesso concedido"
  partidas int not null default 0,       -- fases infinitas vencidas com 5 estrelas ou mais
  updated_at timestamptz not null default now(),
  primary key (user_id, cod)
);

alter table public.jogo_hall enable row level security;
drop policy if exists "jogo_hall: le o proprio" on public.jogo_hall;
create policy "jogo_hall: le o proprio" on public.jogo_hall for select using (auth.uid() = user_id or public.is_admin());
-- sem políticas de insert/update/delete: só as funções (security definer) gravam
revoke insert, update, delete on public.jogo_hall from anon, authenticated;

-- quem pode jogar: alunos de Informática aprovados e administradores
create or replace function public.hall_pode() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.informatica and p.status = 'approved');
$$;

-- estado do jogador: bytes, fase sorteada, se já viu a abertura e a posição no ranking
create or replace function public.hall_estado(cod text)
returns table (bytes bigint, fase int, ultimas int[], visto boolean, partidas int, posicao int)
language plpgsql stable security definer set search_path = public as $$
declare h public.jogo_hall;
begin
  if not public.hall_pode() then raise exception 'Só alunos de Informática jogam.' using errcode = '42501'; end if;
  select * into h from public.jogo_hall g where g.user_id = auth.uid() and g.cod = hall_estado.cod;
  return query select coalesce(h.bytes, 0::bigint), h.fase, coalesce(h.ultimas, '{}'::int[]), coalesce(h.visto, false), coalesce(h.partidas, 0),
    case when coalesce(h.bytes, 0) > 0 then (select count(*)::int + 1 from public.jogo_hall o where o.cod = hall_estado.cod and o.bytes > h.bytes) end;
end $$;

-- sorteia a fase infinita (ou devolve a que já está sorteada: sair e voltar não troca de fase)
-- total = número de fases publicadas; o jogador precisa ter concluído a última delas
create or replace function public.hall_sortear(cod text, total int)
returns int
language plpgsql volatile security definer set search_path = public as $$
declare h public.jogo_hall; f jsonb; livres int[]; escolhida int;
begin
  if not public.hall_pode() then raise exception 'Só alunos de Informática jogam.' using errcode = '42501'; end if;
  if cod is null or cod !~ '^[A-Z]{2}-[0-9]{2}$' or total is null or total < 1 or total > 500 then raise exception 'Pedido inválido.'; end if;
  select g.dados -> 'f' into f from public.informatica_progresso g where g.user_id = auth.uid() and g.licao = 'jogo-' || cod;
  if f is null or coalesce(public.progresso_num(f -> total::text), 0) <= 0 then
    raise exception 'Conclua a fase % para entrar no Hall da Fama.', total using errcode = '42501';
  end if;
  insert into public.jogo_hall (user_id, cod) values (auth.uid(), cod) on conflict do nothing;
  select * into h from public.jogo_hall g where g.user_id = auth.uid() and g.cod = hall_sortear.cod for update;
  if h.fase is not null and h.fase between 1 and total then return h.fase; end if;
  -- não repete nenhuma das últimas 3 (se houver fases suficientes)
  select array_agg(n) into livres from generate_series(1, total) n where total <= 3 or not (n = any (h.ultimas[1:3]));
  escolhida := livres[1 + floor(random() * array_length(livres, 1))::int];
  update public.jogo_hall g set fase = escolhida, sorteada_em = now(), updated_at = now() where g.user_id = auth.uid() and g.cod = hall_sortear.cod;
  return escolhida;
end $$;

-- resultado da fase infinita. Com 5 estrelas ou mais soma os bytes e libera um novo sorteio;
-- com menos, nada muda (o jogador repete a mesma fase). nivel: 0 nada, 1 Megastar, 2 Ultrastar
create or replace function public.hall_resultado(cod text, fase int, estrelas int, nivel int)
returns table (bytes bigint, ganho bigint, posicao int)
language plpgsql volatile security definer set search_path = public as $$
declare h public.jogo_hall; g bigint := 0;
begin
  if not public.hall_pode() then raise exception 'Só alunos de Informática jogam.' using errcode = '42501'; end if;
  select * into h from public.jogo_hall x where x.user_id = auth.uid() and x.cod = hall_resultado.cod for update;
  if h.user_id is null or h.fase is null or h.fase <> hall_resultado.fase then raise exception 'Esta não é a fase sorteada.' using errcode = '42501'; end if;
  if coalesce(estrelas, 0) >= 5 then
    if now() - coalesce(h.sorteada_em, now()) < interval '20 seconds' then raise exception 'Partida rápida demais.' using errcode = '42501'; end if;
    g := 5 * 1024 + (case when nivel >= 1 then 8192 else 0 end) + (case when nivel >= 2 then 16384 else 0 end); -- máximo 29.696 (29 KB)
    update public.jogo_hall x set bytes = x.bytes + g, ultimas = (array[h.fase] || x.ultimas)[1:3], fase = null, sorteada_em = null,
      partidas = x.partidas + 1, updated_at = now()
      where x.user_id = auth.uid() and x.cod = hall_resultado.cod returning * into h;
  end if;
  return query select h.bytes, g, (select count(*)::int + 1 from public.jogo_hall o where o.cod = hall_resultado.cod and o.bytes > h.bytes);
end $$;

-- marca que o jogador já viu a abertura "Acesso concedido ao Hall da Fama!"
create or replace function public.hall_visto(cod text)
returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.hall_pode() then return; end if;
  insert into public.jogo_hall (user_id, cod, visto) values (auth.uid(), cod, true)
    on conflict on constraint jogo_hall_pkey do update set visto = true, updated_at = now();
end $$;

-- ranking: os 20 com mais bytes (nome e foto; nada de e-mail)
create or replace function public.hall_ranking(cod text)
returns table (id uuid, name text, avatar_url text, avatar_focus text, bytes bigint, posicao int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.hall_pode() then raise exception 'Só alunos de Informática veem o ranking.' using errcode = '42501'; end if;
  return query
    select p.id, p.name, p.avatar_url, p.avatar_focus, h.bytes,
           (rank() over (order by h.bytes desc))::int
      from public.jogo_hall h join public.profiles p on p.id = h.user_id
     where h.cod = hall_ranking.cod and h.bytes > 0 and p.status = 'approved'
     order by h.bytes desc, h.updated_at asc
     limit 20;
end $$;

revoke all on function public.hall_pode() from public, anon;
revoke all on function public.hall_estado(text) from public, anon;
revoke all on function public.hall_sortear(text, int) from public, anon;
revoke all on function public.hall_resultado(text, int, int, int) from public, anon;
revoke all on function public.hall_visto(text) from public, anon;
revoke all on function public.hall_ranking(text) from public, anon;
grant execute on function public.hall_pode() to authenticated;
grant execute on function public.hall_estado(text) to authenticated;
grant execute on function public.hall_sortear(text, int) to authenticated;
grant execute on function public.hall_resultado(text, int, int, int) to authenticated;
grant execute on function public.hall_visto(text) to authenticated;
grant execute on function public.hall_ranking(text) to authenticated;

notify pgrst, 'reload schema';
