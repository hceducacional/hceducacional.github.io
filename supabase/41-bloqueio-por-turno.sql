-- =========================================================
-- HC Instituto Educacional — bloquear só um turno (manhã ou tarde)
-- Antes o bloqueio valia para o dia inteiro. Agora cada bloqueio diz o turno:
-- 'dia' (dia inteiro, como era), 'manha' ou 'tarde'.
-- Os bloqueios que já existem continuam valendo para o dia inteiro.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- Precisa do script 04 (agendamentos).
-- =========================================================

alter table public.blocked_dates add column if not exists shift text not null default 'dia';
alter table public.blocked_dates drop constraint if exists blocked_dates_shift_check;
alter table public.blocked_dates add constraint blocked_dates_shift_check check (shift in ('dia', 'manha', 'tarde'));

-- a chave passa a ser data + para quem + turno
alter table public.blocked_dates drop constraint if exists blocked_dates_pkey;
alter table public.blocked_dates add constraint blocked_dates_pkey primary key (date, scope, shift);

-- Agendar: agora o bloqueio confere também o turno
create or replace function public.book_appointment(p_kind text, p_name text, p_cpf text, p_course text, p_college text, p_date date, p_shift text)
returns table (id uuid, kind text, name text, course text, college text, date date, shift text)
language plpgsql volatile security definer set search_path = public as $$
#variable_conflict use_column
declare
  c text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  today date := (now() at time zone 'America/Fortaleza')::date;
  nowt time := (now() at time zone 'America/Fortaleza')::time;
  cap int; used int; rec public.appointments;
begin
  if not public.cpf_valido(c) then raise exception 'CPF inválido. Confira os números.'; end if;
  cap := public.slot_capacity(p_kind, p_date, p_shift);
  if cap = 0 then raise exception 'Não há atendimento desse tipo nesse dia e turno.'; end if;
  if p_date < today then raise exception 'Escolha uma data a partir de hoje.'; end if;
  if p_date > today + 120 then raise exception 'Os agendamentos abrem com até 4 meses de antecedência.'; end if;
  if p_date = today and nowt >= (case when p_shift = 'manha' then time '08:30' else time '14:30' end) then
    raise exception 'Esse turno de hoje já começou. Escolha outro turno ou data.';
  end if;
  if exists (select 1 from public.blocked_dates b where b.date = p_date and b.scope in ('todos', p_kind) and b.shift = 'dia') then
    raise exception 'Essa data está bloqueada para agendamentos. Escolha outra.';
  end if;
  if exists (select 1 from public.blocked_dates b where b.date = p_date and b.scope in ('todos', p_kind) and b.shift = p_shift) then
    raise exception 'Esse turno está bloqueado nesse dia. Escolha outro turno ou data.';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_kind || p_date::text || p_shift));
  if exists (select 1 from public.appointments a where a.cpf = c and a.date = p_date and a.kind = p_kind and a.status <> 'cancelado') then
    raise exception 'Já existe um agendamento com esse CPF nesse dia.';
  end if;
  select count(*) into used from public.appointments a
   where a.date = p_date and a.kind = p_kind and a.shift = p_shift and a.status <> 'cancelado';
  if used >= cap then raise exception 'Esse turno acabou de lotar. Escolha outro turno ou data.'; end if;
  insert into public.appointments (kind, name, cpf, course, college, date, shift, user_id)
  values (p_kind, left(trim(p_name), 120), c, left(trim(p_course), 80), p_college, p_date, p_shift, auth.uid())
  returning * into rec;
  return query select rec.id, rec.kind, rec.name, rec.course, rec.college, rec.date, rec.shift;
end $$;
