/* =========================================================
   JC-01 "Overclock Match" — a parte visual (tela de carregamento, menu, mapa,
   tabuleiro, especiais, vitória e derrota). As regras ficam em combo-motor.js
   e as fases em combo-fases.js.

   Pontuação: na escala de 13.000 do site (5 estrelas a cada 2.000, Superstar em 11.000
   e Megastar em 12.000). As estrelas rendem moedas do Saldo HC na hora
   em que acendem no arco (7,00 cada, +6,57 no Superstar e +8,00 no Megastar: até 49,57 por
   partida); as moedas descem girando até o saldo, embaixo no centro.
   Reforços pagos com o Saldo HC: Martelo de Debug, Embaralhar e +5 jogadas (quando acabam).
   ========================================================= */
(() => {
  const Mo = window.HC_comboMotor, { FASES, ZONAS } = window.HC_comboFases;
  const COD = 'JC-01', MOEDAS = 49.57;
  const POR_ESTRELA = 7, SUPERSTAR = 6.57, MEGASTAR = 8; // 5 × 7,00 + 6,57 + 8,00 = 49,57
  const moedasDe = (p) => { const st = STAR_AT.filter((t) => p >= t).length, rk = p >= MEGA_AT ? 2 : p >= SUPER_AT ? 1 : 0; return Math.round((st * POR_ESTRELA + (rk >= 1 ? SUPERSTAR : 0) + (rk >= 2 ? MEGASTAR : 0)) * 100) / 100; };
  /* facilidade: a barra enche mais rápido que a do robô de calibragem (teto × FACIL) */
  const FACIL = .62;
  const PTS_MAX = 13000, STAR_AT = [2000, 4000, 6000, 8000, 10000], SUPER_AT = 11000, MEGA_AT = 12000;
  const PRECO = { martelo: 12, embaralhar: 8, mais5: 25 };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmtC = (v) => (window.HC_cashFmt ? window.HC_cashFmt(v) : (+v).toFixed(2).replace('.', ','));
  const fmtP = (v) => Math.round(v).toLocaleString('pt-BR');
  const starsOf = (p) => STAR_AT.filter((t) => p >= t).length;
  /* posição na barra: as 5 estrelas, o Superstar e o Megastar com o mesmo espaço entre si */
  const MARCAS = [0, ...STAR_AT, SUPER_AT, MEGA_AT];
  /* ponto do arco (0 a 100% da esquerda para a direita), em % da caixa do arco */
  const arcXY = (pct) => { const a = Math.PI * (1 - pct / 100); return [(100 + 90 * Math.cos(a)) / 2, 100 - 90 * Math.sin(a)]; };
  const barPct = (p) => { if (p >= MEGA_AT) return 100; const i = MARCAS.findIndex((t) => t > p) - 1; const k = (p - MARCAS[i]) / (MARCAS[i + 1] - MARCAS[i]); return ((i + k) / (MARCAS.length - 1)) * 100; };
  const rankOf = (p) => (p >= MEGA_AT ? 'mega' : p >= SUPER_AT ? 'super' : '');
  const COIN = 'assets/moeda/moeda.webp';

  /* as peças: nome, cores do brilho e o desenho (traço branco, 40×40) */
  const PECAS = [
    { nome: 'Cartão de memória', c1: '#ff6b6b', c2: '#c81e1e', d: '<rect x="8" y="5" width="24" height="30" rx="4"/><circle cx="20" cy="17" r="7"/><circle cx="20" cy="17" r="1.5" fill="#fff"/><path d="M26.5 27 21.5 19"/><circle cx="13" cy="30" r="1.3" fill="#fff"/>' },
    { nome: 'Cursor', c1: '#60a5fa', c2: '#1d4ed8', d: '<rect x="11" y="5" width="18" height="30" rx="9"/><path d="M20 5v10M11 15h18"/><rect x="18.6" y="8" width="2.8" height="5" rx="1.4" fill="#fff" stroke="none"/>' },
    { nome: 'Chip', c1: '#4ade80', c2: '#15803d', d: '<rect x="11" y="11" width="18" height="18" rx="2.5"/><rect x="16" y="16" width="8" height="8" rx="1"/><path d="M15 6v5M20 6v5M25 6v5M15 29v5M20 29v5M25 29v5M6 15h5M6 20h5M6 25h5M29 15h5M29 20h5M29 25h5"/>' },
    { nome: 'Pendrive', c1: '#fdba3c', c2: '#d97706', d: '<rect x="12.5" y="14" width="15" height="21" rx="3.5"/><rect x="15" y="5" width="10" height="9" rx="1.2"/><path d="M18 8.5h1M21 8.5h1M17 22h6"/>' },
    { nome: 'Disquete', c1: '#c084fc', c2: '#7e22ce', d: '<path d="M8.5 6.5h19l5 5v21a1.5 1.5 0 0 1-1.5 1.5h-22A1.5 1.5 0 0 1 7.5 32.5v-25a1 1 0 0 1 1-1Z"/><path d="M13 6.5v8h12v-8M21.5 9v3"/><rect x="12" y="21" width="16" height="13" rx="1"/>' },
    { nome: 'Monitor', c1: '#22d3ee', c2: '#0e7490', d: '<rect x="5" y="7" width="30" height="20" rx="3"/><path d="M15.5 34h9M20 27v7"/><path d="M10 21l5-5 4 4 6-7" stroke-width="2.4"/>' },
  ];
  const ARQ = '<path d="M5 12a2.5 2.5 0 0 1 2.5-2.5h7.5l3 3h14.5A2.5 2.5 0 0 1 35 15v15.5a2.5 2.5 0 0 1-2.5 2.5h-25A2.5 2.5 0 0 1 5 30.5Z"/><path d="M20 16.5v11M15 23l5 5 5-5"/>';
  const NUVEM = '<path d="M12.5 30.5a7 7 0 0 1-1.2-13.9 9.5 9.5 0 0 1 18.4-2.2 7.8 7.8 0 0 1 .8 16.1Z"/><path d="M15 24h10M20 19v10" stroke-width="2.6"/>';
  const svgP = (d) => `<svg viewBox="0 0 40 40" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  /* as peças em 3D (assets/jogos/combo/p0…p5.webp, feitas a partir dos desenhos do Canva) */
  const IMG3D = (t) => `assets/jogos/combo/p${t}.webp`;
  const pecaImg = (t) => `<img class="cd-3d" src="${IMG3D(t)}" alt="" draggable="false">`;
  const pecaSvg = (p) => (p.t === 'f' ? svgP(ARQ) : p.s === 'c' ? svgP(NUVEM) : pecaImg(p.t));
  const ICO = {
    x: '<path d="M6 6l12 12M18 6 6 18"/>', back: '<path d="M15 18l-6-6 6-6"/>', pause: '<path d="M9 5v14M15 5v14"/>',
    play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" stroke="none"/>',
    star: '<path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" fill="currentColor" stroke="none"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    som: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    mudo: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
    ajuda: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01"/>',
    martelo: '<path d="M14 6l4 4M5 19l8.5-8.5M12 4.5l2-2 7.5 7.5-2 2zM9.5 8l5 5"/>',
    embaralhar: '<path d="M4 7h3c4 0 6 10 10 10h3M17 14l3 3-3 3M4 17h3c1.6 0 2.8-1.5 3.8-3.5M13.2 9.5C14.2 8 15.4 7 17 7h3M17 4l3 3-3 3"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/>',
    mapa: '<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
  };
  const ico = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
  const OBJ_ICO = {
    pontos: svgP('<path d="M20 6l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4L20 27.5 11.6 32l1.6-9.4L6.4 16l9.4-1.4z"/>'),
    listras: svgP('<rect x="6" y="6" width="28" height="28" rx="7"/><path d="M6 16h28M6 24h28"/>'),
    sobrecarga: svgP('<circle cx="20" cy="20" r="13"/><path d="M22 9l-6 12h8l-6 11" stroke-width="2.6"/>'),
    nuvem: svgP(NUVEM),
    virus: svgP('<circle cx="20" cy="20" r="8"/><path d="M20 6v6M20 28v6M6 20h6M28 20h6M10 10l4 4M26 26l4 4M10 30l4-4M26 14l4-4"/><circle cx="17" cy="18" r="1.4" fill="#fff"/><circle cx="23" cy="21" r="1.4" fill="#fff"/>'),
    blocos: svgP('<rect x="6" y="8" width="28" height="24" rx="3"/><path d="M6 16h28M6 24h28M15 8v8M26 16v8M15 24v8"/><path d="M22 10l-3 5 4 3-3 5" stroke="#fde047"/>'),
    arquivos: svgP(ARQ),
  };
  const objIco = (it) => (it.k[0] === 'p' && it.k !== 'pontos' ? `<span class="cd-oi pc3d">${pecaImg(it.t)}</span>` : `<span class="cd-oi ${it.k}">${OBJ_ICO[it.k]}</span>`);
  const OBJ_TXT = { pontos: 'Faça os pontos', listras: 'Crie Varreduras', sobrecarga: 'Crie Sobrecargas', nuvem: 'Crie Nuvens', virus: 'Limpe os vírus', blocos: 'Quebre os blocos', arquivos: 'Baixe os arquivos' };
  const PLURAL = ['cartões', 'cursores', 'chips', 'pendrives', 'disquetes', 'monitores'];
  const objTxt = (it) => (it.k[0] === 'p' && it.k !== 'pontos' ? `Junte ${PLURAL[it.t]}` : OBJ_TXT[it.k]);

  /* ---------- sons curtinhos (Web Audio, sem arquivos) ---------- */
  let somOn = true; try { somOn = localStorage.getItem('cd-som') !== '0'; } catch {}
  let ac = null;
  const tom = (f, d = .09, tipo = 'sine', vol = .06, quando = 0) => {
    if (!somOn) return;
    try {
      ac ||= new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime + quando, o = ac.createOscillator(), g = ac.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
    } catch {}
  };
  const SOM = {
    pop: (n) => tom(420 + n * 70, .1, 'triangle', .05),
    troca: () => tom(300, .06, 'sine', .035),
    erro: () => { tom(180, .12, 'square', .03); },
    esp: () => { tom(520, .18, 'sawtooth', .03); tom(780, .2, 'triangle', .03, .05); },
    boom: () => { tom(90, .3, 'square', .05); tom(140, .25, 'sawtooth', .03, .03); },
    vitoria: () => [523, 659, 784, 1047].forEach((f, i) => tom(f, .22, 'triangle', .06, i * .12)),
    moeda: () => { tom(1320, .08, 'square', .025); tom(1760, .12, 'square', .02, .06); },
    estrela: (i) => tom(660 + i * 110, .16, 'triangle', .05),
  };
  const vibra = (ms) => { try { navigator.vibrate?.(ms); } catch {} };

  /* =========================================================
     App: uma tela por vez dentro do "aparelho"
     ========================================================= */
  function open(view) {
    const J = window.HC_jogos;
    view.innerHTML = `<div class="cd-root" id="cd-root"><div class="cd-dev" id="cd-dev"></div></div>`;
    const root = view.querySelector('#cd-root'), dev = root.querySelector('#cd-dev');
    document.body.classList.add('cd-open');
    let vivo = true, timers = [];
    const later = (fn, ms) => { const t = setTimeout(() => vivo && fn(), ms); timers.push(t); return t; };
    const sair = () => { vivo = false; timers.forEach(clearTimeout); document.body.classList.remove('cd-open'); jogo?.stop(); };
    window.addEventListener('hashchange', sair, { once: true });
    const saldo = () => window.HC_cash?.get().saldo || 0;
    const prog = () => J.progresso(COD).f;
    const liberada = () => { const f = prog(); let n = 1; while (n <= FASES.length && f[n]) n++; return Math.min(n, FASES.length); };
    const totalEstrelas = () => Object.values(prog()).reduce((s, v) => s + starsOf(v), 0);
    let jogo = null;

    const tela = (html, cls) => {
      dev.innerHTML = `<section class="cd-scr ${cls}">${html}</section>`;
      return dev.firstElementChild;
    };
    const flutuantes = (n = 14) => Array.from({ length: n }, (_, i) => {
      const t = i % 6;
      return `<i class="cd-fl img" style="--x:${(i * 37) % 100}%;--d:${7 + (i % 5) * 1.7}s;--dl:${-(i * 1.3)}s;--s:${.6 + (i % 4) * .18}">${pecaImg(t)}</i>`;
    }).join('');
    /* logo "Overclock Match": OVERCLOCK em itálico pesado com linhas de velocidade e um raio,
       e MATCH numa placa com as peças 3D ao lado */
    const logoOC = (big) => `
        <div class="oc-logo${big ? ' big' : ''}" role="img" aria-label="Overclock Match">
          <div class="oc-top"><i class="oc-speed" aria-hidden="true"><b></b><b></b><b></b></i><span class="oc-word"><span class="oc-s">OVERCLOCK</span><span class="oc-f">OVERCLOCK</span><span class="oc-g">OVERCLOCK</span></span></div>
          <div class="oc-bottom"><img class="oc-pc l" src="${IMG3D(2)}" alt=""><span class="oc-match"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4 13.5h6.5L9 22l10-12h-6.6z"/></svg>MATCH</span><img class="oc-pc r" src="${IMG3D(1)}" alt=""></div>
        </div>`;
    /* cenário da tela inicial e do carregamento, no mesmo estilo do mapa: céu com circuitos e estrelinhas,
       peças 3D flutuando e o terreno de placa de circuito embaixo */
    const cenario = (n = 8) => `
        <div class="cd-bg cd-sky"></div>${flutuantes(n)}
        <svg class="cd-terrain cd-terrain-ini" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="cdi1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#065f46"/></linearGradient>
          <linearGradient id="cdi2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22c55e"/><stop offset="1" stop-color="#14532d"/></linearGradient>
          <linearGradient id="cdi3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16a34a"/><stop offset="1" stop-color="#052e16"/></linearGradient></defs>
          <path d="M0 70 C 70 30, 130 40, 200 62 S 330 20, 400 52 V200 H0Z" fill="url(#cdi1)" opacity=".5"/>
          <path d="M0 108 C 80 80, 160 102, 232 92 S 345 74, 400 98 V200 H0Z" fill="url(#cdi2)"/>
          <path d="M0 150 C 100 128, 200 148, 288 136 S 368 132, 400 142 V200 H0Z" fill="url(#cdi3)"/>
          <g stroke="rgba(187,247,208,.35)" stroke-width="2" fill="none" stroke-linecap="round"><path d="M30 180 h50 v-14 h40"/><path d="M250 188 h55 v-16 h50"/></g>
          <g fill="#bbf7d0"><circle cx="120" cy="166" r="3.5"/><circle cx="355" cy="172" r="3.5"/></g>
        </svg>
        <img class="cd-deco ini a" src="${IMG3D(2)}" alt=""><img class="cd-deco ini b" src="${IMG3D(3)}" alt="">`;

    /* ---------- 1. tela de carregamento ---------- */
    const DICAS = ['O HD guarda os arquivos mesmo com o computador desligado.', 'O mouse foi inventado em 1964 e era de madeira.', 'O processador (chip) é o “cérebro” do computador.', 'Pendrive é uma memória portátil que se conecta pela porta USB.', 'O disquete guardava só 1,44 MB: menos que uma foto de celular!', 'Junte 5 peças iguais em fila para criar a Nuvem.'];
    function carregando() {
      const s = tela(`
        ${cenario(6)}
        <div class="cd-load">
          ${logoOC(false)}
          <div class="cd-load-bar"><i id="cd-lb"></i></div>
          <small id="cd-lt">Carregando 0%</small>
          <p class="cd-tip"><b>Você sabia?</b> ${esc(DICAS[Math.floor(Math.random() * DICAS.length)])}</p>
        </div>`, 'cd-s-load');
      const imgs = ['estrela-vazia', 'estrela-amarela', 'estrela-superstar', 'estrela-megastar', 'titulo-superstar', 'titulo-megastar'].map((n) => `assets/estrelas/${n}.png`).concat(COIN);
      let feitos = 0; imgs.forEach((src) => { const im = new Image(); im.onload = im.onerror = () => feitos++; im.src = src; });
      const t0 = performance.now(), DUR = 1900;
      const tick = () => {
        if (!vivo || !s.isConnected) return;
        const k = Math.min(1, (performance.now() - t0) / DUR), p = Math.round(Math.min(k, (feitos + 1) / (imgs.length + 1) + k * .3, 1) * 100);
        s.querySelector('#cd-lb').style.transform = `scaleX(${p / 100})`;
        s.querySelector('#cd-lt').textContent = p >= 100 ? 'Pronto!' : `Carregando ${p}%`;
        if (p < 100) requestAnimationFrame(tick); else later(menu, 380);
      };
      requestAnimationFrame(tick);
    }

    /* ---------- 2. menu ---------- */
    function menu() {
      const s = tela(`
        ${cenario(8)}
        <header class="cd-top"><a class="cd-ib" href="#informatica/cursos" aria-label="Sair do jogo">${ico('x')}</a><span class="cd-wallet-s"><img src="${COIN}" alt="">${fmtC(saldo())}</span></header>
        <div class="cd-menu">
          ${logoOC(true)}
          <p class="cd-menu-sub">Combine as peças do computador e limpe o sistema</p>
          <div class="cd-menu-stats oc-stats">
            <span class="oc-st st"><img src="assets/estrelas/estrela-amarela.png" alt=""><span><b>${totalEstrelas()}</b><small>estrelas</small></span></span>
            <span class="oc-st fs"><i class="oc-st-ic">${ico('mapa')}</i><span><b>${Object.keys(prog()).length}<em>/${FASES.length}</em></b><small>fases</small></span><i class="oc-st-bar"><i style="width:${(Object.keys(prog()).length / FASES.length) * 100}%"></i></i></span>
          </div>
          <button type="button" class="cd-btn big oc-play" data-a="jogar"><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">JOGAR</span></button>
          <div class="cd-menu-row">
            <button type="button" class="cd-btn soft oc-sec" data-a="ajuda">${ico('ajuda')}Como jogar</button>
            <button type="button" class="cd-btn soft sq oc-sec" data-a="som" aria-label="Som">${ico(somOn ? 'som' : 'mudo')}</button>
          </div>
        </div>`, 'cd-s-menu');
      s.querySelector('[data-a="jogar"]').addEventListener('click', () => { SOM.troca(); mapa(); });
      s.querySelector('[data-a="ajuda"]').addEventListener('click', ajuda);
      s.querySelector('[data-a="som"]').addEventListener('click', (e) => { somOn = !somOn; try { localStorage.setItem('cd-som', somOn ? '1' : '0'); } catch {} e.currentTarget.innerHTML = ico(somOn ? 'som' : 'mudo'); SOM.troca(); });
    }
    function modal(html, cls = '') {
      const m = document.createElement('div'); m.className = 'cd-modal ' + cls;
      m.innerHTML = `<div class="cd-sheet">${html}</div>`;
      dev.appendChild(m);
      requestAnimationFrame(() => m.classList.add('in'));
      const fecha = () => { m.classList.remove('in'); setTimeout(() => m.remove(), 260); };
      m.addEventListener('click', (e) => { if (e.target === m && !m.classList.contains('fixo')) fecha(); });
      return { m, fecha };
    }
    function ajuda() {
      const esp = (cls, t, txt) => `<li><span class="cd-p demo t2 ${cls}"><span class="cd-pi">${cls === 's-c' ? svgP(NUVEM) : pecaImg(2)}</span></span><div><b>${t}</b><small>${txt}</small></div></li>`;
      const { m, fecha } = modal(`
        <h3>Como jogar</h3>
        <p>Arraste uma peça para o lado (ou toque em duas vizinhas) para trocar de lugar. Junte <b>3 ou mais iguais</b> em linha ou coluna.</p>
        <ul class="cd-help">
          ${esp('s-h', 'Varredura', '4 iguais em fila. Limpa a linha ou a coluna inteira.')}
          ${esp('s-b', 'Sobrecarga', '5 em formato de L ou T. Explode tudo em volta.')}
          ${esp('s-c', 'Nuvem', '5 iguais em fila. Troque com uma peça: todas daquele tipo somem.')}
        </ul>
        <p class="cd-help-c"><b>Combine especiais entre si</b> para efeitos gigantes: Varredura + Sobrecarga, Nuvem + Varredura, Nuvem + Nuvem…</p>
        <p class="cd-help-c">Vírus verdes ficam por baixo das peças; blocos corrompidos quebram com combinações ao lado; arquivos descem até a saída embaixo.</p>
        <button type="button" class="cd-btn" data-x>Entendi</button>`);
      m.querySelector('[data-x]').addEventListener('click', fecha);
    }

    /* ---------- 3. mapa das fases ---------- */
    function mapa(foco) {
      const f = prog(), lib = liberada(), N = FASES.length, GAP = 118, TOPO = 400, CHAO = 250, H = TOPO + (N - 1) * GAP + CHAO;
      const xDe = (i) => 50 + Math.sin(i * .9 + .4) * 27; // % da largura
      const yDe = (i) => H - CHAO - i * GAP + 40;
      const zonaDe = (k) => ({ top: k === ZONAS.length - 1 ? 0 : yDe(k * 5 + 4) - GAP / 2, bot: k === 0 ? H : yDe(k * 5) + GAP / 2 });
      const zAtual = FASES[Math.min(lib, N) - 1].zona;
      const s = tela(`
        <div class="cd-bg map"></div>
        <header class="cd-top cd-top-map"><button type="button" class="cd-ib" data-a="menu" aria-label="Menu">${ico('back')}</button>
          <span class="cd-top-t">Mapa<small>${zAtual + 1}. ${esc(ZONAS[zAtual].nome)}</small></span>
          <span class="cd-chip">${ico('star')}${totalEstrelas()}</span><span class="cd-wallet-s"><img src="${COIN}" alt="">${fmtC(saldo())}</span></header>
        <div class="cd-map" id="cd-map"><div class="cd-map-in" id="cd-map-in" style="height:${H}px"></div></div>`, 'cd-s-map');
      const box = s.querySelector('#cd-map'), inn = s.querySelector('#cd-map-in');
      const W = Math.max(300, box.clientWidth || 375);
      const px = (i) => (xDe(i) / 100) * W;

      // céu de cada zona (com o desenho de circuitos) e a faixa com o nome dela
      const DECOR = [[2, 0], [0, 3], [1, 5], [5, 3], [4, 2]]; // peças 3D que enfeitam cada zona
      let h = '';
      ZONAS.forEach((z, k) => {
        const { top, bot } = zonaDe(k), feitas = FASES.slice(k * 5, k * 5 + 5).reduce((a, lv) => a + starsOf(f[lv.n] || 0), 0);
        h += `<div class="cd-zone z${k}" style="top:${top}px;height:${bot - top}px;--zc:${z.cor}"></div>`;
        const yb = k ? yDe(k * 5) + GAP * .52 : yDe(0) + 92, meio = k ? (xDe(k * 5) + xDe(k * 5 - 1)) / 2 : xDe(0);
        h += `<div class="cd-zbanner ${meio > 50 ? 'l' : 'r'}" style="top:${yb}px;--zc:${z.cor}"><b>${k + 1}</b><span><strong>${esc(z.nome)}</strong><small>Fases ${k * 5 + 1}–${k * 5 + 5} · ${ico('star')}${feitas}/25</small></span></div>`;
        // enfeites: peças 3D flutuando dos lados, longe da estrada
        [0, 1, 2].forEach((q) => {
          const i = k * 5 + 1 + q * 1.6, y = yDe(Math.min(i, N - 1)) - GAP * .3, xr = xDe(i), lado = xr > 50 ? 4 + (q % 2) * 5 : 82 - (q % 2) * 5;
          h += `<img class="cd-deco" src="${IMG3D(DECOR[k][q % 2])}" alt="" style="left:${lado}%;top:${y}px;--d:${3 + q}s;--r:${q % 2 ? -14 : 12}deg;--s:${q === 1 ? .8 : 1}">`;
        });
      });
      // terreno embaixo: morros em camadas (placa de circuito) e a placa de início
      h += `<svg class="cd-terrain" viewBox="0 0 ${W} 260" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="cdt1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#065f46"/></linearGradient>
        <linearGradient id="cdt2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22c55e"/><stop offset="1" stop-color="#14532d"/></linearGradient>
        <linearGradient id="cdt3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16a34a"/><stop offset="1" stop-color="#052e16"/></linearGradient></defs>
        <path d="M0 110 C ${W * .18} 60, ${W * .32} 70, ${W * .5} 95 S ${W * .82} 50, ${W} 85 V260 H0Z" fill="url(#cdt1)" opacity=".55"/>
        <path d="M0 150 C ${W * .2} 115, ${W * .4} 140, ${W * .58} 128 S ${W * .86} 105, ${W} 135 V260 H0Z" fill="url(#cdt2)"/>
        <path d="M0 200 C ${W * .25} 172, ${W * .5} 196, ${W * .72} 180 S ${W * .92} 175, ${W} 190 V260 H0Z" fill="url(#cdt3)"/>
        <g stroke="rgba(187,247,208,.35)" stroke-width="2" fill="none" stroke-linecap="round">
          <path d="M${W * .08} 230 h${W * .12} v-18 h${W * .1}"/><path d="M${W * .62} 240 h${W * .14} v-22 h${W * .12}"/><path d="M${W * .36} 250 v-20 h${W * .1}"/></g>
        <g fill="#bbf7d0"><circle cx="${W * .3}" cy="212" r="4"/><circle cx="${W * .9}" cy="218" r="4"/><circle cx="${W * .46}" cy="230" r="4"/></g>
      </svg>
      <img class="cd-deco chao" src="${IMG3D(2)}" alt="" style="left:${xDe(0) > 50 ? 74 : 6}%;top:${H - 120}px">
      <div class="cd-start" style="left:${xDe(0)}%;top:${yDe(0) + 52}px">Início</div>`;
      // a estrada entre as fases (em pixels, sem distorção): borda, asfalto, faixa e o trecho já feito em dourado
      let d = `M ${px(0)} ${yDe(0)}`, dFeito = d;
      for (let i = 1; i < N; i++) { const my = (yDe(i - 1) + yDe(i)) / 2, seg = ` C ${px(i - 1)} ${my}, ${px(i)} ${my}, ${px(i)} ${yDe(i)}`; d += seg; if (i < lib) dFeito += seg; }
      h += `<svg class="cd-road" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
        <path d="${d}" class="r0"/><path d="${d}" class="r1"/><path d="${d}" class="r2"/>
        ${lib > 1 ? `<path d="${dFeito}" class="r3"/><path d="${dFeito}" class="r4"/>` : ''}</svg>`;
      // no fim do caminho: aviso de que novos níveis chegam em breve, entre peças flutuando
      const yFim = yDe(N - 1), xFim = xDe(N - 1);
      h += `<svg class="cd-road cd-road-fim" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path d="M ${px(N - 1)} ${yFim} C ${px(N - 1)} ${yFim - 80}, ${W / 2} ${yFim - 60}, ${W / 2} ${yFim - 120}"/></svg>
        <div class="cd-breve" style="top:${yFim - 105}px">
          <img class="cd-bv-p p1" src="${IMG3D(5)}" alt=""><img class="cd-bv-p p2" src="${IMG3D(0)}" alt=""><img class="cd-bv-p p3" src="${IMG3D(3)}" alt=""><img class="cd-bv-p p4" src="${IMG3D(1)}" alt="">
          <div class="cd-bv-card"><span class="cd-bv-ico">${ico('mais')}</span><strong>Novos níveis em breve!</strong><small>Estamos montando a próxima zona. Enquanto isso, busque o Megastar em todas as fases.</small></div>
        </div>`;
      // as fases
      h += FASES.map((lv, i) => {
        const pts = f[lv.n] || 0, ok = pts > 0, livre = lv.n <= lib, cur = lv.n === lib && !ok, z = ZONAS[lv.zona];
        const st = starsOf(pts), rk = rankOf(pts), kind = rk === 'mega' ? 'megastar' : rk === 'super' ? 'superstar' : 'amarela';
        return `<button type="button" class="cd-node${ok ? ' ok' : ''}${livre ? '' : ' lock'}${cur ? ' cur' : ''}${rk ? ' ' + rk : ''}" style="left:${xDe(i)}%;top:${yDe(i)}px;--zc:${z.cor};--i:${i}" data-f="${lv.n}" ${livre ? '' : 'disabled'} aria-label="Fase ${lv.n}${ok ? `, ${st} estrelas` : livre ? '' : ', trancada'}">
          <i class="cd-nshadow"></i>
          <span class="cd-nb"><span class="cd-nn">${livre ? lv.n : ico('lock')}</span></span>
          ${ok ? `<span class="cd-nst">${Array.from({ length: 5 }, (_, k) => `<img src="assets/estrelas/estrela-${k < st ? kind : 'vazia'}.png" alt="" style="--a:${(k - 2) * 24}deg">`).join('')}</span>` : ''}
          ${cur ? '<span class="cd-npin"><b>Você</b></span>' : ''}
        </button>`;
      }).join('');
      inn.innerHTML = h;
      s.querySelector('[data-a="menu"]').addEventListener('click', menu);
      s.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { SOM.troca(); antes(+b.dataset.f); }));
      const alvo = s.querySelector(`[data-f="${foco || lib}"]`);
      requestAnimationFrame(() => { if (alvo) box.scrollTop = alvo.offsetTop - box.clientHeight * .55; });
    }

    /* ---------- 4. antes da fase ---------- */
    function objHTML(lv, M, O, pts13 = 0, grande = false) {
      return O.itens(pts13).map((it) => {
        const falta = Math.max(0, it.alvo - it.feito), ok = !falta;
        return `<span class="cd-obj${ok ? ' ok' : ''}${grande ? ' big' : ''}" data-k="${it.k}">${objIco(it)}<b>${ok ? '✓' : it.k === 'pontos' ? fmtP(it.alvo) : falta}</b>${grande ? `<small>${objTxt(it)}</small>` : ''}</span>`;
      }).join('');
    }
    function antes(n) {
      const lv = FASES[n - 1], z = ZONAS[lv.zona], pts = prog()[n] || 0;
      const M = Mo.criar(JSON.parse(JSON.stringify(lv))), O = Mo.objetivo(JSON.parse(JSON.stringify(lv)), M);
      const st = starsOf(pts), rk = rankOf(pts), kind = rk === 'mega' ? 'megastar' : rk === 'super' ? 'superstar' : 'amarela';
      const { m, fecha } = modal(`
        <button type="button" class="cd-x" data-x aria-label="Fechar">${ico('x')}</button>
        <small class="cd-kick" style="--zc:${z.cor}">${esc(z.nome)}</small>
        <h3>Fase ${n}</h3>
        <div class="cd-rec">${Array.from({ length: 5 }, (_, k) => `<img src="assets/estrelas/estrela-${k < st ? kind : 'vazia'}.png" alt="">`).join('')}</div>
        ${pts ? `<p class="cd-rec-t">Seu recorde: <b>${fmtP(pts)}</b> pontos${rk ? ` · ${rk === 'mega' ? 'Megastar' : 'Superstar'}` : ''}</p>` : `<p class="cd-rec-t">Cada vitória rende até <b>${fmtC(MOEDAS)}</b> moedas</p>`}
        <div class="cd-objs big">${objHTML(lv, M, O, 0, true)}</div>
        <p class="cd-dica">${esc(lv.dica)}</p>
        <div class="cd-mv-info"><b>${lv.mov}</b> jogadas</div>
        <button type="button" class="cd-btn big" data-go>${ico('play')}Jogar</button>`, 'cd-pre');
      m.querySelector('[data-x]').addEventListener('click', fecha);
      m.querySelector('[data-go]').addEventListener('click', () => { fecha(); later(() => partida(n), 160); });
    }

    /* =========================================================
       5. a partida
       ========================================================= */
    function partida(n, extra = null) {
      jogo?.stop();
      const lv = JSON.parse(JSON.stringify(FASES[n - 1])), z = ZONAS[lv.zona];
      const M = Mo.criar(lv), O = Mo.objetivo(lv, M);
      O.itens(0);
      let raw = 0, piso = 0, ganhoFase = 0, saldoTela = saldo(), mov = lv.mov, ocupado = false, acabou = false, modo = '', sel = null, ociosoT = 0;
      const pts13 = () => Math.max(piso, Math.round((raw * PTS_MAX) / (lv.teto * FACIL))); // passa de 13.000 à vontade (as conquistas vão até o Megastar)
      const s = tela(`
        <div class="cd-bg game" style="--zc:${z.cor}"></div>
        <header class="cd-hud">
          <button type="button" class="cd-ib" data-a="pausa" aria-label="Pausar">${ico('pause')}</button>
          <div class="cd-mov"><b id="cd-mov">${mov}</b><small>jogadas</small></div>
          <div class="cd-objs" id="cd-objs"></div>
        </header>
        <div class="cd-score">
          <div class="cd-arc" id="cd-arc">
            <svg viewBox="0 0 200 100" aria-hidden="true"><path class="trk" d="M 10 100 A 90 90 0 0 1 190 100"/><path class="fill" id="cd-afill" pathLength="100" d="M 10 100 A 90 90 0 0 1 190 100"/></svg>
            ${MARCAS.slice(1).map((t, k) => { const [x, y] = arcXY(barPct(t)); const id = k < 5 ? k : k === 5 ? 'super' : 'mega', img = k < 5 ? 'amarela' : k === 5 ? 'superstar' : 'megastar'; return `<span class="cd-sm${k >= 5 ? ' rk' : ''}" style="left:${x}%;top:${y}%" data-s="${id}"><img class="e" src="assets/estrelas/estrela-vazia.png" alt=""><img class="f" src="assets/estrelas/estrela-${img}.png" alt=""></span>`; }).join('')}
            <div class="cd-pts"><b id="cd-pts">0</b><small>pontos</small></div>
            <div class="cd-cash" id="cd-cash" aria-live="polite"><span class="cd-cash-coin"><i></i><img src="${COIN}" alt=""></span><span class="cd-cash-t"><b id="cd-cash-v">+0,00</b><small>Saldo HC <em id="cd-cash-s">${fmtC(saldo())}</em></small></span></div>
          </div>
        </div>
        <div class="cd-stage" id="cd-stage"><div class="cd-board" id="cd-board"></div><div class="cd-fx" id="cd-fx"></div></div>
        <footer class="cd-boost">
          <button type="button" class="cd-bt" data-b="martelo"><i class="cd-bt-ic">${ico('martelo')}</i><span>Martelo</span><em><img src="${COIN}" alt="">${fmtC(PRECO.martelo)}</em></button>
          <button type="button" class="cd-bt" data-b="embaralhar"><i class="cd-bt-ic">${ico('embaralhar')}</i><span>Embaralhar</span><em><img src="${COIN}" alt="">${fmtC(PRECO.embaralhar)}</em></button>
        </footer>

        <div class="cd-banner" id="cd-banner"></div>`, 'cd-s-game');
      const board = s.querySelector('#cd-board'), fx = s.querySelector('#cd-fx'), stage = s.querySelector('#cd-stage');
      const els = new Map();
      let cell = 40;

      /* ---------- desenho do tabuleiro ---------- */
      function medir() {
        const w = stage.clientWidth - 8, h = stage.clientHeight - 8;
        cell = Math.max(26, Math.floor(Math.min(w / M.C, h / M.R)));
        stage.style.setProperty('--cell', cell + 'px');
        board.style.width = cell * M.C + 'px'; board.style.height = cell * M.R + 'px';
        fx.style.width = board.style.width; fx.style.height = board.style.height;
      }
      function fundo() {
        let h = '';
        for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) {
          const ce = M.cell[r][c]; if (ce.hole) continue;
          h += `<i class="cd-cell${(r + c) % 2 ? ' alt' : ''}${ce.virus ? ' v' + ce.virus : ''}" data-cl="${r}-${c}" style="--x:${c};--y:${r}"></i>`;
          if (ce.block) h += `<i class="cd-blk b${ce.block}" data-bk="${r}-${c}" style="--x:${c};--y:${r}"></i>`;
        }
        // saídas dos arquivos (embaixo de cada coluna)
        if (lv.obj.arquivos) for (let c = 0; c < M.C; c++) { let r = M.R - 1; while (r >= 0 && M.cell[r][c].hole) r--; if (r >= 0) h += `<i class="cd-exit" style="--x:${c};--y:${r + 1}"></i>`; }
        board.innerHTML = h;
      }
      const pos = (el, r, c) => { el.style.setProperty('--x', c); el.style.setProperty('--y', r); };
      function pecaEl(p, r, c) {
        const el = document.createElement('div');
        el.className = `cd-p ${p.t === 'f' ? 'arq' : 't' + p.t}${p.s ? ' s-' + p.s : ''}`;
        el.innerHTML = `<span class="cd-pi">${pecaSvg(p)}</span>`;
        pos(el, r, c); board.appendChild(el); els.set(p.id, el);
        return el;
      }
      function pecas() { for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) { const p = M.pc[r][c]; if (p) pecaEl(p, r, c); } }
      function atualizaFundo(ev) {
        ev.virus?.forEach(({ r, c, v }) => { const el = board.querySelector(`[data-cl="${r}-${c}"]`); if (!el) return; el.classList.remove('v1', 'v2'); if (v) el.classList.add('v' + v); faisca(r, c, '#86efac', 5); });
        ev.blocks?.forEach(({ r, c, b }) => { const el = board.querySelector(`[data-bk="${r}-${c}"]`); if (!el) return; if (!b) { el.classList.add('out'); setTimeout(() => el.remove(), 300); } else { el.className = `cd-blk b${b} hit`; } faisca(r, c, '#fdba74', 7); });
      }

      /* ---------- HUD ---------- */
      let ptsMostrado = 0, starsMostradas = 0;
      function hud() {
        s.querySelector('#cd-mov').textContent = mov;
        s.querySelector('.cd-mov').classList.toggle('low', mov <= 5);
        s.querySelector('#cd-objs').innerHTML = objHTML(lv, M, O, pts13());
        const p = pts13();
        s.querySelector('#cd-afill').style.strokeDasharray = `${barPct(p).toFixed(2)} 100`;
        const st = starsOf(p);
        s.querySelectorAll('.cd-sm').forEach((m, i) => {
          const k = m.dataset.s, on = k === 'super' ? p >= SUPER_AT : k === 'mega' ? p >= MEGA_AT : +k < st;
          if (!on || m.classList.contains('on')) return;
          m.classList.add('on'); SOM.estrela(i);
          // cada conquista rende moedas na hora: elas saem girando da estrela e descem até o saldo
          const v = k === 'super' ? SUPERSTAR : k === 'mega' ? MEGASTAR : POR_ESTRELA;
          ganhoFase = Math.round((ganhoFase + v) * 100) / 100;
          window.HC_cash?.add(v, `jogo-${COD}-fase-${n}:${k === 'super' || k === 'mega' ? k : 'estrela'}`);
          later(() => chuvaMoedas(m, v), 350);
        });
        starsMostradas = st;
        const el = s.querySelector('#cd-pts'), de = ptsMostrado; ptsMostrado = p;
        const t0 = performance.now(); const run = (t) => { const k = Math.min(1, (t - t0) / 400); el.textContent = fmtP(de + (p - de) * k); if (k < 1 && el.isConnected) requestAnimationFrame(run); }; requestAnimationFrame(run);
      }
      /* saldo na tela: no meio do arco, a pontuação dá lugar a uma moeda grande girando com o valor
         que entrou; as moedinhas saem da estrela, caem na moeda e o saldo sobe; depois a pontuação volta */
      let filaMoedas = Promise.resolve();
      function setSaldo(v) { saldoTela = v; const b = s.querySelector('#cd-cash-s'); if (b) b.textContent = fmtC(v); }
      function chuvaMoedas(de, valor) { filaMoedas = filaMoedas.then(() => vivo && moedasNoArco(de, valor)); }
      async function moedasNoArco(de, valor) {
        const arc = s.querySelector('#cd-arc'), cash = s.querySelector('#cd-cash'), alvo = cash?.querySelector('.cd-cash-coin');
        if (!arc || !alvo || !de.isConnected) { setSaldo(saldoTela + valor); return; }
        s.querySelector('#cd-cash-v').textContent = '+' + fmtC(valor);
        setSaldo(saldoTela);
        arc.classList.add('cash'); SOM.moeda();
        await sleep(380);
        const sb0 = s.getBoundingClientRect(), a = de.getBoundingClientRect(), b = alvo.getBoundingClientRect();
        const x0 = a.left + a.width / 2 - sb0.left, y0 = a.top + a.height / 2 - sb0.top;
        const x1 = b.left + b.width / 2 - sb0.left, y1 = b.top + b.height / 2 - sb0.top;
        const N = 6, parte = valor / N;
        await new Promise((ok) => {
          let falta = N;
          for (let i = 0; i < N; i++) {
            const c = document.createElement('img'); c.src = COIN; c.alt = ''; c.className = 'cd-coinfly';
            c.style.left = x0 + 'px'; c.style.top = y0 + 'px'; s.appendChild(c);
            const mx = (x1 - x0) / 2 + (i % 2 ? 1 : -1) * (14 + Math.random() * 26), my = (y1 - y0) / 2 - 30 - Math.random() * 25;
            c.animate([
              { transform: 'translate(-50%,-50%) translate(0,0) rotateY(0) scale(.5)', opacity: 0 },
              { transform: `translate(-50%,-50%) translate(${mx}px,${my}px) rotateY(400deg) scale(1.1)`, opacity: 1, offset: .45 },
              { transform: `translate(-50%,-50%) translate(${x1 - x0}px,${y1 - y0}px) rotateY(800deg) scale(.5)`, opacity: .9 },
            ], { duration: 620, delay: i * 85, easing: 'cubic-bezier(.45,.05,.55,1)', fill: 'forwards' }).onfinish = () => {
              c.remove(); setSaldo(Math.round((saldoTela + parte) * 100) / 100);
              alvo.classList.remove('hit'); void alvo.offsetWidth; alvo.classList.add('hit'); if (i % 2 === 0) SOM.moeda();
              if (--falta === 0) ok();
            };
          }
        });
        setSaldo(saldo()); // o valor exato da conta
        cash.classList.add('fin');
        await sleep(900);
        cash.classList.remove('fin'); arc.classList.remove('cash');
        await sleep(420);
      }

      /* ---------- efeitos ---------- */
      const centro = (r, c) => [(c + .5) * cell, (r + .5) * cell];
      function faisca(r, c, cor, n = 8) {
        const [x, y] = centro(r, c);
        for (let i = 0; i < n; i++) {
          const e = document.createElement('i'); e.className = 'cd-spark'; e.style.background = cor;
          e.style.left = x + 'px'; e.style.top = y + 'px'; fx.appendChild(e);
          const a = Math.random() * Math.PI * 2, d = cell * (.5 + Math.random() * .9);
          e.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.2)`, opacity: 0 }], { duration: 420 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => e.remove();
        }
      }
      function texto(r, c, t, cls = '') {
        const [x, y] = centro(r, c), e = document.createElement('b');
        e.className = 'cd-float ' + cls; e.textContent = t; e.style.left = x + 'px'; e.style.top = y + 'px';
        fx.appendChild(e); setTimeout(() => e.remove(), 900);
      }
      function raio(b) {
        const e = document.createElement('i');
        if (b.k === 'h') { e.className = 'cd-beam h'; e.style.top = (b.r + .5) * cell + 'px'; }
        else if (b.k === 'v') { e.className = 'cd-beam v'; e.style.left = (b.c + .5) * cell + 'px'; }
        else if (b.k === 'b') { const [x, y] = centro(b.r, b.c); e.className = 'cd-boom'; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.setProperty('--sz', cell * ((b.raio || 1) * 2 + 1.6) + 'px'); SOM.boom(); vibra(25); }
        else if (b.k === 'c' || b.k === 'cc') {
          const [x0, y0] = centro(b.r, b.c);
          const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'cd-zap'); sv.setAttribute('viewBox', `0 0 ${M.C * cell} ${M.R * cell}`);
          sv.innerHTML = b.cells.map(([r, c]) => { const [x, y] = centro(r, c); return `<line x1="${x0}" y1="${y0}" x2="${x}" y2="${y}"/>`; }).join('') + `<circle cx="${x0}" cy="${y0}" r="${cell * .7}"/>`;
          fx.appendChild(sv); setTimeout(() => sv.remove(), 700); SOM.esp(); vibra(30);
          if (b.k === 'cc') { stage.classList.add('flash'); setTimeout(() => stage.classList.remove('flash'), 600); }
          return;
        }
        if (b.k === 'h' || b.k === 'v') SOM.esp();
        fx.appendChild(e); setTimeout(() => e.remove(), 650);
      }

      /* ---------- animações de um evento do motor ---------- */
      const PAL = ['Bom!', 'Ótimo!', 'Incrível!', 'Turbo!', 'Lendário!'];
      async function mostra(ev, mult, rapido = false) {
        raw += ev.pts; O.soma(ev);
        if (ev.beams.length) { ev.beams.forEach(raio); await sleep(rapido ? 90 : 170); }
        const cores = ['#ff6b6b', '#60a5fa', '#4ade80', '#fdba3c', '#c084fc', '#22d3ee'];
        ev.clears.forEach((x, i) => {
          const el = els.get(x.id); if (!el) return;
          els.delete(x.id);
          el.style.setProperty('--dl', Math.min(i * 6, 120) + 'ms');
          el.classList.add('out'); setTimeout(() => el.remove(), 340);
          if (i % 2 === 0) faisca(x.r, x.c, cores[x.t] || '#fde047', 4);
        });
        if (ev.clears.length) { SOM.pop(mult); const m = ev.clears[Math.floor(ev.clears.length / 2)]; texto(m.r, m.c, '+' + fmtP((ev.pts * PTS_MAX) / (lv.teto * FACIL))); }
        atualizaFundo(ev);
        ev.created.forEach((x) => { const el = pecaEl(x, x.r, x.c); el.classList.add('born'); SOM.esp(); });
        hud();
        await sleep(rapido ? 170 : 290);
      }
      async function assenta(rapido = false) {
        for (;;) {
          const g = M.queda();
          if (g) {
            board.style.setProperty('--fall', rapido ? '55ms' : '85ms');
            g.spawns.forEach((x) => { const el = pecaEl(x, x.r - 1, x.c); el.classList.add('fall', 'new'); requestAnimationFrame(() => { el.classList.remove('new'); pos(el, x.r, x.c); }); });
            g.moves.forEach((m) => { const el = els.get(m.id); if (el) { el.classList.add('fall'); pos(el, m.para[0], m.para[1]); } });
            await sleep(rapido ? 60 : 92);
            continue;
          }
          const fs = M.baixar();
          if (fs.length) {
            fs.forEach(({ r, c, id }) => { const el = els.get(id); els.delete(id); if (el) { el.classList.add('saiu'); setTimeout(() => el.remove(), 500); } texto(r, c, 'Baixado!', 'ok'); faisca(r, c, '#fde047', 10); });
            SOM.moeda(); hud(); await sleep(380); continue;
          }
          break;
        }
        board.querySelectorAll('.cd-p.fall').forEach((e) => e.classList.remove('fall'));
      }
      async function cascata(mult, rapido = false) {
        let ev, n = 0;
        while ((ev = M.passo(null, mult)) && n++ < 60) { await mostra(ev, mult, rapido); await assenta(rapido); mult++; }
        return mult;
      }

      /* ---------- jogar ---------- */
      async function jogada(a, b) {
        if (ocupado || acabou) return;
        if (!M.podeTrocar(a, b)) return;
        ocupado = true; dica(false); sel = null; marca();
        const pa = M.pc[a[0]][a[1]], pb = M.pc[b[0]][b[1]], ea = els.get(pa.id), eb = els.get(pb.id);
        SOM.troca();
        pos(ea, b[0], b[1]); pos(eb, a[0], a[1]); ea.classList.add('swap'); eb.classList.add('swap');
        await sleep(170);
        let ev = M.combo(a, b), mult = 1;
        if (ev) {
          mov--; vibra(20);
          await mostra(ev, 1); await assenta(); mult = 2;
          if (ev.beams.some((x) => x.k === 'cc') || ev.clears.length > 20) frase('Hackeou!');
        } else {
          M.trocar(a, b);
          ev = M.passo([a, b], 1);
          if (!ev) { // não forma nada: volta
            M.trocar(a, b); SOM.erro(); vibra(40);
            pos(ea, a[0], a[1]); pos(eb, b[0], b[1]); ea.classList.add('nope'); eb.classList.add('nope');
            await sleep(240); ea.classList.remove('swap', 'nope'); eb.classList.remove('swap', 'nope');
            ocupado = false; ocioso(); return;
          }
          mov--;
          await mostra(ev, 1); await assenta(); mult = 2;
        }
        ea.classList.remove('swap'); eb.classList.remove('swap');
        mult = await cascata(mult);
        if (mult >= 4) frase(PAL[Math.min(PAL.length - 1, mult - 4)]);
        hud();
        await depois();
      }
      async function depois() {
        if (fim()) return;
        if (!M.temJogada()) { banner('Sem jogadas: embaralhando…'); await sleep(700); M.embaralhar(); await reposiciona(); }
        ocupado = false; ocioso();
      }
      async function reposiciona() {
        for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) { const p = M.pc[r][c]; if (p) { const el = els.get(p.id); if (el) { el.classList.add('shuf'); pos(el, r, c); } } }
        await sleep(520); board.querySelectorAll('.cd-p.shuf').forEach((e) => e.classList.remove('shuf'));
        await cascata(1);
      }
      function frase(t) {
        const b = document.createElement('b'); b.className = 'cd-word'; b.textContent = t; stage.appendChild(b);
        setTimeout(() => b.remove(), 1300); SOM.vitoria();
      }
      function banner(t, cls = '') {
        const b = s.querySelector('#cd-banner'); b.className = 'cd-banner in ' + cls; b.innerHTML = t;
        clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('in'), 1500);
      }

      /* ---------- fim da partida ---------- */
      function fim() {
        const p = pts13();
        if (!O.soPontos && O.completo(p)) { acabou = true; vitoria(); return true; }
        if (mov <= 0) {
          acabou = true;
          if (O.soPontos && p >= lv.obj.pontos) vitoria(); else derrota();
          return true;
        }
        return false;
      }
      async function vitoria() {
        ocupado = true; dica(false);
        banner(mov > 0 ? '<b>Objetivo cumprido!</b><small>Overclock com as jogadas que sobraram</small>' : '<b>Fase concluída!</b>', 'win');
        SOM.vitoria(); await sleep(1300);
        // overclock: cada jogada que sobrou vira uma Varredura que dispara
        while (mov > 0 && vivo) {
          const c = M.turbo(); if (!c) break;
          const p = M.pc[c[0]][c[1]], el = els.get(p.id);
          if (el) { el.classList.add('s-' + p.s, 'born'); }
          mov--; raw += 300; hud();
          await sleep(110);
          const ev = M.dispara(c[0], c[1], 1); await mostra(ev, 1, true); await assenta(true); await cascata(2, true);
        }
        // especiais que ficaram no tabuleiro também disparam
        for (let n = 0; n < 30 && vivo; n++) {
          let alvo = null;
          for (let r = 0; r < M.R && !alvo; r++) for (let c = 0; c < M.C; c++) if (M.pc[r][c]?.s) { alvo = [r, c]; break; }
          if (!alvo) break;
          const ev = M.dispara(alvo[0], alvo[1], 1); await mostra(ev, 1, true); await assenta(true); await cascata(2, true);
        }
        if (!vivo) return;
        await sleep(400);
        piso = STAR_AT[0]; hud(); // vencer garante pelo menos 1 estrela (e as moedas dela)
        const p = pts13();
        const recorde = (prog()[n] || 0);
        J.salvar(COD, n, p);
        await filaMoedas; await sleep(250); // deixa as últimas moedas entrarem no saldo
        if (!vivo) return;
        telaVitoria(p, recorde, ganhoFase);
      }
      function telaVitoria(p, recorde, ganho) {
        const st = starsOf(p), rk = rankOf(p), kind = rk === 'mega' ? 'megastar' : rk === 'super' ? 'superstar' : 'amarela';
        const ultima = n >= FASES.length;
        const antesS = saldo();
        const { m } = modal(`
          <div class="cd-win-fx" aria-hidden="true"><i class="r1"></i><i class="r2"></i></div>
          <small class="cd-kick" style="--zc:${z.cor}">Fase ${n} · ${esc(z.nome)}</small>
          <h3 class="cd-win-t">${rk === 'mega' ? 'Perfeito!' : rk === 'super' ? 'Sensacional!' : st >= 3 ? 'Muito bem!' : 'Fase concluída!'}</h3>
          <div class="cd-win-st">${Array.from({ length: 5 }, (_, k) => `<span class="cd-ws" style="--k:${k}"><img class="e" src="assets/estrelas/estrela-vazia.png" alt=""><img class="f" src="assets/estrelas/estrela-${k < st ? kind : 'vazia'}.png" alt=""></span>`).join('')}</div>
          ${rk ? `<img class="cd-win-rank" src="assets/estrelas/titulo-${kind}.png" alt="${rk === 'mega' ? 'Megastar' : 'Superstar'}">` : ''}
          <div class="cd-win-pts"><b id="cd-wp">0</b><small>pontos${p > recorde && recorde ? ' · novo recorde!' : ''}</small></div>
          ${ganho ? `<div class="cd-win-coin"><span class="cd-wc"><img src="${COIN}" alt=""></span><div><b>+${fmtC(ganho)}</b><small>ganhos nesta partida · Saldo HC <em id="cd-ws" class="fin">${fmtC(antesS)}</em></small></div></div>
          <p class="cd-win-note">${st} ${st === 1 ? 'estrela' : 'estrelas'} × ${fmtC(POR_ESTRELA)}${rk ? ` · Superstar +${fmtC(SUPERSTAR)}` : ''}${rk === 'mega' ? ` · Megastar +${fmtC(MEGASTAR)}` : ''}</p>` : ''}
          <div class="cd-win-act">
            ${ultima ? '' : `<button type="button" class="cd-btn big" data-a="prox">${ico('play')}Próxima fase</button>`}
            <div class="cd-menu-row"><button type="button" class="cd-btn soft" data-a="de-novo">${ico('refresh')}Jogar de novo</button><button type="button" class="cd-btn soft" data-a="mapa">${ico('mapa')}Mapa</button></div>
          </div>`, 'cd-win fixo');
        m.querySelectorAll('.cd-ws').forEach((e, k) => later(() => { e.classList.add('on'); if (k < st) SOM.estrela(k); }, 450 + k * 260));
        const el = m.querySelector('#cd-wp'), t0 = performance.now() + 300;
        const run = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 1400)); el.textContent = fmtP(p * (1 - (1 - k) ** 3)); if (k < 1 && el.isConnected) requestAnimationFrame(run); }; requestAnimationFrame(run);
        if (ganho) later(() => { m.querySelector('.cd-win-coin').classList.add('in'); SOM.moeda(); }, 450 + 5 * 260 + 300);
        m.querySelector('[data-a="prox"]')?.addEventListener('click', () => { m.remove(); antes(n + 1); });
        m.querySelector('[data-a="de-novo"]').addEventListener('click', () => { m.remove(); partida(n); });
        m.querySelector('[data-a="mapa"]').addEventListener('click', () => { m.remove(); mapa(n + 1); });
      }
      function derrota() {
        ocupado = true; dica(false);
        const pode = saldo() >= PRECO.mais5;
        const { m, fecha } = modal(`
          <h3>Acabaram as jogadas!</h3>
          <p>Faltou pouco. Veja o que ainda falta:</p>
          <div class="cd-objs big">${objHTML(lv, M, O, pts13(), true)}</div>
          <button type="button" class="cd-btn big gold" data-a="mais"${pode ? '' : ' disabled'}>${ico('mais')}+5 jogadas <span class="cd-price"><img src="${COIN}" alt="">${fmtC(PRECO.mais5)}</span></button>
          ${pode ? '' : `<small class="cd-miss">Seu saldo: ${fmtC(saldo())}. Vença fases para ganhar moedas.</small>`}
          <div class="cd-menu-row"><button type="button" class="cd-btn soft" data-a="de-novo">${ico('refresh')}Tentar de novo</button><button type="button" class="cd-btn soft" data-a="mapa">${ico('mapa')}Mapa</button></div>`, 'cd-lose fixo');
        m.querySelector('[data-a="mais"]').addEventListener('click', () => {
          if (!window.HC_cash?.spend(PRECO.mais5, `jogo-${COD}:mais5`)) return;
          fecha(); SOM.moeda(); setSaldo(saldo()); mov += 5; acabou = false; ocupado = false; hud(); banner('<b>+5 jogadas!</b>', 'win'); ocioso();
        });
        m.querySelector('[data-a="de-novo"]').addEventListener('click', () => { m.remove(); partida(n); });
        m.querySelector('[data-a="mapa"]').addEventListener('click', () => { m.remove(); mapa(n); });
      }

      /* ---------- toque e arraste ---------- */
      const casa = (e) => { const b = board.getBoundingClientRect(); return [Math.floor((e.clientY - b.top) / cell), Math.floor((e.clientX - b.left) / cell)]; };
      const marca = () => { board.querySelectorAll('.cd-p.sel').forEach((e) => e.classList.remove('sel')); if (sel) { const p = M.pc[sel[0]][sel[1]]; els.get(p?.id)?.classList.add('sel'); } };
      let toque = null;
      board.addEventListener('pointerdown', (e) => {
        if (ocupado || acabou) return;
        const [r, c] = casa(e); if (!M.jogavel(r, c) || !M.pc[r][c]) return;
        if (modo === 'martelo') return usarMartelo(r, c);
        toque = { r, c, x: e.clientX, y: e.clientY, foi: false };
        try { board.setPointerCapture(e.pointerId); } catch {}
      });
      board.addEventListener('pointermove', (e) => {
        if (!toque || toque.foi) return;
        const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * .32) return;
        toque.foi = true;
        const b = Math.abs(dx) > Math.abs(dy) ? [toque.r, toque.c + Math.sign(dx)] : [toque.r + Math.sign(dy), toque.c];
        jogada([toque.r, toque.c], b);
      });
      board.addEventListener('pointerup', () => {
        if (!toque) return;
        const t = toque; toque = null;
        if (t.foi) return;
        if (sel && Math.abs(sel[0] - t.r) + Math.abs(sel[1] - t.c) === 1) { const a = sel; sel = null; marca(); return jogada(a, [t.r, t.c]); }
        sel = sel && sel[0] === t.r && sel[1] === t.c ? null : [t.r, t.c]; marca();
      });
      board.addEventListener('pointercancel', () => { toque = null; });

      /* ---------- dica: depois de alguns segundos parado, uma jogada balança ---------- */
      function dica(on) { board.querySelectorAll('.cd-p.hint').forEach((e) => e.classList.remove('hint')); if (!on) clearTimeout(ociosoT); }
      function ocioso() {
        clearTimeout(ociosoT);
        ociosoT = later(() => {
          if (ocupado || acabou) return;
          const js = M.jogadas(); if (!js.length) return;
          const [a, b] = js[Math.floor(Math.random() * js.length)];
          [a, b].forEach(([r, c]) => els.get(M.pc[r][c]?.id)?.classList.add('hint'));
        }, n === 1 ? 2500 : 6000);
      }

      /* ---------- reforços ---------- */
      const semSaldo = () => banner('<b>Saldo insuficiente</b><small>Vença fases para ganhar moedas</small>', 'err');
      function usarMartelo(r, c) {
        if (!window.HC_cash?.spend(PRECO.martelo, `jogo-${COD}:martelo`)) { modo = ''; s.classList.remove('hammer'); return semSaldo(); }
        modo = ''; s.classList.remove('hammer'); ocupado = true; dica(false); setSaldo(saldo());
        const ev = M.martelo(r, c); if (!ev) { ocupado = false; return; }
        SOM.boom(); vibra(30); faisca(r, c, '#fde047', 12);
        (async () => { await mostra(ev, 1); await assenta(); await cascata(2); hud(); await depois(); })();
      }
      s.querySelector('[data-b="martelo"]').addEventListener('click', () => {
        if (ocupado || acabou) return;
        if (modo === 'martelo') { modo = ''; s.classList.remove('hammer'); return; }
        if (saldo() < PRECO.martelo) return semSaldo();
        modo = 'martelo'; s.classList.add('hammer'); banner('<b>Martelo de Debug</b><small>Toque na peça que quer quebrar</small>');
      });
      s.querySelector('[data-b="embaralhar"]').addEventListener('click', async () => {
        if (ocupado || acabou) return;
        if (!window.HC_cash?.spend(PRECO.embaralhar, `jogo-${COD}:embaralhar`)) return semSaldo();
        ocupado = true; dica(false); SOM.esp(); setSaldo(saldo()); hud();
        M.embaralhar(); await reposiciona(); ocupado = false; ocioso();
      });

      /* ---------- pausa ---------- */
      s.querySelector('[data-a="pausa"]').addEventListener('click', () => {
        const { m, fecha } = modal(`
          <h3>Pausa</h3>
          <div class="cd-objs big">${objHTML(lv, M, O, pts13(), true)}</div>
          <button type="button" class="cd-btn big" data-a="volta">${ico('play')}Continuar</button>
          <div class="cd-menu-row"><button type="button" class="cd-btn soft" data-a="re">${ico('refresh')}Recomeçar</button><button type="button" class="cd-btn soft" data-a="mapa">${ico('mapa')}Mapa</button></div>
          <button type="button" class="cd-btn soft sm" data-a="som">${ico(somOn ? 'som' : 'mudo')}Som ${somOn ? 'ligado' : 'desligado'}</button>`);
        m.querySelector('[data-a="volta"]').addEventListener('click', fecha);
        m.querySelector('[data-a="re"]').addEventListener('click', () => { m.remove(); partida(n); });
        m.querySelector('[data-a="mapa"]').addEventListener('click', () => { m.remove(); mapa(n); });
        m.querySelector('[data-a="som"]').addEventListener('click', (e) => { somOn = !somOn; try { localStorage.setItem('cd-som', somOn ? '1' : '0'); } catch {} e.currentTarget.innerHTML = `${ico(somOn ? 'som' : 'mudo')}Som ${somOn ? 'ligado' : 'desligado'}`; });
      });

      const ro = new ResizeObserver(() => medir()); ro.observe(stage);
      medir(); fundo(); pecas(); hud();
      // entrada: as peças caem no tabuleiro
      board.classList.add('intro'); later(() => board.classList.remove('intro'), 900);
      banner(`<b>Fase ${n}</b><small>${O.itens(0).map(objTxt).join(' · ')}</small>`);
      ocioso();
      jogo = { stop: () => { ro.disconnect(); clearTimeout(ociosoT); }, M, jogada, livre: () => !ocupado && !acabou }; // M/jogada: para testes
      atual = jogo;
      return jogo;
    }

    carregando();
  }

  let atual = null;
  window.HC_combo = { open, PECAS, atual: () => atual };
})();
