-- =========================================================
-- HC Instituto Educacional — tag "Colaborador"
-- Quem tem a tag (e está aprovado) entra na aba Colaboradores: cadastra a equipe,
-- ajusta os meses, marca feriados, envia fotos e gera os PDFs da frequência.
-- Administradores continuam com acesso a tudo. Só administradores marcam ou
-- desmarcam a tag, pelo painel de Usuários.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================

alter table public.profiles add column if not exists colaborador boolean not null default false;

-- a própria pessoa NÃO pode se marcar: a coluna fica de fora do "grant update"
create or replace function public.admin_set_colaborador(target uuid, value boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Acesso negado.' using errcode = '42501'; end if;
  update public.profiles set colaborador = coalesce(value, false) where id = target;
end $$;
revoke all on function public.admin_set_colaborador(uuid, boolean) from public, anon;
grant execute on function public.admin_set_colaborador(uuid, boolean) to authenticated;

-- administrador ou colaborador aprovado
create or replace function public.pode_colaboradores() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.profiles where id = auth.uid() and colaborador and status = 'approved');
$$;
revoke all on function public.pode_colaboradores() from public, anon;
grant execute on function public.pode_colaboradores() to authenticated;

-- tabelas da frequência: administradores e colaboradores
do $$ declare t text; begin
  foreach t in array array['colab_pessoas','colab_folhas','colab_feriados'] loop
    execute format('drop policy if exists "colaboradores: administradores" on public.%I', t);
    execute format('drop policy if exists "colaboradores: administradores e colaboradores" on public.%I', t);
    execute format('create policy "colaboradores: administradores e colaboradores" on public.%I for all to authenticated using (public.pode_colaboradores()) with check (public.pode_colaboradores())', t);
  end loop;
end $$;

-- fotos da equipe (bucket "site", só a pasta colaboradores/)
drop policy if exists "site: colaboradores enviam fotos" on storage.objects;
create policy "site: colaboradores enviam fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'site' and name like 'colaboradores/%' and public.pode_colaboradores());
drop policy if exists "site: colaboradores veem fotos" on storage.objects;
create policy "site: colaboradores veem fotos" on storage.objects for select to authenticated
  using (bucket_id = 'site' and name like 'colaboradores/%' and public.pode_colaboradores());
drop policy if exists "site: colaboradores apagam fotos" on storage.objects;
create policy "site: colaboradores apagam fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'site' and name like 'colaboradores/%' and public.pode_colaboradores());
