/* =========================================================
   PLATAFORMA DE INFORMÁTICA — Atividades práticas
   Seção "Atividades práticas" na tela do curso, logo abaixo das Disciplinas.
   Cada atividade guia o aluno por partes, em telas animadas:
     1) Explicação  2) Passo a passo (com checklist de cada passo)  3) Conclusão
   Enquanto ele avança, o painel "Meu documento" vai se montando com as respostas
   e os passos feitos. Ao concluir, aparece o aviso de redirecionamento e a tela do
   Banco HC abre: o professor confere o trabalho e transfere as moedas por lá
   (a atividade não credita moedas sozinha).
   Abre em #informatica/pratica-<código> (computador e celular).
   Progresso na conta do aluno (tabela informatica_progresso, linha "pratica-<código>")
   e neste aparelho.
   ========================================================= */
(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nome = () => String((typeof meName === 'function' && meName()) || '').trim();
  const primeiro = () => nome().split(/\s+/)[0] || 'aluno';
  const fmt = (v) => Number(v).toLocaleString('pt-BR');
  const SVG = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    check: SVG('<path d="M20 6 9 17l-5-5"/>', 2.6),
    x: SVG('<path d="M18 6 6 18M6 6l12 12"/>', 2.6),
    next: SVG('<path d="m9 18 6-6-6-6"/>', 2.4),
    prev: SVG('<path d="m15 18-6-6 6-6"/>', 2.4),
    back: SVG('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    search: SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 2.2),
    ext: SVG('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    doc: SVG('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
    bulb: SVG('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"/>'),
    flask: SVG('<path d="M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7.5 15h9"/>'),
    redo: SVG('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
    copy: SVG('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'),
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>',
    bold: '<b style="font:800 17px/1 Georgia,serif">B</b>',
    ital: '<i style="font:italic 500 18px/1 Georgia,serif">I</i>',
    color: '<span class="pa-tb-a">A<i></i></span>',
    mark: SVG('<path d="m9 11 6-6 4 4-6 6zM9 11l-4 4v2h4l2-2M4 21h16"/>'),
    center: SVG('<path d="M5 6h14M8 10h8M5 14h14M8 18h8"/>', 2.2),
    image: SVG('<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'),
    list: SVG('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>'),
    table: SVG('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M12 4v16"/>'),
    font: SVG('<path d="M4 20 10 4h1l6 16M6.5 14h8"/><path d="M17 20h4"/>'),
  };
  const MOEDA = 'assets/moeda/moeda.webp';

  /* ---------- ilustrações (desenhadas, leves) ---------- */
  const ART = {
    capa: `<svg class="pa-art" viewBox="0 0 240 170" aria-hidden="true">
      <circle cx="40" cy="30" r="3" fill="#fde68a"/><circle cx="210" cy="140" r="4" fill="#fde68a" opacity=".7"/>
      <path d="M196 26l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fcd34d"/>
      <g class="pa-float"><rect class="pa-w" x="34" y="34" width="150" height="104" rx="14" fill="#fff"/>
      <rect class="pa-wbar" x="34" y="34" width="150" height="22" rx="14" fill="#e8ecfb"/><rect class="pa-wbar" x="34" y="46" width="150" height="10" fill="#e8ecfb"/>
      <circle cx="48" cy="45" r="3.4" fill="#f87171"/><circle cx="59" cy="45" r="3.4" fill="#fbbf24"/><circle cx="70" cy="45" r="3.4" fill="#34d399"/>
      <rect class="pa-wsearch" x="48" y="66" width="104" height="13" rx="6.5" fill="#eef2ff" stroke="#c7d2fe"/><circle class="pa-wlupa" cx="57" cy="72.5" r="3" fill="none" stroke="#6366f1" stroke-width="1.6"/>
      <rect class="pa-wimg" x="48" y="90" width="38" height="30" rx="5" fill="#bfdbfe"/><path class="pa-wmnt" d="M48 120l13-14 9 9 6-5 10 10z" fill="#3b82f6"/>
      <rect class="pa-wln" x="94" y="92" width="62" height="5" rx="2.5" fill="#cbd5e1"/><rect class="pa-wln" x="94" y="102" width="50" height="5" rx="2.5" fill="#e2e8f0"/><rect class="pa-wln" x="94" y="112" width="56" height="5" rx="2.5" fill="#e2e8f0"/></g>
      <g class="pa-float pa-float-2"><circle cx="168" cy="98" r="22" fill="rgba(255,255,255,.35)" stroke="#fbbf24" stroke-width="7"/><path d="M184 114l18 18" stroke="#f59e0b" stroke-width="9" stroke-linecap="round"/></g>
      <path class="pa-cursor" d="M128 128l4 26 6-9 10 1z" fill="#fff" stroke="#1e1b4b" stroke-width="2.4" stroke-linejoin="round"/>
    </svg>`,
    /* AP-02: folha com título colorido, lista, tabela e o cursor */
    textos: `<svg class="pa-art" viewBox="0 0 240 170" aria-hidden="true">
      <circle cx="36" cy="34" r="3" fill="#fde68a"/><circle cx="214" cy="146" r="4" fill="#fde68a" opacity=".7"/>
      <path d="M200 22l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fcd34d"/>
      <g class="pa-float"><rect x="58" y="18" width="112" height="140" rx="10" fill="#fff"/>
      <rect x="82" y="30" width="64" height="9" rx="4.5" fill="#7c3aed"/>
      ${[50, 60, 70].map((y, i) => `<circle cx="74" cy="${y + 2.5}" r="2.6" fill="#db2777"/><rect x="81" y="${y}" width="${[52, 44, 58][i]}" height="5" rx="2.5" fill="#cbd5e1"/>`).join('')}
      <rect x="70" y="84" width="88" height="40" rx="3" fill="none" stroke="#94a3b8" stroke-width="1.6"/>
      <rect x="70" y="84" width="88" height="11" rx="3" fill="#ede9fe"/><path d="M114 84v40M70 95h88M70 109.5h88" stroke="#94a3b8" stroke-width="1.6"/>
      ${[132, 141, 150].map((y, i) => `<rect x="70" y="${y}" width="${[88, 80, 60][i]}" height="4.5" rx="2.2" fill="#e2e8f0"/>`).join('')}</g>
      <g class="pa-float pa-float-2"><rect x="150" y="44" width="58" height="34" rx="9" fill="#fef08a"/><text x="179" y="66" text-anchor="middle" font-family="Inter,sans-serif" font-size="15" font-weight="900" fill="#1e1b4b">Aa</text></g>
      <g class="pa-float"><rect x="24" y="96" width="44" height="30" rx="8" fill="#22c55e"/><text x="46" y="116" text-anchor="middle" font-family="Inter,sans-serif" font-size="13" font-weight="900" fill="#fff">1 2 3</text></g>
      <path class="pa-cursor" d="M150 118l4 26 6-9 10 1z" fill="#fff" stroke="#1e1b4b" stroke-width="2.4" stroke-linejoin="round"/>
    </svg>`,
    globo: `<svg class="pa-art" viewBox="0 0 200 170" aria-hidden="true">
      <circle cx="90" cy="80" r="62" fill="rgba(147,197,253,.22)"/>
      <g class="pa-spin-slow"><circle cx="90" cy="80" r="46" fill="#3b82f6"/>
      <path d="M62 52c10 4 14 14 26 12s8 14 20 16-2 22-14 26M108 40c-4 8 4 12 12 14M58 92c8 2 10 14 20 18" fill="none" stroke="#4ade80" stroke-width="9" stroke-linecap="round"/></g>
      <g class="pa-float"><circle cx="128" cy="112" r="24" fill="rgba(255,255,255,.3)" stroke="#f97316" stroke-width="8"/><path d="M145 130l22 22" stroke="#ea580c" stroke-width="11" stroke-linecap="round"/></g>
    </svg>`,
    escudo: `<svg class="pa-art" viewBox="0 0 200 170" aria-hidden="true">
      <circle cx="100" cy="85" r="64" fill="rgba(52,211,153,.18)"/>
      <path class="pa-pop" d="M100 26l46 17v34c0 30-20 52-46 64-26-12-46-34-46-64V43z" fill="#10b981"/>
      <path d="M100 26v115c-26-12-46-34-46-64V43z" fill="#34d399" opacity=".5"/>
      <path class="pa-draw" d="M76 84l17 17 33-35" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
    resumo: `<svg class="pa-art" viewBox="0 0 220 160" aria-hidden="true">
      <g class="pa-float"><rect x="22" y="22" width="92" height="118" rx="10" fill="#fff"/>
      ${[38, 48, 58, 68, 78, 88, 98, 108, 118].map((y, i) => `<rect x="34" y="${y}" width="${[66, 60, 68, 56, 64, 62, 58, 66, 44][i]}" height="5" rx="2.5" fill="#cbd5e1"/>`).join('')}</g>
      <path class="pa-arrow" d="M122 80h26m-8-8 8 8-8 8" fill="none" stroke="#fde68a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="pa-float pa-float-2"><rect x="156" y="40" width="50" height="78" rx="8" fill="#fff"/>
      <rect x="164" y="50" width="34" height="7" rx="3.5" fill="#e11d48"/><rect x="164" y="64" width="30" height="4" rx="2" fill="#94a3b8"/><rect x="164" y="72" width="26" height="4" rx="2" fill="#94a3b8"/>
      <rect x="164" y="84" width="28" height="6" rx="3" fill="#2563eb"/><rect x="164" y="96" width="32" height="4" rx="2" fill="#94a3b8"/><rect x="164" y="104" width="22" height="4" rx="2" fill="#94a3b8"/></g>
    </svg>`,
  };

  /* ---------- as atividades ---------- */
  const TEMAS = ['Lençóis Maranhenses', 'Bumba Meu Boi', 'Sistema Solar', 'Animais da Amazônia', 'Segurança na internet', 'Inteligência Artificial', 'História dos videogames'];
  const ATIVIDADES = [
    {
      cod: 'AP-01', titulo: 'Pesquisa e Resumo', curto: 'Pesquisa e Resumo', sub: 'Pesquisar, resumir e organizar textos',
      txt: 'Pesquise um tema, escreva um resumo com as suas palavras e monte um documento caprichado aqui mesmo, com um instrutor mostrando cada passo.',
      moedas: 1000, c: '37, 99, 235', professor: 'José Mateus de Sousa', guiado: true,
    },
    {
      cod: 'AP-02', titulo: 'Organizando Textos', curto: 'Organizando Textos', sub: '15 tipos de texto organizados no editor',
      txt: 'Organize 15 textos diferentes no editor: lista, carta, convite, tabela, receita, poema, currículo e mais, com um instrutor mostrando cada passo.',
      moedas: 1500, c: '124, 58, 237', professor: 'José Mateus de Sousa', guiado: true, itens: 15, etapas: 5, capa: 'textos',
    },
  ];
  const ativ = (cod) => ATIVIDADES.find((a) => a.cod === cod);

  /* checklist final (o mesmo da folha impressa) */
  const FINAL = [
    ['tema', 'Tema escolhido'], ['sites', '3 sites anotados'], ['titulo', 'Título colorido e centralizado'],
    ['subs', '3 subtítulos coloridos'], ['palavras', 'Texto com as minhas palavras'], ['imgs', '3 imagens com legenda'],
    ['realce', 'Frase com realce'], ['lista', 'Lista e tabela'], ['fontes', 'Fontes no final'],
  ];

  /* ---------- telas da AP-01 ----------
     fase: 'e' explicação · 'p' passo a passo · 'c' conclusão
     itens: checklist do passo (todos marcados para continuar)
     ok(st): o que mais precisa estar feito para continuar (respostas, quiz) */
  const TELAS = [
    { fase: 'e', id: 'capa' },
    { fase: 'e', id: 'importancia' },
    { fase: 'e', id: 'confiavel' },
    { fase: 'e', id: 'google', ok: (st) => !!st.quiz.google, falta: 'Responda qual pesquisa é a melhor.' },
    { fase: 'e', id: 'resumir', ok: (st) => !!st.quiz.resumo, falta: 'Escolha qual é o jeito certo de resumir.' },
    { fase: 'e', id: 'ferramentas' },
    { fase: 'e', id: 'partes' },
    { fase: 'p', id: 'p1', n: 1, ok: (st) => !!st.r.tema.trim(), falta: 'Escolha um tema para continuar.' },
    { fase: 'p', id: 'p2', n: 2, ok: (st) => [1, 2, 3].every((k) => st.r['s' + k].trim().length >= 3), falta: 'Anote o nome dos 3 sites.' },
    { fase: 'p', id: 'p3', n: 3, itens: [['abriu', 'Abri o Google Docs (docs.new)'], ['nomeou', 'Dei o nome ao arquivo']] },
    { fase: 'p', id: 'p4', n: 4, itens: [['t26', 'Tema em tamanho 26 ou mais'], ['tneg', 'Negrito'], ['tcor', 'Colorido'], ['tcen', 'Centralizado'], ['tnome', 'Meu nome embaixo, em tamanho menor']] },
    { fase: 'p', id: 'p5', n: 5, itens: [['s1', 'Subtítulo “O que é?” + parágrafo'], ['s2', 'Subtítulo “Curiosidades” + parágrafo'], ['s3', 'Subtítulo “Por que é importante?” + parágrafo'], ['sjus', 'Texto justificado'], ['spal', 'Escrevi com as minhas palavras']] },
    { fase: 'p', id: 'p6', n: 6, itens: [['i1', 'Imagem 1 com legenda'], ['i2', 'Imagem 2 com legenda'], ['i3', 'Imagem 3 com legenda'], ['iita', 'Legendas em itálico']] },
    { fase: 'p', id: 'p7', n: 7, itens: [['realce', 'Realce amarelo na frase mais importante'], ['lista', 'Lista com marcadores (3 curiosidades)'], ['tabela', 'Tabela de 2 colunas: Palavra e Significado']] },
    { fase: 'p', id: 'p8', n: 8, itens: [['fontes', 'Escrevi “Fontes:” no final'], ['f3', 'Coloquei os 3 sites'], ['releu', 'Reli tudo']] },
    { fase: 'c', id: 'revisao', ok: (st) => FINAL.every(([k]) => st.fim[k]), falta: 'Marque todos os itens do checklist.' },
    { fase: 'c', id: 'fim' },
  ];
  const FASES = [['e', 'Explicação'], ['p', 'Passo a passo'], ['c', 'Conclusão']];
  const passoFeito = (st, t) => (t.itens ? t.itens.every(([k]) => st.ck[k]) : !t.ok || t.ok(st));
  const podeSeguir = (st, t) => passoFeito(st, t);

  /* ---------- progresso ---------- */
  const uid = () => (typeof auth !== 'undefined' && auth?.user?.id) || 'anon';
  const lsKey = (cod) => `hc:info:${uid()}:pratica-${cod}`;
  const online = () => uid() !== 'anon' && typeof sb !== 'undefined' && sb;
  const novo = () => ({ tela: 0, max: 0, r: { tema: '', s1: '', s2: '', s3: '', pc: '' }, ck: {}, fim: {}, quiz: {}, concluida: 0 });
  const junta = (a, b) => {
    const o = { ...novo(), ...(a || {}) };
    if (!b) return o;
    const bt = +b.savedAt || 0, at = +o.savedAt || 0;
    if (bt > at) Object.assign(o, b); // o mais recente vale (respostas e telas)
    o.r = { ...novo().r, ...(o.r || {}) }; o.ck = o.ck || {}; o.fim = o.fim || {}; o.quiz = o.quiz || {};
    o.concluida = Math.max(+a?.concluida || 0, +b?.concluida || 0);
    o.max = Math.max(+a?.max || 0, +b?.max || 0);
    return o;
  };
  const local = (cod) => { try { return JSON.parse(localStorage.getItem(lsKey(cod)) || 'null'); } catch { return null; } };
  const cache = {};
  async function carregar(cod) {
    let p = junta(novo(), local(cod));
    if (online()) {
      try {
        const res = await Promise.race([
          sb.from('informatica_progresso').select('dados').eq('user_id', auth.user.id).eq('licao', `pratica-${cod}`).maybeSingle(),
          new Promise((ok) => setTimeout(() => ok({ data: null }), 2500)),
        ]);
        p = junta(p, res?.data?.dados || null);
      } catch {}
    }
    cache[cod] = p;
    return p;
  }
  const prog = (cod) => cache[cod] || junta(novo(), local(cod));
  const timers = {};
  function salvar(cod, st, agora) {
    st.savedAt = Date.now(); cache[cod] = st;
    try { localStorage.setItem(lsKey(cod), JSON.stringify(st)); } catch {}
    if (!online()) return;
    clearTimeout(timers[cod]);
    const go = () => sb.from('informatica_progresso').upsert({ user_id: auth.user.id, licao: `pratica-${cod}`, dados: st, updated_at: new Date().toISOString() })
      .then(({ error }) => { if (error) console.info('Atividade salva só neste aparelho:', error.message); });
    if (agora) go(); else timers[cod] = setTimeout(go, 1200);
  }
  /* progresso do Modo Guiado (curso/guiado.js grava em "pratica-<cód>-guiado"): é ele que o card mostra */
  const gKey = (cod) => `hc:info:${uid()}:pratica-${cod}-guiado`;
  const gCache = {};
  async function carregarGuiado(cod) {
    let a = null; try { a = JSON.parse(localStorage.getItem(gKey(cod)) || 'null'); } catch {}
    if (online()) {
      try {
        const res = await Promise.race([
          sb.from('informatica_progresso').select('dados').eq('user_id', auth.user.id).eq('licao', `pratica-${cod}-guiado`).maybeSingle(),
          new Promise((ok) => setTimeout(() => ok({ data: null }), 2500)),
        ]);
        const b = res?.data?.dados || null;
        if ((+b?.savedAt || 0) > (+a?.savedAt || 0)) a = b;
      } catch {}
    }
    return (gCache[cod] = a || {});
  }
  const resumoGuiado = (cod) => {
    const g = gCache[cod] || {}, CHECK_N = ativ(cod)?.itens || 9;
    const feitas = g.finalizada || g.liberado ? CHECK_N : Object.values(g.marcas || {}).filter(Boolean).length;
    return { fe: !!(g.finalizada || g.liberado), feitas, total: CHECK_N, comecou: !!g.passo, falta: !g.liberado && g.passo === 'concluir' };
  };
  const resumo = (cod) => {
    const st = prog(cod), total = TELAS.length;
    return { st, total, feitas: st.concluida ? total : Math.min(st.max, total - 1), comecou: st.max > 0 || st.tela > 0 };
  };

  /* ---------- seção na tela do curso ---------- */
  const ARROW = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  function cardHTML(a, i) {
    if (a.guiado) return cardGuiado(a, i);
    const r = resumo(a.cod), fe = r.st.concluida;
    const fase = FASES.find(([f]) => f === TELAS[Math.min(r.st.tela, TELAS.length - 1)].fase)[1];
    return `
      <article class="pf-lesson pf-modcard pf-ccard pf-mjcard pa-card${fe ? ' done' : ''}" style="--i:${i};--tint:${a.c}" data-pa="${a.cod}" tabindex="0" role="button" aria-label="${esc(a.titulo)}: ${fe ? 'concluída' : r.comecou ? 'continuar' : 'começar'}">
        <div class="pf-lesson-img pf-mj-img pa-card-img">${ART.capa}
          <span class="pa-card-coin"><img src="${MOEDA}" alt="" draggable="false"><b>${fmt(a.moedas)}</b><small>moedas HC</small></span></div>
        <div class="pf-lesson-app">
          <div class="pf-lesson-text">
            <span class="pf-lesson-tag">Atividade prática · ${a.cod.replace('AP-', 'Nº ')}</span>
            <h3>${esc(a.titulo)}</h3>
            <p>${esc(a.txt)}</p>
            <div class="pf-jc-prog pa-card-prog"><b><i style="width:${(r.feitas / r.total) * 100}%"></i></b><span>${fe ? 'Concluída' : r.comecou ? fase : 'Nova'}</span></div>
          </div>
          <div class="pf-lesson-bar">
            <span class="pf-lesson-av">${fe ? I.check : I.doc}</span>
            <span class="pf-lesson-who"><strong>${fe ? 'Concluída' : '8 passos'}</strong><small>${fe ? 'Moedas com o professor' : 'Guiados, por partes'}</small></span>
            <span class="pf-lesson-go">${fe ? 'Rever' : r.comecou ? 'Continuar' : `${I.play}Começar`}</span>
          </div>
        </div>
      </article>`;
  }
  /* card da atividade no Modo Guiado */
  function cardGuiado(a, i) {
    const r = resumoGuiado(a.cod), fe = r.fe;
    const soPC = !(window.HC_guiadoNoPC?.() ?? true); /* no celular ou tablet: só o aviso de que é feita no computador */
    const estado = fe ? 'Concluída' : r.falta ? 'Falta o professor' : r.comecou ? `${r.feitas} de ${r.total} itens` : 'Nova';
    return `
      <article class="pf-lesson pf-modcard pf-ccard pf-mjcard pa-card${fe ? ' done' : ''}" style="--i:${i};--tint:${a.c}" data-pa="${a.cod}" tabindex="0" role="button" aria-label="${esc(a.titulo)}: ${soPC ? 'feita no computador' : fe ? 'concluída' : r.comecou ? 'continuar' : 'começar'}">
        <div class="pf-lesson-img pf-mj-img pa-card-img">${ART[a.capa] || ART.capa}
          <span class="pa-card-coin"><img src="${MOEDA}" alt="" draggable="false"><b>${fmt(a.moedas)}</b><small>moedas HC</small></span>
          <span class="pa-card-guiado">${SVG('<path d="M4 4l7.07 17 2.51-7.39L21 11.07z"/>', 2.2)}Modo Guiado</span></div>
        <div class="pf-lesson-app">
          <div class="pf-lesson-text">
            <span class="pf-lesson-tag">Atividade prática · ${a.cod.replace('AP-', 'Nº ')}</span>
            <h3>${esc(a.titulo)}</h3>
            <p>${esc(a.txt)}</p>
            <div class="pf-jc-prog pa-card-prog"><b><i style="width:${(r.feitas / r.total) * 100}%"></i></b><span>${estado}</span></div>
          </div>
          <div class="pf-lesson-bar">
            <span class="pf-lesson-av">${fe ? I.check : SVG('<path d="M4 4l7.07 17 2.51-7.39L21 11.07z"/>', 2.2)}</span>
            <span class="pf-lesson-who"><strong>${fe ? 'Concluída' : `${a.etapas || 8} etapas`}</strong><small>${fe ? 'Moedas recebidas' : 'Com um instrutor guiando'}</small></span>
            <span class="pf-lesson-go">${soPC ? 'No computador' : fe ? 'Ver resultado' : r.comecou ? 'Continuar' : `${I.play}Começar`}</span>
          </div>
        </div>
      </article>`;
  }
  /* card "Em breve": canteiro de obras animado (guindaste trazendo um card novo, barras crescendo,
     setas de atualização girando) e o texto flutuando, avisando que chegam atividades novas */
  const soonHTML = () => `
      <aside class="pa-soon" aria-label="Em breve, mais atividades práticas">
        <span class="pa-soon-tape" aria-hidden="true"></span>
        <div class="pa-soon-scene" aria-hidden="true">
          <svg viewBox="0 0 280 220">
            <g class="pa-soon-sync"><circle cx="40" cy="42" r="22" fill="rgba(56,189,248,.16)"/><path d="M29 38a12 12 0 0 1 21-5l3 3M51 46a12 12 0 0 1-21 5l-3-3" fill="none" stroke="#7dd3fc" stroke-width="3.4" stroke-linecap="round"/><path d="M54 29v8h-8M26 55v-8h8" fill="none" stroke="#7dd3fc" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>
            <path class="pa-soon-tw" d="M98 24l2.5 6.5L107 33l-6.5 2.5L98 42l-2.5-6.5L89 33l6.5-2.5z" fill="#fde68a"/>
            <path class="pa-soon-tw t2" d="M250 112l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f0abfc"/>
            <!-- guindaste -->
            <g stroke="#facc15" stroke-width="3" fill="none" stroke-linejoin="round">
              <path d="M214 196V34M226 196V34M214 34h12"/>
              ${[50, 74, 98, 122, 146, 170].map((y) => `<path d="M214 ${y}l12 24M226 ${y}l-12 24" stroke-width="1.6"/>`).join('')}
              <path d="M220 34l-16-16M220 34h-110M220 34h36M110 34l14 -10h96" stroke-width="2.6"/>
            </g>
            <rect x="246" y="34" width="16" height="16" rx="2" fill="#a16207"/>
            <g class="pa-soon-hook">
              <path d="M140 34v44" stroke="#e2e8f0" stroke-width="1.6"/>
              <g class="pa-soon-load">
                <rect x="112" y="78" width="56" height="40" rx="7" fill="#fff"/>
                <rect x="112" y="78" width="56" height="11" rx="7" fill="#4285f4"/><rect x="112" y="84" width="56" height="5" fill="#4285f4"/>
                <rect x="119" y="95" width="24" height="4" rx="2" fill="#cbd5e1"/><rect x="119" y="103" width="36" height="4" rx="2" fill="#e2e8f0"/>
                <rect x="140" y="70" width="34" height="14" rx="7" fill="#22c55e"/><text x="157" y="80.5" text-anchor="middle" font-family="Inter,sans-serif" font-size="8.5" font-weight="800" fill="#fff">NOVO</text>
              </g>
            </g>
            <!-- barras crescendo -->
            ${[[24, 40, '#38bdf8'], [52, 62, '#818cf8'], [80, 86, '#c084fc'], [108, 112, '#f472b6']].map(([x, h, c], i) => `<rect class="pa-soon-bar" style="--i:${i}" x="${x}" y="${196 - h}" width="20" height="${h}" rx="5" fill="${c}"/>`).join('')}
            <path class="pa-soon-trend" d="M30 160l28-22 28-24 30-26" fill="none" stroke="#4ade80" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
            <path class="pa-soon-trend" d="M104 84l14 2-2 14" fill="none" stroke="#4ade80" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
            <!-- o cursor do Modo Guiado indo até o card novo e clicando -->
            <g class="pa-soon-cur"><g class="pa-soon-cur-in">
              <circle class="pa-soon-cur-onda" cx="2" cy="2" r="10" fill="none" stroke="#7dd3fc" stroke-width="2.4"/>
              <path d="M0 0l7.5 18 2.6-7.6 7.6-2.6z" fill="#fff" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
            </g></g>
            <!-- cone e chão -->
            <path d="M10 197h264" stroke="rgba(255,255,255,.2)" stroke-width="2" stroke-dasharray="6 6"/>
            <g class="pa-soon-cone"><path d="M172 196l12-38h6l12 38z" fill="#f97316"/><path d="M178 178h18l2 7h-22zM182 165h10l1.5 5h-13z" fill="#fff"/><rect x="166" y="194" width="42" height="5" rx="2" fill="#ea580c"/></g>
          </svg>
        </div>
        <div class="pa-soon-txt">
          <span class="pa-soon-tag">${SVG('<path d="M2 18h20M4 18a8 8 0 0 1 16 0M12 6v4M9 7.5 10 10M15 7.5 14 10"/>', 2.2)}Em obras · novidades chegando</span>
          <h3>Em breve, mais atividades práticas <em>todas com Modo Guiado</em></h3>
          <p>Um instrutor e um cursor mostram cada passo, com mini-aulas e ajuda na hora, e você faz tudo aqui na plataforma. E o acervo recebe conteúdos novos toda semana!</p>
          <div class="pa-soon-chips">
            <span class="guiado">${SVG('<path d="M4 4l7.07 17 2.51-7.39L21 11.07z"/>', 2.2)}Modo Guiado</span>
            <span>${SVG('<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/>', 2.2)}Toda semana</span>
            <span>${SVG('<path d="M12 5v14M5 12h14"/>', 2.4)}Conteúdos novos</span>

          </div>
        </div>
      </aside>`;
  const sectionHTML = () => `
      <div class="pf-mods-head">
        <h2 class="pf-st-title">Atividades práticas <span>Agora com Modo Guiado: um instrutor mostra cada passo e você faz tudo aqui na plataforma, ganhando moedas HC</span></h2>
        ${ATIVIDADES.length > 3 ? `<div class="ap-paddles pf-mod-paddles">
          <button class="ap-paddle" data-padir="-1" aria-label="Atividades anteriores">${ARROW('m15 18-6-6 6-6')}</button>
          <button class="ap-paddle" data-padir="1" aria-label="Próximas atividades">${ARROW('m9 18 6-6-6-6')}</button>
        </div>` : ''}
      </div>
      <div class="pf-mod-row pf-cont-row pf-mj-row pa-row" id="pf-pa-row">${ATIVIDADES.map(cardHTML).join('')}${soonHTML()}</div>`;

  async function section(box, onRow) {
    if (!box) return;
    box.innerHTML = sectionHTML();
    await Promise.all(ATIVIDADES.map((a) => (a.guiado ? carregarGuiado(a.cod) : carregar(a.cod))));
    if (!box.isConnected) return;
    box.innerHTML = sectionHTML();
    const row = box.querySelector('#pf-pa-row');
    const abre = async (c) => {
      const a = ativ(c.dataset.pa);
      if (!a) return;
      const modo = a.guiado ? 'guiado' : 'docs'; /* as atividades com roteiro guiado abrem direto no Modo Guiado */
      const go = () => { location.hash = `#informatica/pratica-${a.cod}${modo === 'guiado' ? '-guiado' : ''}`; };
      /* no celular ou tablet o Modo Guiado só mostra o aviso de que é feito no computador: sem a abertura */
      if (modo !== 'guiado' || !window.HC_intro || !(window.HC_guiadoNoPC?.() ?? true) || matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
      /* a mesma abertura das lições (faixas brancas e o logo da Plataforma de Informática); com a tela branca,
         a atividade monta por trás e a abertura sai quando ela fica pronta (curso/guiado.js chama HC_intro.end) */
      window.HC_intro.play(0, { titulo: a.curto || a.titulo }, { label: 'Carregando a atividade', min: 4300, loadMs: 2300, cheia: true, cls: 'pfi-cheia',
        chip: { num: a.cod.replace('AP-', ''), titulo: a.curto || a.titulo, small: 'Atividade prática · Modo Guiado' } });
      setTimeout(go, window.HC_intro.PEAK);
    };
    box.querySelectorAll('[data-pa]').forEach((c) => {
      c.addEventListener('click', () => abre(c));
      c.addEventListener('keydown', (e) => { if (e.target !== c) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abre(c); } });
    });
    box.querySelectorAll('[data-padir]').forEach((b) => b.addEventListener('click', () => row.scrollBy({ left: +b.dataset.padir * row.clientWidth * .8, behavior: 'smooth' })));
    onRow?.(row);
  }

  /* =========================================================
     TELA DA ATIVIDADE
     ========================================================= */
  /* "Meu documento": o documento do aluno se montando conforme os passos */
  function docHTML(st) {
    const on = (k) => (st.ck[k] ? ' on' : '');
    const p = (k) => !!st.ck[k];
    const tema = st.r.tema.trim();
    const sites = [1, 2, 3].map((k) => st.r['s' + k].trim()).filter(Boolean);
    const linhas = (n, hl) => Array.from({ length: n }, (_, i) => `<i class="pa-ln${hl && i === 1 && p('realce') ? ' hl' : ''}" style="width:${[96, 88, 92, 70][i % 4]}%"></i>`).join('');
    return `
      <div class="pa-doc-page${p('sjus') ? ' just' : ''}">
        <div class="pa-doc-part pa-doc-title${p('t26') || p('tcor') ? ' on' : tema ? ' half' : ''}" data-n="4">
          <strong class="${p('tcor') ? 'cor' : ''}${p('tneg') ? ' neg' : ''}${p('tcen') ? ' cen' : ''}${p('t26') ? ' big' : ''}">${esc(tema || 'Seu tema')}</strong>
          <small class="${p('tnome') ? 'show' : ''}">por: ${esc(nome() || 'seu nome')}</small>
        </div>
        <div class="pa-doc-part${on('s1')}" data-n="5"><b class="pa-sub">O que é?</b>${linhas(3, true)}</div>
        <div class="pa-doc-part${on('i1')}" data-n="6"><span class="pa-doc-img"><svg viewBox="0 0 200 70" preserveAspectRatio="none"><rect width="200" height="70" fill="#7dd3fc"/><circle cx="160" cy="18" r="9" fill="#fde047"/><path d="M0 50c40-20 70-6 100-14s60-22 100-6v40H0z" fill="#fde68a"/><ellipse cx="60" cy="58" rx="20" ry="4" fill="#38bdf8"/><ellipse cx="140" cy="54" rx="16" ry="3.4" fill="#38bdf8"/></svg></span><em class="${p('iita') ? 'it' : ''}">${esc(tema ? `Imagem sobre ${tema}` : 'Legenda da imagem')}</em></div>
        <div class="pa-doc-part${on('s2')}" data-n="5"><b class="pa-sub">Curiosidades</b>${p('lista') ? '<ul class="pa-doc-ul"><li></li><li></li><li></li></ul>' : linhas(2)}</div>
        <div class="pa-doc-part${on('s3')}" data-n="5"><b class="pa-sub">Por que é importante?</b>${linhas(2)}
          ${p('tabela') ? '<table class="pa-doc-tb"><tr><th>Palavra</th><th>Significado</th></tr><tr><td></td><td></td></tr><tr><td></td><td></td></tr></table>' : ''}</div>
        <div class="pa-doc-part pa-doc-fontes${p('fontes') ? ' on' : sites.length ? ' half' : ''}" data-n="8"><b>Fontes:</b><span>${sites.length ? sites.map(esc).join(' · ') : 'site 1 · site 2 · site 3'}</span></div>
      </div>`;
  }
  const docCount = (st) => [st.r.tema.trim() && (st.ck.t26 || st.ck.tcor), st.ck.s1, st.ck.i1, st.ck.s2, st.ck.s3, st.ck.fontes].filter(Boolean).length;

  /* conteúdo de cada tela */
  function telaHTML(a, t, st) {
    const d = (i) => `style="--d:${i}"`;
    const chk = (k, txt, grp = 'ck') => `<label class="pa-ck${st[grp][k] ? ' on' : ''}"><input type="checkbox" data-${grp}="${k}"${st[grp][k] ? ' checked' : ''}><span class="pa-ck-box">${I.check}</span><span>${txt}</span></label>`;
    const passoHead = (titulo, txt) => `
      <div class="pa-step-head pa-in" ${d(0)}><span class="pa-step-n" style="--sc:${STEP_C[t.n - 1]}">${t.n}</span><div><small>Passo ${t.n} de 8</small><h2>${titulo}</h2></div></div>
      ${txt ? `<p class="pa-lead pa-in" ${d(1)}>${txt}</p>` : ''}`;
    const itens = () => t.itens ? `<div class="pa-cklist pa-in" ${d(4)}><small class="pa-cklist-t">Marque o que você já fez</small>${t.itens.map(([k, txt]) => chk(k, txt)).join('')}</div>` : '';
    switch (t.id) {
      case 'capa': return `
        <div class="pa-cover">
          <div class="pa-cover-txt">
            <span class="pa-tag pa-in" ${d(0)}>Atividade prática</span>
            <h1 class="pa-in" ${d(1)}>Pesquisa e Resumo <em>no Google Docs</em></h1>
            <p class="pa-lead pa-in" ${d(2)}>Olá, <b>${esc(primeiro())}</b>! Hoje você vai pesquisar um assunto na internet, escrever um resumo com as suas palavras e deixar o documento bonito, colorido e organizado, como uma página de revista.</p>
            <div class="pa-meta pa-in" ${d(3)}>
              <span><small>Professor</small><b>${esc(a.professor)}</b></span>
              <span><small>Você vai</small><b>${esc(a.sub)}</b></span>
            </div>
          </div>
          <div class="pa-cover-art pa-in" ${d(2)}>${ART.capa}
            <span class="pa-coin-badge"><img src="${MOEDA}" alt="" draggable="false"><b>${fmt(a.moedas)}</b><small>moedas HC<br>pela conclusão</small></span></div>
        </div>
        <ol class="pa-road pa-in" ${d(4)}>
          <li><b>1</b><span><strong>Explicação</strong><small>O que você precisa saber</small></span></li>
          <li><b>2</b><span><strong>Passo a passo</strong><small>8 passos no computador</small></span></li>
          <li><b>3</b><span><strong>Conclusão</strong><small>Checklist e suas moedas</small></span></li>
        </ol>`;
      case 'importancia': return `
        <div class="pa-split">
          <div>
            <span class="pa-kicker pa-in" ${d(0)}>Parte 1 · Explicação</span>
            <h2 class="pa-in" ${d(1)}>A importância de saber pesquisar</h2>
            <p class="pa-lead pa-in" ${d(2)}>A internet guarda uma quantidade enorme de informações sobre qualquer assunto. Saber pesquisar é uma habilidade usada na escola, no trabalho e no dia a dia.</p>
            <div class="pa-uses">${[['Fazer um trabalho', '📚'], ['Tirar uma dúvida', '💡'], ['Comparar preços', '🛒'], ['Aprender algo novo', '🚀']].map(([t2, e], i) => `<span class="pa-in" ${d(3 + i)}><i>${e}</i>${t2}</span>`).join('')}</div>
            <p class="pa-note pa-in" ${d(7)}>Quem pesquisa bem encontra a resposta mais rápido e sabe separar a informação <b>correta</b> da informação <b>errada</b>.</p>
          </div>
          <div class="pa-in pa-art-box" ${d(2)}>${ART.globo}</div>
        </div>`;
      case 'confiavel': return `
        <div class="pa-split rev">
          <div class="pa-in pa-art-box" ${d(1)}>${ART.escudo}</div>
          <div>
            <span class="pa-kicker pa-in" ${d(0)}>Parte 1 · Explicação</span>
            <h2 class="pa-in" ${d(1)}>Como reconhecer um site confiável</h2>
            <p class="pa-lead pa-in" ${d(2)}>Nem tudo o que está na internet é verdade. Antes de usar uma informação, observe de onde ela veio e se outros sites dizem a mesma coisa.</p>
            <div class="pa-chips">
              ${[['ok', 'Sites de escolas, governo (.gov.br) e enciclopédias'], ['ok', 'A informação aparece em mais de um site'], ['ok', 'O texto tem autor ou data'], ['no', 'Muitas propagandas e títulos exagerados']]
                .map(([k, t2], i) => `<span class="pa-chip ${k} pa-in" ${d(3 + i)}>${k === 'ok' ? I.check : I.x}${t2}</span>`).join('')}
            </div>
          </div>
        </div>`;
      case 'google': {
        const q = st.quiz.google;
        return `
        <span class="pa-kicker pa-in" ${d(0)}>Parte 1 · Explicação</span>
        <h2 class="pa-in" ${d(1)}>Como pesquisar no Google</h2>
        <p class="pa-lead pa-in" ${d(2)}>O segredo de uma boa pesquisa está nas <b>palavras-chave</b>: palavras curtas que resumem o que você quer encontrar. Em vez de escrever uma frase longa, digite só o essencial. Se o resultado não ajudar, troque ou acrescente uma palavra.</p>
        <div class="pa-quiz pa-in" ${d(3)}>
          <small class="pa-quiz-q">Toque na pesquisa que vai funcionar melhor:</small>
          ${[['longa', 'eu queria saber tudo sobre os lençóis maranhenses por favor', 'Frase longa demais'], ['curta', 'lençóis maranhenses curiosidades', 'Palavras-chave certeiras']]
            .map(([k, txt, fb]) => `<button type="button" class="pa-sbar${q ? (k === 'curta' ? ' good' : ' bad') : ''}${q === k ? ' picked' : ''}" data-quiz="google" data-v="${k}">
              ${I.search}<span class="pa-typing" data-type="${esc(txt)}">${q ? esc(txt) : ''}</span><em>${q ? (k === 'curta' ? I.check : I.x) + fb : ''}</em></button>`).join('')}
          <p class="pa-quiz-fb${q ? ' show' : ''}">${q === 'curta' ? '<b>Isso!</b> Poucas palavras, só o essencial. O Google entende melhor.' : q ? '<b>Quase!</b> A frase longa tem palavras demais. A melhor é a das palavras-chave: <i>lençóis maranhenses curiosidades</i>.' : ''}</p>
        </div>`;
      }
      case 'resumir': {
        const q = st.quiz.resumo;
        return `
        <div class="pa-split">
          <div>
            <span class="pa-kicker pa-in" ${d(0)}>Parte 1 · Explicação</span>
            <h2 class="pa-in" ${d(1)}>Resumir é diferente de copiar</h2>
            <p class="pa-lead pa-in" ${d(2)}>Fazer um resumo é ler, entender e escrever com as suas próprias palavras apenas as ideias mais importantes. Um bom resumo é curto, claro e organizado, com título, subtítulos e imagens.</p>
          </div>
          <div class="pa-in pa-art-box" ${d(2)}>${ART.resumo}</div>
        </div>
        <div class="pa-quiz pa-in" ${d(3)}>
          <small class="pa-quiz-q">Qual é o jeito certo de fazer o resumo?</small>
          <div class="pa-vs">
            ${[['copiar', 'Copiar e colar', 'o texto inteiro do site, sem ler.'], ['ler', 'Ler, entender e escrever', 'o mais importante com as suas palavras.']]
              .map(([k, b, t2]) => `<button type="button" class="pa-vs-card${q ? (k === 'ler' ? ' good' : ' bad') : ''}${q === k ? ' picked' : ''}" data-quiz="resumo" data-v="${k}"><span class="pa-vs-ico">${q ? (k === 'ler' ? I.check : I.x) : '?'}</span><span><b>${b}</b> ${t2}</span></button>`).join('')}
          </div>
          <p class="pa-quiz-fb${q ? ' show' : ''}">${q === 'ler' ? '<b>Exatamente!</b> Copiar e colar não mostra o que você aprendeu.' : q ? '<b>Cuidado!</b> Copiar e colar não mostra o que você aprendeu. O certo é ler, entender e escrever com as suas palavras.' : ''}</p>
        </div>`;
      }
      case 'ferramentas': {
        const T = [['font', 'Fonte e tamanho', 'Muda o tipo e o tamanho da letra'], ['bold', 'Negrito', 'Destaca palavras importantes'], ['ital', 'Itálico', 'Deixa a letra inclinada, ótimo para legendas'],
          ['color', 'Cor do texto', 'Deixa títulos e subtítulos coloridos'], ['mark', 'Realce', 'Pinta o fundo de uma frase, como um marca-texto'], ['center', 'Alinhamento', 'Centraliza ou justifica o texto'],
          ['image', 'Inserir imagem', 'Coloca figuras no documento'], ['list', 'Lista', 'Organiza informações em tópicos'], ['table', 'Tabela', 'Organiza informações em quadros']];
        return `
        <span class="pa-kicker pa-in" ${d(0)}>Parte 1 · Explicação</span>
        <h2 class="pa-in" ${d(1)}>Ferramentas do Google Docs que você vai usar</h2>
        <p class="pa-lead pa-in" ${d(2)}>Elas ficam na barra de cima do Google Docs. <b>Toque em cada botão</b> para ver para que serve.</p>
        <div class="pa-tools pa-in" ${d(3)}>
          <div class="pa-tb" role="toolbar" aria-label="Barra de ferramentas">${T.map(([k, n], i) => `<button type="button" class="pa-tb-btn${i === 0 ? ' on' : ''}" data-tool="${i}" aria-label="${n}" title="${n}" style="--d:${i}">${I[k]}</button>`).join('')}</div>
          <div class="pa-tool-info" aria-live="polite">${T.map(([k, n, t2], i) => `<div class="pa-tool-card${i === 0 ? ' on' : ''}" data-tinfo="${i}"><span>${I[k]}</span><div><b>${n}</b><p>${t2}</p></div></div>`).join('')}</div>
        </div>`;
      }
      case 'partes': return `
        <span class="pa-kicker pa-in" ${d(0)}>Parte 1 · Explicação</span>
        <h2 class="pa-in" ${d(1)}>As partes de um documento bem organizado</h2>
        <p class="pa-lead pa-in" ${d(2)}>Um texto organizado é mais fácil e gostoso de ler. Cada parte tem um tamanho e um destaque diferente, do maior para o menor:</p>
        <div class="pa-flow">${[['Título', 'grande, colorido e centralizado', '#f43f5e'], ['Subtítulo', 'médio e colorido', '#f97316'], ['Texto', 'tamanho 12, justificado', '#10b981'], ['Imagem', 'com legenda embaixo', '#3b82f6'], ['Fontes', 'sites pesquisados', '#7c3aed']]
          .map(([b, s, c], i) => `<span class="pa-flow-it pa-in" ${d(3 + i)} style="--d:${3 + i};--fc:${c}"><b>${b}</b><small>${s}</small></span>`).join('<i class="pa-flow-ar">' + I.next + '</i>')}</div>
        <div class="pa-tip pa-in" ${d(9)}><span>${I.bulb}</span><p><b>Você sabia?</b> O Google Docs salva o seu trabalho sozinho no Google Drive, a cada alteração. Por isso, dê sempre um nome ao arquivo para encontrá-lo depois.</p></div>
        <div class="pa-next-part pa-in" ${d(10)}>${I.play}<span>Agora é com você: no próximo passo começa a <b>Parte 2 · Passo a passo</b>. Deixe o computador ligado e o navegador aberto.</span></div>`;
      case 'p1': {
        const outro = st.r.tema && !TEMAS.includes(st.r.tema);
        return `${passoHead('Escolha o seu tema', 'Escolha um dos assuntos abaixo para pesquisar. Ele vai ser o título do seu documento.')}
        <div class="pa-temas pa-in" ${d(2)}>${TEMAS.map((tm, i) => `<button type="button" class="pa-tema${st.r.tema === tm ? ' on' : ''}" data-tema="${esc(tm)}" style="--d:${i};--tc:${TEMA_C[i]}">${st.r.tema === tm ? I.check : ''}${esc(tm)}</button>`).join('')}
          <button type="button" class="pa-tema outro${outro ? ' on' : ''}" data-tema="" style="--tc:148,163,184">${outro ? I.check : ''}Outro tema</button></div>
        <label class="pa-field pa-in${outro ? '' : ' hide'}" ${d(3)} id="pa-outro"><span>Qual tema? (combine com o professor)</span><input type="text" maxlength="60" data-r="tema" value="${outro ? esc(st.r.tema) : ''}" placeholder="Digite o seu tema"></label>`;
      }
      case 'p2': {
        const tm = st.r.tema.trim();
        const q = `${tm} curiosidades`;
        return `${passoHead('Pesquise em 3 sites e anote o nome deles', `Pesquise <b>${esc(tm || 'o seu tema')}</b> no Google usando palavras-chave. Abra 3 sites diferentes, leia e anote o nome de cada um aqui.`)}
        <a class="pa-sbar pa-sbar-go pa-in" ${d(2)} href="https://www.google.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noopener">${I.search}<span>${esc(q)}</span><em>${I.ext}Pesquisar</em></a>
        <div class="pa-fields pa-in" ${d(3)}>${[1, 2, 3].map((k) => `<label class="pa-field${st.r['s' + k].trim().length >= 3 ? ' ok' : ''}"><span>Site ${k}</span><input type="text" maxlength="80" data-r="s${k}" value="${esc(st.r['s' + k])}" placeholder="${['Ex.: Wikipédia', 'Ex.: Brasil Escola', 'Ex.: site do governo (.gov.br)'][k - 1]}" autocomplete="off"><i>${I.check}</i></label>`).join('')}</div>
        <div class="pa-tip pa-in" ${d(4)}><span>${I.bulb}</span><p>Lembre do escudo: prefira sites de escolas, do governo e enciclopédias, e confira se a informação aparece em mais de um site.</p></div>`;
      }
      case 'p3': {
        const arq = `Pesquisa ${nome() || 'Seu nome'}`;
        return `${passoHead('Abra o Google Docs', 'Digite <b>docs.new</b> na barra de endereço do navegador e aperte Enter. Um documento novo abre na hora.')}
        <div class="pa-mock pa-in" ${d(2)}>
          <div class="pa-mock-bar"><i></i><i></i><i></i><span class="pa-mock-url"><span class="pa-typing" data-type="docs.new"></span><b class="pa-caret"></b></span></div>
          <div class="pa-mock-docs"><span class="pa-mock-logo">${I.doc}</span><span class="pa-mock-name"><s>Documento sem título</s><b>${esc(arq)}</b></span></div>
        </div>
        <p class="pa-lead pa-in" ${d(3)}>Depois clique em <b>“Documento sem título”</b>, no alto à esquerda, e escreva o nome do arquivo:</p>
        <div class="pa-copy pa-in" ${d(3)}><code>${esc(arq)}</code><button type="button" data-copy="${esc(arq)}">${I.copy}Copiar</button></div>
        <a class="pa-btn ghost pa-in" ${d(4)} href="https://docs.new" target="_blank" rel="noopener">${I.ext}Abrir o Google Docs</a>
        ${itens()}`;
      }
      case 'p4': return `${passoHead('Faça um título chamativo', `Escreva <b>${esc(st.r.tema || 'o nome do tema')}</b> no alto da página e deixe em <b>tamanho 26 ou mais</b>, <b>negrito</b>, <b>colorido</b> e <b>centralizado</b>. Embaixo, escreva o seu nome em tamanho menor.`)}
        <div class="pa-demo pa-in" ${d(2)}>
          <div class="pa-demo-tb">${['font', 'bold', 'color', 'center'].map((k, i) => `<span style="--d:${i}">${I[k]}</span>`).join('')}<em>26</em></div>
          <div class="pa-demo-page"><strong class="pa-demo-title">${esc(st.r.tema || 'Seu tema')}</strong><small>por: ${esc(nome() || 'seu nome')}</small></div>
        </div>${itens()}`;
      case 'p5': return `${passoHead('Escreva o resumo em 3 partes', 'Use 3 subtítulos coloridos. Embaixo de cada um, escreva um parágrafo <b>com as suas palavras</b> e deixe o texto <b>justificado</b>.')}
        <div class="pa-three pa-in" ${d(2)}>${[['O que é?', 'Explique o tema em poucas linhas.'], ['Curiosidades', 'Conte o que você achou mais interessante.'], ['Por que é importante?', 'Diga por que vale a pena conhecer o assunto.']].map(([h, s], i) => `<span style="--d:${3 + i}"><b>${h}</b><small>${s}</small><i></i><i></i><i></i></span>`).join('')}</div>
        <div class="pa-tip pa-in" ${d(3)}><span>${I.bulb}</span><p>Para justificar: selecione o texto e use o botão <b>Justificar</b> da barra (ou Ctrl + Shift + J).</p></div>${itens()}`;
      case 'p6': return `${passoHead('Coloque 3 imagens com legenda', 'Puxe as bolinhas do canto para ajustar o tamanho e, embaixo de cada imagem, escreva uma frase curta em <i>itálico</i>.')}
        <div class="pa-menu pa-in" ${d(2)}>${['Inserir', 'Imagem', 'Pesquisar na Web'].map((m, i) => `<span style="--d:${i}">${m}</span>`).join(I.next)}</div>
        <div class="pa-demo-img pa-in" ${d(3)}><span class="pa-demo-pic"><svg viewBox="0 0 200 110" preserveAspectRatio="none"><rect width="200" height="110" fill="#7dd3fc"/><circle cx="160" cy="26" r="13" fill="#fde047"/><path d="M0 76c40-26 70-8 100-18s60-28 100-8v60H0z" fill="#fde68a"/><ellipse cx="60" cy="90" rx="26" ry="5" fill="#38bdf8"/></svg><i></i><i></i><i></i><i></i></span><em>Frase curta sobre a imagem, em itálico.</em></div>${itens()}`;
      case 'p7': return `${passoHead('Destaque e organize', 'Passe o <b>realce amarelo</b> na frase mais importante. Faça uma <b>lista com marcadores</b> com 3 curiosidades e uma <b>tabela de 2 colunas</b> (Inserir › Tabela) com palavras do tema e o que elas significam.')}
        <div class="pa-org pa-in" ${d(2)}>
          <span class="pa-org-card"><small>${I.mark}Realce</small><p>Uma frase comum. <mark>A frase mais importante do texto.</mark> Outra frase.</p></span>
          <span class="pa-org-card"><small>${I.list}Lista</small><ul><li>Curiosidade 1</li><li>Curiosidade 2</li><li>Curiosidade 3</li></ul></span>
          <span class="pa-org-card"><small>${I.table}Tabela</small><table><tr><th>Palavra</th><th>Significado</th></tr><tr><td>…</td><td>…</td></tr><tr><td>…</td><td>…</td></tr></table></span>
        </div>${itens()}`;
      case 'p8': {
        const sites = [1, 2, 3].map((k) => st.r['s' + k].trim()).filter(Boolean);
        return `${passoHead('Finalize com as fontes', 'No final do documento, escreva <b>Fontes:</b> e coloque o nome dos 3 sites que você pesquisou. Depois, releia tudo com calma.')}
        <div class="pa-fontes pa-in" ${d(2)}><b>Fontes:</b>${(sites.length ? sites : ['site 1', 'site 2', 'site 3']).map((s, i) => `<span style="--d:${3 + i}">${esc(s)}</span>`).join('')}<small>Os sites que você anotou no passo 2</small></div>
        ${itens()}`;
      }
      case 'revisao': return `
        <span class="pa-kicker pa-in" ${d(0)}>Parte 3 · Conclusão</span>
        <h2 class="pa-in" ${d(1)}>Confira o seu trabalho</h2>
        <p class="pa-lead pa-in" ${d(2)}>Olhe o seu documento no Google Docs e marque cada item que está pronto. Se faltar algo, volte e arrume antes de concluir.</p>
        <div class="pa-cklist pa-final pa-in" ${d(3)}>${FINAL.map(([k, txt]) => chk(k, txt, 'fim')).join('')}</div>
        <div class="pa-tip pa-in" ${d(4)}><span>${I.bulb}</span><p><b>Dica de capricho:</b> escolha 2 ou 3 cores que combinem com o seu tema e use sempre as mesmas nos títulos. Fica organizado e bonito!</p></div>`;
      case 'fim': return st.concluida ? `
        <div class="pa-end">
          <span class="pa-end-coin pa-in" ${d(0)}><img src="${MOEDA}" alt="" draggable="false"></span>
          <h2 class="pa-in" ${d(1)}>Atividade concluída!</h2>
          <p class="pa-lead pa-in" ${d(2)}>Você concluiu em ${new Date(st.concluida).toLocaleDateString('pt-BR')}. Mostre o documento ao professor ${esc(a.professor.split(' ')[0])} para receber as suas <b>${fmt(a.moedas)} moedas HC</b> pelo Banco HC.</p>
          <button type="button" class="pa-btn pa-in" ${d(3)} data-banco>${I.play}Ir ao Banco HC</button>
        </div>` : `
        <div class="pa-end">
          <span class="pa-end-coin pa-in" ${d(0)}><img src="${MOEDA}" alt="" draggable="false"></span>
          <span class="pa-kicker pa-in" ${d(1)}>Parte 3 · Conclusão</span>
          <h2 class="pa-in" ${d(1)}>Parabéns, ${esc(primeiro())}! Seu documento está pronto.</h2>
          <p class="pa-lead pa-in" ${d(2)}>Você pesquisou, resumiu e organizou um texto de verdade no Google Docs. Agora <b>chame o professor</b> para conferir o seu documento e toque em <b>Concluir</b>: você vai para o Banco HC receber as suas moedas.</p>
          <div class="pa-sum pa-in" ${d(3)}>
            <span><small>Tema</small><b>${esc(st.r.tema)}</b></span>
            <span><small>Sites pesquisados</small><b>${[1, 2, 3].map((k) => esc(st.r['s' + k])).join(' · ')}</b></span>
            <label><small>Computador (opcional)</small><input type="text" inputmode="numeric" maxlength="6" data-r="pc" value="${esc(st.r.pc)}" placeholder="Nº"></label>
          </div>
          <div class="pa-prize pa-in" ${d(4)}><img src="${MOEDA}" alt="" draggable="false"><b>${fmt(a.moedas)}</b><span>moedas HC pela conclusão</span></div>
        </div>`;
    }
    return '';
  }
  const STEP_C = ['#f43f5e', '#f97316', '#eab308', '#10b981', '#06b6d4', '#3b82f6', '#7c3aed', '#db2777'];
  const TEMA_C = ['244,63,94', '249,115,22', '234,179,8', '16,185,129', '6,182,212', '99,102,241', '168,85,247'];

  /* efeito de digitação (barras de pesquisa e endereço) */
  function digitar(root) {
    root.querySelectorAll('.pa-typing[data-type]').forEach((el, j) => {
      if (el.textContent) return;
      const txt = el.dataset.type; let i = 0;
      const t0 = setTimeout(function tick() {
        if (!el.isConnected) return;
        el.textContent = txt.slice(0, ++i);
        if (i < txt.length) setTimeout(tick, 34 + Math.random() * 40);
      }, 700 + j * 900);
      return t0;
    });
  }

  /* aviso + redirecionamento ao Banco */
  function irBanco(a, load) {
    document.querySelector('.pa-redir')?.remove();
    const el = document.createElement('div');
    el.className = 'pa-redir'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-live', 'assertive');
    el.innerHTML = `
      <div class="pa-redir-card">
        <span class="pa-redir-coin"><img src="${MOEDA}" alt="" draggable="false"><i></i></span>
        <h3>Aguarde…</h3>
        <p>Estamos te redirecionando à área do <b>Banco HC</b> para receber as suas <b>${fmt(a.moedas)} moedas</b> com o professor.</p>
        <span class="pa-redir-bar"><i></i></span>
      </div>`;
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add('in'));
    const files = load ? Promise.all([load('curso/banco.css'), load('curso/banco.js')]).catch(() => {}) : Promise.resolve();
    setTimeout(async () => {
      await files;
      el.classList.add('out'); setTimeout(() => el.remove(), 500);
      if (window.HC_banco?.openBank) window.HC_banco.openBank(); else location.hash = '#informatica/banco';
    }, 3400);
  }

  /* trava do professor: a atividade é feita em sala, então só abre com a senha do professor
     (o administrador entra direto). Liberada, fica aberta nesta aba até o navegador ser fechado.
     Aqui fica só o resumo SHA-256 da senha, não a senha em si. */
  const SENHA = '618a865ecfa5327507b402d6a4d9bdfa52745e6da3296eb5ffcb5ec3add5d563';
  const libKey = (cod) => `hc-pratica-lib:${uid()}:${cod}`;
  const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  function liberar(view, a) {
    if (typeof isAdmin === 'function' && isAdmin()) return Promise.resolve(true);
    try { if (sessionStorage.getItem(libKey(a.cod)) === '1') return Promise.resolve(true); } catch {}
    const hash = location.hash;
    document.body.classList.add('pa-on');
    view.innerHTML = `
      <div class="pa" style="--tint:${a.c}">
        <div class="pa-lock">
          <div class="pa-lock-card">
            <span class="pa-lock-ico">${SVG('<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>', 2.2)}</span>
            <h2>Atividade feita em sala</h2>
            <p><b>${esc(a.titulo)}</b> é liberada pelo professor. Chame o professor para digitar a senha e começar.</p>
            <form autocomplete="off">
              <input type="password" name="pa-senha" placeholder="Senha do professor" aria-label="Senha do professor" autocomplete="off">
              <span class="pa-lock-msg" aria-live="polite"></span>
              <button type="submit" class="pa-btn gold">Liberar atividade</button>
            </form>
            <a class="pa-lock-back" href="#informatica/cursos">Voltar ao curso</a>
          </div>
        </div>
      </div>`;
    const card = view.querySelector('.pa-lock-card'), inp = card.querySelector('input'), msg = card.querySelector('.pa-lock-msg');
    const off = () => { if (location.hash !== hash) { document.body.classList.remove('pa-on'); removeEventListener('hashchange', off); } };
    addEventListener('hashchange', off);
    setTimeout(() => inp.focus(), 300);
    return new Promise((ok) => {
      card.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!inp.value) { msg.textContent = 'Digite a senha.'; return inp.focus(); }
        if ((await sha(inp.value.trim())) !== SENHA) {
          msg.textContent = 'Senha incorreta.'; inp.value = ''; inp.focus();
          card.classList.remove('err'); void card.offsetWidth; card.classList.add('err');
          return;
        }
        try { sessionStorage.setItem(libKey(a.cod), '1'); } catch {}
        removeEventListener('hashchange', off);
        ok(view.isConnected && location.hash === hash);
      });
    });
  }

  /* abre a tela da atividade */
  async function open(view, cod, load) {
    const a = ativ(cod);
    if (!a) { location.hash = '#informatica/cursos'; return; }
    if (!(await liberar(view, a))) return;
    if (!cache[cod]) view.innerHTML = '<div class="wrap"><p class="me-loading">Abrindo a atividade…</p></div>';
    /* modo teste (só o administrador): começa do zero, todas as telas abertas e nada é salvo na conta;
       ao desligar, volta o progresso de verdade. Fica ligado nesta aba até o navegador fechar. */
    const adm = typeof isAdmin === 'function' && isAdmin();
    const tKey = `hc-pratica-teste:${cod}`;
    let teste = false; try { teste = adm && sessionStorage.getItem(tKey) === '1'; } catch {}
    const real = await carregar(cod);
    let st = teste ? novo() : real;
    if (!view.isConnected || location.hash !== `#informatica/pratica-${cod}`) return;
    st.tela = Math.min(st.tela, TELAS.length - 1);
    document.body.classList.add('pa-on');
    window.scrollTo(0, 0);
    view.innerHTML = `
      <div class="pa" style="--tint:${a.c}">
        <header class="pa-top">
          <a class="pa-back" href="#informatica/cursos">${I.back}<span>Atividades práticas</span></a>
          <div class="pa-top-t"><small>Atividade prática</small><b>${esc(a.titulo)}</b></div>
          ${adm ? `<button type="button" class="pa-test-btn" data-teste aria-pressed="false">${I.flask}<span>Modo teste</span></button><button type="button" class="pa-test-reset" data-recomecar title="Recomeçar o teste do zero">${I.redo}<span>Recomeçar</span></button>` : ''}
          <span class="pa-top-coin" title="${fmt(a.moedas)} moedas HC pela conclusão"><img src="${MOEDA}" alt="" draggable="false">${fmt(a.moedas)}</span>
        </header>
        <nav class="pa-phases" aria-label="Partes da atividade"></nav>
        <div class="pa-grid">
          <main class="pa-stage" id="pa-stage" tabindex="-1"></main>
          <aside class="pa-doc" aria-label="Meu documento">
            <button type="button" class="pa-doc-tog" aria-expanded="false"><span>${I.doc}<b>Meu documento</b></span><em class="pa-doc-cnt"></em><i>${I.next}</i></button>
            <div class="pa-doc-body"><p class="pa-doc-hint">Ele vai se montando a cada passo que você marca.</p><div class="pa-doc-box"></div></div>
          </aside>
        </div>
        <footer class="pa-nav">
          <button type="button" class="pa-btn ghost" data-nav="-1">${I.prev}<span>Voltar</span></button>
          <p class="pa-nav-msg" aria-live="polite"></p>
          <button type="button" class="pa-btn" data-nav="1"><span>Continuar</span>${I.next}</button>
        </footer>
      </div>`;
    const root = view.querySelector('.pa'), stage = root.querySelector('#pa-stage');
    const docBox = root.querySelector('.pa-doc-box'), docAside = root.querySelector('.pa-doc');
    const btnPrev = root.querySelector('[data-nav="-1"]'), btnNext = root.querySelector('[data-nav="1"]'), msg = root.querySelector('.pa-nav-msg');
    const save = (now) => { if (!teste) salvar(cod, st, now); };

    const drawDoc = () => {
      const was = new Set([...docBox.querySelectorAll('.pa-doc-part.on')].map((e) => [...e.parentNode.children].indexOf(e)));
      docBox.innerHTML = docHTML(st);
      [...docBox.querySelectorAll('.pa-doc-part')].forEach((e, i) => { if (e.classList.contains('on') && !was.has(i)) e.classList.add('pop'); });
      root.querySelector('.pa-doc-cnt').textContent = `${docCount(st)}/6`;
    };
    const drawPhases = () => {
      const f = TELAS[st.tela].fase;
      const fi = FASES.findIndex(([k]) => k === f);
      root.querySelector('.pa-phases').innerHTML = FASES.map(([k, n], i) => {
        const tel = TELAS.map((t, j) => [t, j]).filter(([t]) => t.fase === k);
        const pos = tel.filter(([, j]) => j <= st.tela).length, pct = i < fi ? 1 : i > fi ? 0 : pos / tel.length;
        return `<button type="button" class="pa-ph${i === fi ? ' cur' : ''}${i < fi ? ' done' : ''}" data-ph="${tel[0][1]}" ${tel[0][1] > st.max && !teste ? 'disabled' : ''}>
          <span class="pa-ph-n">${i < fi ? I.check : i + 1}</span><span class="pa-ph-t"><b>${n}</b><small>${i === fi ? `${pos} de ${tel.length}` : i < fi ? 'Feito' : `${tel.length} ${tel.length === 1 ? 'tela' : 'telas'}`}</small></span>
          <span class="pa-ph-bar"><i style="--p:${pct}"></i></span></button>`;
      }).join('');
      root.querySelectorAll('[data-ph]').forEach((b) => b.addEventListener('click', () => ir(+b.dataset.ph)));
    };
    const drawNav = () => {
      const t = TELAS[st.tela], ok = podeSeguir(st, t), last = st.tela === TELAS.length - 1;
      btnPrev.style.visibility = st.tela ? '' : 'hidden';
      btnNext.querySelector('span').textContent = st.tela === 0 ? 'Começar' : last ? (st.concluida ? 'Ir ao Banco HC' : 'Concluir') : t.fase === 'e' && TELAS[st.tela + 1]?.fase === 'p' ? 'Ir para o passo a passo' : 'Continuar';
      btnNext.classList.toggle('gold', last);
      btnNext.classList.toggle('wait', !ok);
      btnNext.setAttribute('aria-disabled', String(!ok));
      msg.textContent = ok ? (t.itens ? 'Passo feito! Pode continuar.' : '') : (t.falta || 'Marque tudo o que você fez para continuar.');
      msg.classList.toggle('ok', ok && !!t.itens);
    };
    const showDoc = () => {
      const f = TELAS[st.tela].fase;
      docAside.classList.toggle('show', f !== 'e');
      root.classList.toggle('has-doc', f !== 'e');
    };
    function drawStage(dir = 1) {
      const t = TELAS[st.tela], a2 = a;
      stage.className = `pa-stage pa-t-${t.id} pa-f-${t.fase}`;
      stage.innerHTML = `<div class="pa-screen" style="--dir:${dir}">${telaHTML(a2, t, st)}</div>`;
      bindStage(t);
      digitar(stage);
      drawPhases(); drawNav(); drawDoc(); showDoc();
    }
    function ir(i, dir) {
      i = Math.max(0, Math.min(TELAS.length - 1, i));
      if (i > st.max && !teste) return;
      dir = dir ?? (i >= st.tela ? 1 : -1);
      st.tela = i; save();
      drawStage(dir);
      const top = root.querySelector('.pa-phases').getBoundingClientRect().top + scrollY - 90;
      if (scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
    function bindStage(t) {
      // checklists (passos e conclusão)
      stage.querySelectorAll('input[data-ck], input[data-fim]').forEach((inp) => inp.addEventListener('change', () => {
        const grp = inp.dataset.ck ? 'ck' : 'fim', k = inp.dataset[grp];
        st[grp][k] = inp.checked; inp.closest('.pa-ck').classList.toggle('on', inp.checked);
        if (inp.checked) { const l = inp.closest('.pa-ck'); l.classList.remove('bump'); void l.offsetWidth; l.classList.add('bump'); }
        save(); drawNav(); drawDoc();
      }));
      // respostas digitadas
      stage.querySelectorAll('input[data-r]').forEach((inp) => inp.addEventListener('input', () => {
        st.r[inp.dataset.r] = inp.value;
        inp.closest('.pa-field')?.classList.toggle('ok', inp.value.trim().length >= 3);
        save(); drawNav(); drawDoc();
      }));
      // temas
      stage.querySelectorAll('[data-tema]').forEach((b) => b.addEventListener('click', () => {
        const v = b.dataset.tema;
        st.r.tema = v || (TEMAS.includes(st.r.tema) ? '' : st.r.tema);
        stage.querySelectorAll('[data-tema]').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.innerHTML = (on ? I.check : '') + esc(x.dataset.tema || 'Outro tema'); });
        const f = stage.querySelector('#pa-outro'); f.classList.toggle('hide', !!v);
        if (!v) { f.querySelector('input').value = st.r.tema; f.querySelector('input').focus(); }
        save(); drawNav(); drawDoc();
      }));
      // quiz
      stage.querySelectorAll('[data-quiz]').forEach((b) => b.addEventListener('click', () => {
        st.quiz[b.dataset.quiz] = b.dataset.v; save();
        const sc = stage.querySelector('.pa-screen');
        stage.innerHTML = `<div class="pa-screen pa-static">${telaHTML(a, t, st)}</div>`; void sc;
        bindStage(t); drawNav();
      }));
      // ferramentas
      stage.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => {
        stage.querySelectorAll('[data-tool]').forEach((x) => x.classList.toggle('on', x === b));
        stage.querySelectorAll('[data-tinfo]').forEach((x) => x.classList.toggle('on', x.dataset.tinfo === b.dataset.tool));
      }));
      // copiar o nome do arquivo
      stage.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(b.dataset.copy); b.innerHTML = `${I.check}Copiado`; } catch { b.textContent = 'Selecione e copie'; }
      }));
      stage.querySelector('[data-banco]')?.addEventListener('click', () => irBanco(a, load));
    }

    btnPrev.addEventListener('click', () => ir(st.tela - 1, -1));
    btnNext.addEventListener('click', () => {
      const t = TELAS[st.tela];
      if (!podeSeguir(st, t)) {
        msg.classList.remove('shake'); void msg.offsetWidth; msg.classList.add('shake');
        stage.querySelector('.pa-cklist, .pa-quiz, .pa-fields, .pa-temas')?.classList.add('pa-attn');
        setTimeout(() => stage.querySelector('.pa-attn')?.classList.remove('pa-attn'), 900);
        return;
      }
      if (st.tela === TELAS.length - 1) {
        if (!st.concluida && !teste) { st.concluida = Date.now(); save(true); }
        return irBanco(a, load);
      }
      st.max = Math.max(st.max, st.tela + 1);
      ir(st.tela + 1, 1);
    });
    root.querySelector('.pa-doc-tog').addEventListener('click', (e) => {
      const open2 = docAside.classList.toggle('open');
      e.currentTarget.setAttribute('aria-expanded', String(open2));
    });
    // sair da tela: tira a classe do corpo
    const off = () => { if (!location.hash.startsWith(`#informatica/pratica-${cod}`)) { document.body.classList.remove('pa-on'); removeEventListener('hashchange', off); } };
    addEventListener('hashchange', off);
    const tBtn = root.querySelector('[data-teste]');
    const marcaTeste = () => {
      root.classList.toggle('teste', teste);
      if (!tBtn) return;
      tBtn.setAttribute('aria-pressed', String(teste));
      tBtn.querySelector('span').textContent = teste ? 'Modo teste · nada é salvo' : 'Modo teste';
    };
    tBtn?.addEventListener('click', () => {
      teste = !teste;
      try { teste ? sessionStorage.setItem(tKey, '1') : sessionStorage.removeItem(tKey); } catch {}
      st = teste ? novo() : prog(cod);
      marcaTeste(); drawStage(1);
      typeof toast === 'function' && toast(teste ? 'Modo teste ligado: começa do zero, todas as telas abertas e nada é salvo.' : 'Modo teste desligado: voltou o seu progresso.');
    });
    root.querySelector('[data-recomecar]')?.addEventListener('click', () => { st = novo(); drawStage(-1); });
    marcaTeste();
    drawStage(1);
  }

  window.HC_praticas = { ATIVIDADES, section, open, carregar, progresso: prog, util: { ativ, liberar, esc, fmt, nome, primeiro, I, MOEDA, uid, sha, SENHA, irBanco } };
})();
