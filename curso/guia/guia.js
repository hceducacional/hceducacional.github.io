/* =========================================================
   MOTOR DO CURSOR-GUIA (HC_guia) — reutilizável em qualquer atividade
   Um cursor desenhado desliza até o elemento, demonstra (clicar, digitar,
   selecionar, arrastar), o balão explica, e o motor ESPERA o aluno fazer,
   confere (validar), comemora e passa ao próximo passo.

   Uso:
     HC_guia.roteiro('id', { titulo, etapas: [...], checklist: [...], passos: [...] });
     const g = HC_guia.iniciar({ roteiro: 'id', ctx, inicio, aoMudar, aoMarcar, aoTerminar, nomeAluno });

   Cada passo: { id, etapa, alvo, acao, mensagem, demonstracao, validar, erros, destino,
                 marca, dica, ok, entrar, sair, tela, balao ('acima' | 'abaixo': onde o balão prefere ficar) }
     acao: clicar | digitar | selecionar | arrastar | escolher_opcao | livre
     alvo: seletor CSS ou função (ctx) => elemento
     demonstracao: lista [{mover}|{clicar}|{digitar:{alvo,texto}}|{selecionar}|{arrastar:{de,para}}|{esperar}|{dizer}]
                   ou função async (d, ctx) => { await d.mover(...); await d.clicar(); }
                   (sem demonstracao: o motor monta uma a partir da acao)
     validar(ctx, guia): true = feito · texto = dica calma · false = continua esperando
     erros: [{ quando: 'seletor', se: (ctx, guia, evento) => bool, mensagem }]

   Desempenho: animações só com transform/opacity (Web Animations, rodam no
   compositor); nada de blur, vídeo ou laço de animação parado.
   ========================================================= */
(() => {
  if (window.HC_guia) return;

  const ROTEIROS = {};
  const ABORT = Symbol('abort');
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    repetir: ic('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'),
    pular: ic('<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>'),
    vozOn: ic('<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6a1.4 1.4 0 0 1-1 .4H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/>'),
    vozOff: ic('<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6a1.4 1.4 0 0 1-1 .4H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M22 9l-6 6M16 9l6 6"/>'),
    mao: ic('<path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>'),
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  };
  /* o cursor: seta própria da HC (ponta em 5,3) e a mãozinha de arrastar */
  const SETA = `<svg class="gd-seta" viewBox="0 0 32 32" aria-hidden="true"><path d="M5 3v21.5l5.6-5.2 3.7 8.6 3.9-1.7-3.7-8.5 7.6-.5z" fill="#0b1f3a" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M7.4 8.2v10.6" stroke="#34d399" stroke-width="2" stroke-linecap="round"/></svg>`;
  const MAO = `<svg class="gd-mao" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15v-1-8a2 2 0 0 1 4 0v-2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0z" fill="#fff" stroke="#0b1f3a" stroke-width="1.7" stroke-linejoin="round"/><path d="M11 6v5M15 6v5M7 8v6" stroke="#0b1f3a" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  const ELOGIOS = ['Muito bem!', 'Isso aí!', 'Perfeito!', 'Mandou bem!', 'Certinho!'];

  /* ---------- voz (Web Speech API, pt-BR) ---------- */
  const VOZ_KEY = 'hc:guia:voz';
  let vozLigada = localStorage.getItem(VOZ_KEY) === '1';
  let vozPt = null;
  const acharVoz = () => {
    const vs = window.speechSynthesis?.getVoices() || [];
    vozPt = vs.find((v) => /pt[-_]BR/i.test(v.lang)) || vs.find((v) => /^pt/i.test(v.lang)) || null;
  };
  if (window.speechSynthesis) { acharVoz(); speechSynthesis.addEventListener?.('voiceschanged', acharVoz); }
  function falar(txt) {
    if (!vozLigada || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const limpo = String(txt).replace(/[\u{1F300}-\u{1FAFF}☀-➿✔✘]/gu, '').trim();
    if (!limpo) return;
    const u = new SpeechSynthesisUtterance(limpo);
    u.lang = 'pt-BR'; u.rate = 1; if (vozPt) u.voice = vozPt;
    speechSynthesis.speak(u);
  }

  /* ---------- caminho em curva (Bézier) amostrado em quadros de transform ---------- */
  function curva(a, b, n = 18) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const k = Math.min(90, d * 0.22) * (dx >= 0 ? 1 : -1);
    const c = { x: (a.x + b.x) / 2 + (dy / d) * k, y: (a.y + b.y) / 2 - (dx / d) * Math.abs(k) };
    const pts = [];
    for (let i = 0; i <= n; i++) {
      let t = i / n; t = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const u = 1 - t;
      pts.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y });
    }
    return { pts, dur: reduz ? 180 : clamp(380 + d * 0.55, 420, 1050) };
  }
  const tf = (x, y) => `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
  async function anima(el, frames, dur) {
    const an = el.animate(frames, { duration: dur, easing: 'linear', fill: 'forwards' });
    await an.finished.catch(() => {});
    el.style.transform = frames[frames.length - 1].transform;
    an.cancel();
  }

  /* ---------- registro de roteiros ---------- */
  function roteiro(id, def) { ROTEIROS[id] = { id, etapas: [], checklist: [], ...def }; return ROTEIROS[id]; }

  /* =========================================================
     iniciar: monta a camada (cursor, spotlight, balão), a barra do topo
     e roda os passos do roteiro
     ========================================================= */
  function iniciar(opts = {}) {
    const R = typeof opts.roteiro === 'string' ? ROTEIROS[opts.roteiro] : opts.roteiro;
    if (!R) throw new Error('HC_guia: roteiro não encontrado: ' + opts.roteiro);
    const passos = R.passos;
    const ctx = opts.ctx || {};
    let i = 0;
    if (typeof opts.inicio === 'number') i = clamp(opts.inicio, 0, passos.length - 1);
    else if (opts.inicio) i = Math.max(0, passos.findIndex((p) => p.id === opts.inicio));
    let gen = 0, demoGen = 0, demoAtiva = false, feito = false, vivo = true;
    let alvoEl = null, msgAtual = '', ultimoToque = Date.now(), ultimaDica = 0, dicaTimer = 0, chamado = !!opts.chamado;
    let pos = { x: innerWidth * 0.62 + scrollX, y: innerHeight * 0.72 + scrollY };

    /* camada */
    const lay = document.createElement('div');
    lay.className = 'gd-layer';
    /* .gd-mundo: tudo que aponta para a página (cursor, cliques, marcas, digitação, item arrastado) fica em
       coordenadas da página e anda junto quando o aluno rola a tela */
    /* opts.rolagem: uma parte da página que rola sozinha (a folha do editor). O que aponta para dentro dela
       fica numa segunda camada (.gd-doc) que anda junto com essa rolagem; o cursor muda de camada conforme o alvo */
    lay.innerHTML = `<div class="gd-spot"></div><div class="gd-mundo"><div class="gd-sel"></div></div><div class="gd-mundo gd-doc"><div class="gd-sel"></div></div>
      <div class="gd-mundo gd-curw"><div class="gd-cursor">${SETA}${MAO}</div></div>
      <div class="gd-balao${opts.instrutor ? ' com-instrutor' : ''}" role="status" aria-live="polite"><div class="gd-balao-in">${opts.instrutor
        ? `<span class="gd-balao-av" style="--a:${opts.instrutor.cores?.[0] || '#7dd3fc'};--b:${opts.instrutor.cores?.[1] || '#2563eb'}${opts.instrutor.rosto ? `;--y:${opts.instrutor.rosto[0]}%;--w:${opts.instrutor.rosto[1]}%${opts.instrutor.rosto[2] != null ? `;--x:${opts.instrutor.rosto[2]}%` : ''}` : ''}"><img src="${opts.instrutor.img}" alt="" draggable="false"></span>`
        : `<span class="gd-balao-ic${opts.logo ? ' logo' : ''}">${opts.logo ? `<img src="${opts.logo}" alt="" draggable="false">` : 'HC'}</span>`}
        <div class="gd-balao-tx">${opts.instrutor ? `<b class="gd-balao-nome"></b>` : ''}<p><span class="gd-v"></span><i class="gd-car"></i><span class="gd-r"></span></p>
        <span class="gd-conf" aria-hidden="true"><svg viewBox="0 0 22 22"><defs><linearGradient id="gd-conf-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset=".55" stop-color="#3b82f6"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs><circle class="gd-conf-f" cx="11" cy="11" r="8.5"/><circle class="gd-conf-a" cx="11" cy="11" r="8.5" pathLength="100"/></svg><b>Conferindo…</b></span></div></div></div>`;
    const spot = lay.querySelector('.gd-spot');
    const [mundo, mundoDoc, curW] = lay.querySelectorAll('.gd-mundo');
    const SEL = { win: mundo.querySelector('.gd-sel'), doc: mundoDoc.querySelector('.gd-sel') };
    const sc = () => (typeof opts.rolagem === 'function' ? opts.rolagem() : opts.rolagem) || null;
    /* em que camada fica um elemento: 'doc' (dentro da parte que rola sozinha) ou 'win' (o resto da página) */
    const fr = (el) => { const s = sc(); return s && el && s !== el && s.contains(el) ? 'doc' : 'win'; };
    const desl = (f) => { const s = f === 'doc' ? sc() : null; return { x: scrollX + (s ? s.scrollLeft : 0), y: scrollY + (s ? s.scrollTop : 0) }; };
    const camada = (f) => (f === 'doc' ? mundoDoc : mundo);
    let curFr = 'win';
    const segue = () => {
      for (const [el, f] of [[mundo, 'win'], [mundoDoc, 'doc'], [curW, curFr]]) { const o = desl(f); el.style.transform = `translate3d(${-o.x}px,${-o.y}px,0)`; }
    };
    segue();
    addEventListener('scroll', segue, { passive: true, capture: true });
    /* o cursor passa para a camada do próximo alvo sem sair do lugar na tela */
    function paraFr(f) {
      if (f === curFr) return;
      const a = desl(curFr), b = desl(f);
      pos = { x: pos.x - a.x + b.x, y: pos.y - a.y + b.y }; curFr = f; segue();
      cur.style.transform = tf(pos.x, pos.y);
    }
    const balao = lay.querySelector('.gd-balao'), balaoTxt = balao.querySelector('p');
    const balaoV = balaoTxt.querySelector('.gd-v'), balaoR = balaoTxt.querySelector('.gd-r');
    if (opts.instrutor) balao.querySelector('.gd-balao-nome').textContent = opts.instrutor.nome;
    /* "Conferindo…": o passo já está certo, o guia só espera o aluno terminar de digitar; o anel enche nesse tempo */
    const conf = balao.querySelector('.gd-conf'), confA = conf.querySelector('.gd-conf-a');
    function conferindo(ms) {
      if (!(ms > 0)) { conf.classList.remove('on'); return; }
      confA.style.transition = 'none'; confA.style.strokeDashoffset = '100';
      void confA.getBoundingClientRect();
      confA.style.transition = `stroke-dashoffset ${Math.round(ms)}ms linear`; confA.style.strokeDashoffset = '0';
      conf.classList.add('on');
    }
    let digT = 0, digFim = null; /* digFim: avisa quando a frase terminar de se digitar */
    const cur = lay.querySelector('.gd-cursor');

    /* barra do topo + aviso do professor */
    /* opts.barraEm: a barra entra na própria página (estilo do site); sem ele, fica fixa no topo */
    const barra = document.createElement('div');
    barra.className = 'gd-barra' + (opts.barraEm ? ' inline' : '');
    barra.innerHTML = `
      <div class="gd-b-prog"><span class="gd-b-n"></span><div class="gd-b-tx"><div class="gd-b-txt"><b></b><span></span></div><i class="gd-b-bar"><i></i></i></div></div>
      <button type="button" class="gd-b-btn" data-gd="repetir">${ICON.repetir}<span>Repetir explicação</span><svg class="gd-anel" aria-hidden="true"><defs><linearGradient id="gd-anel-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset=".55" stop-color="#3b82f6"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs><rect width="100%" height="100%" rx="16" pathLength="100"/></svg></button>
      <button type="button" class="gd-b-btn" data-gd="pular">${ICON.pular}<span>Pular demonstração</span></button>
      <button type="button" class="gd-b-btn gd-b-voz" data-gd="voz" aria-label="Ler em voz alta"></button>
      <button type="button" class="gd-b-btn gd-b-prof" data-gd="prof">${ICON.mao}<span>Chamar professor</span></button>`;
    const aviso = document.createElement('div');
    aviso.className = 'gd-chamado'; aviso.setAttribute('role', 'alert');
    aviso.innerHTML = `<span class="gd-chamado-ic">${ICON.mao}</span><b>${opts.nomeAluno ? escHTML(opts.nomeAluno) + ' chamou o professor' : 'Chamei o professor'}</b><button type="button">Já fui atendido</button>`;
    if (opts.cor) lay.style.setProperty('--gd-cor', opts.cor);
    document.body.append(lay, aviso);
    if (opts.barraEm) opts.barraEm.append(barra); else document.body.append(barra);
    document.documentElement.classList.add('gd-on');
    document.documentElement.classList.toggle('gd-inline', !!opts.barraEm);

    const pintaVoz = () => { const b = barra.querySelector('[data-gd="voz"]'); b.innerHTML = vozLigada ? ICON.vozOn : ICON.vozOff; b.setAttribute('aria-pressed', vozLigada); b.title = vozLigada ? 'Desligar a voz' : 'Ligar a voz'; };
    pintaVoz();
    const pintaChamado = () => {
      aviso.classList.toggle('on', chamado);
      barra.querySelector('[data-gd="prof"]').classList.toggle('on', chamado);
      barra.querySelector('[data-gd="prof"] span').textContent = chamado ? 'Professor chamado' : 'Chamar professor';
    };
    pintaChamado();
    barra.addEventListener('click', (e) => {
      const b = e.target.closest('[data-gd]'); if (!b) return;
      const k = b.dataset.gd;
      if (k === 'repetir') repetir();
      else if (k === 'pular') pularDemo();
      else if (k === 'voz') { vozLigada = !vozLigada; localStorage.setItem(VOZ_KEY, vozLigada ? '1' : '0'); pintaVoz(); if (vozLigada) falar(msgAtual); else speechSynthesis?.cancel(); }
      else if (k === 'prof') chamarProfessor(!chamado);
    });
    aviso.querySelector('button').addEventListener('click', () => chamarProfessor(false));
    function chamarProfessor(on) { chamado = !!on; pintaChamado(); salvar(); }

    function pintaBarra() {
      const P = passos[i];
      const grupo = passos.filter((p) => p.etapa === P.etapa);
      const k = grupo.indexOf(P) + 1;
      const nEt = R.etapas.length;
      const titulo = typeof P.etapa === 'number' && nEt ? `Etapa ${P.etapa} de ${nEt}` : String(P.etapa ?? R.titulo ?? '');
      const nomeEt = typeof P.etapa === 'number' ? R.etapas[P.etapa - 1] : '';
      barra.querySelector('.gd-b-n').textContent = typeof P.etapa === 'number' ? P.etapa : k;
      barra.querySelector('.gd-b-txt b').textContent = titulo + (nomeEt ? ` · ${nomeEt}` : '');
      barra.querySelector('.gd-b-txt span').textContent = `Passo ${k} de ${grupo.length}`;
      barra.querySelector('.gd-b-bar i').style.transform = `scaleX(${(i + (feito ? 1 : 0)) / passos.length})`;
    }

    /* ---------- achar o alvo (espera ele aparecer na tela) ---------- */
    async function achar(alvo, ms = 4000) {
      if (!alvo) return null;
      const t0 = Date.now();
      for (;;) {
        const el = alvo instanceof Element ? alvo : typeof alvo === 'function' ? alvo(ctx) : document.querySelector(alvo);
        if (naTela(el)) return el;
        if (alvo instanceof Element && !alvo.isConnected) return null;
        if (Date.now() - t0 > ms || !vivo) return null;
        await wait(100);
      }
    }
    /* o editor redesenha a folha a cada mudança: um elemento guardado pode ter saído da página.
       Fora da página ele mede 0×0 no canto da tela, e o cursor ia parar lá */
    const naTela = (el) => !!el && el.isConnected && el.getClientRects().length > 0;
    function visivel(el) {
      const r = el.getBoundingClientRect(), s = fr(el) === 'doc' ? sc().getBoundingClientRect() : null;
      const topo = Math.max(70, s ? s.top + 10 : 0), base = Math.min(innerHeight - 10, s ? s.bottom - 10 : innerHeight);
      if (r.top < topo || r.bottom > base) el.scrollIntoView({ block: r.height > base - topo ? 'start' : 'center' });
    }
    /* posições em coordenadas da página (tela + rolagem): assim o cursor acompanha quando o aluno rola */
    const centro = (el, ax = 0.5, ay = 0.5, f = fr(el)) => {
      if (!naTela(el)) { const a = desl(curFr), b = desl(f); return { x: pos.x - a.x + b.x, y: pos.y - a.y + b.y, f }; }
      const r = el.getBoundingClientRect(), o = desl(f);
      return { x: r.left + r.width * ax + o.x, y: r.top + r.height * ay + o.y, f };
    };

    /* ---------- spotlight e balão ---------- */
    function spotEm(el) {
      alvoEl = el;
      if (!el) { spot.classList.remove('on'); return; }
      const r = el.getBoundingClientRect(), p = 7;
      Object.assign(spot.style, { left: `${r.left - p}px`, top: `${r.top - p}px`, width: `${r.width + p * 2}px`, height: `${r.height + p * 2}px` });
      spot.classList.add('on');
    }
    function dizer(txt, tipo = '', voz = true) {
      if (tipo === '') msgAtual = txt;
      /* a mensagem vai se digitando; o resto fica invisível segurando o tamanho do balão */
      clearInterval(digT); digFim?.();
      let pronto; const terminou = new Promise((r) => { pronto = digFim = () => { if (digFim === pronto) digFim = null; r(); }; });
      const t = String(txt);
      if (reduz || !t) { balaoV.textContent = t; balaoR.textContent = ''; balaoTxt.classList.remove('digitando'); pronto(); }
      else {
        let k = 0;
        balaoV.textContent = ''; balaoR.textContent = t; balaoTxt.classList.add('digitando');
        const passo = Math.max(1, Math.round(t.length / 70));
        digT = setInterval(() => {
          k = Math.min(t.length, k + passo);
          balaoV.textContent = t.slice(0, k); balaoR.textContent = t.slice(k);
          if (k >= t.length) { clearInterval(digT); balaoTxt.classList.remove('digitando'); pronto(); }
        }, 24);
      }
      balao.className = `gd-balao on ${tipo}${opts.instrutor ? ' com-instrutor' : ''}${balao.parentNode !== lay ? ' encaixado' : ''}`;
      const inn = balao.firstElementChild; inn.classList.remove('pop'); void inn.offsetWidth; inn.classList.add('pop');
      posBalao();
      if (voz) falar(txt);
      return terminou;
    }
    function posBalao() {
      if (!balao.classList.contains('on') || balao.parentNode !== lay) return;
      const bw = balao.offsetWidth, bh = balao.offsetHeight, m = 16, topo = opts.margemTopo ?? 76;
      let x, y;
      if (!alvoEl || !alvoEl.isConnected) { x = (innerWidth - bw) / 2; y = topo + 12; }
      else {
        const r = alvoEl.getBoundingClientRect(), pref = passos[i]?.balao;
        if (pref === 'acima' && r.top - 22 - bh > topo) { x = r.left + r.width / 2 - bw / 2; y = r.top - 22 - bh; }
        else if (pref === 'abaixo' && r.bottom + 22 + bh < innerHeight - m) { x = r.left + r.width / 2 - bw / 2; y = r.bottom + 22; }
        else if (r.right + 34 + bw < innerWidth - m) { x = r.right + 34; y = r.top + r.height / 2 - bh / 2; }
        else if (r.left - 24 - bw > m) { x = r.left - 24 - bw; y = r.top + r.height / 2 - bh / 2; }
        else { x = r.left + r.width / 2 - bw / 2; y = r.bottom + 22 + bh < innerHeight - m ? r.bottom + 22 : r.top - 22 - bh; }
        x = clamp(x, m, innerWidth - bw - m); y = clamp(y, topo, innerHeight - bh - m);
      }
      balao.style.transform = tf(x, y);
    }
    let rf = 0;
    const reflow = () => { if (rf) return; rf = requestAnimationFrame(() => { rf = 0; if (alvoEl?.isConnected) spotEm(alvoEl); posBalao(); }); };
    addEventListener('scroll', reflow, true);
    addEventListener('resize', reflow);

    /* ---------- o cursor ---------- */
    const mostraCursor = () => { cur.classList.add('on'); cur.classList.remove('descansa'); cur.style.transform = tf(pos.x, pos.y); };
    const chk = (dg) => { if (dg !== demoGen || !vivo) throw ABORT; };
    function onda(p) {
      const o = document.createElement('div'); o.className = 'gd-onda'; o.style.transform = tf(p.x, p.y);
      o.innerHTML = '<i></i>'; camada(p === pos ? curFr : p.f).append(o);
      setTimeout(() => o.remove(), 700);
    }
    function marcaOk(el) {
      const p = el ? centro(el) : { x: innerWidth / 2 + scrollX, y: innerHeight / 2 + scrollY, f: 'win' };
      const o = document.createElement('div'); o.className = 'gd-ok'; o.style.transform = tf(p.x, p.y);
      o.innerHTML = `<i>${ICON.check}</i>`; camada(p.f).append(o);
      setTimeout(() => o.remove(), 1000);
    }
    function linhasDe(el) {
      if (el.matches('input,textarea')) return [el.getBoundingClientRect()];
      const rg = document.createRange(); rg.selectNodeContents(el);
      const out = [];
      for (const r of rg.getClientRects()) {
        if (r.width < 2 || r.height < 2) continue;
        const l = out.find((o) => Math.abs(o.top - r.top) < 4);
        if (l) { l.left = Math.min(l.left, r.left); l.right = Math.max(l.right, r.right); }
        else out.push({ left: r.left, right: r.right, top: r.top, height: r.height });
      }
      return out.length ? out.map((o) => ({ ...o, width: o.right - o.left })) : [el.getBoundingClientRect()];
    }

    /* ações da demonstração (cada uma interrompível por "Pular demonstração") */
    function acoes(dg) {
      const d = {
        async mover(alvo, ax = 0.5, ay = 0.62) {
          let el = await achar(alvo); chk(dg); if (!el) return;
          visivel(el); await wait(30);
          if (!naTela(el)) { el = alvo instanceof Element ? null : await achar(alvo, 1500); chk(dg); if (!el) return; }
          mostraCursor();
          const b = centro(el, ax, ay); paraFr(b.f);
          const { pts, dur } = curva(pos, b);
          await anima(cur, pts.map((p) => ({ transform: tf(p.x, p.y) })), dur);
          pos = b; chk(dg);
        },
        async clicar(alvo) {
          if (alvo) await d.mover(alvo);
          mostraCursor(); cur.classList.add('aperta'); onda(pos);
          await wait(reduz ? 120 : 260); cur.classList.remove('aperta'); chk(dg);
          await wait(160); chk(dg);
        },
        async digitar(alvo, texto) {
          const el = await achar(alvo); chk(dg); if (!el) return;
          await d.clicar(el);
          if (!naTela(el)) return;
          const r = el.getBoundingClientRect(), f = fr(el), dl = desl(f);
          const o = document.createElement('div'); o.className = 'gd-digita';
          Object.assign(o.style, { left: `${r.left + dl.x}px`, top: `${r.top + dl.y}px`, width: `${r.width}px`, height: `${r.height}px` });
          o.innerHTML = '<span></span><i></i>'; camada(f).append(o);
          const sp = o.firstChild, passo = clamp(1600 / String(texto).length, 35, 90);
          try {
            for (let k = 1; k <= texto.length; k++) { sp.textContent = texto.slice(0, k); await wait(reduz ? 0 : passo); chk(dg); }
            await wait(700); chk(dg);
          } finally { o.classList.add('sai'); setTimeout(() => o.remove(), 300); }
        },
        async selecionar(alvo) {
          const el = await achar(alvo); chk(dg); if (!el) return;
          visivel(el); await wait(30);
          if (!naTela(el)) return;
          const ls = linhasDe(el).filter((r) => r.width > 0 && r.height > 0);
          try {
            const f = fr(el), dl = desl(f), sx = dl.x, sy = dl.y;
            paraFr(f);
            for (const r of ls) {
              const ini = { x: r.left + sx, y: r.top + r.height * 0.6 + sy }, fim = { x: r.left + r.width + sx, y: ini.y };
              mostraCursor();
              const c = curva(pos, ini); await anima(cur, c.pts.map((p) => ({ transform: tf(p.x, p.y) })), c.dur); pos = ini; chk(dg);
              const m = document.createElement('i'); m.className = 'gd-marca';
              Object.assign(m.style, { left: `${r.left + sx}px`, top: `${r.top + sy}px`, width: `${r.width}px`, height: `${r.height}px` });
              SEL[f].append(m);
              const dur = reduz ? 120 : clamp(r.width * 2.2, 280, 1100);
              m.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: dur, easing: 'linear', fill: 'forwards' });
              await anima(cur, [{ transform: tf(ini.x, ini.y) }, { transform: tf(fim.x, fim.y) }], dur);
              pos = fim; chk(dg);
            }
            await wait(800); chk(dg);
          } finally { limpaSel(); }
        },
        async arrastar(de, para) {
          const a = await achar(de); chk(dg); const b = await achar(para); chk(dg);
          if (!a || !b) return;
          await d.mover(a);
          cur.classList.add('mao', 'aperta'); await wait(220); chk(dg);
          if (!naTela(a)) { cur.classList.remove('mao', 'aperta'); return; }
          const r = a.getBoundingClientRect();
          const f = document.createElement('div'); f.className = 'gd-fantasma';
          Object.assign(f.style, { width: `${r.width}px`, height: `${r.height}px` });
          const cl = a.cloneNode(true); cl.removeAttribute('id'); f.append(cl);
          paraFr('win');
          const off = { x: pos.x - r.left - scrollX, y: pos.y - r.top - scrollY };
          f.style.transform = tf(r.left + scrollX, r.top + scrollY); mundo.append(f);
          paraFr('win'); /* o item arrastado e o cursor andam juntos na camada da página */
          try {
            visivel(b); await wait(30);
            const alvoP = centro(b, 0.5, 0.45, 'win'), { pts, dur } = curva(pos, alvoP);
            const dd = dur * 1.25;
            await Promise.all([
              anima(cur, pts.map((p) => ({ transform: tf(p.x, p.y) })), dd),
              anima(f, pts.map((p) => ({ transform: tf(p.x - off.x, p.y - off.y) })), dd),
            ]);
            pos = alvoP; chk(dg);
            cur.classList.remove('aperta'); onda(pos); await wait(350); chk(dg);
          } finally { cur.classList.remove('mao', 'aperta'); f.classList.add('sai'); setTimeout(() => f.remove(), 300); }
        },
        esperar: (ms) => wait(ms).then(() => chk(dg)),
        dizer: (t) => { dizer(t); },
      };
      return d;
    }
    function limpaSel() { for (const b of Object.values(SEL)) { for (const m of b.children) m.classList.add('sai'); setTimeout(() => { b.textContent = ''; }, 300); } }

    function demoPadrao(P) {
      const a = P.alvo;
      switch (P.acao) {
        case 'clicar': return [{ clicar: a }];
        case 'digitar': return [{ digitar: { alvo: a, texto: P.exemplo || '…' } }];
        case 'selecionar': return [{ selecionar: a }];
        case 'arrastar': return P.destino ? [{ arrastar: { de: a, para: P.destino } }] : [{ mover: a }];
        case 'escolher_opcao': return [{ mover: a }];
        default: return a ? [{ mover: a }] : [];
      }
    }
    async function demonstrar(P) {
      const dg = ++demoGen;
      const d = acoes(dg);
      demoAtiva = true; barra.classList.add('demo');
      try {
        const roteiroD = P.demonstracao ?? demoPadrao(P);
        if (typeof roteiroD === 'function') await roteiroD(d, ctx);
        else for (const s of roteiroD) {
          if ('mover' in s) await d.mover(s.mover);
          else if ('clicar' in s) await d.clicar(s.clicar === true ? null : s.clicar);
          else if ('digitar' in s) await d.digitar(s.digitar.alvo || P.alvo, s.digitar.texto);
          else if ('selecionar' in s) await d.selecionar(s.selecionar);
          else if ('arrastar' in s) await d.arrastar(s.arrastar.de || P.alvo, s.arrastar.para || P.destino);
          else if ('esperar' in s) await d.esperar(s.esperar);
          else if ('dizer' in s) d.dizer(s.dizer);
        }
      } catch (e) { if (e !== ABORT) console.error('HC_guia demonstração:', e); }
      finally {
        if (dg === demoGen) {
          demoAtiva = false; barra.classList.remove('demo');
          ultimoToque = Date.now();
          setTimeout(() => { if (dg === demoGen && !demoAtiva) cur.classList.add('descansa'); }, 1400);
        }
      }
    }

    /* ---------- passos ---------- */
    const estado = () => ({ passo: passos[i]?.id, indice: i, chamado });
    const salvar = () => opts.aoMudar?.(estado());

    async function rodar(k, comDemo = true) {
      const g = ++gen;
      demoGen++; demoAtiva = false;
      i = k; feito = false; conferindo(0);
      const P = passos[i];
      pintaBarra(); salvar();
      /* opts.antes: a página prepara a tela do passo (ex.: mini-aula ou editor) */
      try { if (opts.antes) await opts.antes(P, api); } catch (e) { console.error('HC_guia antes:', e); }
      if (g !== gen || !vivo) return;
      /* opts.balaoEm(P): um lugar na página para o balão ficar encaixado (sem cobrir o conteúdo) */
      let casa = null; try { casa = opts.balaoEm?.(P) || null; } catch {}
      if (casa) { if (balao.parentNode !== casa) casa.append(balao); balao.classList.add('encaixado'); balao.style.transform = ''; }
      else if (balao.parentNode !== lay) { lay.append(balao); balao.classList.remove('encaixado'); }
      try { if (P.entrar) await P.entrar(ctx, api); } catch (e) { console.error('HC_guia entrar:', e); }
      if (g !== gen || !vivo) return;
      const el = await achar(P.alvo);
      if (g !== gen || !vivo) return;
      if (el) visivel(el);
      spotEm(el);
      dizer(P.mensagem || '');
      if (validar(P) === true) return sucesso(g);
      if (comDemo && !opts.semDemo) await demonstrar(P);
      if (g !== gen) return;
      ultimoToque = Date.now();
      checar();
    }
    function validar(P) {
      if (!P.validar) return false;
      try { return P.validar(ctx, api); } catch (e) { console.error('HC_guia validar:', e); return false; }
    }
    function dica(msg) {
      const agora = Date.now();
      if (agora - ultimaDica < 2200 && balao.classList.contains('dica')) return;
      ultimaDica = agora;
      dizer(msg, 'dica');
      clearTimeout(dicaTimer);
      const g = gen;
      dicaTimer = setTimeout(() => { if (g === gen && !feito && vivo) dizer(msgAtual, '', false); }, 4500);
    }
    async function sucesso(g) {
      if (feito) return;
      conferindo(0);
      feito = true; demoGen++; demoAtiva = false;
      clearTimeout(dicaTimer);
      const P = passos[i];
      if (P.marca) opts.aoMarcar?.(P.marca);
      pintaBarra();
      marcaOk(alvoEl);
      cur.classList.add('descansa');
      /* deixa a frase do instrutor terminar e espera 2 s antes de seguir para o próximo passo */
      await dizer(P.ok || ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)], 'ok', false);
      await wait(reduz ? 800 : 2000);
      if (g !== gen || !vivo) return;
      try { P.sair?.(ctx, api); } catch {}
      if (i + 1 < passos.length) rodar(i + 1);
      else fim();
    }
    function fim() {
      spotEm(null); balao.classList.remove('on'); cur.classList.remove('on');
      i = passos.length - 1; salvar();
      opts.aoTerminar?.(api);
    }

    /* confere depois de cada ação do aluno */
    let ct = 0, ultimoEv = null, ultimaDigitacao = 0;
    function checar(ev) {
      if (ev) ultimoEv = ev;
      clearTimeout(ct);
      ct = setTimeout(() => {
        if (feito || !vivo) return;
        const P = passos[i], e = ultimoEv; ultimoEv = null;
        const r = validar(P);
        if (r !== true) conferindo(0);
        if (r === true) {
          /* digitando: só conclui quando o aluno para (ou aperta Enter / sai do campo), para terminar com calma */
          const pausa = P.acao === 'digitar' ? (P.esperarDigitar ?? 2000) : 0;
          const falta = pausa - (Date.now() - ultimaDigitacao);
          if (falta > 0 && !(e && (e.type === 'change' || (e.type === 'keyup' && e.key === 'Enter')))) { conferindo(falta + 60); ct = setTimeout(() => checar({ type: 'pausa', target: document.activeElement }), falta + 60); return; }
          return sucesso(gen);
        }
        if (!e) return;
        if (typeof r === 'string' && r) return dica(r);
        for (const er of P.erros || []) {
          if (er.quando && !(e.target instanceof Element && e.target.closest(er.quando))) continue;
          let bate = false; try { bate = er.se ? er.se(ctx, api, e) : true; } catch {}
          if (bate) return dica(er.mensagem);
        }
        if (P.acao === 'clicar' && e.type === 'pointerdown' && alvoEl && e.target instanceof Element && !alvoEl.contains(e.target) && !e.target.closest('.gd-barra,.gd-chamado'))
          dica(P.dica || 'Quase! Clique no lugar que está brilhando.');
      }, 140);
    }
    const toque = (e) => {
      if (e.target instanceof Element && e.target.closest('.gd-barra,.gd-chamado')) return;
      ultimoToque = Date.now();
      if (e.type === 'input' || e.type === 'keyup') ultimaDigitacao = ultimoToque;
      /* o aluno assumiu: a demonstração para na hora */
      if (demoAtiva && (e.type === 'pointerdown' || e.type === 'input' || e.type === 'keyup' || e.type === 'click')) pularDemo();
      checar(e);
    };
    const EVS = ['pointerdown', 'click', 'input', 'change', 'keyup', 'mouseup', 'drop', 'dragend'];
    EVS.forEach((t) => document.addEventListener(t, toque, true));
    const sel = () => { if (!feito && passos[i]?.acao === 'selecionar') checar({ type: 'selectionchange', target: document.activeElement }); };
    document.addEventListener('selectionchange', sel);

    /* parado 15 s: demonstra de novo. O anel azul em volta do "Repetir explicação" vai se preenchendo até lá */
    const anel = barra.querySelector('.gd-anel');
    let anelP = -1;
    const pintaAnel = () => {
      if (!anel) return;
      const ativo = vivo && !feito && !demoAtiva;
      const p = ativo ? Math.min(100, ((Date.now() - ultimoToque) / 15000) * 100) : 0;
      anel.classList.toggle('on', ativo);
      anel.classList.toggle('volta', p < anelP); /* voltou a zero (o aluno mexeu): sem animar para trás */
      anel.style.setProperty('--p', (100 - p).toFixed(2));
      anelP = p;
    };
    const ocioso = setInterval(() => {
      pintaAnel();
      if (!vivo || feito || demoAtiva || document.hidden) return;
      if (Date.now() - ultimoToque > 15000) { ultimoToque = Date.now(); repetir(false); }
    }, 1000);

    function repetir(falarDeNovo = true) {
      if (feito) return;
      const P = passos[i];
      if (alvoEl?.isConnected) spotEm(alvoEl);
      dizer(P.mensagem || '', '', falarDeNovo);
      demonstrar(P);
    }
    function pularDemo() {
      demoGen++; demoAtiva = false; barra.classList.remove('demo');
      cur.classList.remove('mao', 'aperta'); cur.classList.add('descansa');
      lay.querySelectorAll('.gd-fantasma,.gd-digita').forEach((n) => n.remove()); SEL.win.textContent = ''; SEL.doc.textContent = '';
      ultimoToque = Date.now();
    }
    function parar() {
      vivo = false; gen++; demoGen++;
      clearInterval(ocioso); clearTimeout(ct); clearTimeout(dicaTimer);
      EVS.forEach((t) => document.removeEventListener(t, toque, true));
      document.removeEventListener('selectionchange', sel);
      removeEventListener('scroll', reflow, true); removeEventListener('scroll', segue, { capture: true }); removeEventListener('resize', reflow);
      window.speechSynthesis?.cancel();
      lay.remove(); barra.remove(); aviso.remove();
      document.documentElement.classList.remove('gd-on', 'gd-inline');
    }

    const api = {
      roteiro: R, ctx,
      passo: () => passos[i], indice: () => i, estado,
      checar: () => checar({ type: 'externo', target: document.activeElement }),
      ir: (k) => rodar(typeof k === 'number' ? k : passos.findIndex((p) => p.id === k)),
      proximo: () => (i + 1 < passos.length ? rodar(i + 1) : fim()),
      repetir, pularDemo, parar, chamarProfessor,
      dizer: (t, tipo) => (tipo === 'dica' ? dica(t) : dizer(t, tipo || '')),
      falar,
    };
    rodar(i);
    return api;
  }
  function escHTML(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  window.HC_guia = { roteiro, iniciar, roteiros: ROTEIROS, falar };
})();
