-- =========================================================
-- HC Instituto Educacional — Banco HC Educacional
-- Transferência de moedas HC entre alunos de Informática (e administradores).
--   • Cada transferência fica registrada em hc_transferencias (quem enviou,
--     quem recebeu, o valor e a hora). Ninguém grava nela direto: só pela função
--     hc_transferir, que confere a senha da conta, o saldo e faz tudo de uma vez.
--   • O saldo passa a ser: ganho − gasto (linha "saldo-hc") + recebido − enviado.
--   • Senha errada 5 vezes em 15 minutos bloqueia novas tentativas por 15 minutos.
--   • hc_banco_extrato devolve os totais e as últimas transferências (com nome e
--     foto de quem mandou ou recebeu). Nada de e-mail.
-- Precisa dos scripts 07, 08 e 21 antes.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================

create table if not exists public.hc_transferencias (
  id bigint generated always as identity primary key,
  de uuid not null references public.profiles(id) on delete cascade,
  para uuid not null references public.profiles(id) on delete cascade,
  valor numeric(12, 2) not null check (valor > 0),
  criado_em timestamptz not null default now(),
  check (de <> para)
);
create index if not exists hc_transferencias_de on public.hc_transferencias (de, criado_em desc);
create index if not exists hc_transferencias_para on public.hc_transferencias (para, criado_em desc);
alter table public.hc_transferencias enable row level security;
drop policy if exists "hc_transferencias_ler" on public.hc_transferencias;
create policy "hc_transferencias_ler" on public.hc_transferencias
  for select to authenticated using (de = auth.uid() or para = auth.uid() or public.is_admin());
-- sem políticas de gravar: só a função abaixo grava

-- senhas erradas (para bloquear quem tenta adivinhar)
create table if not exists public.hc_banco_erros (
  user_id uuid not null,
  em timestamptz not null default now()
);
create index if not exists hc_banco_erros_user on public.hc_banco_erros (user_id, em desc);
alter table public.hc_banco_erros enable row level security;

-- quem pode usar o banco: aluno de Informática aprovado ou administrador
create or replace function public.hc_banco_pode(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = u and p.status = 'approved' and (p.informatica or p.role = 'admin'));
$$;

-- saldo de uma conta no banco: ganho − gasto + recebido − enviado
create or replace function public.hc_saldo_de(u uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce((select public.progresso_num(x.dados -> 'ganho') - public.progresso_num(x.dados -> 'gasto')
                     from public.informatica_progresso x where x.user_id = u and x.licao = 'saldo-hc'), 0)
       + coalesce((select sum(t.valor) from public.hc_transferencias t where t.para = u), 0)
       - coalesce((select sum(t.valor) from public.hc_transferencias t where t.de = u), 0);
$$;
revoke all on function public.hc_saldo_de(uuid) from public, anon, authenticated;

create or replace function public.hc_transferir(destino uuid, valor numeric, senha text)
returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  me uuid := auth.uid();
  v numeric := round(coalesce(valor, 0), 2);
  enc text; saldo numeric; novo bigint; erros int;
begin
  if me is null then raise exception 'Entre na sua conta para transferir.' using errcode = '42501'; end if;
  if not public.hc_banco_pode(me) then raise exception 'Só alunos de Informática usam o Banco HC.' using errcode = '42501'; end if;
  if destino is null or destino = me or not public.hc_banco_pode(destino) then return jsonb_build_object('ok', false, 'erro', 'destino'); end if;
  if v <= 0 or v > 1000000 then return jsonb_build_object('ok', false, 'erro', 'valor'); end if;

  -- uma transferência por vez para cada conta (dois cliques rápidos não gastam duas vezes)
  perform pg_advisory_xact_lock(hashtext('hc-banco:' || me::text));

  select count(*) into erros from public.hc_banco_erros where user_id = me and em > now() - interval '15 minutes';
  if erros >= 5 then return jsonb_build_object('ok', false, 'erro', 'bloqueado'); end if;

  select u.encrypted_password into enc from auth.users u where u.id = me;
  if enc is null or senha is null or enc <> crypt(senha, enc) then
    insert into public.hc_banco_erros (user_id) values (me);
    return jsonb_build_object('ok', false, 'erro', 'senha', 'restam', greatest(0, 4 - erros));
  end if;
  delete from public.hc_banco_erros where user_id = me;

  saldo := public.hc_saldo_de(me);
  if saldo < v then return jsonb_build_object('ok', false, 'erro', 'saldo', 'saldo', round(saldo, 2)); end if;

  insert into public.hc_transferencias (de, para, valor) values (me, destino, v) returning id into novo;
  return jsonb_build_object('ok', true, 'id', novo, 'valor', v,
    'recebido', coalesce((select sum(t.valor) from public.hc_transferencias t where t.para = me), 0),
    'enviado', coalesce((select sum(t.valor) from public.hc_transferencias t where t.de = me), 0));
end $$;
revoke all on function public.hc_transferir(uuid, numeric, text) from public, anon;
grant execute on function public.hc_transferir(uuid, numeric, text) to authenticated;

-- totais e últimas transferências da própria conta
create or replace function public.hc_banco_extrato()
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'recebido', coalesce((select sum(t.valor) from public.hc_transferencias t where t.para = auth.uid()), 0),
    'enviado', coalesce((select sum(t.valor) from public.hc_transferencias t where t.de = auth.uid()), 0),
    'ultimas', coalesce((select jsonb_agg(r order by r.em desc) from (
        select t.id, t.valor, t.criado_em as em, (t.para = auth.uid()) as entrada,
               p.id as quem, p.name as nome, p.avatar_url, p.avatar_focus
          from public.hc_transferencias t
          join public.profiles p on p.id = case when t.para = auth.uid() then t.de else t.para end
         where t.de = auth.uid() or t.para = auth.uid()
         order by t.criado_em desc limit 20) r), '[]'::jsonb));
$$;
revoke all on function public.hc_banco_extrato() from public, anon;
grant execute on function public.hc_banco_extrato() to authenticated;
