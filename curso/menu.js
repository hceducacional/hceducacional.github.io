/* =========================================================
   PLATAFORMA DE INFORMÁTICA — tela de seleção (como o menu de um jogo de dança)
   É a primeira tela de #informatica (só no computador). Fundo branco com quadradinhos coloridos,
   um grupo de personagens em cima de blocos coloridos e três botões largos embaixo.
   Cada botão tem o seu grupo: passar o mouse ou usar ← → troca o botão e os personagens.
   Clique (ou Enter) não vai direto: abre a tela de "carregando" com os personagens daquele botão
   e só depois leva ao lugar (módulos, progresso ou loja).
   ========================================================= */
(() => {
  const IMG = 'assets/menu-info/';
  /* OPÇÕES (da esquerda para a direita). Para trocar personagens, mude "chars":
     [arquivo em assets/menu-info, x (centro, % da largura do palco), altura (% da altura do palco), camada (maior = na frente)]
     rects: as cores dos três blocos atrás dos personagens (esquerda, meio, direita).
     deco: ícones 3D flutuando dos lados: [arquivo, x %, y %, largura (% da largura do palco), giro em graus] */
  const OPTS = [
    { id: 'progresso', go: '#informatica/progresso', t: 'Progresso', d: 'Medalhas, XP e tudo o que você já concluiu', ico: 'chart',
      g1: '#ffb444', g2: '#ff6a3d', rects: ['#ffd166', '#ff8a3d', '#ff5d73'],
      chars: [['aluno-celular.webp', 36, 92, 1], ['progresso.webp', 50, 100, 3], ['perfil.webp', 64, 93, 2]],
      deco: [['ico-pasta.webp', 10, 18, 9, -12], ['ico-estrela.webp', 17, 58, 7, 10], ['ico-social.webp', 88, 14, 9, 8], ['ico-pizza.webp', 84, 56, 7, -8]] },
    { id: 'curso', go: '#informatica/cursos', t: 'Informática', d: 'Módulos, lições e minijogos: bora virar mestre!', ico: 'play', logo: true,
      g1: '#5b21b6', g2: '#a855f7', rects: ['#22d3ee', '#a855f7', '#ff5d8f'],
      chars: [['p-duda-torcida.webp', 23, 87, 1], ['p-glitch-07.webp', 36, 97, 3], ['p-lia-tablet.webp', 50, 100, 5],
        ['p-theo-vr.webp', 64, 96, 3], ['p-diretor-neon.webp', 77.5, 86, 1]],
      deco: [['ico-raio.webp', 3, 22, 5, -8], ['ico-estrela.webp', 4, 64, 6, 12], ['ico-botoes.webp', 96, 18, 8, 6], ['ico-social.webp', 97, 60, 7, -6]] },
    { id: 'loja', go: '#informatica/loja', t: 'Loja', d: 'Troque seu Saldo HC por personagens e avatares', ico: 'bag',
      g1: '#38bdf8', g2: '#2563eb', rects: ['#f472b6', '#3b82f6', '#facc15'],
      chars: [['aluna-cabelo.webp', 36, 92, 1], ['progresso-sel.webp', 50, 100, 3], ['perfil-sel.webp', 64, 94, 2]],
      deco: [['ico-moeda.webp', 11, 16, 8, -10], ['ico-coracoes.webp', 15, 56, 10, 4], ['ico-raio.webp', 88, 14, 6, 0], ['ico-botoes.webp', 86, 56, 11, -6]] },
  ];
  const START = 1; // botão escolhido na entrada (o do meio)
  const LOAD_MS = 5000; // tempo da tela de carregando antes de abrir o lugar

  /* as cores dos cenários das lições (curso/licao.js e curso/progresso.js usam daqui) */
  const SCENES = [
    { b: '14 32 46', a1: '45 212 191', a2: '139 92 246', a3: '34 211 238' },
    { b: '12 26 60', a1: '59 130 246', a2: '6 182 212', a3: '99 102 241' },
    { b: '50 18 42', a1: '244 63 94', a2: '245 158 11', a3: '168 85 247' },
    { b: '26 16 62', a1: '168 85 247', a2: '236 72 153', a3: '59 130 246' },
    { b: '34 24 58', a1: '192 132 252', a2: '129 140 248', a3: '240 171 252' },
    { b: '46 20 26', a1: '251 113 133', a2: '251 146 60', a3: '250 204 21' },
    { b: '16 20 38', a1: '56 189 248', a2: '167 139 250', a3: '244 114 182' },
  ];

  const SVG = (p, w = 2.4) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const ICO = {
    chart: SVG('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    play: SVG('<rect x="2.5" y="4" width="19" height="13" rx="2.5"/><path d="M8 21h8M12 17v4M10.2 8.2v4.6l4-2.3z"/>'),
    bag: SVG('<path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>'),
  };
  const LOGO = (cls) => `<img class="${cls}" src="assets/plataforma-informatica.webp" width="900" height="184" alt="Plataforma de Informática" draggable="false" decoding="async">`;
  const BELL_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a6 6 0 0 0-6 6v3.6l-1.7 3.1A1 1 0 0 0 5.2 16h13.6a1 1 0 0 0 .9-1.3L18 11.6V8a6 6 0 0 0-6-6Z"/><path d="M9.5 18a2.5 2.5 0 0 0 5 0Z"/></svg>';

  /* NOVIDADES: o aviso no alto, à esquerda, alterna entre estes itens (o sino mostra quantos são).
     Para anunciar algo novo, acrescente uma linha: tag (etiqueta), t (título), d (detalhe), go (para onde leva) e as cores c1/c2. */
  const NEWS = [
    { tag: 'Novo curso', t: 'Informática do Zero', d: '8 disciplinas, do básico ao avançado', go: '#informatica/cursos', c1: '#f7154c', c2: '#ff8f4e' },
    { tag: 'Nova disciplina', t: 'Introdução à Informática', d: '9 aulas e uma avaliação para começar', go: '#informatica/disciplina-d1', c1: '#2563eb', c2: '#38bdf8' },
    { tag: 'Nova disciplina', t: 'Sistema Operacional Windows', d: 'Pastas, arquivos, janelas e atalhos', go: '#informatica/disciplina-d2', c1: '#0ea5e9', c2: '#22d3ee' },
    { tag: 'Nova disciplina', t: 'Word e Excel', d: 'Textos formatados e planilhas com fórmulas', go: '#informatica/disciplina-d3', c1: '#059669', c2: '#34d399' },
    { tag: 'Nova disciplina', t: 'Internet e Segurança Digital', d: 'Navegue, pesquise e se proteja de golpes', go: '#informatica/disciplina-d5', c1: '#7c3aed', c2: '#c084fc' },
    { tag: 'Novos personagens', t: 'Glitch 07, Lia, Theo e mais', d: 'Cada um com um poder novo na loja', go: '#informatica/loja', c1: '#c026d3', c2: '#22d3ee' },
    { tag: 'Novidade', t: 'Loja de itens', d: 'Troque seu Saldo HC por avatares e personagens', go: '#informatica/loja', c1: '#1d56d6', c2: '#2fd6ec' },
  ];
  const NEWS_MS = 5000; // tempo de cada novidade no aviso

  let run = 0; // cada abertura da tela ganha um número; timers antigos se calam

  /* quadradinhos coloridos em túnel: todos nascem no centro, pequenos, e voam para as bordas
     crescendo (--ax/--ay = direção de saída; --t = duração; --dl = atraso negativo: o túnel já está em andamento quando aparece).
     Só começam quando os personagens já pararam (classe .conf, posta em start()) */
  const CONF_CORES = ['#a78bfa', '#38bdf8', '#fbbf24', '#f472b6', '#34d399', '#fb923c', '#22d3ee', '#c4b5fd'];
  function confetti(n, seed) {
    let s = seed;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: n }, (_, k) => {
      const big = r() < .3, sz = big ? 22 + r() * 22 : 7 + r() * 12;
      const a = (k / n + r() * .08) * Math.PI * 2, t = 22 + r() * 8;
      return `<i style="--ax:${Math.cos(a).toFixed(3)};--ay:${Math.sin(a).toFixed(3)};--s:${sz.toFixed(0)}px;--c:${CONF_CORES[k % CONF_CORES.length]};--o:${(big ? .25 + r() * .25 : .5 + r() * .45).toFixed(2)};--b:${big ? (2 + r() * 3).toFixed(1) : 0}px;--r:${(r() * 90).toFixed(0)}deg;--t:${t.toFixed(1)}s;--dl:${(-r() * t).toFixed(1)}s"></i>`;
    }).join('');
  }
  const v = () => `?v=${window.HC_V || ''}`;
  const charsHTML = (o, cls) => o.chars.map(([src, x, h, z], k) => {
    const n = Math.abs(x - 50) / 12; // os do meio entram primeiro
    return `<span class="${cls}" style="--x:${x};--jh:${h};--z:${z};--n:${n.toFixed(2)};--jk:${k}"><img src="${IMG}${src}${v()}" alt="" draggable="false" decoding="async"></span>`;
  }).join('');

  /* saudação no pé da tela */
  function hello() {
    const p = typeof auth !== 'undefined' ? (auth.profile || (auth.user ? { email: auth.user.email, name: typeof meName === 'function' ? meName() : '' } : null)) : null;
    const foto = window.HC_loja ? window.HC_loja.avatar(p || { name: '?' }, 'jm-hi-av') : typeof userAvatar === 'function' ? userAvatar(p || { name: '?' }, 'jm-hi-av') : '';
    const nome = String(p?.name || '').trim().split(/\s+/)[0];
    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    return `<div class="jm-hi">${foto}<span><b>Bem-vindo${nome ? ', ' + esc(nome) : ''}!</b><em>Pronto para se tornar mestre da informática?</em></span></div>`;
  }

  /* ONLINE AGORA: no alto, à direita. Um globo da Terra girando devagar, com as pessoas online
     "pousadas" nele: foto num círculo, avatar da loja sem círculo (só a figurinha) e, sem nenhum dos dois,
     as iniciais num círculo. O número conta até o total (você incluído). Atualiza ao vivo (curso/online.js). */
  const ON_FOTOS = 6;
  const PINS = [[50, 30], [24, 58], [75, 56], [49, 77], [79, 24], [21, 27]]; // onde cada pessoa aparece no globo (% do globo)
  const onEsc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const onFirst = (n) => String(n || 'Aluno').trim().split(/\s+/)[0];
  const onIni = (n) => { const w = String(n || '?').trim().split(/\s+/); return onEsc(((w[0]?.[0] || '?') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase()); };
  const onAva = (p, eu) => {
    const L = window.HC_loja, it = L ? (eu ? L.equipped('avatar') : p?.av && L.find(p.av)) : null;
    if (it?.img) return `<img class="jm-pin-fig" src="${onEsc(it.img)}" alt="" draggable="false" decoding="async">`; // avatar da loja: sem círculo
    if (it) return `<span class="jm-pin-av">${L.avatarSVG(it)}</span>`;
    if (p?.foto) return typeof avatarHTML === 'function'
      ? avatarHTML({ name: p.nome || '?', image: p.foto, focus: p.focus || '' }, 'jm-pin-av')
      : `<span class="jm-pin-av"><img src="${onEsc(p.foto)}" alt=""></span>`;
    return `<span class="jm-pin-av jm-pin-ini">${onIni(p?.nome)}</span>`;
  };
  const pad2 = (n) => String(Math.max(0, n)).padStart(2, '0');
  function onlineHTML() {
    return `<aside class="ifm-on jm-on" role="status" aria-live="polite" aria-label="Pessoas online agora na plataforma">
        <span class="jm-globe" aria-hidden="true">
          <span class="jm-gl-ball"><span class="jm-gl-map"></span><i class="jm-gl-shade"></i></span>
          <span class="jm-gl-pins"></span>
        </span>
        <span class="ifm-on-body">
          <span class="ifm-on-live">Ao vivo</span>
          <strong class="ifm-on-t"><b class="jm-on-n">00</b> <span>conectando…</span></strong>
          <em class="ifm-on-sub">Vendo quem está na plataforma</em>
        </span>
      </aside>`;
  }
  function loadOnline() {
    if (window.HC_online) return Promise.resolve();
    return new Promise((ok, fail) => {
      const sc = Object.assign(document.createElement('script'), { src: `curso/online.js?v=${window.HC_V || ''}` });
      sc.onload = ok; sc.onerror = fail; document.body.append(sc);
    });
  }
  /* liga o quadro: chamado quando a animação de entrada termina */
  function onlineStart(stage, alive, reduce) {
    const box = stage.querySelector('.ifm-on'); if (!box) return;
    const num = box.querySelector('.jm-on-n'), tit = box.querySelector('.ifm-on-t span'), sub = box.querySelector('.ifm-on-sub'), stack = box.querySelector('.jm-gl-pins');
    let shown = 0, first = true, stop = null, raf = 0;
    const seen = new Set();
    const count = (to) => {
      cancelAnimationFrame(raf);
      const from = shown; shown = to;
      if (reduce || from === to) { num.textContent = pad2(to); return; }
      const t0 = performance.now(), D = first ? 1100 : 600;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
        num.textContent = pad2(Math.round(from + (to - from) * e));
        if (k < 1) raf = requestAnimationFrame(step);
        else if (!first) { box.classList.remove('bump'); void box.offsetWidth; box.classList.add('bump'); }
      };
      raf = requestAnimationFrame(step);
    };
    const paint = ({ peers, me, status }) => {
      if (!alive()) return stop?.();
      const n = peers.length + 1, solo = !peers.length, erro = status === 'erro';
      box.classList.toggle('solo', solo); box.classList.toggle('off', erro);
      count(n);
      tit.textContent = n === 1 ? 'pessoa online agora' : 'pessoas online agora';
      const nomes = peers.map((p) => onEsc(onFirst(p.nome)));
      sub.innerHTML = erro ? 'Sem conexão ao vivo. Tentando de novo…'
        : solo ? 'Só você por aqui agora. <b>Bons estudos!</b>'
        : n === 2 ? `Você e <b>${nomes[0]}</b> estão estudando`
        : n === 3 ? `Você, <b>${nomes[0]}</b> e <b>${nomes[1]}</b> estão estudando`
        : `Você, <b>${nomes[0]}</b>, <b>${nomes[1]}</b> e mais ${n - 3} estudando`;
      const gente = [me, ...peers].filter(Boolean), fotos = gente.slice(0, ON_FOTOS), resto = gente.length - fotos.length;
      stack.innerHTML = fotos.map((p, i) => {
        const [x, y] = solo ? [50, 46] : PINS[i];
        return `<span class="jm-pin${seen.has(p.id) ? '' : ' new'}${solo ? ' solo' : ''}" style="--x:${x}%;--y:${y}%;--i:${i}" title="${onEsc(i === 0 ? 'Você' : p.nome)}">${solo ? '<i></i><i></i>' : ''}${onAva(p, i === 0)}</span>`;
      }).join('') + (resto > 0 ? `<span class="jm-pin-more">+${resto}</span>` : '');
      fotos.forEach((p) => seen.add(p.id));
      box.setAttribute('aria-label', solo ? 'Online agora: só você na plataforma' : `Online agora: ${n} pessoas na plataforma`);
      first = false;
    };
    loadOnline().then(() => {
      if (!alive()) return;
      box.classList.add('show');
      // o número começa a contar quando o cartão termina de entrar
      setTimeout(() => { if (alive()) stop = window.HC_online.watch(paint); }, reduce ? 0 : 450);
    }).catch(() => box.remove());
  }

  function render(view) {
    const id = ++run;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    view.innerHTML = `
    <section class="ifm jm${reduce ? ' still' : ''}" aria-label="Plataforma de Informática">
      <div class="jm-conf" aria-hidden="true">${confetti(46, 7)}</div>
      <div class="jm-stage" aria-hidden="true">
        <div class="jm-rects"><i class="jm-r jm-r1"></i><i class="jm-r jm-r2"></i><i class="jm-r jm-r3"></i></div>
        ${OPTS.map((o) => `<div class="jm-grp jm-g-${o.id}">
          <div class="jm-deco">${o.deco.map(([src, x, y, w, r], n) => `<i class="jm-dc" style="--x:${x}%;--y:${y}%;--w:${w}%;--r:${r}deg;--n:${n}"><img src="${IMG}${src}${v()}" alt="" draggable="false" decoding="async"></i>`).join('')}</div>
          ${charsHTML(o, 'jm-ch')}
        </div>`).join('')}
      </div>
      <div class="jm-btns" role="listbox" aria-label="Escolha uma opção">
        ${OPTS.map((o, k) => `
        <button class="jm-btn" type="button" role="option" aria-selected="false" data-k="${k}" style="--g1:${o.g1};--g2:${o.g2}" aria-label="${o.t}: ${o.d}">
          ${o.logo ? LOGO('jm-bt-logo') : `<span class="jm-bt-ico" aria-hidden="true">${ICO[o.ico]}<i></i><i></i><i></i></span>
          <span class="jm-bt-txt"><b>${o.t}</b><small>${o.d}</small></span>`}
        </button>`).join('')}
      </div>
      <footer class="jm-bar">
        ${hello()}
        <span class="jm-keys" aria-hidden="true">
          <span><kbd class="k1">${SVG('<path d="m15 5-7 7 7 7"/>', 3)}</kbd><kbd class="k1">${SVG('<path d="m9 5 7 7-7 7"/>', 3)}</kbd>Escolher</span>
          <span><kbd class="k2">Enter ${SVG('<path d="M20 5v6a4 4 0 0 1-4 4H5"/><path d="m9 10-5 5 5 5"/>', 3)}</kbd>Entrar</span>
        </span>
      </footer>
      <div class="ifm-news" role="region" aria-label="Novidades da plataforma">
        <span class="ifm-bell" aria-hidden="true">${BELL_SVG}<i>${NEWS.length}</i></span>
        <button class="ifm-news-card" type="button">
          <span class="ifm-news-top"><b class="ifm-news-tag"></b><em class="ifm-news-n"></em></span>
          <span class="ifm-news-txt" aria-live="polite"></span>
          <span class="ifm-news-go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></span>
          <span class="ifm-news-bars" aria-hidden="true">${NEWS.map(() => '<i><b></b></i>').join('')}</span>
        </button>
      </div>
      ${onlineHTML()}
    </section>`;

    const stage = view.querySelector('.ifm');
    const btns = [...stage.querySelectorAll('.jm-btn')];
    const grps = [...stage.querySelectorAll('.jm-grp')];
    const rects = [...stage.querySelectorAll('.jm-r')];
    const alive = () => id === run && stage.isConnected;
    let sel = -1, ready = false, leaving = false;

    /* escolhe um botão: ele acende, os blocos trocam de cor e o grupo de personagens troca */
    const select = (k, focus) => {
      if (leaving || k === sel || k < 0 || k >= OPTS.length) return;
      sel = k;
      btns.forEach((b, j) => { b.classList.toggle('sel', j === k); b.setAttribute('aria-selected', j === k); });
      grps.forEach((g, j) => g.classList.toggle('on', j === k));
      OPTS[k].rects.forEach((c, j) => rects[j].style.setProperty('--c', c));
      stage.style.setProperty('--g1', OPTS[k].g1); stage.style.setProperty('--g2', OPTS[k].g2);
      rects.forEach((r) => { r.classList.remove('bump'); void r.offsetWidth; r.classList.add('bump'); });
      if (focus) btns[k].focus({ preventScroll: true });
    };

    /* entra: primeiro a tela de carregando com os personagens do botão, depois o lugar */
    const go = (k) => {
      if (leaving) return;
      select(k); leaving = true;
      const o = OPTS[k], b = btns[k].getBoundingClientRect(), s = stage.getBoundingClientRect();
      const ld = document.createElement('div');
      ld.className = 'jm-load'; ld.setAttribute('role', 'status');
      ld.style.cssText = `--g1:${o.g1};--g2:${o.g2};--cx:${(b.left + b.width / 2 - s.left).toFixed(0)}px;--cy:${(b.top + b.height / 2 - s.top).toFixed(0)}px;--ms:${reduce ? 600 : LOAD_MS}ms`;
      ld.innerHTML = `
        <div class="jm-ld-chars" aria-hidden="true">${charsHTML(o, 'jm-lc')}</div>
        <div class="jm-ld-info">
          <span class="jm-ld-ico" aria-hidden="true">${ICO[o.ico]}</span>
          <span class="jm-ld-txt"><small>Entrando em</small>${o.logo ? LOGO('jm-ld-logo') : `<strong>${o.id === 'loja' ? 'Loja de itens' : o.t}</strong>`}</span>
          <span class="jm-ld-load"><em>Carregando<i>.</i><i>.</i><i>.</i></em><span class="jm-ld-bar"><i></i></span></span>
        </div>`;
      stage.append(ld);
      stage.classList.add('leave');
      setTimeout(() => { if (alive()) location.hash = o.go; }, reduce ? 600 : LOAD_MS);
    };

    btns.forEach((b, k) => {
      b.addEventListener('pointerenter', (e) => { if (ready && e.pointerType === 'mouse') select(k); });
      b.addEventListener('focus', () => { if (ready) select(k); });
      b.addEventListener('click', () => go(k));
    });

    /* aviso de novidades: alterna sozinho a cada NEWS_MS (pausa com o mouse em cima); clicar abre a novidade da vez */
    const news = stage.querySelector('.ifm-news'), nCard = news.querySelector('.ifm-news-card');
    const nTxt = news.querySelector('.ifm-news-txt'), nTag = news.querySelector('.ifm-news-tag'), nNum = news.querySelector('.ifm-news-n');
    const nBars = [...news.querySelectorAll('.ifm-news-bars i')];
    let ni = -1, nTimer = 0;
    const showNews = (k) => {
      if (!alive()) return;
      ni = (k + NEWS.length) % NEWS.length;
      const n = NEWS[ni];
      nTag.textContent = n.tag; nNum.textContent = `${ni + 1} de ${NEWS.length}`;
      news.style.setProperty('--c1', n.c1); news.style.setProperty('--c2', n.c2);
      nTxt.querySelector('span:not(.out)')?.classList.add('out');
      setTimeout(() => nTxt.querySelector('.out')?.remove(), 380);
      const el = document.createElement('span');
      el.innerHTML = `<strong>${n.t}</strong><small>${n.d}</small>`;
      nTxt.appendChild(el);
      nCard.setAttribute('aria-label', `Novidade: ${n.t}. ${n.d}`);
      nBars.forEach((b, j) => { b.className = j < ni ? 'done' : ''; });
      void nBars[ni].offsetWidth; nBars[ni].className = 'on';
      clearTimeout(nTimer);
      if (!reduce) nTimer = setTimeout(() => { if (alive() && !news.matches(':hover')) showNews(ni + 1); }, NEWS_MS);
    };
    news.addEventListener('mouseleave', () => { if (alive() && !reduce) { clearTimeout(nTimer); nTimer = setTimeout(() => showNews(ni + 1), 1200); } });
    showNews(0);
    nCard.addEventListener('click', () => {
      if (leaving) return;
      const to = NEWS[ni].go, k = OPTS.findIndex((o) => o.go === to);
      if (k >= 0) return go(k); // módulos, progresso e loja passam pela tela de carregando
      leaving = true; stage.classList.add('leave');
      setTimeout(() => { if (alive()) location.hash = to; }, reduce ? 0 : 450);
    });

    const onKey = (e) => {
      if (!alive()) return document.removeEventListener('keydown', onKey);
      if (e.target.closest?.('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault(); ready = true;
        select(Math.max(0, Math.min(OPTS.length - 1, (sel < 0 ? START : sel) + (e.key === 'ArrowLeft' ? -1 : 1))), true);
      } else if (e.key === 'Enter' && !e.target.closest?.('button:not(.jm-btn), a')) {
        e.preventDefault(); go(sel < 0 ? START : sel);
      }
    };
    document.addEventListener('keydown', onKey);

    /* entrada: espera as imagens (no máx. 1,2 s); os blocos crescem, o grupo do meio entra,
       os botões sobem e depois chegam as novidades e o "online agora" */
    select(START);
    const start = () => {
      if (!alive()) return;
      stage.classList.add('in', 'has-sel');
      setTimeout(() => { if (alive()) ready = true; }, reduce ? 0 : 700);
      setTimeout(() => { if (alive()) stage.classList.add('conf'); }, reduce ? 0 : 1100); // partículas só depois dos personagens parados
      setTimeout(() => { if (alive() && !leaving) onlineStart(stage, alive, reduce); }, reduce ? 0 : 900);
    };
    if (reduce) return start();
    const imgs = [...stage.querySelectorAll('.jm-g-curso img')];
    Promise.race([
      Promise.all(imgs.map((i) => (i.decode ? i.decode().catch(() => {}) : null))),
      new Promise((r) => setTimeout(r, 1200)),
    ]).then(start);
    // os outros grupos e as telas de carregando vêm em segundo plano, para a troca ficar instantânea
    setTimeout(() => stage.querySelectorAll('.jm-grp:not(.jm-g-curso) img').forEach((i) => i.decode?.().catch(() => {})), 1500);
  }

  window.HC_menu = { render, SCENES };
})();
