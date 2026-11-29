-- =========================================================
-- HC Instituto Educacional — jogadores dos Jogos para celular
-- No mapa do jogo, cada fase mostra uma pílula com as fotos de quem está nela
-- agora, e o placar com todos os jogadores. Como cada aluno só lê o próprio
-- progresso, esta função devolve (para alunos de Informática e administradores)
-- só o necessário dos outros alunos de Informática (e administradores) que já jogaram:
-- nome, foto, XP total e a melhor pontuação de cada fase. Nada de e-mail.
-- Precisa dos scripts 07 e 08 antes.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo.
-- =========================================================

create or replace function public.jogo_jogadores(cod text)
returns table (id uuid, name text, avatar_url text, avatar_focus text, xp numeric, f jsonb, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.is_admin() or exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.informatica and p.status = 'approved')) then
    raise exception 'Só alunos de Informática veem os jogadores.' using errcode = '42501';
  end if;
  if cod is null or cod !~ '^[A-Z]{2}-[0-9]{2}$' then return; end if;
  return query
    select p.id, p.name, p.avatar_url, p.avatar_focus,
           coalesce((select public.progresso_num(x.dados -> 'xp') from public.informatica_progresso x
                     where x.user_id = p.id and x.licao = 'xp-geral'), 0),
           coalesce(case when jsonb_typeof(g.dados -> 'f') = 'object' then g.dados -> 'f' end, '{}'::jsonb),
           g.updated_at
      from public.profiles p
      join public.informatica_progresso g on g.user_id = p.id and g.licao = 'jogo-' || cod
     where (p.informatica or p.role = 'admin') and p.status = 'approved' -- alunos de Informática e administradores que jogam
     order by g.updated_at desc
     limit 500;
end $$;

revoke all on function public.jogo_jogadores(text) from public, anon;
grant execute on function public.jogo_jogadores(text) to authenticated;
