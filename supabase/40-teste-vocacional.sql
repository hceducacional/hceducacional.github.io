-- =========================================================
-- HC Instituto Educacional — Teste vocacional (Faveni HC)
-- Qualquer pessoa faz o teste na tela inicial (sem conta, sem CPF). O cálculo
-- (18 perguntas → 10 perfis → 3 cursos por similaridade de cosseno) e o rodízio
-- das consultoras (Eurilene → Camila → Athalane) acontecem AQUI no banco: o
-- navegador manda só as respostas. Os testes chegam à área "Comercial" do site,
-- que só administradores e quem tem a tag Comercial (script 39) enxergam.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- Precisa do script 39 (função pode_comercial).
-- =========================================================

-- ---------- catálogo de cursos (pesos de 0 a 10 nas 10 dimensões) ----------
create table if not exists public.voc_cursos (
  id          integer primary key,
  nome        text not null unique,
  tipo        text not null,
  modalidade  text not null,
  pesos       jsonb not null,
  ativo       boolean not null default true,
  updated_at  timestamptz not null default now()
);
alter table public.voc_cursos enable row level security;

-- ---------- configuração (contador do rodízio e versão do consentimento) ----------
create table if not exists public.voc_config (
  id                  integer primary key default 1 check (id = 1),
  proxima_consultora  bigint not null default 0,
  versao_consentimento text not null default '2026-12-v1'
);
alter table public.voc_config enable row level security;
insert into public.voc_config (id) values (1) on conflict (id) do nothing;

-- ---------- dimensões de cada alternativa (1ª vale 3 pontos, 2ª vale 1) ----------
create table if not exists public.voc_perguntas (id integer primary key, dimensoes jsonb not null);
alter table public.voc_perguntas enable row level security;
insert into public.voc_perguntas (id, dimensoes) values
(1,'[["EDU","SOC"],["GES","FIN"],["TEC","FIN"],["CRI","HUM"]]'),(2,'[["EDU","SOC"],["GES","FIN"],["TEC","FIN"],["CRI","HUM"]]'),
(3,'[["SOC","HUM"],["GES","FIN"],["TEC","FIN"],["CRI","TEC"]]'),(4,'[["EDU","SOC"],["GES","FIN"],["TEC","FIN"],["CRI","HUM"]]'),
(5,'[["EDU","HUM"],["GES","FIN"],["TEC","FIN"],["CRI","GES"]]'),(6,'[["SOC","EDU"],["GES","FIN"],["TEC","HUM"],["CRI","TEC"]]'),
(7,'[["EDU","SOC"],["GES","FIN"],["TEC","CRI"],["CRI","GES"]]'),(8,'[["EDU","CRI"],["GES","SOC"],["TEC","FIN"],["CRI","HUM"]]'),
(9,'[["EDU","TEC"],["FIN","GES"],["TEC","FIN"],["CRI","GES"]]'),(10,'[["EDU","SOC"],["GES","FIN"],["TEC","SOC"],["SOC","HUM"]]'),
(11,'[["HUM","EDU"],["FIN","GES"],["TEC","FIN"],["PUB","SOC"]]'),(12,'[["EDU","SOC"],["GES","FIN"],["TEC","CRI"],["SOC","PUB"]]'),
(13,'[["ESP","SOC"],["FIN","GES"],["PUB","HUM"],["INT","GES"]]'),(14,'[["HUM","SOC"],["EDU","TEC"],["FIN","TEC"],["INT","CRI"]]'),
(15,'[["SOC","GES"],["FIN","GES"],["TEC","FIN"],["CRI","GES"]]'),(16,'[["SOC","EDU"],["GES","FIN"],["TEC","CRI"],["HUM","PUB"]]'),
(17,'[["INT","HUM"],["CRI","HUM"],["ESP","EDU"],["PUB","HUM"]]'),(18,'[["EDU","SOC"],["GES","FIN"],["TEC","CRI"],["SOC","PUB"]]')
on conflict (id) do update set dimensoes = excluded.dimensoes;

-- ---------- os 65 cursos (só entram se ainda não existirem: ajustes feitos depois ficam) ----------
-- Pesos: dimensão principal 10, secundária 6; licenciaturas têm Educação (EDU) 10.
insert into public.voc_cursos (id, nome, tipo, modalidade, pesos)
select ord::integer, nome, tipo, modo, jsonb_build_object(
  'EDU', case when tipo = 'Licenciatura' or principal = 'EDU' then 10 when secundaria = 'EDU' then 6 else 0 end,
  'GES', case when principal = 'GES' then 10 when secundaria = 'GES' then 6 else 0 end,
  'TEC', case when principal = 'TEC' then 10 when secundaria = 'TEC' then 6 else 0 end,
  'CRI', case when principal = 'CRI' then 10 when secundaria = 'CRI' then 6 else 0 end,
  'HUM', case when principal = 'HUM' then 10 when secundaria = 'HUM' then 6 else 0 end,
  'SOC', case when principal = 'SOC' then 10 when secundaria = 'SOC' then 6 else 0 end,
  'FIN', case when principal = 'FIN' then 10 when secundaria = 'FIN' then 6 else 0 end,
  'PUB', case when principal = 'PUB' then 10 when secundaria = 'PUB' then 6 else 0 end,
  'ESP', case when principal = 'ESP' then 10 when secundaria = 'ESP' then 6 else 0 end,
  'INT', case when principal = 'INT' then 10 when secundaria = 'INT' then 6 else 0 end)
from (select *, row_number() over () ord from (values
('Artes Visuais','Licenciatura','Semipresencial','CRI','HUM'),('Biologia','Licenciatura','Semipresencial','EDU','TEC'),('Educação Especial','Licenciatura','Semipresencial','SOC','EDU'),('Educação Física – Licenciatura','Licenciatura','Semipresencial','ESP','EDU'),('Filosofia','Licenciatura','Semipresencial','HUM','EDU'),('Física','Licenciatura','Semipresencial','EDU','TEC'),('Geografia','Licenciatura','Semipresencial','HUM','EDU'),('História','Licenciatura','Semipresencial','HUM','EDU'),('Letras – Português','Licenciatura','Semipresencial','EDU','CRI'),('Letras – Português/Espanhol','Licenciatura','Semipresencial','INT','CRI'),('Letras – Português/Inglês','Licenciatura','Semipresencial','INT','CRI'),('Matemática','Licenciatura','Semipresencial','FIN','TEC'),('Música','Licenciatura','Semipresencial','CRI','HUM'),('Pedagogia','Licenciatura','Semipresencial','EDU','SOC'),('Química','Licenciatura','Semipresencial','EDU','TEC'),('Sociologia','Licenciatura','Semipresencial','HUM','SOC'),
('Administração','Bacharelado','EAD','GES','FIN'),('Biblioteconomia','Bacharelado','EAD','HUM','EDU'),('Ciências Contábeis','Bacharelado','EAD','FIN','GES'),('Ciências Econômicas','Bacharelado','EAD','FIN','GES'),('Ciências Políticas','Bacharelado','EAD','PUB','HUM'),('Comunicação Social – Publicidade e Propaganda','Bacharelado','EAD','CRI','GES'),('Relações Internacionais','Bacharelado','EAD','INT','GES'),('Sistemas de Informação','Bacharelado','EAD','TEC','FIN'),('Teologia','Bacharelado','EAD','HUM','SOC'),('Educação Física','Bacharelado','Semipresencial','ESP','SOC'),('Serviço Social','Bacharelado','Semipresencial','SOC','HUM'),
('Análise e Desenvolvimento de Sistemas','Tecnólogo','EAD','TEC','FIN'),('Arquitetura de Dados','Tecnólogo','EAD','TEC','FIN'),('Big Data e Business Intelligence','Tecnólogo','EAD','TEC','FIN'),('Big Data e Inteligência Artificial','Tecnólogo','EAD','TEC','FIN'),('Cibersegurança','Tecnólogo','EAD','TEC','PUB'),('Ciência de Dados','Tecnólogo','EAD','TEC','FIN'),('Coaching Digital','Tecnólogo','EAD','SOC','GES'),('Coaching e Mentoring','Tecnólogo','EAD','SOC','GES'),('Comércio Exterior','Tecnólogo','EAD','INT','GES'),('Computação em Nuvem','Tecnólogo','EAD','TEC','FIN'),('Desenvolvimento de Aplicativos para Dispositivos Móveis','Tecnólogo','EAD','TEC','CRI'),('Desenvolvimento Mobile','Tecnólogo','EAD','TEC','CRI'),('Design Gráfico','Tecnólogo','EAD','CRI','TEC'),('Empreendedorismo Digital','Tecnólogo','EAD','GES','TEC'),('Fotografia','Tecnólogo','EAD','CRI','HUM'),('Game Design','Tecnólogo','EAD','CRI','TEC'),('Gestão Comercial','Tecnólogo','EAD','GES','CRI'),('Gestão da Qualidade','Tecnólogo','EAD','GES','FIN'),('Gestão da Tecnologia da Informação','Tecnólogo','EAD','TEC','GES'),('Gestão de Call Center','Tecnólogo','EAD','GES','SOC'),('Gestão de Marketing em Mídias Digitais','Tecnólogo','EAD','CRI','GES'),('Gestão de Negócios Digitais e E-commerce','Tecnólogo','EAD','GES','TEC'),('Gestão de Recursos Humanos','Tecnólogo','EAD','SOC','GES'),('Gestão de Serviços Jurídicos e Notariais','Tecnólogo','EAD','PUB','GES'),('Gestão de Turismo','Tecnólogo','EAD','INT','GES'),('Gestão Desportiva e de Lazer','Tecnólogo','EAD','ESP','GES'),('Gestão Financeira','Tecnólogo','EAD','FIN','GES'),('Gestão Pública','Tecnólogo','EAD','PUB','GES'),('Inteligência Artificial Aplicada','Tecnólogo','EAD','TEC','FIN'),('Inteligência de Mercado e Análise de Dados','Tecnólogo','EAD','FIN','TEC'),('Internet das Coisas e Computação em Nuvem','Tecnólogo','EAD','TEC','FIN'),('Jogos Digitais','Tecnólogo','EAD','TEC','CRI'),('Logística','Tecnólogo','EAD','GES','FIN'),('Marketing','Tecnólogo','EAD','CRI','GES'),('Processos Gerenciais','Tecnólogo','EAD','GES','FIN'),('Secretariado','Tecnólogo','EAD','GES','SOC'),('Segurança Pública','Tecnólogo','EAD','PUB','SOC'),('Varejo Digital','Tecnólogo','EAD','GES','CRI')
) as catalogo(nome, tipo, modo, principal, secundaria)) as numerados
on conflict (id) do nothing;

-- pesos entre 0 e 10, pelo menos um positivo e sempre 3 cursos ativos
create or replace function public.voc_valida_curso() returns trigger language plpgsql set search_path = public as $$
declare d text; v numeric;
begin
  foreach d in array array['EDU','GES','TEC','CRI','HUM','SOC','FIN','PUB','ESP','INT'] loop
    v := (new.pesos->>d)::numeric;
    if v is null or v < 0 or v > 10 then raise exception 'Os pesos devem ficar entre 0 e 10.'; end if;
  end loop;
  if (select sum(value::numeric) from jsonb_each_text(new.pesos)) = 0 then raise exception 'Defina pelo menos um peso maior que zero.'; end if;
  if not new.ativo and old.ativo and (select count(*) from public.voc_cursos where ativo and id <> new.id and nome not ilike '%terapia ocupacional%') < 3 then
    raise exception 'Mantenha pelo menos três cursos ativos.';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists voc_valida_curso on public.voc_cursos;
create trigger voc_valida_curso before update on public.voc_cursos for each row execute function public.voc_valida_curso();

-- ---------- testes feitos ----------
create table if not exists public.voc_testes (
  id                    uuid primary key default gen_random_uuid(),
  request_id            uuid not null unique,               -- um por sessão de teste: duplo clique não duplica
  token                 uuid not null unique default gen_random_uuid(), -- link do resultado (sem dados pessoais)
  token_expira          timestamptz not null default (now() + interval '90 days'),
  user_id               uuid references auth.users (id) on delete set null, -- conta do site, se a pessoa estava logada
  nome                  text not null,
  whatsapp              text not null,
  email                 text not null,
  uf                    text not null,
  municipio             text not null,
  municipio_id          integer,
  consentimento_em      timestamptz not null default now(),
  consentimento_versao  text not null,
  respostas             jsonb not null,
  pontos                jsonb not null,
  perfil                text not null,
  cursos                jsonb not null,                     -- fotografia dos 3 cursos (não muda se o catálogo mudar)
  versao                text not null default 'voc-18-cosseno-v1',
  consultora            text not null,
  consultora_fone       text not null,
  status                text not null default 'Novo' check (status in ('Novo','Contato realizado','Em negociação','Matriculado','Não interessado')),
  status_por            uuid references public.profiles (id) on delete set null,
  status_em             timestamptz,
  primeiro_atendimento  timestamptz,
  notas                 text not null default '',
  origem                text not null,                      -- impressão digital anônima da origem (limite de 10 por hora)
  created_at            timestamptz not null default now()
);
create index if not exists voc_testes_criado on public.voc_testes (created_at desc);
create index if not exists voc_testes_origem on public.voc_testes (origem, created_at);
alter table public.voc_testes enable row level security;

-- ---------- quem vê: administradores e a tag Comercial (script 39) ----------
drop policy if exists voc_testes_ler on public.voc_testes;
create policy voc_testes_ler on public.voc_testes for select to authenticated using (public.pode_comercial());
drop policy if exists voc_cursos_ler on public.voc_cursos;
create policy voc_cursos_ler on public.voc_cursos for select to authenticated using (public.pode_comercial());
drop policy if exists voc_cursos_editar on public.voc_cursos;
create policy voc_cursos_editar on public.voc_cursos for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.voc_testes, public.voc_cursos, public.voc_config, public.voc_perguntas from anon, authenticated;
grant select on public.voc_testes to authenticated;          -- as linhas ainda passam pela regra acima
grant select on public.voc_cursos to authenticated;
grant update (ativo, pesos) on public.voc_cursos to authenticated;

-- ---------- enviar o teste (público): valida, calcula, sorteia a consultora e grava ----------
create or replace function public.voc_enviar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t public.voc_testes; q record; a integer; d text; idx bigint; ver text; best text; mx numeric; recs jsonb; org text; hdr json;
  dims text[] := array['EDU','GES','TEC','CRI','HUM','SOC','FIN','PUB','ESP','INT'];
  pts jsonb := '{"EDU":0,"GES":0,"TEC":0,"CRI":0,"HUM":0,"SOC":0,"FIN":0,"PUB":0,"ESP":0,"INT":0}';
  nomes text[] := array['Eurilene','Camila','Athalane'];
  fones text[] := array['5598988650472','5598987443287','5598991228500'];
  rid uuid; nm text := btrim(regexp_replace(coalesce(p->>'nome',''), '\s+', ' ', 'g'));
  fone text := regexp_replace(coalesce(p->>'whatsapp',''), '\D', '', 'g');
  mail text := lower(btrim(coalesce(p->>'email','')));
begin
  begin rid := (p->>'requestId')::uuid; exception when others then raise exception 'Solicitação inválida.'; end;
  if rid is null then raise exception 'Solicitação inválida.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(rid::text, 0));

  -- mesma sessão enviada de novo (duplo clique, internet caiu): devolve o mesmo resultado
  select * into t from public.voc_testes where request_id = rid;
  if found then
    if t.email <> mail or t.respostas <> p->'respostas' then raise exception 'Solicitação inválida.'; end if;
    return jsonb_build_object('token', t.token, 'nome', t.nome, 'perfil', t.perfil, 'pontos', t.pontos, 'cursos', t.cursos, 'consultora', t.consultora, 'consultora_fone', t.consultora_fone);
  end if;

  -- validações (de novo aqui, além do formulário)
  if coalesce(p->>'site','') <> '' then raise exception 'Solicitação inválida.'; end if; -- campo escondido (robôs)
  if char_length(nm) < 3 or char_length(nm) > 120 or nm !~ '\S+\s+\S+' then raise exception 'Informe o nome completo.'; end if;
  if fone !~ '^[1-9][0-9][9]?[0-9]{8}$' then raise exception 'Informe um WhatsApp com DDD.'; end if;
  if mail !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or char_length(mail) > 160 then raise exception 'Informe um e-mail válido.'; end if;
  if coalesce(p->>'uf','') !~ '^[A-Z]{2}$' or char_length(coalesce(p->>'municipio','')) not between 2 and 80 then raise exception 'Escolha o estado e o município.'; end if;
  if (p->>'consentimento')::boolean is distinct from true then raise exception 'É preciso aceitar o uso dos dados para ver o resultado.'; end if;
  if jsonb_typeof(p->'respostas') <> 'array' or jsonb_array_length(p->'respostas') <> 18 then raise exception 'Responda as 18 perguntas.'; end if;
  begin
    a := case when now() - to_timestamp(coalesce((p->>'inicio')::numeric, extract(epoch from now()) * 1000) / 1000) < interval '15 seconds' then 1 else 0 end;
  exception when others then a := 1; end;
  if a = 1 then raise exception 'Responda com calma: o teste foi enviado rápido demais.'; end if;

  -- até 10 testes por hora vindos do mesmo lugar (guarda só um resumo do endereço, nunca o endereço)
  begin hdr := current_setting('request.headers', true)::json; exception when others then hdr := null; end;
  org := md5('voc-hc:' || coalesce(split_part(hdr->>'x-forwarded-for', ',', 1), hdr->>'cf-connecting-ip', 'sem-origem'));
  perform pg_advisory_xact_lock(hashtextextended(org, 1));
  if (select count(*) from public.voc_testes where origem = org and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Muitos testes enviados daqui. Tente de novo mais tarde.';
  end if;

  -- pontos: 1ª dimensão da alternativa vale 3, a 2ª vale 1
  for q in select * from public.voc_perguntas order by id loop
    if coalesce(p->'respostas'->>(q.id - 1), '') !~ '^[0-3]$' then raise exception 'Resposta inválida.'; end if;
    a := (p->'respostas'->>(q.id - 1))::integer;
    d := q.dimensoes->a->>0; pts := jsonb_set(pts, array[d], to_jsonb((pts->>d)::integer + 3));
    d := q.dimensoes->a->>1; pts := jsonb_set(pts, array[d], to_jsonb((pts->>d)::integer + 1));
  end loop;

  -- perfil = maior pontuação (empate: ordem EDU, GES, TEC, CRI, HUM, SOC, FIN, PUB, ESP, INT)
  select x into best from unnest(dims) with ordinality as u(x, ord) order by (pts->>x)::integer desc, ord limit 1;
  mx := (pts->>best)::numeric;

  -- 3 cursos ativos mais parecidos (cosseno); afinidade = min(96, 58 + similaridade × 38)
  with v as (
    select c.*, (select sum(((pts->>x)::numeric / mx) * coalesce((c.pesos->>x)::numeric, 0))
                 / nullif(sqrt(sum(power((pts->>x)::numeric / mx, 2))) * sqrt(sum(power(coalesce((c.pesos->>x)::numeric, 0), 2))), 0)
                 from unnest(dims) x) sim
    from public.voc_cursos c
    where c.ativo and lower(translate(c.nome, 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç', 'AAAAEEIOOOUCaaaaeeiooouc')) not like '%terapia ocupacional%'
  ), top as (select * from v order by coalesce(sim, 0) desc, id limit 3)
  select jsonb_agg(jsonb_build_object('id', id, 'nome', nome, 'tipo', tipo, 'modalidade', modalidade,
         'afinidade', round(least(96, 58 + coalesce(sim, 0) * 38)), 'pesos', pesos) order by coalesce(sim, 0) desc, id)
  into recs from top;
  if coalesce(jsonb_array_length(recs), 0) <> 3 then raise exception 'Catálogo de cursos indisponível. Tente mais tarde.'; end if;

  -- rodízio das consultoras: uma por teste, sem colisão entre envios ao mesmo tempo
  update public.voc_config set proxima_consultora = proxima_consultora + 1 where id = 1
  returning proxima_consultora - 1, versao_consentimento into idx, ver;

  insert into public.voc_testes (request_id, user_id, nome, whatsapp, email, uf, municipio, municipio_id, consentimento_versao,
    respostas, pontos, perfil, cursos, consultora, consultora_fone, origem)
  values (rid, auth.uid(), nm, fone, mail, p->>'uf', left(p->>'municipio', 80), nullif(p->>'municipioId', '')::integer, ver,
    p->'respostas', pts, best, recs, nomes[1 + (idx % 3)::integer], fones[1 + (idx % 3)::integer], org)
  returning * into t;

  return jsonb_build_object('token', t.token, 'nome', t.nome, 'perfil', t.perfil, 'pontos', t.pontos, 'cursos', t.cursos, 'consultora', t.consultora, 'consultora_fone', t.consultora_fone);
end $$;
revoke all on function public.voc_enviar(jsonb) from public;
grant execute on function public.voc_enviar(jsonb) to anon, authenticated;

-- ---------- abrir um resultado pelo link (token de 90 dias; não lista os de outras pessoas) ----------
create or replace function public.voc_resultado(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('token', token, 'nome', nome, 'perfil', perfil, 'pontos', pontos, 'cursos', cursos,
         'consultora', consultora, 'consultora_fone', consultora_fone, 'created_at', created_at)
  from public.voc_testes where token = p_token and token_expira > now();
$$;
revoke all on function public.voc_resultado(uuid) from public;
grant execute on function public.voc_resultado(uuid) to anon, authenticated;

-- ---------- equipe: mudar status e notas (quem mudou vem da conta logada, nunca do navegador) ----------
create or replace function public.voc_atualizar(p_id uuid, p_status text, p_notas text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.pode_comercial() then raise exception 'Acesso restrito.' using errcode = '42501'; end if;
  if p_status not in ('Novo','Contato realizado','Em negociação','Matriculado','Não interessado') or char_length(coalesce(p_notas, '')) > 10000 then
    raise exception 'Dados inválidos.';
  end if;
  update public.voc_testes set
    notas = coalesce(p_notas, ''),
    status_por = case when status <> p_status then auth.uid() else status_por end,
    status_em = case when status <> p_status then now() else status_em end,
    primeiro_atendimento = case when primeiro_atendimento is null and status = 'Novo' and p_status <> 'Novo' then now() else primeiro_atendimento end,
    status = p_status
  where id = p_id;
  return found;
end $$;
revoke all on function public.voc_atualizar(uuid, text, text) from public, anon;
grant execute on function public.voc_atualizar(uuid, text, text) to authenticated;

-- ---------- equipe comercial (para o nome de quem mudou o status e a tabela de conversão) ----------
create or replace function public.voc_equipe() returns table (id uuid, nome text)
language sql stable security definer set search_path = public as $$
  select p.id, coalesce(nullif(p.name, ''), p.email) from public.profiles p
  where public.pode_comercial() and p.status = 'approved' and (p.role = 'admin' or p.comercial
        or exists (select 1 from public.voc_testes t where t.status_por = p.id))
  order by 2;
$$;
revoke all on function public.voc_equipe() from public, anon;
grant execute on function public.voc_equipe() to authenticated;

-- ---------- conversão por consultor num período (dia, semana seg–dom ou mês; horário de Brasília) ----------
-- atendidos = contatos cujo 1º atendimento caiu no período, agrupados por quem fez a última mudança de status;
-- matrículas = desses, os que estão hoje como "Matriculado".
create or replace function public.voc_conversao(p_periodo text, p_data date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare ini date; fim date;
begin
  if not public.pode_comercial() then raise exception 'Acesso restrito.' using errcode = '42501'; end if;
  if p_periodo not in ('dia','semana','mes') then raise exception 'Período inválido.'; end if;
  ini := case p_periodo when 'dia' then p_data when 'semana' then date_trunc('week', p_data::timestamp)::date else date_trunc('month', p_data::timestamp)::date end;
  fim := case p_periodo when 'dia' then ini + 1 when 'semana' then ini + 7 else (ini + interval '1 month')::date end;
  return jsonb_build_object('inicio', ini, 'fim', fim - 1, 'linhas', (
    select coalesce(jsonb_agg(x order by x.nome), '[]') from (
      select e.id, e.nome, count(t.id) atendidos, count(t.id) filter (where t.status = 'Matriculado') matriculas
      from public.voc_equipe() e
      left join public.voc_testes t on t.status_por = e.id
        and (t.primeiro_atendimento at time zone 'America/Sao_Paulo')::date >= ini
        and (t.primeiro_atendimento at time zone 'America/Sao_Paulo')::date < fim
      group by e.id, e.nome) x));
end $$;
revoke all on function public.voc_conversao(text, date) from public, anon;
grant execute on function public.voc_conversao(text, date) to authenticated;
