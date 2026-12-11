-- =========================================================
-- HC Instituto Educacional — telefone na indicação
-- O aluno passa a informar também o telefone (com DDD) de quem
-- indicou; os administradores veem o número no painel.
-- Cole no SQL Editor do Supabase e clique em "Run".
-- =========================================================

-- nulo nas indicações antigas e nas cadastradas sem telefone
alter table public.referrals add column if not exists phone text
  check (phone is null or phone ~ '^\d{10,11}$');

-- troca a função antiga (sem telefone), para não ficarem duas
drop function if exists public.send_referral(text, text);

-- o aluno (conta aprovada) envia uma indicação: nome, telefone e curso
create or replace function public.send_referral(p_name text, p_course text, p_phone text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  n text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  c text := regexp_replace(trim(coalesce(p_course, '')), '\s+', ' ', 'g');
  t text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'faça login para indicar'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and status = 'approved') then
    raise exception 'conta ainda não aprovada';
  end if;
  if char_length(n) < 3 or char_length(n) > 120 then raise exception 'nome inválido'; end if;
  if char_length(c) < 2 or char_length(c) > 80 then raise exception 'curso inválido'; end if;
  if t !~ '^\d{10,11}$' then raise exception 'telefone inválido'; end if;
  if (select count(*) from public.referrals where referrer_id = auth.uid() and status = 'enviada') >= 20 then
    raise exception 'muitas indicações em avaliação';
  end if;
  if exists (select 1 from public.referrals where referrer_id = auth.uid() and lower(name) = lower(n) and status <> 'recusada') then
    raise exception 'indicação repetida';
  end if;
  insert into public.referrals (referrer_id, name, phone, course, status, created_by, history)
  values (auth.uid(), n, t, c, 'enviada', auth.uid(),
          jsonb_build_array(jsonb_build_object('em', now(), 'acao', 'Enviada pelo aluno')))
  returning id into new_id;
  return new_id;
end $$;
revoke all on function public.send_referral(text, text, text) from public, anon;
grant execute on function public.send_referral(text, text, text) to authenticated;
notify pgrst, 'reload schema';
