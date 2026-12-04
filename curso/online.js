/* =========================================================
   ONLINE AGORA — quadro ao vivo em "Seu curso" (no lugar do antigo "Próximo passo")
   Mostra quem está na Plataforma de Informática neste momento, usando a presença do Supabase Realtime
   (canal "plataforma-online"; uma entrada por pessoa, mesmo com várias abas abertas).
   Cada aluno entra no canal ao abrir a plataforma (#informatica…) e sai quando vai para outra parte do site.
   Sozinho: o quadro mostra a sua foto com ondas de radar e "Só você por aqui".
   ========================================================= */
(() => {
  if (window.HC_online) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const first = (n) => String(n || 'Aluno').trim().split(/\s+/)[0];
  const ava = (p) => (typeof avatarHTML === 'function'
    ? avatarHTML({ name: p?.nome || '?', image: p?.foto || '', focus: p?.focus || '' }, 'on-av')
    : `<span class="on-av">${esc(first(p?.nome)[0] || '?')}</span>`);
  const maxFotos = () => (innerWidth <= 560 ? 3 : 4); // no celular o quadro é estreito

  let ch = null, peers = [], status = 'off';
  const boxes = new Set();
  const logged = () => typeof auth !== 'undefined' && auth?.user && typeof sb !== 'undefined' && sb;
  // av: o avatar da loja equipado (o globo da tela inicial mostra a figurinha no lugar da foto)
  const me = () => ({ id: auth.user.id, nome: auth.profile?.name || 'Aluno', foto: auth.profile?.avatar_url || '', focus: auth.profile?.avatar_focus || '', av: window.HC_loja?.equipped('avatar')?.id || '' });
  let desde = 0, avNow = '';
  const naPlataforma = () => location.hash.startsWith('#informatica');

  function join() {
    if (ch || !logged()) return;
    status = 'conectando';
    ch = sb.channel('plataforma-online', { config: { presence: { key: auth.user.id } } });
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState(), eu = auth.user.id;
      peers = Object.values(st).map((metas) => metas[metas.length - 1]).filter((p) => p && p.id && p.id !== eu)
        .sort((a, b) => (a.desde || 0) - (b.desde || 0));
      paint();
    });
    ch.subscribe((s) => {
      if (s === 'SUBSCRIBED') { status = 'on'; desde = Date.now(); const m = me(); avNow = m.av; ch.track({ ...m, desde }).catch(() => {}); }
      else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') status = 'erro';
      paint();
    });
  }
  function leave() {
    if (!ch) return;
    const c = ch; ch = null; peers = []; status = 'off';
    c.untrack().catch(() => {}).finally(() => sb.removeChannel(c));
  }
  addEventListener('hashchange', () => { if (naPlataforma()) join(); else leave(); });
  // trocou de avatar na loja: os outros passam a ver o novo
  const onLoja = () => window.HC_loja?.onChange(() => { const m = ch && status === 'on' && me(); if (m && m.av !== avNow) { avNow = m.av; ch.track({ ...m, desde }).catch(() => {}); } });
  if (window.HC_loja) onLoja(); else addEventListener('load', onLoja, { once: true });
  addEventListener('pagehide', leave);

  function html() {
    const n = peers.length;
    if (status === 'erro') {
      return `<span class="on-head"><span class="on-ico" aria-hidden="true"><i></i></span><span class="on-live off">Offline</span></span>
        <span class="pf-q-txt"><small>Online agora</small><strong>Sem conexão</strong><em>Tentando de novo em instantes</em></span>`;
    }
    if (!n) {
      const eu = logged() ? me() : null;
      return `<span class="on-head"><span class="on-solo" aria-hidden="true"><i></i><i></i>${ava(eu)}</span><span class="on-live">Ao vivo</span></span>
        <span class="pf-q-txt"><small>Online agora</small><strong>Só você por aqui</strong><em>Quando um colega entrar, ele aparece aqui</em></span>`;
    }
    const fotos = peers.slice(0, maxFotos()), resto = n - fotos.length;
    const nomes = peers.map((p) => first(p.nome));
    const sub = n === 1 ? `${esc(nomes[0])} está estudando com você`
      : n === 2 ? `${esc(nomes[0])} e ${esc(nomes[1])} estão com você`
      : `${esc(nomes[0])}, ${esc(nomes[1])} e mais ${n - 2}`;
    return `<span class="on-head"><span class="on-stack" title="${esc(nomes.join(', '))}">${fotos.map((p, i) => `<span class="on-p" style="--i:${i}" data-id="${esc(p.id)}">${ava(p)}</span>`).join('')}${resto > 0 ? `<span class="on-more">+${resto}</span>` : ''}</span><span class="on-live">Ao vivo</span></span>
      <span class="pf-q-txt"><small>Online agora</small><strong>${n + 1} pessoas na plataforma</strong><em>${sub}</em></span>`;
  }
  /* versão compacta, para a barra de baixo das lições (ao lado do Modo leve e do teclado virtual) */
  function miniHTML() {
    const n = peers.length;
    if (status === 'erro') return `<span class="on-mdot off" aria-hidden="true"></span><span class="on-mtxt">Offline</span>`;
    if (!n) return `<span class="on-solo sm" aria-hidden="true"><i></i><i></i>${ava(logged() ? me() : null)}</span><span class="on-mtxt">Só você <small>online</small></span>`;
    const fotos = peers.slice(0, 3);
    return `<span class="on-stack sm">${fotos.map((p, i) => `<span class="on-p" style="--i:${i}" data-id="${esc(p.id)}">${ava(p)}</span>`).join('')}</span><span class="on-mtxt"><b>${n + 1}</b> online</span>`;
  }
  const seen = new Set(); // a foto só faz a animação de entrada na primeira vez
  const watchers = new Set(); // quem quer os dados crus (ex.: o quadro "online agora" da tela inicial, curso/menu.js)
  function paint() {
    const data = { peers: peers.slice(), me: logged() ? me() : null, status };
    watchers.forEach((fn) => { try { fn(data); } catch {} });
    for (const b of [...boxes]) {
      if (!b.isConnected) { boxes.delete(b); continue; }
      b.innerHTML = b._mini ? miniHTML() : html();
      b.classList.toggle('solo', !peers.length);
      const nomes = peers.map((p) => first(p.nome)).join(', ');
      b.setAttribute('aria-label', peers.length ? `Online agora: você e mais ${peers.length}` : 'Online agora: só você');
      if (b._mini) b.title = peers.length ? `Online agora: você, ${nomes}` : 'Só você está na plataforma agora';
      b.querySelectorAll('.on-p').forEach((el) => { if (!seen.has(el.dataset.id)) { seen.add(el.dataset.id); el.classList.add('new'); } });
    }
  }

  window.HC_online = {
    mount(box, o = {}) { box._mini = !!o.mini; boxes.add(box); if (naPlataforma()) join(); paint(); },
    /* recebe { peers (sem você), me, status } agora e a cada mudança; devolve a função que para de ouvir */
    watch(fn) { watchers.add(fn); if (naPlataforma()) join(); paint(); return () => watchers.delete(fn); },
    avatar: ava,
  };
})();
