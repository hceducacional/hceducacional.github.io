-- =========================================================
-- HC Instituto Educacional — o aluno envia a própria indicação
-- Na página Indicações, o aluno informa o nome completo e o curso de
-- quem indicou. A indicação chega ao painel como "Em avaliação"
-- (status 'enviada', ainda sem CPF). O administrador aceita (completa
-- o CPF e ela vira pendente/confirmada) ou recusa ('recusada').
-- Cole no SQL Editor do Supabase e clique em "Run".
-- =========================================================

-- CPF passa a ser opcional (a indicação enviada pelo aluno chega sem ele)
alter table public.referrals alter column cpf drop not null;

-- novas situações: enviada (em avaliação) e recusada
do $$
declare c text;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.referrals'::regclass and contype = 'c'
              and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.referrals drop constraint %I', c);
  end loop;
end $$;
alter table public.referrals
  add constraint referrals_status_check check (status in ('enviada', 'pendente', 'confirmada', 'usada', 'recusada'));

-- o aluno (conta aprovada) envia uma indicação: só nome e curso
create or replace function public.send_referral(p_name text, p_course text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  n text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  c text := regexp_replace(trim(coalesce(p_course, '')), '\s+', ' ', 'g');
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'faça login para indicar'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and status = 'approved') then
    raise exception 'conta ainda não aprovada';
  end if;
  if char_length(n) < 3 or char_length(n) > 120 then raise exception 'nome inválido'; end if;
  if char_length(c) < 2 or char_length(c) > 80 then raise exception 'curso inválido'; end if;
  if (select count(*) from public.referrals where referrer_id = auth.uid() and status = 'enviada') >= 20 then
    raise exception 'muitas indicações em avaliação';
  end if;
  if exists (select 1 from public.referrals where referrer_id = auth.uid() and lower(name) = lower(n) and status <> 'recusada') then
    raise exception 'indicação repetida';
  end if;
  insert into public.referrals (referrer_id, name, course, status, created_by, history)
  values (auth.uid(), n, c, 'enviada', auth.uid(),
          jsonb_build_array(jsonb_build_object('em', now(), 'acao', 'Enviada pelo aluno')))
  returning id into new_id;
  return new_id;
end $$;
revoke all on function public.send_referral(text, text) from public, anon;
grant execute on function public.send_referral(text, text) to authenticated;
