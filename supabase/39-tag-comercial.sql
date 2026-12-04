-- =========================================================
-- HC Instituto Educacional — tag "Comercial"
-- Marca as pessoas do setor comercial. Elas terão acesso às funções do
-- setor comercial que ainda serão criadas no site. Só administradores
-- marcam ou desmarcam a tag, pelo painel de Usuários.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================

alter table public.profiles add column if not exists comercial boolean not null default false;

-- a própria pessoa NÃO pode se marcar: a coluna fica de fora do "grant update"
create or replace function public.admin_set_comercial(target uuid, value boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Acesso negado.' using errcode = '42501'; end if;
  update public.profiles set comercial = coalesce(value, false) where id = target;
end $$;
revoke all on function public.admin_set_comercial(uuid, boolean) from public, anon;
grant execute on function public.admin_set_comercial(uuid, boolean) to authenticated;

-- administrador ou pessoa do comercial aprovada (para usar nas regras das funções futuras)
create or replace function public.pode_comercial() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.profiles where id = auth.uid() and comercial and status = 'approved');
$$;
revoke all on function public.pode_comercial() from public, anon;
grant execute on function public.pode_comercial() to authenticated;
