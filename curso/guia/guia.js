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
     acao: clicar | digitar | selecionar | arrastar | escolher_opcao | livre | procurar
           procurar = "procure na tela": o cursor NÃO mostra no começo; o aluno acha e clica no alvo sozinho.
                      Ajuda: 1 dica (P.dica: 'Fica na barra de cima') · 2 o cursor aponta a região (P.regiao) · 3 o cursor aponta o alvo.
                      Sem validar, o passo fica feito quando o aluno clica no alvo. P.errou: frase de quando clica no lugar errado.
                      P.erraEm: só cliques dentro deste seletor contam como erro (ex.: '.hc-tb', quando o aluno precisa clicar no texto antes).
     alvo: seletor CSS ou função (ctx) => elemento
     demonstracao: lista [{mover}|{clicar}|{digitar:{alvo,texto}}|{selecionar}|{arrastar:{de,para}}|{esperar}|{dizer}]
                   ou função async (d, ctx) => { await d.mover(...); await d.clicar(); }
                   (sem demonstracao: o motor monta uma a partir da acao)
     validar(ctx, guia): true = feito · texto = dica calma · false = continua esperando
     erros: [{ quando: 'seletor', se: (ctx, guia, evento) => bool, mensagem }]
     perde: 'o título perdeu o negrito' → o passo é conferido de novo depois de feito; se se desfizer
            (Ctrl+Z, apagou), o guia avisa "Opa, o título perdeu o negrito!" e volta nele
            (perde: true usa a frase pronta da conferência de HC_conferir, em curso/guia/conferir.js)
     validar pode vir da biblioteca HC_conferir (C.negrito(C.titulo), C.imagens(3)…): ela traz .elogio
            (usado quando o passo não tem "ok") e .falta (o modo de teste mostra o que falta)
     dica: texto da ajuda nível 1 · pulso: false (sem anel no alvo) · curta: false (sempre a demonstração inteira)

   Roteiro (opcionais): resumos { [etapa]: { aprendeu, titulo } } → cartão "Etapa concluída"
                        perguntas { [etapa]: { p, opcoes: [...], certa: n, explica, dica } } → pergunta rápida no cartão
                        areas { [etapa]: 'formatação' } → "Seu ponto forte" no relatório
                        explicacoes { [acao]: { titulo, passos: [...] } } → mini-explicação de quem erra muito

   Ajuda em níveis (por passo): 1 dica em texto · 2 demonstração · 3 "faço com você" (o cursor faz uma parte e
   espera o aluno fazer igual). Sobe quando o aluno erra ou fica 15 s parado. Parado 40 s: o instrutor chama pelo
   nome; 90 s: opts.aoTravar(true). Depois de 8 s, um anel discreto pulsa no alvo.

   Outras opções de iniciar: aoStatus(status, relatorio) · aoHumor(humor, imagem) ·
   metricas (as salvas antes) · ultimaVez (data do último salvamento: mostra o resumo "Você já fez…") ·
   chamadoEm · teste (botão "Teste" na barra) · bonusPorSequencia / bonusMax (moedas a cada 5 seguidos sem ajuda)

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
  /* ajuda nível 1 (dica em texto) quando o passo não traz "dica" própria */
  const DICA_ACAO = {
    clicar: 'Dica: procure o botão que o cursor mostrou e clique uma vez nele.',
    digitar: 'Dica: clique no lugar que o cursor mostrou e escreva com o teclado.',
    selecionar: 'Dica: coloque o mouse no começo do texto, segure o botão e arraste até o fim. Depois solte.',
    arrastar: 'Dica: segure o botão do mouse em cima do item, leve até o lugar e solte.',
    escolher_opcao: 'Dica: leia as opções com calma e clique na que você acha certa.',
    livre: 'Dica: siga o que está escrito aqui no balão, com calma.',
    procurar: 'Dica: olhe a tela com calma, de cima para baixo. Procure pelo desenho ou pelo nome.',
    responder: 'Dica: leia a pergunta de novo, devagar. Pense no que você acabou de fazer.',
    ligar: 'Dica: toque num item da esquerda e depois no par dele na direita.',
    ordenar: 'Dica: pense no que vem primeiro. Toque nele e depois no próximo.',
  };
  /* mini-explicação extra quando o aluno erra muito o mesmo tipo de ação */
  const EXPLICA = {
    selecionar: { titulo: 'Como selecionar um texto', passos: ['Coloque a setinha do mouse bem no começo do texto.', 'Aperte e SEGURE o botão esquerdo do mouse.', 'Sem soltar, arraste até o fim do texto: ele fica azul.', 'Agora solte. Pronto, o texto está selecionado!'] },
    digitar: { titulo: 'Como escrever no lugar certo', passos: ['Clique uma vez no lugar onde quer escrever.', 'Veja a barrinha piscando: é ali que as letras aparecem.', 'Escreva com o teclado, sem pressa.', 'Errou uma letra? Aperte a tecla ⌫ (apagar).'] },
    clicar: { titulo: 'Como achar o botão certo', passos: ['Olhe para onde o cursor-guia foi.', 'Leve a setinha do mouse até lá.', 'Clique uma vez com o botão esquerdo.', 'Muitos botões pedem um texto selecionado antes!'] },
    procurar: { titulo: 'Como achar alguma coisa na tela', passos: ['Comece olhando a parte de cima da tela: é onde ficam os menus e botões.', 'Passe a setinha do mouse por cima dos botões: muitos mostram o nome.', 'Procure pelo desenho (o ícone) ou pela palavra.', 'Achou? Clique uma vez nele.'] },
    arrastar: { titulo: 'Como arrastar', passos: ['Coloque a setinha em cima do item.', 'Aperte e SEGURE o botão esquerdo.', 'Leve o item até o lugar, sem soltar.', 'Chegou? Agora solte o botão.'] },
  };
  const FOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 3.5-1.6 5.2-1.6 8.1 0 1.3.8 2.4 2 2.4s2.1-1 2.1-2.4c0-.7-.2-1.3-.5-2 2.6 1.6 4.5 4.3 4.5 7.4A6.5 6.5 0 0 1 12 22a6.5 6.5 0 0 1-6.5-6.5C5.5 10 12 7.6 12 2z" fill="currentColor"/></svg>';

  /* ---------- sons curtos (Web Audio, sem arquivos); tocam com o mesmo botão de som da barra ---------- */
  let actx = null;
  function som(tipo) {
    if (!vozLigada) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const notas = { acerto: [[660, 0], [880, 0.09]], erro: [[300, 0], [240, 0.1]], etapa: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3]], pergunta: [[587, 0], [784, 0.08]] }[tipo];
      if (!notas) return;
      const t0 = actx.currentTime + 0.01;
      for (const [f, d] of notas) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = tipo === 'erro' ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(tipo === 'erro' ? 0.07 : 0.1, t0 + d + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t0 + d + 0.22);
        o.connect(g).connect(actx.destination); o.start(t0 + d); o.stop(t0 + d + 0.25);
      }
    } catch {}
  }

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
    let alvoEl = null, ultAlvo = null, msgAtual = '', ultimoToque = Date.now(), ultimaDica = 0, dicaTimer = 0, chamado = !!opts.chamado;
    /* ajuda em níveis (por passo): 0 = só a explicação · 1 = dica em texto · 2 = demonstração · 3 = "faço com você" */
    let ajuda = 0, ajudaEm = 0, usouAjuda = false, juntoAtivo = false, vezResolve = null;
    /* parado: toqueReal só muda quando o aluno mexe (as repetições automáticas não contam) */
    let toqueReal = Date.now(), perguntou40 = false, travado = false, pausa = false, retorno = null, inicioPasso = Date.now(), escondidoEm = 0, tempoFora = 0;
    let chamadoEm = opts.chamadoEm || (chamado ? Date.now() : 0);
    /* métricas para o relatório (ficam salvas junto com o progresso) */
    const M = Object.assign({ etapas: {}, acoes: {}, dicas: 0, erros: 0, passos: 0, seq: 0, seqMax: 0, bonus: 0, rapidos: 0, explicou: {}, perguntas: {} }, opts.metricas || {});
    const nomeCurto = String(opts.nomeAluno || '').trim().split(/\s+/)[0] || '';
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
        <div class="gd-balao-tx">${opts.instrutor ? `<b class="gd-balao-nome"></b>` : ''}<p><span class="gd-v"></span><i class="gd-car"></i><span class="gd-r"></span></p><div class="gd-bal-b"></div>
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
      <span class="gd-b-fogo" title="Passos seguidos sem ajuda">${FOGO}<b></b></span>
      ${opts.teste ? `<button type="button" class="gd-b-btn gd-b-teste" data-gd="teste" title="Modo de teste (só para quem cria o roteiro)"><span>Teste</span></button>` : ''}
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
      else if (k === 'teste') abreTeste();
    });
    aviso.querySelector('button').addEventListener('click', () => chamarProfessor(false));
    function chamarProfessor(on) { chamado = !!on; chamadoEm = chamado ? chamadoEm || Date.now() : 0; pintaChamado(); salvar(); status(); }
    const pintaFogo = () => {
      const f = barra.querySelector('.gd-b-fogo');
      f.classList.toggle('on', M.seq >= 2);
      f.querySelector('b').textContent = M.seq;
    };
    pintaFogo();

    /* ---------- status do aluno (opts.aoStatus, opcional) ---------- */
    let stUlt = '';
    function status(forca) {
      if (!opts.aoStatus) return;
      const P = passos[i] || {};
      const nEt = R.etapas.length;
      const s = {
        passo: P.id, indice: i, total: passos.length,
        etapa: typeof P.etapa === 'number' ? P.etapa : 0, etapas: nEt,
        etapaNome: typeof P.etapa === 'number' ? R.etapas[P.etapa - 1] || '' : String(P.etapa ?? ''),
        chamado, chamadoEm, travado, terminou: i >= passos.length - 1 && feito,
        paradoDesde: Date.now() - toqueReal > 40000 ? toqueReal : 0,
        ajuda, dicas: M.dicas, erros: M.erros, seq: M.seq,
      };
      const k = JSON.stringify(s);
      if (k === stUlt && !forca) return;
      stUlt = k;
      try { opts.aoStatus(s, relatorio()); } catch {}
    }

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
      ultAlvo = { el, x: r.left, y: r.top };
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
      balaoB.textContent = '';
      humor(tipo === 'ok' ? 'feliz' : tipo === 'dica' ? 'pensativo' : 'neutro');
      posBalao();
      if (voz) falar(txt);
      return terminou;
    }
    /* botões dentro do balão (ex.: "Sim, mostre de novo"); somem na próxima fala */
    const balaoB = balao.querySelector('.gd-bal-b');
    function botoes(lista) {
      balaoB.textContent = '';
      for (const b of lista) {
        const el = document.createElement('button'); el.type = 'button'; el.textContent = b.t;
        if (b.sec) el.className = 'sec';
        el.addEventListener('click', (e) => { e.stopPropagation(); balaoB.textContent = ''; b.f(); });
        balaoB.append(el);
      }
      posBalao();
    }
    /* humor do instrutor: feliz, pensativo, comemorando ou neutro. Se o personagem tiver poses
       (instrutor.poses = { feliz: 'img', ... }), troca a imagem; senão só o jeito de mexer muda */
    let humorAt = '';
    function humor(m) {
      if (m === humorAt) return;
      humorAt = m;
      balao.dataset.humor = m;
      const img = balao.querySelector('.gd-balao-av img'), pose = opts.instrutor?.poses?.[m] || opts.instrutor?.img;
      if (img && pose && img.getAttribute('src') !== pose) img.src = pose;
      try { opts.aoHumor?.(m, pose); } catch {}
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
    /* alvo dentro de uma lista que rola sozinha (ex.: resultados da pesquisa): a seta que está
       apontando para ele anda junto com a lista */

    const segueLista = (e) => {
      const s = e.target;
      if (!(s instanceof Element) || s === sc() || !alvoEl?.isConnected || !s.contains(alvoEl)) return;
      const r = alvoEl.getBoundingClientRect();
      if (ultAlvo?.el === alvoEl && cur.classList.contains('on')) {
        const dx = r.left - ultAlvo.x, dy = r.top - ultAlvo.y, k = cur.getBoundingClientRect(), m = 80;
        const perto = k.left > ultAlvo.x - m && k.left < ultAlvo.x + r.width + m && k.top > ultAlvo.y - m && k.top < ultAlvo.y + r.height + m;
        if ((dx || dy) && perto) { pos = { x: pos.x + dx, y: pos.y + dy }; cur.style.transform = tf(pos.x, pos.y); }
      }
      ultAlvo = { el: alvoEl, x: r.left, y: r.top };
    };
    addEventListener('scroll', segueLista, { passive: true, capture: true });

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
        /* procure na tela: na ajuda 2 o cursor só aponta a região; na 3, o próprio alvo */
        case 'procurar': return P.regiao && ajuda < 3 ? [{ mover: P.regiao }] : [{ mover: a }];
        default: return a ? [{ mover: a }] : [];
      }
    }
    /* "faço com você": depois de cada parte da demonstração o cursor para e espera o aluno fazer igual */
    async function vez(dg) {
      chk(dg);
      demoAtiva = false; barra.classList.remove('demo'); juntoAtivo = true;
      cur.classList.add('descansa');
      dizer(nomeCurto ? `Sua vez, ${nomeCurto}! Faça igual ao que eu fiz.` : 'Sua vez! Faça igual ao que eu fiz.', 'vez');
      await new Promise((r) => { vezResolve = r; });
      vezResolve = null;
      chk(dg);
      /* espera o aluno terminar essa parte (1,5 s sem mexer) antes de mostrar a próxima */
      while (Date.now() - ultimoToque < 1500) { await wait(250); chk(dg); }
      if (feito) throw ABORT;
      juntoAtivo = false; demoAtiva = true; barra.classList.add('demo');
      cur.classList.remove('descansa');
    }
    async function demonstrar(P, modo) {
      const dg = ++demoGen;
      let d = acoes(dg);
      demoAtiva = true; barra.classList.add('demo');
      if (modo === 'junto') {
        /* só as ações de primeiro nível ganham a pausa (o clicar de dentro do digitar não) */
        const base = d; let prof = 0;
        d = { ...base };
        for (const k of ['clicar', 'digitar', 'selecionar', 'arrastar']) {
          d[k] = async (...a) => { prof++; try { await base[k](...a); } finally { prof--; } if (!prof) await vez(dg); };
        }
      }
      try {
        if (modo === 'curta') {
          /* modo rápido: o cursor só aponta; a demonstração completa fica num botão */
          if (P.alvo) await d.mover(P.alvo);
          botoes([{ t: 'Ver demonstração', sec: true, f: () => demonstrar(P) }]);
          return;
        }
        if (modo === 'junto') dizer('Vamos fazer juntos: eu faço uma parte e você faz igual.', 'vez');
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
        if (modo === 'junto' && dg === demoGen && !feito) { dizer(passos[i].mensagem || '', '', false); }
      } catch (e) { if (e !== ABORT) console.error('HC_guia demonstração:', e); }
      finally {
        if (dg === demoGen) juntoAtivo = false;
        if (dg === demoGen) {
          demoAtiva = false; barra.classList.remove('demo');
          ultimoToque = Date.now();
          setTimeout(() => { if (dg === demoGen && !demoAtiva) cur.classList.add('descansa'); }, 1400);
        }
      }
    }

    /* ---------- passos ---------- */
    const estado = () => ({ passo: passos[i]?.id, indice: i, chamado, chamadoEm, metricas: M, relatorio: relatorio() });
    const salvar = () => opts.aoMudar?.(estado());
    const etKey = (P) => String(P?.etapa ?? '');
    const etM = (P) => (M.etapas[etKey(P)] = M.etapas[etKey(P)] || { ms: 0, dicas: 0, erros: 0 });
    let falhas = {}, falhaT = 0;
    let achou = null; /* passo "procurar" em que o aluno já tocou no alvo */

    async function rodar(k, comDemo = true) {
      const g = ++gen;
      demoGen++; demoAtiva = false; juntoAtivo = false; vezResolve?.();
      i = k; feito = false; conferindo(0);
      ajuda = 0; ajudaEm = 0; usouAjuda = false; perguntou40 = false;
      inicioPasso = Date.now(); tempoFora = 0; toqueReal = Date.now();
      escondePulso();
      const P = passos[i];
      pintaBarra(); salvar(); status();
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
      if (validar(P) === true) {
        /* já feito: antes de seguir, confere se algum passo anterior se desfez */
        const j = conferirAnteriores(true);
        return j >= 0 ? voltarPara(j) : sucesso(g);
      }
      /* quem vem acertando rápido e sem ajuda vê só o cursor apontando (a demonstração completa fica num botão) */
      const curta = M.rapidos >= 3 && !P.tela && P.curta !== false;
      if (comDemo && !opts.semDemo && P.acao !== 'procurar') await demonstrar(P, curta ? 'curta' : undefined);
      if (g !== gen) return;
      ultimoToque = Date.now();
      checar();
    }
    function validar(P) {
      if (!P.validar) return P.acao === 'procurar' ? achou === P : false;
      try { return P.validar(ctx, api); } catch (e) { console.error('HC_guia validar:', e); return false; }
    }
    function dica(msg) {
      const agora = Date.now();
      if (agora - ultimaDica < 2200 && balao.classList.contains('dica')) return;
      ultimaDica = agora;
      dizer(msg, 'dica');
      clearTimeout(dicaTimer);
      const g = gen;
      dicaTimer = setTimeout(() => { if (g === gen && !feito && vivo && !juntoAtivo) dizer(msgAtual, '', false); }, 4500);
    }

    /* ---------- ajuda em 3 níveis: 1 dica em texto · 2 demonstração do cursor · 3 "faço com você" ---------- */
    function contaAjuda() {
      usouAjuda = true; M.dicas++; etM(passos[i]).dicas++; M.rapidos = 0;
      if (M.seq) { M.seq = 0; pintaFogo(); }
    }
    function nivel(n, msg) {
      const P = passos[i];
      ajuda = Math.min(3, n); ajudaEm = Date.now();
      contaAjuda();
      if (ajuda === 1) dica(msg || P.dica || DICA_ACAO[P.acao] || P.mensagem || '');
      else if (ajuda === 2) { dica(msg ? `${msg} Olha como faz:` : 'Olha de novo como faz:'); demonstrar(P); }
      else demonstrar(P, 'junto');
      status();
    }
    /* o aluno travou (parado 15 s): sobe um nível */
    function ajudar() { if (!feito && !pausa) nivel(ajuda + 1); }
    /* o aluno errou: a mensagem do erro já é a dica; erros seguidos sobem o nível (no máximo a cada 6 s) */
    function erro(msg) {
      const P = passos[i];
      M.erros++; etM(P).erros++; M.acoes[P.acao] = (M.acoes[P.acao] || 0) + 1;
      som('erro');
      usouAjuda = true; M.rapidos = 0;
      if (M.seq) { M.seq = 0; pintaFogo(); }
      /* errou muito o mesmo tipo de ação: uma mini-explicação extra (uma vez por tipo) */
      const ex = (R.explicacoes || {})[P.acao] || EXPLICA[P.acao];
      if (ex && M.acoes[P.acao] >= 4 && !M.explicou[P.acao]) { M.explicou[P.acao] = 1; salvar(); dica(msg); miniExplica(ex); return; }
      if (ajuda === 0) { nivel(1, msg); return; }
      if (Date.now() - ajudaEm > 6000 && !demoAtiva && !juntoAtivo) { nivel(ajuda + 1, msg); return; }
      dica(msg);
    }

    async function sucesso(g) {
      if (feito) return;
      conferindo(0);
      feito = true; demoGen++; demoAtiva = false; juntoAtivo = false; vezResolve?.();
      clearTimeout(dicaTimer); escondePulso();
      const P = passos[i];
      /* métricas: tempo do passo (sem contar o tempo fora da aba) e sequência sem ajuda */
      const dur = clamp(Date.now() - inicioPasso - tempoFora, 0, 600000);
      etM(P).ms += dur; M.passos++;
      let extra = '';
      if (!usouAjuda) {
        M.seq++; M.seqMax = Math.max(M.seqMax, M.seq);
        M.rapidos = dur < 30000 ? M.rapidos + 1 : 0;
        if (M.seq === 3 || (M.seq >= 5 && M.seq % 5 === 0)) {
          extra = ` ${M.seq} seguidos sem ajuda! 🔥`;
          const b = opts.bonusPorSequencia || 0, max = opts.bonusMax ?? 100;
          if (b && M.seq % 5 === 0 && M.bonus < max) { M.bonus = Math.min(max, M.bonus + b); extra += ` +${b} moedas de bônus.`; }
        }
      } else { M.seq = 0; M.rapidos = 0; }
      pintaFogo();
      if (P.marca) opts.aoMarcar?.(P.marca);
      pintaBarra();
      marcaOk(alvoEl);
      som('acerto');
      cur.classList.add('descansa');
      salvar(); status();
      /* deixa a frase do instrutor terminar e espera 2 s antes de seguir para o próximo passo */
      await dizer((P.ok || P.validar?.elogio || ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)]) + extra, 'ok', false);
      await wait(reduz ? 800 : 2000);
      if (g !== gen || !vivo) return;
      try { P.sair?.(ctx, api); } catch {}
      /* voltou para arrumar um passo que se desfez: segue de onde estava */
      let prox = i + 1, voltou = false;
      if (retorno != null) { if (retorno > i) { prox = retorno; voltou = true; } retorno = null; }
      /* fim de uma etapa: cartão "Etapa concluída" (com a pergunta rápida, se o roteiro tiver) */
      M.cartoes = M.cartoes || {};
      if (prox < passos.length && !voltou && passos[prox].etapa !== P.etapa && !M.cartoes[etKey(P)] && (R.resumos || {})[etKey(P)]) {
        M.cartoes[etKey(P)] = 1; salvar();
        await cartaoEtapa(P, prox);
        if (g !== gen || !vivo) return;
      }
      if (prox < passos.length) rodar(prox);
      else fim();
    }
    function fim() {
      spotEm(null); balao.classList.remove('on'); cur.classList.remove('on');
      i = passos.length - 1; salvar(); status(true);
      opts.aoTerminar?.(api);
    }

    /* ---------- desfez um passo já feito (Ctrl+Z, apagou…): volta para ele ---------- */
    /* só os passos com "perde" (o que o aluno perdeu, ex.: 'o título perdeu o negrito') são conferidos de novo */
    function conferirAnteriores(ja) {
      if (R.conferirAnteriores === false) return -1;
      const agora = Date.now();
      for (let j = 0; j < i; j++) {
        const Q = passos[j]; if (!Q.perde) continue;
        if (validar(Q) === true) { delete falhas[Q.id]; continue; }
        falhas[Q.id] = falhas[Q.id] || agora;
        /* espera 1,8 s: o aluno pode estar no meio de uma mudança */
        if (ja || agora - falhas[Q.id] >= 1800) return j;
      }
      return -1;
    }
    async function voltarPara(j) {
      const Q = passos[j], g = ++gen;
      falhas = {};
      retorno = Math.max(retorno ?? 0, i);
      demoGen++; demoAtiva = false; juntoAtivo = false; vezResolve?.();
      escondePulso(); som('erro');
      const perdeu = typeof Q.perde === 'string' ? Q.perde : Q.validar?.perde;
      await dizer(perdeu ? `Opa, ${perdeu}! Vamos arrumar.` : 'Opa, uma parte que você já tinha feito se desfez. Vamos arrumar.', 'dica');
      await wait(reduz ? 600 : 1400);
      if (g !== gen || !vivo) return;
      rodar(j);
    }

    /* confere depois de cada ação do aluno */
    let ct = 0, ultimoEv = null, ultimaDigitacao = 0;
    function checar(ev) {
      if (ev) ultimoEv = ev;
      clearTimeout(ct);
      ct = setTimeout(() => {
        if (feito || !vivo || pausa) return;
        const P = passos[i], e = ultimoEv; ultimoEv = null;
        const j = conferirAnteriores();
        if (j >= 0) return voltarPara(j);
        clearTimeout(falhaT);
        if (Object.keys(falhas).length) falhaT = setTimeout(() => checar({ type: 'externo', target: document.activeElement }), 1900);
        const r = validar(P);
        if (r !== true) conferindo(0);
        if (r === true) {
          /* digitando: só conclui quando o aluno para (ou aperta Enter / sai do campo), para terminar com calma */
          const pausaDig = P.acao === 'digitar' ? (P.esperarDigitar ?? 2000) : 0;
          const falta = pausaDig - (Date.now() - ultimaDigitacao);
          if (falta > 0 && !(e && (e.type === 'change' || (e.type === 'keyup' && e.key === 'Enter')))) { conferindo(falta + 60); ct = setTimeout(() => checar({ type: 'pausa', target: document.activeElement }), falta + 60); return; }
          return sucesso(gen);
        }
        if (!e || e.type === 'externo' || e.type === 'pausa') return;
        if (typeof r === 'string' && r) return dica(r);
        for (const er of P.erros || []) {
          if (er.quando && !(e.target instanceof Element && e.target.closest(er.quando))) continue;
          let bate = false; try { bate = er.se ? er.se(ctx, api, e) : true; } catch {}
          if (bate) return erro(er.mensagem);
        }
        if (P.acao === 'clicar' && e.type === 'pointerdown' && alvoEl && e.target instanceof Element && !alvoEl.contains(e.target) && !e.target.closest('.gd-barra,.gd-chamado'))
          erro(P.dica || 'Quase! Clique no lugar que o cursor mostrou.');
        else if (P.acao === 'procurar' && (e.type === 'pointerdown' || e.type === 'click') && e.target instanceof Element && !(alvoAgora()?.contains(e.target)) && (!P.erraEm || e.target.closest(P.erraEm)) && !e.target.closest('.gd-barra,.gd-chamado')) {
          /* clicou no lugar errado: na 1ª vez só lembra o que procurar; depois a ajuda sobe */
          erro(P.errou || (ajuda ? 'Não é esse. Olhe com calma e procure de novo.' : `Não é esse. ${P.dica || 'Olhe com calma e procure de novo.'}`));
        }
      }, 140);
    }
    const FORA = '.gd-barra,.gd-chamado,.gd-bal-b,.gd-card-w,.gd-teste';
    const toque = (e) => {
      if (e.target instanceof Element && e.target.closest(FORA)) return;
      if (pausa) return;
      const estavaParado = Date.now() - toqueReal > 40000;
      ultimoToque = Date.now(); toqueReal = ultimoToque;
      escondePulso();
      const eraTravado = travado;
      if (travado) { travado = false; try { opts.aoTravar?.(false); } catch {} }
      if (estavaParado || eraTravado) status();
      if (e.type === 'input' || e.type === 'keyup') ultimaDigitacao = ultimoToque;
      /* procure na tela: achou quando toca no alvo */
      if (passos[i]?.acao === 'procurar' && (e.type === 'pointerdown' || e.type === 'click') && e.target instanceof Element) { const al = alvoAgora(); if (al && al.contains(e.target)) achou = passos[i]; }
      /* "faço com você": o aluno fez a parte dele */
      if (vezResolve && /^(pointerdown|input|keyup|drop)$/.test(e.type)) vezResolve();
      /* o aluno assumiu: a demonstração para na hora */
      else if (demoAtiva && (e.type === 'pointerdown' || e.type === 'input' || e.type === 'keyup' || e.type === 'click')) pularDemo();
      checar(e);
    };
    const EVS = ['pointerdown', 'click', 'input', 'change', 'keyup', 'mouseup', 'drop', 'dragend'];
    EVS.forEach((t) => document.addEventListener(t, toque, true));
    const sel = () => { if (!feito && passos[i]?.acao === 'selecionar') checar({ type: 'selectionchange', target: document.activeElement }); };
    document.addEventListener('selectionchange', sel);

    /* ---------- pulso discreto no alvo quando o aluno demora (8 s), sem escurecer nada ---------- */
    let pulso = null;
    const alvoAgora = () => {
      const a = passos[i]?.alvo;
      try { const el = a instanceof Element ? a : typeof a === 'function' ? a(ctx) : a ? document.querySelector(a) : null; return naTela(el) ? el : null; } catch { return null; }
    };
    function mostraPulso() {
      const P = passos[i];
      if (R.pulso === false || P.pulso === false || P.tela || (P.acao === 'procurar' && ajuda < 3)) return escondePulso();
      const el = alvoAgora(); if (!el) return escondePulso();
      const r = el.getBoundingClientRect();
      if (r.width > innerWidth * 0.6 || r.height > innerHeight * 0.45 || r.width < 4) return escondePulso();
      const f = fr(el), o = desl(f);
      if (!pulso) { pulso = document.createElement('div'); pulso.className = 'gd-pulso'; pulso.innerHTML = '<svg aria-hidden="true"><rect width="100%" height="100%" rx="14" pathLength="100"/></svg>'; }
      if (pulso.parentNode !== camada(f)) camada(f).append(pulso);
      Object.assign(pulso.style, { left: `${r.left + o.x - 6}px`, top: `${r.top + o.y - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
      if (!pulso.classList.contains('on')) requestAnimationFrame(() => pulso?.classList.add('on'));
    }
    function escondePulso() { pulso?.classList.remove('on'); }

    /* ---------- parado em níveis: 15 s sobe a ajuda · 40 s o instrutor chama pelo nome · 90 s marca como travado ---------- */
    const anel = barra.querySelector('.gd-anel');
    let anelP = -1;
    const pintaAnel = () => {
      if (!anel) return;
      const ativo = vivo && !feito && !demoAtiva && !juntoAtivo && !pausa;
      const p = ativo ? Math.min(100, ((Date.now() - ultimoToque) / 15000) * 100) : 0;
      anel.classList.toggle('on', ativo);
      anel.classList.toggle('volta', p < anelP); /* voltou a zero (o aluno mexeu): sem animar para trás */
      anel.style.setProperty('--p', (100 - p).toFixed(2));
      anelP = p;
    };
    function perguntaTudoBem() {
      dizer(`${nomeCurto ? `${nomeCurto}, está` : 'Está'} tudo bem? Quer que eu mostre de novo?`, 'dica');
      botoes([
        { t: 'Sim, mostre de novo', f: () => { toqueReal = ultimoToque = Date.now(); status(); nivel(Math.max(2, ajuda + 1)); } },
        { t: 'Estou bem', sec: true, f: () => { toqueReal = ultimoToque = Date.now(); status(); dizer(passos[i].mensagem || '', '', false); } },
      ]);
    }
    const ocioso = setInterval(() => {
      pintaAnel();
      if (!vivo || feito || pausa || document.hidden) return;
      const agora = Date.now(), parado = agora - toqueReal;
      if (!demoAtiva && !juntoAtivo && agora - ultimoToque > 8000) mostraPulso();
      if (parado > 90000 && !travado) { travado = true; try { opts.aoTravar?.(true); } catch {} }
      else if (parado > 40000 && !perguntou40 && !demoAtiva && !juntoAtivo) { perguntou40 = true; ultimoToque = agora; perguntaTudoBem(); }
      else if (!demoAtiva && !juntoAtivo && agora - ultimoToque > 15000) { ultimoToque = agora; ajudar(); }
      status();
    }, 1000);

    /* ---------- o aluno saiu da atividade (trocou de aba / minimizou) e voltou ---------- */
    const visib = () => {
      if (document.hidden) { escondidoEm = Date.now(); return; }
      if (!escondidoEm) return;
      const fora = Date.now() - escondidoEm; escondidoEm = 0; tempoFora += fora;
      toqueReal = ultimoToque = Date.now();
      if (fora < 4000 || feito || pausa || !vivo) return;
      const P = passos[i];
      demoGen++; demoAtiva = false;
      dizer(`Bem-vindo de volta${nomeCurto ? `, ${nomeCurto}` : ''}! Você estava aqui: ${P.mensagem || ''}`);
      msgAtual = P.mensagem || '';
      demonstrar(P);
    };
    document.addEventListener('visibilitychange', visib);

    function repetir(falarDeNovo = true) {
      if (feito) return;
      const P = passos[i];
      if (alvoEl?.isConnected) spotEm(alvoEl);
      if (falarDeNovo) contaAjuda(); /* pediu a explicação de novo: conta como ajuda */
      dizer(P.mensagem || '', '', falarDeNovo);
      demonstrar(P, ajuda >= 3 ? 'junto' : undefined);
    }
    function pularDemo() {
      demoGen++; demoAtiva = false; juntoAtivo = false; vezResolve?.(); barra.classList.remove('demo');
      cur.classList.remove('mao', 'aperta'); cur.classList.add('descansa');
      lay.querySelectorAll('.gd-fantasma,.gd-digita').forEach((n) => n.remove()); SEL.win.textContent = ''; SEL.doc.textContent = '';
      ultimoToque = Date.now();
    }

    /* ---------- cartões (etapa concluída, bem-vindo de volta, mini-explicação) ---------- */
    const avatar = (m) => {
      const it = opts.instrutor; if (!it) return `<span class="gd-card-selo">${ICON.check}</span>`;
      return `<span class="gd-card-av" data-humor="${m}" style="--a:${it.cores?.[0] || '#7dd3fc'};--b:${it.cores?.[1] || '#2563eb'}"><img src="${escHTML(it.poses?.[m] || it.img)}" alt="" draggable="false"></span>`;
    };
    function cartao(html, o = {}) {
      return new Promise((ok) => {
        pausa = true; escondePulso(); demoGen++; demoAtiva = false; juntoAtivo = false; vezResolve?.();
        const w = document.createElement('div'); w.className = 'gd-card-w';
        w.innerHTML = `<div class="gd-card ${o.cls || ''}" role="dialog" aria-modal="true">${o.confete ? confete() : ''}${html}
          <div class="gd-card-b"><button type="button" class="gd-card-seguir"${o.esconder ? ' hidden' : ''}>${escHTML(o.botao || 'Continuar')}</button></div></div>`;
        document.body.append(w);
        requestAnimationFrame(() => w.classList.add('in'));
        const seguir = w.querySelector('.gd-card-seguir');
        const fecha = () => {
          w.classList.remove('in'); setTimeout(() => w.remove(), 280);
          pausa = false; toqueReal = ultimoToque = Date.now(); humor('neutro'); ok();
        };
        seguir.addEventListener('click', fecha);
        if (!o.esconder) setTimeout(() => seguir.focus(), 350);
        o.montar?.(w, seguir);
        aberto = { w, fecha };
      });
    }
    let aberto = null;
    function confete() {
      const C = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#059669', '#facc15'];
      return `<div class="gd-confete" aria-hidden="true">${[...Array(22)].map((_, k) => `<i style="--x:${(k * 41) % 100}%;--d:${(k % 6) * 70}ms;--r:${(k * 67) % 360}deg;--c:${C[k % C.length]}"></i>`).join('')}</div>`;
    }
    function cartaoEtapa(P, prox) {
      const k = etKey(P), info = (R.resumos || {})[k] || {}, q = (R.perguntas || {})[k];
      const num = typeof P.etapa === 'number';
      const titulo = info.titulo || (num ? `Etapa ${P.etapa} concluída!` : `${P.etapa} concluída!`);
      som('etapa'); humor('comemorando');
      falar(`${titulo} ${info.aprendeu ? `Você aprendeu: ${info.aprendeu}.` : ''}`);
      const de = (i + 1) / passos.length, ate = prox / passos.length;
      return cartao(`
        ${avatar('comemorando')}
        ${num ? `<small class="gd-card-k">Etapa ${P.etapa} de ${R.etapas.length} · ${escHTML(R.etapas[P.etapa - 1] || '')}</small>` : ''}
        <h3>${escHTML(titulo)}</h3>
        ${info.aprendeu ? `<p class="gd-card-ap"><b>Você aprendeu:</b> ${escHTML(info.aprendeu)}</p>` : ''}
        <div class="gd-card-bar"><i style="transform:scaleX(${Math.min(de, ate)})"></i></div>
        ${M.seq >= 2 ? `<p class="gd-card-seq">${FOGO}<span><b>${M.seq}</b> passos seguidos sem ajuda</span></p>` : ''}
        ${q ? `<div class="gd-q"><b class="gd-q-p">${escHTML(q.p)}</b><div class="gd-q-ops">${q.opcoes.map((o, n) => `<button type="button" data-n="${n}">${escHTML(o)}</button>`).join('')}</div><p class="gd-q-r" aria-live="polite"></p></div>` : ''}`,
      {
        confete: true, cls: 'etapa', esconder: !!q,
        montar: (w, seguir) => {
          requestAnimationFrame(() => requestAnimationFrame(() => { const b = w.querySelector('.gd-card-bar i'); if (b) b.style.transform = `scaleX(${ate})`; }));
          if (!q) return;
          const qb = w.querySelector('.gd-q'), r = qb.querySelector('.gd-q-r');
          let tent = 0;
          qb.querySelector('.gd-q-ops').addEventListener('click', (e) => {
            const b = e.target.closest('button'); if (!b || qb.classList.contains('feito') || b.disabled) return;
            tent++;
            if (+b.dataset.n === q.certa) {
              b.classList.add('certa'); qb.classList.add('feito'); r.textContent = q.explica || 'Isso mesmo!';
              som('acerto'); M.perguntas[k] = tent === 1 ? 1 : 0; salvar();
              seguir.hidden = false; seguir.focus();
            } else {
              b.classList.add('errada'); b.disabled = true; r.textContent = q.dica || 'Quase! Pense mais um pouco e tente outra.';
              som('erro');
            }
          });
        },
      });
    }
    function miniExplica(ex) {
      humor('pensativo');
      falar(`${ex.titulo}. ${ex.passos.join(' ')}`);
      return cartao(`
        ${avatar('pensativo')}
        <small class="gd-card-k">Dica rápida</small>
        <h3>${escHTML(ex.titulo)}</h3>
        <ol class="gd-card-ol">${ex.passos.map((t, n) => `<li style="--i:${n}"><b>${n + 1}</b><span>${escHTML(t)}</span></li>`).join('')}</ol>`,
      { botao: 'Entendi, vou tentar', cls: 'explica' }).then(() => { if (vivo && !feito) demonstrar(passos[i]); });
    }
    /* reabriu depois de um tempo: resumo do que já foi feito antes de continuar */
    function boasVindas() {
      const P = passos[i], et = typeof P.etapa === 'number' ? P.etapa : 0;
      const feitas = R.etapas.slice(0, Math.max(0, et - 1)), faltam = R.etapas.slice(Math.max(0, et - 1));
      humor('feliz');
      const fala = `Que bom te ver de novo${nomeCurto ? `, ${nomeCurto}` : ''}!`;
      falar(fala);
      return cartao(`
        ${avatar('feliz')}
        <small class="gd-card-k">Continuando a atividade</small>
        <h3>${escHTML(fala)}</h3>
        ${feitas.length ? `<p class="gd-card-ap"><b>Você já fez:</b></p><ul class="gd-card-ul ok">${feitas.map((t) => `<li>${ICON.check}<span>${escHTML(t)}</span></li>`).join('')}</ul>` : `<p class="gd-card-ap">Você já começou as mini-aulas.</p>`}
        ${faltam.length ? `<p class="gd-card-ap"><b>Agora ${faltam.length === 1 ? 'falta' : 'faltam'}:</b></p><ul class="gd-card-ul">${faltam.map((t, n) => `<li class="${n ? '' : 'agora'}"><i>${et + n}</i><span>${escHTML(t)}</span></li>`).join('')}</ul>` : ''}`,
      { botao: 'Continuar de onde parei', cls: 'volta' });
    }

    /* ---------- relatório (tempo por etapa, dicas, erros, ponto forte e onde ajudar) ---------- */
    function relatorio() {
      const areas = R.areas || {};
      const ets = Object.entries(M.etapas).map(([k, v]) => ({ etapa: k, nome: /^\d+$/.test(k) ? R.etapas[k - 1] || k : k, area: areas[k] || null, ...v }));
      const peso = (e) => e.dicas * 2 + e.erros;
      const comArea = ets.filter((e) => e.area);
      let forte = null, ajudarEm = null;
      if (comArea.length) {
        const s = [...comArea].sort((a, b) => peso(a) - peso(b) || a.ms - b.ms);
        forte = s[0].area;
        const pior = s[s.length - 1];
        if (peso(pior) > 0 && pior.area !== forte) ajudarEm = pior.area;
      }
      const ac = Object.entries(M.acoes).sort((a, b) => b[1] - a[1])[0];
      return {
        etapas: ets, dicas: M.dicas, erros: M.erros, passos: M.passos, seqMax: M.seqMax, bonus: M.bonus,
        forte, ajudar: ajudarEm, acaoMaisErrada: ac && ac[1] >= 2 ? ac[0] : null,
        perguntas: M.perguntas, ms: ets.reduce((a, e) => a + e.ms, 0),
      };
    }

    /* ---------- modo de teste (para quem cria o roteiro) ---------- */
    let teste = null, testeT = 0;
    function abreTeste() {
      if (teste) { teste.remove(); teste = null; clearInterval(testeT); return; }
      teste = document.createElement('div'); teste.className = 'gd-teste';
      teste.innerHTML = `<header><b>Modo de teste</b><button type="button" data-t="x" aria-label="Fechar">×</button></header>
        <label><span>Ir para o passo</span><select>${passos.map((p, n) => `<option value="${n}">${n + 1}. ${escHTML(p.id)} · ${escHTML(String(p.etapa ?? ''))}</option>`).join('')}</select></label>
        <div class="gd-t-st"></div>
        <div class="gd-t-b">
          <button type="button" data-t="erro">Simular erro</button>
          <button type="button" data-t="p15">Parado 15 s</button>
          <button type="button" data-t="p40">Parado 40 s</button>
          <button type="button" data-t="p90">Parado 90 s</button>
          <button type="button" data-t="junto">Faço com você</button>
          <button type="button" data-t="volta">Saiu e voltou</button>
          <button type="button" data-t="cartao">Cartão da etapa</button>
          <button type="button" data-t="explica">Mini-explicação</button>
          <button type="button" data-t="retomar">Bem-vindo de volta</button>
          <button type="button" data-t="feito">Concluir passo</button>
        </div>`;
      document.body.append(teste);
      const sl = teste.querySelector('select');
      sl.addEventListener('change', () => rodar(+sl.value));
      teste.addEventListener('click', (e) => {
        const b = e.target.closest('[data-t]'); if (!b) return;
        const t = b.dataset.t, P = passos[i];
        if (t === 'x') return abreTeste();
        if (t === 'erro') erro('Simulação: o aluno errou. ' + (P.dica || DICA_ACAO[P.acao] || ''));
        else if (t === 'p15') ultimoToque = Date.now() - 15500;
        else if (t === 'p40') { toqueReal = ultimoToque = Date.now() - 40500; perguntou40 = false; }
        else if (t === 'p90') { toqueReal = Date.now() - 90500; perguntou40 = true; }
        else if (t === 'junto') nivel(3);
        else if (t === 'volta') { escondidoEm = Date.now() - 6000; visib(); }
        else if (t === 'cartao') { const k = etKey(P); if ((R.resumos || {})[k]) cartaoEtapa(P, i + 1); else toastTeste('Esta etapa não tem resumo (R.resumos).'); }
        else if (t === 'explica') { const ex = (R.explicacoes || {})[P.acao] || EXPLICA[P.acao] || EXPLICA.clicar; miniExplica(ex); }
        else if (t === 'retomar') boasVindas();
        else if (t === 'feito') sucesso(gen);
      });
      const pinta = () => {
        if (!teste) return;
        if (+sl.value !== i && document.activeElement !== sl) sl.value = i;
        const P = passos[i];
        let r, falta = '';
        try { r = P.validar ? P.validar(ctx, api) : '(sem validar)'; } catch (er) { r = 'erro: ' + er.message; }
        try { falta = P.validar?.falta?.(ctx) || ''; } catch {}
        const desfeitos = passos.slice(0, i).filter((Q) => Q.perde && validar(Q) !== true).map((Q) => Q.id);
        teste.querySelector('.gd-t-st').innerHTML = `
          <p><b>${escHTML(P.id)}</b> · ${escHTML(P.acao || '')} · ajuda nível ${ajuda}${juntoAtivo ? ' (esperando o aluno)' : ''}</p>
          <p>validar → <code>${escHTML(JSON.stringify(r))}</code></p>
          ${r === true ? '<p class="ok">Passo feito.</p>' : `<p class="nao">Passo ainda não feito${falta ? ` porque falta: ${escHTML(falta)}` : typeof r === 'string' ? `: ${escHTML(r)}` : ''}.</p>`}
          <p>Parado: ${Math.round((Date.now() - toqueReal) / 1000)} s · sem ajuda: ${M.seq} · dicas: ${M.dicas} · erros: ${M.erros}</p>
          ${desfeitos.length ? `<p class="nao">Passos anteriores desfeitos: ${escHTML(desfeitos.join(', '))}</p>` : ''}`;
      };
      pinta(); testeT = setInterval(pinta, 600);
    }
    function toastTeste(t) { const p = teste?.querySelector('.gd-t-st'); if (p) p.insertAdjacentHTML('afterbegin', `<p class="nao">${escHTML(t)}</p>`); }

    function parar() {
      vivo = false; gen++; demoGen++; vezResolve?.();
      clearInterval(ocioso); clearTimeout(ct); clearTimeout(dicaTimer); clearTimeout(falhaT); clearInterval(testeT);
      EVS.forEach((t) => document.removeEventListener(t, toque, true));
      document.removeEventListener('selectionchange', sel);
      document.removeEventListener('visibilitychange', visib);
      removeEventListener('scroll', reflow, true); removeEventListener('scroll', segue, { capture: true }); removeEventListener('scroll', segueLista, { capture: true }); removeEventListener('resize', reflow);
      window.speechSynthesis?.cancel();
      lay.remove(); barra.remove(); aviso.remove(); teste?.remove(); aberto?.w.remove();
      pausa = false;
      document.documentElement.classList.remove('gd-on', 'gd-inline');
    }

    const api = {
      roteiro: R, ctx,
      passo: () => passos[i], indice: () => i, estado,
      checar: () => checar({ type: 'externo', target: document.activeElement }),
      ir: (k) => rodar(typeof k === 'number' ? k : passos.findIndex((p) => p.id === k)),
      proximo: () => (i + 1 < passos.length ? rodar(i + 1) : fim()),
      repetir, pularDemo, parar, chamarProfessor, ajudar, relatorio,
      metricas: () => M,
      dizer: (t, tipo) => (tipo === 'dica' ? dica(t) : dizer(t, tipo || '')),
      erro: (t) => erro(t),
      falar, som,
    };
    /* reabriu depois de um tempo (opts.ultimaVez, padrão 8 h): resumo antes de continuar */
    if (opts.ultimaVez && i > 0 && Date.now() - opts.ultimaVez > (opts.retomarApos ?? 8 * 3600e3)) boasVindas().then(() => { if (vivo) rodar(i); });
    else rodar(i);
    return api;
  }
  function escHTML(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  window.HC_guia = { roteiro, iniciar, roteiros: ROTEIROS, falar };
})();
