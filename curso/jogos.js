/* =========================================================
   PLATAFORMA DE INFORMÁTICA — Jogos para celular
   Seção "Jogos para celular" na tela do curso, logo abaixo dos Minijogos.
   São jogos maiores, com tela de carregamento, menu, mapa de fases e
   fases internas. Abrem em #informatica/jogo-<código> (celular e computador).
   Cada jogo fica em curso/jogos/ e o progresso de cada um fica na conta do aluno
   (tabela informatica_progresso, linha "jogo-<código>": { f: { "1": pontos, ... } })
   e neste aparelho.
   ========================================================= */
(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* os jogos: para criar outro, acrescente aqui (e os arquivos dele em curso/jogos/) */
  const JOGOS = [
    {
      cod: 'JC-01', nome: 'Overclock Match', c: '190, 24, 93', fases: 30,
      txt: 'Combine peças de informática, crie especiais e vença as fases da placa-mãe ao servidor.',
      arquivos: ['curso/loja-itens.js', 'curso/jogos/combo.css', 'curso/jogos/combo-motor.js', 'curso/jogos/combo-fases.js', 'curso/jogos/combo-pixi.js', 'curso/jogos/combo-os.js', 'curso/jogos/combo.js'],
      abrir: (view) => window.HC_combo.open(view),
    },
  ];
  const jogo = (cod) => JOGOS.find((j) => j.cod === cod);

  /* ---------- progresso de um jogo: melhor pontuação de cada fase ---------- */
  const uid = () => (typeof auth !== 'undefined' && auth?.user?.id) || 'anon';
  const lsKey = (cod) => `hc:info:${uid()}:jogo-${cod}`;
  const cache = {};
  const local = (cod) => { try { return JSON.parse(localStorage.getItem(lsKey(cod)) || '{}') || {}; } catch { return {}; } };
  /* junta o progresso (a pontuação de cada fase pode passar de 13.000) */
  const junta = (a = {}, b = {}) => { const f = { ...(a.f || {}) }; for (const [k, v] of Object.entries(b.f || {})) if (/^\d+$/.test(k)) f[k] = Math.max(f[k] || 0, Math.min(999999, +v || 0)); return { f }; };
  const online = () => uid() !== 'anon' && typeof sb !== 'undefined' && sb;
  async function carregar(cod) {
    let p = junta({}, local(cod));
    if (online()) {
      try {
        const res = await Promise.race([
          sb.from('informatica_progresso').select('dados').eq('user_id', auth.user.id).eq('licao', `jogo-${cod}`).maybeSingle(),
          new Promise((ok) => setTimeout(() => ok({ data: null }), 2500)),
        ]);
        p = junta(p, res?.data?.dados || {});
        try { localStorage.setItem(lsKey(cod), JSON.stringify(p)); } catch {}
      } catch {}
    }
    cache[cod] = p;
    return p;
  }
  const progresso = (cod) => cache[cod] || junta({}, local(cod));
  /* guarda a pontuação da fase (só se for maior). Devolve true se a fase foi vencida agora pela primeira vez */
  function salvar(cod, fase, pts) {
    const p = progresso(cod), antes = p.f[fase] || 0;
    if (pts <= antes) return false;
    const novo = junta(p, { f: { [fase]: pts } });
    cache[cod] = novo;
    try { localStorage.setItem(lsKey(cod), JSON.stringify(novo)); } catch {}
    if (online()) sb.from('informatica_progresso').upsert({ user_id: auth.user.id, licao: `jogo-${cod}`, dados: { ...novo, savedAt: Date.now() }, updated_at: new Date().toISOString() })
      .then(({ error }) => { if (error) console.info('Jogo salvo só neste aparelho:', error.message); });
    return !antes;
  }
  const STAR_AT = [2000, 4000, 6000, 8000, 10000];
  const estrelas = (pts) => STAR_AT.filter((t) => pts >= t).length;
  const resumo = (cod) => {
    const j = jogo(cod), f = progresso(cod).f;
    const feitas = Object.keys(f).filter((k) => f[k] > 0).length;
    const stars = Object.values(f).reduce((s, v) => s + estrelas(v), 0);
    return { feitas, stars, prox: Math.min(j.fases, feitas + 1), total: j.fases };
  };

  /* ---------- seção na tela do curso ---------- */
  const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>';
  const STAR = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>';
  const PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>';
  function cardHTML(j, i) {
    const r = resumo(j.cod), zerou = r.feitas >= r.total;
    const art = window.HC_acervo?.prev?.(j.cod) || '';
    return `
      <article class="pf-lesson pf-modcard pf-ccard pf-mjcard pf-jccard" style="--i:${i};--tint:${j.c}" data-jc="${j.cod}" tabindex="0" role="button" aria-label="${esc(j.nome)}: jogar">
        <div class="pf-lesson-img pf-mj-img pf-jc-img"><span class="av-tile-art">${art}</span></div>
        <div class="pf-lesson-app">
          <div class="pf-lesson-text">
            <span class="pf-lesson-tag">${PHONE}Jogo para celular · ${r.total} fases</span>
            <h3>${esc(j.nome)}</h3>
            <p>${esc(j.txt)}</p>
            <div class="pf-jc-prog"><b><i style="width:${(r.feitas / r.total) * 100}%"></i></b><span>${r.feitas}/${r.total}</span><em>${STAR}${r.stars}</em></div>
          </div>
          <div class="pf-lesson-bar">
            <span class="pf-lesson-av pf-mj-num">${zerou ? '★' : String(r.prox).padStart(2, '0')}</span>
            <span class="pf-lesson-who"><strong>${zerou ? 'Todas as fases vencidas' : r.feitas ? `Fase ${r.prox}` : 'Comece pela fase 1'}</strong><small>${r.feitas} de ${r.total} fases concluídas</small></span>
            <span class="pf-lesson-go">${PLAY}Jogar</span>
          </div>
        </div>
      </article>`;
  }
  const sectionHTML = () => `
      <div class="pf-mods-head">
        <h2 class="pf-st-title">Jogos para celular <span>Jogos com fases para jogar onde estiver; cada fase vencida rende moedas</span></h2>
      </div>
      <div class="pf-mod-row pf-cont-row pf-mj-row pf-jc-row" id="pf-jc-row">${JOGOS.map(cardHTML).join('')}</div>`;

  async function section(box, onRow) {
    if (!box) return;
    box.innerHTML = sectionHTML();
    await Promise.all(JOGOS.map((j) => carregar(j.cod)));
    if (!box.isConnected) return;
    box.innerHTML = sectionHTML();
    // abrir: a mesma abertura das lições (faixas brancas, logo da Plataforma de Informática e a barrinha
    // "Carregando o jogo"); enquanto ela roda, os arquivos do jogo já vão sendo baixados
    const abre = (c) => {
      const j = jogo(c.dataset.jc), go = () => { location.hash = `#informatica/jogo-${j.cod}`; };
      if (!window.HC_intro || matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
      window.HC_intro.play(0, { titulo: j.nome }, { cls: 'pfi-game', label: 'Carregando o jogo', min: 4300, loadMs: 2300,
        chip: { num: j.cod.replace('JC-', ''), titulo: j.nome, small: `Jogo para celular · ${resumo(j.cod).feitas ? `Fase ${resumo(j.cod).prox} de ${j.fases}` : 'Começando agora'}` } });
      setTimeout(go, window.HC_intro.PEAK);
    };
    box.querySelectorAll('[data-jc]').forEach((c) => {
      c.addEventListener('click', () => abre(c));
      c.addEventListener('keydown', (e) => { if (e.target !== c) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abre(c); } });
    });
    onRow?.(box.querySelector('#pf-jc-row'));
  }

  /* abre o jogo (a plataforma já baixou os arquivos dele) */
  async function open(view, cod, load) {
    const j = jogo(cod);
    if (!j) { location.hash = '#informatica/cursos'; return; }
    view.innerHTML = '<div class="wrap"><p class="me-loading">Abrindo o jogo…</p></div>';
    try { const prog = carregar(cod); for (const f of j.arquivos) await load(f); await prog; } // em ordem: motor e fases antes da tela
    catch { view.innerHTML = '<div class="wrap"><p class="me-loading">Não foi possível abrir o jogo. Verifique a internet e tente de novo.</p></div>'; return; }
    if (!view.isConnected) { window.HC_intro?.end(); return; }
    j.abrir(view);
    window.HC_intro?.end(); // a abertura sai varrendo e revela o jogo
  }

  /* ---------- Hall da Fama: bytes (armazenamento) e fase infinita sorteada ----------
     Tudo fica no Supabase (script 42, tabela jogo_hall); quem grava são as funções de lá, que conferem
     a fase sorteada e o máximo por fase. Aqui fica só uma cópia do último estado, para o mapa abrir
     na hora (a cópia nunca dá bytes: ela é trocada pela resposta do servidor). ok = o script 42 existe. */
  const hallKey = (cod) => `hc:hall:${uid()}:${cod}`;
  const HALL_VAZIO = { ok: false, bytes: 0, fase: null, ultimas: [], visto: false, partidas: 0, posicao: null };
  const hallLocal = (cod) => { try { return { ...HALL_VAZIO, ...(JSON.parse(localStorage.getItem(hallKey(cod)) || '{}') || {}) }; } catch { return { ...HALL_VAZIO }; } };
  const hallGuarda = (cod, mud) => { const h = { ...hallLocal(cod), ...mud }; try { localStorage.setItem(hallKey(cod), JSON.stringify(h)); } catch {} return h; };
  const semScript = (e) => /PGRST202|42883|Could not find the function|does not exist/i.test(`${e?.code || ''} ${e?.message || ''}`);
  const rpc = (nome, args, ms = 7000) => Promise.race([sb.rpc(nome, args), new Promise((ok) => setTimeout(() => ok({ data: null, error: { message: 'tempo' } }), ms))]);
  const hall = {
    local: hallLocal,
    async estado(cod) {
      if (!online()) return hallLocal(cod);
      const { data, error } = await rpc('hall_estado', { cod });
      if (error) return semScript(error) ? hallGuarda(cod, { ok: false }) : hallLocal(cod);
      const r = (Array.isArray(data) ? data[0] : data) || {};
      return hallGuarda(cod, { ok: true, bytes: +r.bytes || 0, fase: r.fase || null, ultimas: r.ultimas || [], visto: !!r.visto, partidas: +r.partidas || 0, posicao: r.posicao || null });
    },
    /* fase infinita: a que já está sorteada (sair e voltar não troca) ou uma nova */
    async sortear(cod, total) {
      if (!online()) throw new Error('Entre na sua conta para jogar no Hall da Fama.');
      const { data, error } = await rpc('hall_sortear', { cod, total });
      if (error) { const h = hallLocal(cod); if (h.fase && error.message === 'tempo') return h.fase; throw new Error(error.message === 'tempo' ? 'Sem conexão. Tente de novo.' : error.message); }
      hallGuarda(cod, { fase: +data });
      return +data;
    },
    /* resultado: o servidor confere e soma os bytes (5 estrelas ou mais); tenta de novo se a internet falhar */
    async resultado(cod, fase, estrelas, nivel) {
      for (let k = 0; k < 3; k++) {
        const { data, error } = await rpc('hall_resultado', { cod, fase, estrelas, nivel });
        if (!error) {
          const r = (Array.isArray(data) ? data[0] : data) || {}, ganho = +r.ganho || 0;
          const h = hallLocal(cod);
          hallGuarda(cod, ganho ? { bytes: +r.bytes || 0, fase: null, ultimas: [fase, ...h.ultimas].slice(0, 3), partidas: h.partidas + 1, posicao: r.posicao || null } : { bytes: +r.bytes || h.bytes, posicao: r.posicao || h.posicao });
          return { bytes: +r.bytes || 0, ganho, posicao: r.posicao || null };
        }
        if (error.message !== 'tempo') throw new Error(error.message);
        await new Promise((ok) => setTimeout(ok, 1500));
      }
      throw new Error('Sem conexão: não deu para guardar os bytes.');
    },
    /* Missão do Hall (script 43): n, fases feitas, pedidas e prêmio em bytes. null = sem script/sem conexão */
    async missao(cod) {
      if (!online()) return null;
      const { data, error } = await rpc('hall_missao', { cod });
      if (error) return semScript(error) ? { semScript: true } : null;
      const r = (Array.isArray(data) ? data[0] : data) || {};
      return { n: +r.n || 1, feitas: +r.feitas || 0, pede: +r.pede || 3, paga: +r.paga || 0 };
    },
    async missaoReceber(cod) {
      const { data, error } = await rpc('hall_missao_receber', { cod });
      if (error) throw new Error(error.message === 'tempo' ? 'Sem conexão. Tente de novo.' : error.message);
      const r = (Array.isArray(data) ? data[0] : data) || {};
      hallGuarda(cod, { bytes: +r.bytes || 0, posicao: r.posicao || null });
      return { bytes: +r.bytes || 0, ganho: +r.ganho || 0, posicao: r.posicao || null, n: +r.n || 1 };
    },
    visto(cod) { hallGuarda(cod, { visto: true }); if (online()) rpc('hall_visto', { cod }).then(() => {}, () => {}); },
    async ranking(cod) {
      if (!online()) return [];
      const { data, error } = await rpc('hall_ranking', { cod });
      return error || !Array.isArray(data) ? [] : data.map((r) => ({ ...r, bytes: +r.bytes || 0, name: (r.name || '').trim() || 'Aluno' }));
    },
  };

  window.HC_jogos = { JOGOS, section, open, carregar, progresso, salvar, resumo, hall };
})();
