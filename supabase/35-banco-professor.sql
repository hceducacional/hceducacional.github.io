-- =========================================================
-- HC Instituto Educacional — Caixa do professor no Banco HC
-- O administrador (professor) transfere moedas HC sem limite de saldo, para
-- premiar os alunos pelas atividades presenciais. O que ele envia não desconta
-- das moedas dele (hc_saldo_de ignora o "enviado" de administrador).
-- Alunos continuam com a conferência de saldo de sempre.
-- Precisa do script 32 antes. Cole no SQL Editor do Supabase e clique em "Run".
-- Pode rodar de novo.
-- =========================================================

create or replace function public.hc_banco_prof(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = u and p.role = 'admin' and p.status = 'approved');
$$;
revoke all on function public.hc_banco_prof(uuid) from public, anon, authenticated;

-- saldo de uma conta no banco: ganho − gasto + recebido − enviado (professor: sem o enviado)
create or replace function public.hc_saldo_de(u uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce((select public.progresso_num(x.dados -> 'ganho') - public.progresso_num(x.dados -> 'gasto')
                     from public.informatica_progresso x where x.user_id = u and x.licao = 'saldo-hc'), 0)
       + coalesce((select sum(t.valor) from public.hc_transferencias t where t.para = u), 0)
       - case when public.hc_banco_prof(u) then 0
              else coalesce((select sum(t.valor) from public.hc_transferencias t where t.de = u), 0) end;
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

  -- professor: Caixa do professor, sem conferir saldo
  if not public.hc_banco_prof(me) then
    saldo := public.hc_saldo_de(me);
    if saldo < v then return jsonb_build_object('ok', false, 'erro', 'saldo', 'saldo', round(saldo, 2)); end if;
  end if;

  insert into public.hc_transferencias (de, para, valor) values (me, destino, v) returning id into novo;
  return jsonb_build_object('ok', true, 'id', novo, 'valor', v,
    'recebido', coalesce((select sum(t.valor) from public.hc_transferencias t where t.para = me), 0),
    'enviado', coalesce((select sum(t.valor) from public.hc_transferencias t where t.de = me), 0));
end $$;
revoke all on function public.hc_transferir(uuid, numeric, text) from public, anon;
grant execute on function public.hc_transferir(uuid, numeric, text) to authenticated;
