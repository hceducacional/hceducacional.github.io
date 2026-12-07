/* =========================================================
   JC-01 "Overclock Match" — a parte visual (tela de carregamento, menu, mapa,
   tabuleiro, especiais, vitória e derrota). As regras ficam em combo-motor.js
   e as fases em combo-fases.js.

   Pontuação: na escala de 13.000 do site (5 estrelas a cada 2.000, Superstar em 11.000
   e Megastar em 12.000). As estrelas rendem moedas do Saldo HC na hora
   em que acendem no arco (7,00 cada, +6,57 no Superstar e +8,00 no Megastar: até 49,57 por
   partida); as moedas descem girando até o saldo, embaixo no centro.
   Reforços pagos com o Saldo HC: Caneta Laser, Loop Infinito (embaralha), Pulso e +5 jogadas (quando acabam),
   comprados na Loja do jogo (pacotes com desconto). 5 vidas: cada fase começada gasta 1 (volta se vencer); recarga de 30 min.
   ========================================================= */
(() => {
  const Mo = window.HC_comboMotor, { FASES, ZONAS } = window.HC_comboFases;
  const COD = 'JC-01', MOEDAS = 49.57;
  const POR_ESTRELA = 7, SUPERSTAR = 6.57, MEGASTAR = 8; // 5 × 7,00 + 6,57 + 8,00 = 49,57
  const XP_ESTRELA = 123; // XP da plataforma por estrela acesa na partida (as 5 + Superstar + Megastar)
  const moedasDe = (p) => { const st = STAR_AT.filter((t) => p >= t).length, rk = p >= MEGA_AT ? 2 : p >= SUPER_AT ? 1 : 0; return Math.round((st * POR_ESTRELA + (rk >= 1 ? SUPERSTAR : 0) + (rk >= 2 ? MEGASTAR : 0)) * 100) / 100; };
  /* facilidade: a barra enche mais rápido que a do robô de calibragem (teto × FACIL) */
  const FACIL = .88; // 1 = tão difícil quanto o robô de calibragem; menor = mais fácil (era .62 e ficou fácil demais)
  const PTS_MAX = 13000, STAR_AT = [2000, 4000, 6000, 8000, 10000], SUPER_AT = 11000, MEGA_AT = 12000;
  const PRECO = { mais5: 35 };
  /* ---------- loja do jogo: pacotes com desconto (pagos com o Saldo HC) ----------
     preço de 1 unidade fica em curso/loja-itens.js (Caneta 30, Loop 20, Pulso 45); aqui os pacotes.
     Vida avulsa: 25. Kits = 1, 3 ou 6 de cada poder. tag: selo do cartão */
  const VIDA_PRECO = 25;
  const PACOTES_PW = [{ n: 1, d: 0 }, { n: 3, d: .1, tag: 'Mais vendido' }, { n: 5, d: .2, tag: 'Melhor preço' }];
  const PACOTES_VIDA = [{ n: 1, preco: 25 }, { n: 3, preco: 65, tag: 'Mais vendido' }, { n: 5, preco: 100, tag: 'Melhor preço' }];
  const KITS = [
    { id: 'kit-basico', nome: 'Kit Básico', n: 1, d: .1, frase: '1 de cada poder para dar aquele empurrão.' },
    { id: 'kit-turbo', nome: 'Kit Turbo', n: 3, d: .2, tag: 'Mais vendido', frase: '3 de cada poder. Ótimo para as fases difíceis.' },
    { id: 'kit-mega', nome: 'Kit Mega', n: 6, d: .3, tag: 'Melhor oferta', frase: '6 de cada poder com o maior desconto da loja.' },
  ];
  /* poderes do jogo: comprados em quantidade na Loja de itens (categoria Poderes, curso/loja-itens.js) */
  const PODERES_JOGO = [
    { id: 'pw-martelo', b: 'martelo', curto: 'Caneta', nome: 'Caneta Laser', dica: 'Toque na peça que quer apagar', img: 'caneta', cor: '#a78bfa' },
    { id: 'pw-embaralhar', b: 'embaralhar', curto: 'Loop', nome: 'Loop Infinito', dica: 'Peças misturadas', img: 'infinito', cor: '#38bdf8' },
    { id: 'pw-pulso', b: 'pulso', curto: 'Pulso', nome: 'Pulso Elétrico', dica: 'Toque numa peça para soltar a descarga em cruz', img: 'raio', cor: '#facc15' },
  ];
  const PW_IMG = (pw) => `assets/jogos/combo/poderes/${pw.img}.webp`;
  const qtdPw = (id) => window.HC_loja?.quantos?.(id) || 0;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmtC = (v) => (window.HC_cashFmt ? window.HC_cashFmt(v) : (+v).toFixed(2).replace('.', ','));
  const fmtP = (v) => Math.round(v).toLocaleString('pt-BR');
  const starsOf = (p) => STAR_AT.filter((t) => p >= t).length;
  /* posição na barra: as 5 estrelas, o Superstar e o Megastar com o mesmo espaço entre si */
  const MARCAS = [0, ...STAR_AT, SUPER_AT, MEGA_AT];
  /* ponto do arco (0 a 100% da esquerda para a direita), em % da caixa do arco */
  const barPct = (p) => { if (p >= MEGA_AT) return 100; const i = MARCAS.findIndex((t) => t > p) - 1; const k = (p - MARCAS[i]) / (MARCAS[i + 1] - MARCAS[i]); return ((i + k) / (MARCAS.length - 1)) * 100; };
  const rankOf = (p) => (p >= MEGA_AT ? 'mega' : p >= SUPER_AT ? 'super' : '');
  const COIN = 'assets/moeda/moeda.webp';

  /* as peças: nome, cores do brilho e o desenho (traço branco, 40×40) */
  const PECAS = [
    { nome: 'Cartão de memória', c1: '#ff6b6b', c2: '#c81e1e', d: '<rect x="8" y="5" width="24" height="30" rx="4"/><circle cx="20" cy="17" r="7"/><circle cx="20" cy="17" r="1.5" fill="#fff"/><path d="M26.5 27 21.5 19"/><circle cx="13" cy="30" r="1.3" fill="#fff"/>' },
    { nome: 'Cursor', c1: '#c084fc', c2: '#7e22ce', d: '<rect x="11" y="5" width="18" height="30" rx="9"/><path d="M20 5v10M11 15h18"/><rect x="18.6" y="8" width="2.8" height="5" rx="1.4" fill="#fff" stroke="none"/>' },
    { nome: 'Chip', c1: '#4ade80', c2: '#15803d', d: '<rect x="11" y="11" width="18" height="18" rx="2.5"/><rect x="16" y="16" width="8" height="8" rx="1"/><path d="M15 6v5M20 6v5M25 6v5M15 29v5M20 29v5M25 29v5M6 15h5M6 20h5M6 25h5M29 15h5M29 20h5M29 25h5"/>' },
    { nome: 'Pendrive', c1: '#f472b6', c2: '#db2777', d: '<rect x="12.5" y="14" width="15" height="21" rx="3.5"/><rect x="15" y="5" width="10" height="9" rx="1.2"/><path d="M18 8.5h1M21 8.5h1M17 22h6"/>' },
    { nome: 'Disquete', c1: '#818cf8', c2: '#4338ca', d: '<path d="M8.5 6.5h19l5 5v21a1.5 1.5 0 0 1-1.5 1.5h-22A1.5 1.5 0 0 1 7.5 32.5v-25a1 1 0 0 1 1-1Z"/><path d="M13 6.5v8h12v-8M21.5 9v3"/><rect x="12" y="21" width="16" height="13" rx="1"/>' },
    { nome: 'Monitor', c1: '#22d3ee', c2: '#0e7490', d: '<rect x="5" y="7" width="30" height="20" rx="3"/><path d="M15.5 34h9M20 27v7"/><path d="M10 21l5-5 4 4 6-7" stroke-width="2.4"/>' },
  ];
  const ARQ = '<path d="M5 12a2.5 2.5 0 0 1 2.5-2.5h7.5l3 3h14.5A2.5 2.5 0 0 1 35 15v15.5a2.5 2.5 0 0 1-2.5 2.5h-25A2.5 2.5 0 0 1 5 30.5Z"/><path d="M20 16.5v11M15 23l5 5 5-5"/>';
  const NUVEM = '<path d="M12.5 30.5a7 7 0 0 1-1.2-13.9 9.5 9.5 0 0 1 18.4-2.2 7.8 7.8 0 0 1 .8 16.1Z"/><path d="M15 24h10M20 19v10" stroke-width="2.6"/>';
  const svgP = (d) => `<svg viewBox="0 0 40 40" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  /* as peças em 3D (assets/jogos/combo/p0…p5.webp, feitas a partir dos desenhos do Canva) */
  const IMG3D = (t) => `assets/jogos/combo/p${t}.webp`;
  const pecaImg = (t) => `<img class="cd-3d" src="${IMG3D(t)}" alt="" draggable="false">`;
  /* tecla (quadrado 2×2 de iguais): uma tecla neon na cor da peça, com uma das letras abaixo e a peça no canto */
  const COR_PECA = ['#ff6b6b', '#c084fc', '#4ade80', '#f472b6', '#818cf8', '#22d3ee']; // cores das peças 3D novas (dez/2026)
  const TECLAS = ['P', 'A', 'C', 'H', 'E', 'Enter', 'Ctrl', 'Esc', 'Tab', 'Shift', 'F5', 'Alt', 'Del', '@'];
  const teclaDe = (id) => TECLAS[id % TECLAS.length];
  const teclaHTML = (p) => { const l = teclaDe(p.id); return `<span class="cd-key${l.length > 2 ? ' w' : l.length > 1 ? ' m' : ''}" style="--kc:${COR_PECA[p.t] || '#22d3ee'}"><b>${l}</b><img class="cd-key-p" src="${IMG3D(p.t)}" alt="" draggable="false"></span>`; };
  const pecaSvg = (p) => (p.t === 'f' ? svgP(ARQ) : p.s === 'c' ? svgP(NUVEM) : p.s === 'k' ? teclaHTML(p) : pecaImg(p.t));
  const ICO = {
    x: '<path d="M6 6l12 12M18 6 6 18"/>', ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', back: '<path d="M15 18l-6-6 6-6"/>', pause: '<path d="M9 5v14M15 5v14"/>',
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
    pulso: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>',
    loja: '<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    vida: '<path d="M12 20.5s-7.6-4.7-9.4-9.3C1.2 7.6 3.5 4 7 4c2 0 3.6 1.1 5 2.9C13.4 5.1 15 4 17 4c3.5 0 5.8 3.6 4.4 7.2-1.8 4.6-9.4 9.3-9.4 9.3Z" fill="currentColor" stroke="none"/>',
    rel: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
    luz: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/>',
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
    worms: svgP('<path d="M8 27c0-5 4-6 7-6s6-3 6-7 3-6 6-6 6 3 6 6" stroke-width="6" stroke="#4ade80"/><circle cx="33" cy="14" r="1.6" fill="#052e16" stroke="none"/><path d="M8 27c0 3 2 5 5 5"/>'),
  };
  const objIco = (it) => (it.k[0] === 'p' && it.k !== 'pontos' ? `<span class="cd-oi pc3d">${pecaImg(it.t)}</span>` : `<span class="cd-oi ${it.k}">${OBJ_ICO[it.k]}</span>`);
  const OBJ_TXT = { pontos: 'Faça os pontos', listras: 'Crie Varreduras', sobrecarga: 'Crie Sobrecargas', nuvem: 'Crie Nuvens', virus: 'Limpe os vírus', blocos: 'Quebre os blocos', arquivos: 'Baixe os arquivos', worms: 'Elimine os worms' };
  /* curiosidades de informática que aparecem no caminho do mapa ("Você sabia?") */
  const CURIO_MOEDAS = 50, CURIO_SEG = 10; // cada curiosidade paga 50 moedas uma vez, depois de 10 s de leitura
  const curioLida = (q) => !!window.HC_loja?.temMarca?.(`${COD}-curio-${q}`);
  const CURIOSIDADES = [
    ['O primeiro mouse era de madeira', 'Em 1964, o engenheiro Douglas Engelbart criou o primeiro mouse: uma caixinha de madeira com duas rodinhas de metal por baixo. O nome veio do fio, que lembrava o rabo de um ratinho.'],
    ['De onde vem a palavra "bug"', 'Em 1947, a equipe da cientista Grace Hopper achou uma mariposa presa dentro do computador Harvard Mark II, causando um defeito. Ela foi colada no caderno de anotações, e "bug" (inseto) virou o nome de qualquer erro em programas.'],
    ['Um computador do tamanho de uma sala', 'O ENIAC, de 1946, pesava cerca de 27 toneladas e ocupava uma sala inteira, com quase 18 mil válvulas. Hoje um celular faz milhões de vezes mais contas por segundo do que ele.'],
    ['Bits e bytes', 'O computador entende só dois sinais: 0 e 1 (desligado e ligado). Cada um é um bit. Juntando 8 bits você tem 1 byte, que dá para guardar uma letra. Um texto de uma página tem uns 2 mil bytes.'],
    ['Quantos disquetes cabem num pendrive?', 'Um disquete guardava 1,44 MB. Para encher um pendrive de 32 GB você precisaria de mais de 22 mil disquetes, uma pilha com uns 70 metros de altura!'],
    ['Por que o teclado é QWERTY?', 'A ordem das letras veio das máquinas de escrever do século 19. Ela separava letras muito usadas juntas para as hastes de metal não travarem. O computador herdou essa ordem e ela ficou até hoje.'],
    ['O @ do e-mail', 'Em 1971, Ray Tomlinson mandou o primeiro e-mail entre dois computadores. Ele escolheu o símbolo @ ("arroba", "at" em inglês) para separar o nome da pessoa do nome do computador.'],
    ['O primeiro site ainda existe', 'Em 1991, Tim Berners-Lee publicou o primeiro site da história, que explicava o que era a World Wide Web. Ele continua no ar em info.cern.ch.'],
    ['Um HD de uma tonelada', 'O primeiro disco rígido, o IBM 350 de 1956, pesava perto de uma tonelada e guardava só uns 3,75 MB, menos do que uma foto de celular hoje.'],
    ['Copiar e colar', 'Os comandos de copiar, recortar e colar foram popularizados nos anos 1970 pelo cientista Larry Tesler. Hoje Ctrl+C e Ctrl+V estão entre os atalhos mais usados do mundo.'],
    ['RAM esquece tudo', 'A memória RAM é rápida, mas temporária: guarda o que está aberto agora e se apaga quando o computador desliga. Por isso é importante salvar o arquivo no HD, SSD ou na nuvem.'],
    ['O que é a nuvem?', 'Guardar "na nuvem" é guardar seus arquivos em computadores enormes (servidores) dentro de prédios chamados data centers, ligados à internet. Assim você acessa de qualquer lugar.'],
    ['Pixels', 'Pixel vem de "picture element", elemento de imagem. Uma tela Full HD tem 1920 por 1080 pontinhos, mais de 2 milhões de pixels acendendo com cores diferentes.'],
    ['O primeiro vírus era uma brincadeira', 'Em 1971 surgiu o Creeper, que pulava entre computadores mostrando "Eu sou o Creeper, me pegue se puder!". Logo depois criaram o Reaper, considerado o primeiro antivírus, para apagá-lo.'],
    ['Senha boa é senha longa', 'Uma frase com várias palavras, como "girafa azul come pastel", é muito mais difícil de adivinhar do que uma palavra curta com símbolos. E nunca use a mesma senha em todo lugar!'],
    ['O nome Google', 'O nome veio de "googol", o número 1 seguido de 100 zeros. A ideia era mostrar a quantidade gigante de informação que o buscador queria organizar.'],
    ['Mais forte que a ida à Lua', 'O computador que guiou a Apollo 11 até a Lua, em 1969, tinha bem menos memória e velocidade do que qualquer celular de hoje.'],
    ['Backup 3-2-1', 'Uma regra simples para não perder arquivos: tenha 3 cópias, em 2 lugares diferentes (como computador e pendrive), e 1 delas fora de casa ou na nuvem.'],
  ];
  const PLURAL = ['cartões', 'cursores', 'chips', 'pendrives', 'disquetes', 'monitores'];
  const objTxt = (it) => (it.k[0] === 'p' && it.k !== 'pontos' ? `Junte ${PLURAL[it.t]}` : OBJ_TXT[it.k]);

  /* ---------- sons do jogo (Web Audio, sem arquivos) ----------
     Timbres mais graves e macios: tudo passa por um filtro que corta os agudos, um compressor
     e um eco curto (sala). Notas na região média-grave (Sol 2 a Dó 5), em escala pentatônica. */
  let somOn = true; try { somOn = localStorage.getItem('cd-som') !== '0'; } catch {}
  /* volumes que o jogador escolhe (0 a 1): música começa em 50%, efeitos em 100% */
  const lerVol = (k, pad) => { try { const v = parseFloat(localStorage.getItem(k)); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : pad; } catch { return pad; } };
  let volMus = lerVol('cd-vol-mus', .5), volFx = lerVol('cd-vol-fx', 1);
  let ac = null, bus = null, musBus = null;
  function setVol(tipo, v) {
    v = Math.min(1, Math.max(0, v));
    if (tipo === 'mus') volMus = v; else volFx = v;
    try { localStorage.setItem(tipo === 'mus' ? 'cd-vol-mus' : 'cd-vol-fx', String(v)); } catch {}
    const n = tipo === 'mus' ? musBus : bus;
    if (n && ac) { n.gain.cancelScheduledValues(ac.currentTime); n.gain.setTargetAtTime(v * (tipo === 'mus' ? 2 : 1), ac.currentTime, .05); }
  }
  function audio() {
    if (!somOn) return null;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .2;
        /* equalização dos efeitos (antes era um passa-baixa em 2600 Hz, que abafava tudo): tira o grave que o
           alto-falante do celular não toca e só embola (abaixo de ~100 Hz), baixa um pouco o "lamaçal" em 250 Hz,
           realça a faixa de presença (3 kHz, onde o ouvido entende o som) e só apara o chiado acima de 11 kHz */
        const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 100; hp.Q.value = .6;
        const ls = ac.createBiquadFilter(); ls.type = 'lowshelf'; ls.frequency.value = 250; ls.gain.value = -3;
        const pr = ac.createBiquadFilter(); pr.type = 'peaking'; pr.frequency.value = 3000; pr.Q.value = .8; pr.gain.value = 3.5;
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 11000; lp.Q.value = .5;
        hp.connect(ls); ls.connect(pr); pr.connect(lp);
        const revHp = ac.createBiquadFilter(); revHp.type = 'highpass'; revHp.frequency.value = 380; // eco sem grave (não embola)
        const rev = ac.createConvolver(), len = Math.floor(ac.sampleRate * 1.2), buf = ac.createBuffer(2, len, ac.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / len) ** 3; }
        rev.buffer = buf;
        const wet = ac.createGain(); wet.gain.value = .16;
        const master = ac.createGain(); master.gain.value = .9;
        bus = ac.createGain(); bus.gain.value = volFx;
        musBus = ac.createGain(); musBus.gain.value = volMus * 2; musBus.connect(ac.destination); // 50% = volume original das músicas
        bus.connect(hp); lp.connect(comp); bus.connect(revHp); revHp.connect(rev); rev.connect(wet); wet.connect(comp); comp.connect(master); master.connect(ac.destination);
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch { return null; }
  }
  /* uma nota: f (Hz), duração, timbre, volume, ataque, deslize de altura (glide = multiplicador no fim) e filtro próprio */
  function nota(f, { d = .25, tipo = 'sine', vol = .12, at = .008, glide = 0, corte = 0, quando = 0 } = {}) {
    const a = audio(); if (!a) return;
    try {
      const t = a.currentTime + quando, o = a.createOscillator(), g = a.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t);
      if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * glide), t + d);
      let saida = o;
      if (corte) { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = corte; o.connect(lp); saida = lp; }
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      saida.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05);
    } catch {}
  }
  /* ruído filtrado (sopros, explosões, passadas de vento): de 'de' Hz até 'ate' Hz */
  let ruidoBuf = null;
  function ruido(d, { vol = .1, de = 600, ate = 0, tipo = 'bandpass', q = .9, quando = 0, at = .01 } = {}) {
    const a = audio(); if (!a) return;
    try {
      if (!ruidoBuf) { ruidoBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const x = ruidoBuf.getChannelData(0); for (let k = 0; k < x.length; k++) x[k] = Math.random() * 2 - 1; }
      const t = a.currentTime + quando, src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      src.buffer = ruidoBuf; src.loop = true;
      fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(de, t); if (ate) fl.frequency.exponentialRampToValueAtTime(ate, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      src.connect(fl); fl.connect(g); g.connect(bus); src.start(t); src.stop(t + d + .05);
    } catch {}
  }
  /* escala das combinações em cascata: uma oitava acima da antiga (Sol 4 … Dó 6), na faixa que o celular toca bem;
     o "corpo" grave vem de uma camada uma oitava abaixo, curtinha */
  const PENTA = [392, 440, 523, 587, 659, 784, 880, 1047];
  /* estalo: ruído bem curto só nos agudos, dá o "ataque" nítido do som (o que faz ele soar perto e limpo) */
  const clique = (vol = .03, f = 3500, quando = 0) => ruido(.03, { vol, de: f, tipo: 'highpass', q: .7, at: .002, quando });
  /* motor do OVERCLOCK: um ronco grave e elétrico que fica ligado enquanto o modo overclock dura
     (dois serrotes levemente desafinados + um quadrado uma oitava acima, num filtro que pulsa rápido).
     Ao desligar, a rotação cai (a altura desce) e o som some, como uma máquina desacelerando */
  /* músicas: tela inicial (musica-menu.mp3, ~74 s), mapa (musica-mapa.mp3, ~97 s) e OVERCLOCK (musica-overclock.mp3,
     ~80 s; começa sem fade quando a logo bate e segue pela tela de resultado), em assets/jogos/combo/som/.
     Tocam pelo Web Audio, num canal próprio (sem o filtro dos efeitos), com entrada suave; cada uma com o
     volume acertado para as duas soarem iguais (a do mapa é gravada mais baixa).
     - Perto do fim, em vez de recomeçar seco: o volume cai e o som vai "fechando" (filtro), um efeito de fita
       rebobinando cobre a emenda e a música volta do começo com um brilho e entrada suave.
     - Ao tocar em JOGAR (tela inicial) ou em JOGAR de uma fase (mapa): "parada de fita" (a rotação cai, o som
       abafa e some), misturada com o som de entrada, para não cortar seco.
     - Trocar de tela (mapa ⇄ tela inicial): a que sai some num fade e a outra entra suave.
     - Ao sair do jogo ou desligar o som: some num fade curto */
  const MUS = { menu: { url: 'assets/jogos/combo/som/musica-menu.mp3', vol: .3 }, mapa: { url: 'assets/jogos/combo/som/musica-mapa.mp3', vol: .55 },
    oc: { url: 'assets/jogos/combo/som/musica-overclock.mp3', vol: .3 } }; // oc: entra seca no OVERCLOCK e vai até a tela de resultado
  const musicaBuf = {}, musicaLoad = {};
  let musica = null, musicaQuer = null; // musicaQuer: qual música a tela atual quer ('menu', 'mapa' ou null)
  function carregaMusica(a, k) {
    if (musicaBuf[k]) return Promise.resolve(musicaBuf[k]);
    musicaLoad[k] ||= fetch(MUS[k].url).then((r) => r.arrayBuffer())
      .then((b) => new Promise((ok, erro) => a.decodeAudioData(b, ok, erro)))
      .then((buf) => (musicaBuf[k] = buf)).catch(() => { musicaLoad[k] = null; return null; });
    return musicaLoad[k];
  }
  async function musicaToca(k, entrada = 1.6) {
    musicaQuer = k;
    if (!somOn) return;
    if (musica && musica.k === k) return; // já está tocando esta
    if (musica) musicaSai('fade', false); // outra música: sai num fade enquanto esta entra
    const a = audio(); if (!a) return;
    if (a.state === 'suspended') document.addEventListener('pointerdown', () => { audio(); }, { once: true }); // iOS: libera no 1º toque
    const buf = await carregaMusica(a, k);
    if (!buf || musicaQuer !== k || !somOn || musica) return;
    try {
      const t = a.currentTime + .05, src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; fl.type = 'lowpass'; fl.frequency.value = 18000; fl.Q.value = .7;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(MUS[k].vol, t + entrada);
      src.connect(fl); fl.connect(g); g.connect(musBus); src.start(t);
      const m = { k, src, fl, g };
      musica = m;
      // emenda do fim: 3 s antes de acabar começa a transição para recomeçar
      m.timer = setTimeout(() => musicaEmenda(m), Math.max(1, buf.duration - 3) * 1000);
    } catch {}
  }
  function musicaEmenda(m) {
    if (musica !== m || !ac) return;
    try {
      const t = ac.currentTime;
      m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t); m.g.gain.exponentialRampToValueAtTime(.0001, t + 2.6);
      m.fl.frequency.cancelScheduledValues(t); m.fl.frequency.setValueAtTime(18000, t); m.fl.frequency.exponentialRampToValueAtTime(700, t + 2.6);
      m.src.stop(t + 2.8);
    } catch {}
    // fita rebobinando (chiado que desce rápido e um "piu" subindo), bem no meio do fade
    ruido(.9, { vol: .05, de: 4200, ate: 380, q: 2.2, at: .25, quando: 1.5 });
    nota(330, { d: .9, tipo: 'triangle', vol: .03, glide: 3.2, corte: 2400, at: .3, quando: 1.6 });
    setTimeout(() => {
      if (musica !== m) return;
      musica = null;
      if (musicaQuer !== m.k || !somOn) return;
      [523, 659, 784, 1047].forEach((f, k) => nota(f, { d: .7, tipo: 'triangle', vol: .035, quando: k * .07, corte: 2600 })); // brilho da volta
      musicaToca(m.k, 2.2);
    }, 2700);
  }
  /* tira a música que está tocando: 'jogar' = parada de fita; 'fade' = some em meio segundo */
  function musicaSai(modo, esquece = true) {
    if (esquece) musicaQuer = null;
    const m = musica; musica = null; if (!m || !ac) return;
    clearTimeout(m.timer);
    try {
      const t = ac.currentTime, fita = modo === 'jogar', d = fita ? .85 : .6;
      m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t); m.g.gain.exponentialRampToValueAtTime(.0001, t + d);
      if (fita) { // parada de fita: a rotação cai e o som abafa
        m.src.playbackRate.setValueAtTime(1, t); m.src.playbackRate.exponentialRampToValueAtTime(.45, t + d);
        m.fl.frequency.cancelScheduledValues(t); m.fl.frequency.setValueAtTime(18000, t); m.fl.frequency.exponentialRampToValueAtTime(350, t + d);
      }
      m.src.stop(t + d + .05);
    } catch {}
  }
  const musicaPara = (modo = 'fade') => musicaSai(modo, true);
  /* controles deslizantes de volume (música e efeitos), usados na tela inicial e na pausa */
  const volLinha = (k, nome, v) => { const p = Math.round(v * 100); return `<label class="oc-vl"><span class="oc-vl-t"><b>${nome}</b><output>${p}%</output></span><input type="range" min="0" max="100" step="5" value="${p}" data-vol="${k}" aria-label="Volume da ${nome.toLowerCase()}" style="--p:${p}%"></label>`; };
  const volHTML = () => `<div class="oc-vols">${volLinha('mus', 'Música', volMus)}${volLinha('fx', 'Efeitos', volFx)}</div>${qualHTML()}`;
  /* qualidade dos gráficos do tabuleiro (PixiJS): Automática, Alta ou Baixa (para celulares e computadores fracos) */
  const QUAL = [['auto', 'Automática'], ['alta', 'Alta'], ['baixa', 'Baixa']];
  const qualHTML = () => {
    const G = window.HC_comboPixi; if (!G) return '';
    const q = G.qualidade(), agora = q === 'auto' ? ` (agora: ${G.baixa() ? 'baixa' : 'alta'})` : '';
    return `<div class="oc-qual"><span>Gráficos<small>Escolha Baixa se o jogo ficar lento${esc(agora)}</small></span>
      <div class="oc-qual-op" role="radiogroup" aria-label="Qualidade dos gráficos">${QUAL.map(([k, t]) => `<button type="button" role="radio" aria-checked="${q === k}" data-q="${k}"${q === k ? ' class="on"' : ''}>${t}</button>`).join('')}</div></div>`;
  };
  function ligaQual(root) {
    root.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
      window.HC_comboPixi?.setQualidade(b.dataset.q);
      const box = b.closest('.oc-qual'); if (box) box.outerHTML = qualHTML();
      ligaQual(root);
    }));
  }
  function ligaVol(root, aoTestarFx) {
    root.querySelectorAll('[data-vol]').forEach((inp) => {
      const out = inp.parentElement.querySelector('output');
      inp.addEventListener('input', () => { const v = +inp.value; inp.style.setProperty('--p', v + '%'); out.textContent = v + '%'; setVol(inp.dataset.vol, v / 100); });
      if (inp.dataset.vol === 'fx') inp.addEventListener('change', () => aoTestarFx?.());
    });
  }
  let motorOC = null;
  function motor(liga) {
    if (!liga) {
      const m = motorOC; motorOC = null; if (!m || !ac) return;
      try {
        const t = ac.currentTime;
        m.oscs.forEach((o) => { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.exponentialRampToValueAtTime(o.frequency.value * .35, t + .9); o.stop(t + 1); });
        m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t); m.g.gain.exponentialRampToValueAtTime(.0001, t + .9);
        m.lfo.stop(t + 1);
      } catch {}
      return;
    }
    const a = audio(); if (!a || motorOC) return;
    try {
      const t = a.currentTime, g = a.createGain(), lp = a.createBiquadFilter(), lfo = a.createOscillator(), lfoG = a.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 6;
      lfo.frequency.value = 7.5; lfoG.gain.value = 220; lfo.connect(lfoG); lfoG.connect(lp.frequency); // o "tremor" do motor
      const oscs = [[55, 'sawtooth'], [55.6, 'sawtooth'], [110, 'square']].map(([f, tipo]) => {
        const o = a.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f * .5, t); o.frequency.exponentialRampToValueAtTime(f, t + .6); // liga acelerando
        o.connect(lp); o.start(t); return o;
      });
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .5);
      lp.connect(g); g.connect(bus); lfo.start(t);
      motorOC = { oscs, g, lfo };
    } catch {}
  }
  const SOM = {
    ui: () => { nota(392, { d: .09, tipo: 'triangle', vol: .07, glide: .7, corte: 3200 }); nota(196, { d: .06, vol: .04, glide: .7 }); clique(.025, 3000); },
    abre: () => { nota(196, { d: .45, vol: .07, at: .04 }); nota(294, { d: .45, vol: .05, at: .05, quando: .05 }); ruido(.3, { vol: .04, de: 300, ate: 1400, at: .12 }); },
    fecha: () => { nota(262, { d: .18, tipo: 'triangle', vol: .06, glide: .7, corte: 1200 }); },
    nivel: () => { nota(147, { d: .26, vol: .16, glide: 1.5 }); nota(294, { d: .18, tipo: 'triangle', vol: .05, quando: .06, corte: 1400 }); },
    entrar: () => { ruido(.55, { vol: .09, de: 220, ate: 1800, at: .2 }); [196, 247, 294, 392].forEach((f, k) => nota(f, { d: .5, tipo: 'triangle', vol: .06, quando: .12 + k * .06, corte: 1600 })); },
    troca: () => { ruido(.12, { vol: .045, de: 700, ate: 2600, q: 1.2 }); nota(523, { d: .1, vol: .04, glide: 1.3 }); nota(262, { d: .07, tipo: 'triangle', vol: .03, glide: 1.2 }); clique(.02, 4000, .01); },
    erro: () => { nota(247, { d: .15, tipo: 'triangle', vol: .09, corte: 2400 }); nota(247, { d: .12, tipo: 'square', vol: .015, corte: 1800 }); nota(185, { d: .2, tipo: 'triangle', vol: .09, quando: .11, corte: 2000 }); nota(185, { d: .16, tipo: 'square', vol: .015, quando: .11, corte: 1500 }); },
    pop: (n) => { const f = PENTA[Math.min(Math.max(n - 1, 0), PENTA.length - 1)]; nota(f, { d: .26, vol: .12, at: .003 }); nota(f / 2, { d: .1, vol: .06, glide: .75, at: .003 }); nota(f * 2, { d: .12, vol: .03 }); nota(f * 3.01, { d: .06, tipo: 'triangle', vol: .015, corte: 6000 }); clique(.03, 3200); },
    esp: () => { nota(262, { d: .34, tipo: 'sawtooth', vol: .035, glide: 2, corte: 2600 }); nota(196, { d: .2, vol: .06, glide: 1.5 }); nota(784, { d: .45, vol: .06, quando: .1 }); nota(1175, { d: .4, vol: .03, quando: .16 }); nota(1568, { d: .3, tipo: 'triangle', vol: .015, quando: .2, corte: 6000 }); },
    raio: () => { ruido(.36, { vol: .07, de: 500, ate: 4500, q: 1.1 }); nota(196, { d: .32, tipo: 'sawtooth', vol: .04, glide: 2.5, corte: 3000 }); nota(110, { d: .18, vol: .06, glide: .6 }); [0, .07, .15].forEach((q) => clique(.025, 3800, .12 + q)); },
    boom: () => { ruido(.5, { vol: .26, de: 1400, ate: 90, tipo: 'lowpass', q: .7, at: .004 }); nota(150, { d: .45, vol: .24, glide: .45, at: .003 }); nota(300, { d: .16, tipo: 'triangle', vol: .06, glide: .5, at: .003 }); ruido(.08, { vol: .07, de: 2500, tipo: 'highpass', at: .002 }); },
    nuvem: () => { [392, 494, 587, 784, 988].forEach((f, k) => { nota(f, { d: .6, vol: .045, quando: k * .05, at: .015 }); nota(f * 2, { d: .2, vol: .012, quando: k * .05 }); }); nota(196, { d: .5, vol: .05, at: .04 }); ruido(.55, { vol: .04, de: 3200, ate: 900, at: .12 }); },
    estrela: (i) => { const f = [523, 587, 659, 784, 880, 1047, 1175][Math.min(i, 6)]; nota(f, { d: .6, vol: .11, at: .004 }); nota(f * 2.01, { d: .3, vol: .025 }); nota(f * 3, { d: .12, tipo: 'triangle', vol: .01, corte: 7000 }); nota(f / 2, { d: .35, tipo: 'triangle', vol: .05, corte: 1600 }); clique(.02, 4000); },
    moeda: () => { nota(988, { d: .1, tipo: 'square', vol: .015, corte: 4500 }); nota(1319, { d: .22, tipo: 'triangle', vol: .035, quando: .06, corte: 6000 }); nota(659, { d: .08, vol: .03 }); },
    verme: () => { nota(196, { d: .3, tipo: 'sawtooth', vol: .03, glide: 1.6, corte: 2400 }); nota(294, { d: .22, tipo: 'triangle', vol: .04, quando: .16, glide: .7, corte: 2600 }); nota(98, { d: .2, vol: .04, glide: 1.3 }); ruido(.2, { vol: .03, de: 900, ate: 300, q: 2, quando: .1 }); },
    baixar: () => { nota(784, { d: .3, vol: .07, glide: .5 }); nota(392, { d: .28, tipo: 'triangle', vol: .05, quando: .12, corte: 2600 }); nota(196, { d: .2, vol: .04, quando: .12 }); },
    embaralhar: () => { ruido(.5, { vol: .03, de: 800, ate: 3000, q: 1.4 }); [0, 1, 2, 3, 4].forEach((k) => { nota(392 + k * 50, { d: .07, tipo: 'triangle', vol: .03, quando: k * .07, corte: 3200 }); clique(.008, 4000, k * .07); }); },
    martelo: () => { nota(180, { d: .26, vol: .18, glide: .55, at: .003 }); nota(1800, { d: .12, vol: .025, at: .002 }); nota(2650, { d: .08, vol: .015, at: .002 }); ruido(.16, { vol: .1, de: 1600, ate: 300, q: 1 }); },
    frase: () => { [262, 330, 392].forEach((f) => nota(f, { d: .6, tipo: 'triangle', vol: .05, corte: 1600 })); nota(131, { d: .6, vol: .07 }); },
    vitoria: () => { [262, 330, 392, 523].forEach((f, k) => nota(f, { d: .45, tipo: 'triangle', vol: .08, quando: k * .14, corte: 1800 })); [131, 196, 262, 330].forEach((f) => nota(f, { d: 1.4, vol: .05, quando: .6, at: .05 })); },
    derrota: () => { [294, 262, 220, 196].forEach((f, k) => nota(f, { d: .4, tipo: 'triangle', vol: .07, quando: k * .16, corte: 1200 })); nota(98, { d: 1, vol: .06, quando: .6 }); },
    pausa: () => { nota(220, { d: .2, vol: .07, glide: .8 }); },
    /* entrada do OVERCLOCK, no tempo da animação da logo:
       0s     a máquina "carrega": serrote subindo e um chiado que sobe junto;
       0,42s  a logo bate na tela (com o clarão): impacto grave + acorde de força brilhante;
       0,7s   o MATCH salta: um zap subindo;  0,8s  as peças entram: brilhos;
       1,1s   estalos elétricos dos raios */
    overclock: () => {
      nota(70, { d: .44, tipo: 'sawtooth', vol: .07, glide: 6, corte: 1400, at: .3 });
      ruido(.44, { vol: .08, de: 300, ate: 4200, q: 1.3, at: .35 });
      ruido(.6, { vol: .3, de: 420, ate: 50, tipo: 'lowpass', q: .7, at: .004, quando: .42 });
      nota(62, { d: .7, vol: .26, glide: .45, at: .004, quando: .42 });
      [220, 277, 330, 440].forEach((f) => nota(f, { d: 1.1, tipo: 'sawtooth', vol: .035, at: .01, corte: 2200, quando: .42 }));
      nota(880, { d: .9, tipo: 'triangle', vol: .04, quando: .44 });
      nota(440, { d: .22, tipo: 'square', vol: .035, glide: 4, corte: 2400, quando: .7 });
      [880, 1109, 1319, 1760].forEach((f, k) => nota(f, { d: .35, tipo: 'triangle', vol: .04, quando: .8 + k * .06, corte: 2600 }));
      [0, .09, .2, .27].forEach((q) => ruido(.06, { vol: .07, de: 2600, tipo: 'highpass', q: .8, at: .002, quando: 1.1 + q }));
    },
    /* cada jogada extra que vira Varredura: um "carregar" curto que fica mais agudo a cada uma */
    carga: (k) => { const f = 330 * 2 ** (Math.min(k, 14) / 7); nota(f, { d: .16, tipo: 'square', vol: .035, glide: 1.6, corte: 2200 }); nota(f * 1.5, { d: .12, tipo: 'triangle', vol: .03, quando: .05, corte: 2400 }); },
    motor,
    /* poder ativado: sopro subindo enquanto a peça voa, um "tchum" de impacto com brilho quando ela chega
       ao meio, e um acorde curto quando o nome aparece */
    poder: () => {
      ruido(.45, { vol: .08, de: 400, ate: 3200, q: 1.1, at: .2 });
      nota(196, { d: .42, tipo: 'sawtooth', vol: .035, glide: 3, corte: 1800, at: .2 });
      nota(98, { d: .4, vol: .18, glide: .55, at: .004, quando: .42 }); ruido(.25, { vol: .1, de: 2400, ate: 400, q: .9, at: .004, quando: .42 });
      [523, 659, 784, 1047].forEach((f, k) => nota(f, { d: .5, tipo: 'triangle', vol: .045, quando: .5 + k * .045, corte: 2600 }));
      nota(1568, { d: .5, vol: .025, quando: .62 });
    },
    /* JOGAR na tela inicial (0 a 0,64s), no tempo da animação:
       o botão afunda (baque); a logo sobe e o terreno afunda (sopro descendo); os raios de luz saem do
       botão (arrancada em velocidade da luz: chiado e serrote subindo, com brilhos); no auge, um zap */
    decola: () => {
      nota(110, { d: .16, vol: .2, glide: .55, at: .003 }); ruido(.05, { vol: .06, de: 1400, q: 2, at: .002 });
      ruido(.5, { vol: .07, de: 420, ate: 70, tipo: 'lowpass', q: .8, at: .03, quando: .04 });
      ruido(.58, { vol: .06, de: 500, ate: 6000, tipo: 'highpass', q: .7, at: .3, quando: .06 });
      nota(110, { d: .56, tipo: 'sawtooth', vol: .05, glide: 8, corte: 2400, at: .25, quando: .06 });
      [523, 659, 784, 1047, 1319].forEach((f, k) => nota(f, { d: .22, tipo: 'triangle', vol: .03, quando: .12 + k * .08, corte: 2600 }));
      nota(1760, { d: .2, tipo: 'triangle', vol: .05, glide: .5, quando: .58 }); ruido(.12, { vol: .05, de: 3000, tipo: 'highpass', at: .003, quando: .58 });
    },
    /* entrada do mapa (logo depois do JOGAR), no tempo da animação do mapa:
       0s      o círculo do céu abre (um sopro que se expande, com um grave inchando);
       0,35s+  as fases saltam da atual para fora: um "plop" por fileira, subindo de altura;
       0,55s   a estrada se desenha: um zíper que sobe;  0,6s  os cartazes das zonas deslizam;
       1,2s    o "Você" cai na fase atual (plim-plim);  1,5s  a estrada começa a correr: brilho de pronto */
    mapaEntra: () => {
      ruido(.75, { vol: .09, de: 220, ate: 2600, q: .9, at: .25 });
      nota(80, { d: .8, vol: .1, glide: 2, at: .3 });
      [392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319].forEach((f, e) => { nota(f, { d: .16, vol: .06, glide: 1.35, at: .004, quando: .35 + e * .07 }); nota(f * 2, { d: .06, tipo: 'triangle', vol: .015, quando: .35 + e * .07, corte: 2600 }); });
      ruido(1, { vol: .03, de: 700, ate: 3200, q: 5, at: .2, quando: .55 });
      nota(300, { d: 1, tipo: 'triangle', vol: .02, glide: 3, corte: 1800, at: .2, quando: .55 });
      ruido(.3, { vol: .05, de: 900, ate: 2400, q: 1.4, at: .08, quando: .6 });
      nota(784, { d: .2, vol: .08, at: .004, quando: 1.25 }); nota(1047, { d: .35, vol: .08, at: .004, quando: 1.36 });
      [523, 659, 784, 1047].forEach((f, k) => nota(f, { d: .9, tipo: 'triangle', vol: .03, quando: 1.5 + k * .05, at: .02, corte: 2600 }));
    },
  };
  const vibra = (ms) => { try { navigator.vibrate?.(ms); } catch {} };

  /* =========================================================
     App: uma tela por vez dentro do "aparelho"
     ========================================================= */
  function open(view) {
    const J = window.HC_jogos;
    view.innerHTML = `<div class="cd-root" id="cd-root"><div class="cd-dev" id="cd-dev"></div></div>`;
    const root = view.querySelector('#cd-root'), dev = root.querySelector('#cd-dev');
    /* tamanho fixo da arte: no celular o jogo é desenhado sempre com 430 px de largura (igual ao
       "aparelho" do computador) e a tela inteira é ampliada/reduzida por igual, sem reorganizar nada */
    const LARG = 430;
    const ajustaEscala = () => {
      if (!root.isConnected) return ro?.disconnect();
      const w = root.clientWidth, cel = w > 0 && w < 700, e = cel ? w / LARG : 1;
      root.classList.toggle('esc', cel); root.style.setProperty('--oc-s', e.toFixed(4));
      // a distância da barra do site (--tb-top) também é dividida pela escala, para cair no mesmo lugar da tela
      const tb = getComputedStyle(document.documentElement).getPropertyValue('--tb-top').trim();
      if (tb && cel) dev.style.setProperty('--tb-top', `calc((${tb}) / var(--oc-s, 1))`); else dev.style.removeProperty('--tb-top');
    };
    const ro = window.ResizeObserver ? new ResizeObserver(ajustaEscala) : null;
    ro?.observe(root); ajustaEscala();
    // medidas da tela (getBoundingClientRect) já vêm na escala; para posicionar dentro do jogo, divide por ela
    const escTela = () => parseFloat(root.style.getPropertyValue('--oc-s')) || 1;
    document.body.classList.add('cd-open');
    // topo do iPhone: enquanto o jogo está aberto, a faixa da hora/bateria (que o iOS desfoca) fica
    // com a cor do céu do jogo, para o desfoque se misturar ao fundo; ao sair, volta como estava
    const TOPO = '#170a33', meta = document.querySelector('meta[name="theme-color"]');
    topoOriginal ||= { meta: meta?.content, bg: document.documentElement.style.backgroundColor }; // guarda só na 1ª abertura
    if (meta) meta.content = TOPO;
    document.documentElement.style.backgroundColor = TOPO;
    // toque em qualquer botão do jogo: um "toc" grave (os que têm som próprio não repetem)
    dev.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button, a'); if (!b || b.disabled) return;
      if (b.matches('[data-f], [data-go], [data-a="jogar"], [data-a="pausa"]')) return;
      SOM.ui();
    });
    let vivo = true, timers = [];
    const later = (fn, ms) => { const t = setTimeout(() => vivo && fn(), ms); timers.push(t); return t; };
    // app em segundo plano (trocou de aba, bloqueou o celular): a música some e volta ao retornar à tela inicial
    const visivel = () => { if (document.hidden) musicaPara(); else if (dev.querySelector('.cd-s-menu:not(.cd-go)')) musicaToca('menu', 1.2); else if (dev.querySelector('.cd-s-map')) musicaToca('mapa', 1.2); else if (dev.querySelector('.cd-s-game.oc-mode, .cd-modal.rs')) musicaToca('oc', 1.2); };
    document.addEventListener('visibilitychange', visivel);
    /* vidas: os marcadores (data-vidas) se atualizam sozinhos a cada segundo (número e relógio da próxima) */
    const V = () => window.HC_loja?.vidas?.() || { n: 5, max: 5, falta: 0 };
    const relogio = (ms) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
    const vidaTxt = (v) => (v.n >= v.max ? (v.n > v.max ? `+${v.n - v.max} extra` : 'Cheio') : relogio(v.falta));
    const pintaVidas = () => {
      const v = V();
      dev.querySelectorAll('[data-vidas]').forEach((e) => {
        const nb = e.querySelector('[data-vn]'), tb = e.querySelector('[data-vt]');
        if (nb && nb.textContent !== String(v.n)) { nb.textContent = v.n; e.classList.remove('bate'); void e.offsetWidth; e.classList.add('bate'); }
        if (tb) tb.textContent = e.dataset.vidas === 'longo' ? (v.n >= v.max ? (v.n > v.max ? `Vidas cheias (+${v.n - v.max} extra)` : 'Vidas cheias') : `Próxima vida em ${relogio(v.falta)}`) : vidaTxt(v);
        e.classList.toggle('zero', v.n < 1);
        e.querySelectorAll('.oc-vh').forEach((h, k) => h.classList.toggle('on', k < v.n));
      });
    };
    const tickVidas = setInterval(() => vivo && pintaVidas(), 1000);
    const vidasChip = () => { const v = V(); return `<button type="button" class="oc-vidas${v.n < 1 ? ' zero' : ''}" data-vidas data-a="vidas" aria-label="Vidas e loja"><span class="oc-heart">${ico('vida')}<b data-vn>${v.n}</b></span><small data-vt>${vidaTxt(v)}</small></button>`; };
    const sair = () => { vivo = false; timers.forEach(clearTimeout); clearInterval(tickVidas); SOM.motor(false); musicaPara(); document.removeEventListener('visibilitychange', visivel); document.body.classList.remove('cd-open'); jogo?.stop(); if (!location.hash.startsWith('#informatica/jogo-') && topoOriginal) { if (meta && topoOriginal.meta) meta.content = topoOriginal.meta; document.documentElement.style.backgroundColor = topoOriginal.bg; topoOriginal = null; } };
    window.addEventListener('hashchange', sair, { once: true });
    const saldo = () => window.HC_cash?.get().saldo || 0;
    const prog = () => J.progresso(COD).f;
    const liberada = () => { const f = prog(); let n = 1; while (n <= FASES.length && f[n]) n++; return Math.min(n, FASES.length); };
    const totalEstrelas = () => Object.values(prog()).reduce((s, v) => s + starsOf(v), 0);
    let jogo = null;

    /* ---------- outros jogadores (alunos de Informática): em que fase cada um está ----------
       Vem da função jogo_jogadores do Supabase (script 31). Fica guardado por 40 s e é buscado de novo
       enquanto o mapa estiver aberto. A fase "atual" de cada um é a primeira que ainda não venceu. */
    const PL = { at: 0, lista: [], busca: null, ok: false };
    const meuId = () => (typeof auth !== 'undefined' && auth?.user?.id) || null;
    const faseDe = (f) => { let n = 1; while (n <= FASES.length && f[n]) n++; return Math.min(n, FASES.length); };
    const jogadorDe = (r) => {
      const f = {}; for (const [k, v] of Object.entries(r.f || {})) if (/^\d+$/.test(k) && +v > 0) f[k] = +v;
      const pts = Object.values(f).reduce((a, v) => a + v, 0);
      return { id: r.id, name: (r.name || '').trim() || 'Aluno', avatar_url: r.avatar_url || '', avatar_focus: r.avatar_focus || '', xp: +r.xp || 0, f,
        fase: faseDe(f), feitas: Object.keys(f).length, stars: Object.values(f).reduce((a, v) => a + starsOf(v), 0), pts };
    };
    function jogadores(forca) {
      if (!meuId() || typeof sb === 'undefined' || !sb) return Promise.resolve([]);
      if (!forca && PL.ok && Date.now() - PL.at < 40000) return Promise.resolve(PL.lista);
      PL.busca ||= Promise.race([sb.rpc('jogo_jogadores', { cod: COD }), new Promise((ok) => setTimeout(() => ok({ data: null, error: 'tempo' }), 6000))])
        .then(({ data, error }) => { if (!error && Array.isArray(data)) { PL.lista = data.map(jogadorDe); PL.at = Date.now(); PL.ok = true; } return PL.lista; })
        .catch(() => PL.lista).finally(() => { PL.busca = null; });
      return PL.busca;
    }
    /* a lista com "você" sempre atualizado com o progresso deste aparelho */
    const comVoce = (lista) => {
      const id = meuId(), p = auth?.profile || {};
      const eu = jogadorDe({ id, name: p.name || (typeof meName === 'function' && meName()) || 'Você', avatar_url: p.avatar_url, avatar_focus: p.avatar_focus, xp: window.HC_xp?.get().xp || 0, f: prog() });
      eu.voce = true;
      return [eu, ...lista.filter((j) => j.id !== id)];
    };
    const avJog = (j, cls) => (typeof userAvatar === 'function' ? userAvatar(j, cls) : `<span class="avatar ${cls}"><span>${esc((j.name || '?')[0])}</span></span>`);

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
    /* distintivo do jogador na tela inicial: foto com a medalha da patente, nome, patente (nas cores da
       família) e o nível da plataforma com a barra de XP até o próximo nível */
    const nf = (v) => Math.round(v).toLocaleString('pt-BR');
    const distintivo = (cls = '') => {
      const X = window.HC_xp; if (!X) return '';
      const x = X.get(), r = X.rankOf(x.xp);
      const logado = typeof auth !== 'undefined' && auth?.user;
      const nome = (logado && typeof meName === 'function' && String(meName() || '').trim().split(/\s+/).slice(0, 2).join(' ')) || 'Jogador';
      const perfil = logado ? (auth.profile || { email: auth.user.email, name: nome }) : { name: nome };
      const av = window.HC_loja?.avatar ? window.HC_loja.avatar(perfil, 'ocbd-av') : typeof userAvatar === 'function' ? userAvatar(perfil, 'ocbd-av') : '';
      return `<div class="oc-badge ${cls}" style="--rc1:${r.c1};--rc2:${r.c2}" role="group" aria-label="${esc(nome)}, patente ${esc(r.nome)}, nível ${x.nivel}">
          <i class="ocbd-shine" aria-hidden="true"></i>
          <div class="ocbd-photo"><span class="ocbd-ring">${av}</span><img class="ocbd-medal" src="${r.img}" alt="" draggable="false"></div>
          <div class="ocbd-info">
            <strong class="ocbd-name">${esc(nome)}</strong>
            <span class="ocbd-rank">${esc(r.nome)}</span>
            <div class="ocbd-lvl"><b class="ocbd-nv"><small>Nv</small>${x.nivel}</b><span class="ocbd-bar"><i style="width:${Math.max(3, x.pct).toFixed(1)}%"></i></span></div>
            <small class="ocbd-xp">${nf(x.rest)} / ${nf(x.proximo)} XP · total ${nf(x.xp)}</small>
          </div>
        </div>`;
    };
    /* widget do topo (tela inicial e fases): uma placa que gira entre as suas faces, como um prisma.
       Tela inicial: distintivo ⇄ saldo HC. Fase: jogadas e objetivos → distintivo → saldo HC.
       Tela inicial: alterna sozinha; um toque passa para a próxima.
       Fase ("solto"): sem moldura, flutuando na tela, e fica parada em jogadas/objetivos; só troca com um toque.
       Cada estrela conquistada gira a placa até o saldo, a animação do dinheiro acontece ali dentro e depois
       ela volta sozinha para jogadas/objetivos */
    /* na fase, o cartão do saldo mostra os 7 prêmios da partida (5 estrelas, Superstar e Megastar) com o valor de cada um */
    const trilhaHTML = () => `<span class="ocw-trilha" aria-label="Prêmios da fase">${[0, 1, 2, 3, 4, 'super', 'mega'].map((k) => {
      const img = k === 'super' ? 'superstar' : k === 'mega' ? 'megastar' : 'amarela', v = k === 'super' ? SUPERSTAR : k === 'mega' ? MEGASTAR : POR_ESTRELA;
      return `<i class="ocw-pip${typeof k === 'string' ? ' rk' : ''}" data-k="${k}" title="+${fmtC(v)}"><img src="assets/estrelas/estrela-${img}.png" alt=""></i>`;
    }).join('')}</span>`;
    const swapHTML = (mini, info = '', solto = false, infoCls = '') => {
      const faces = [
        info && { t: 6000, h: `<div class="oc-info${infoCls ? ' ' + infoCls : ''}">${info}</div>` },
        { t: 5000, h: distintivo(mini ? 'mini' : '') },
        { t: 3500, saldo: 1, h: `
                <div class="oc-wcard" aria-live="polite"><i class="ocw-shine" aria-hidden="true"></i>
                  <span class="cc-arrows" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i style="--x:${8 + i * 14}%;--dl:${(i * 0.17) % 0.7}s;--s:${0.7 + (i % 3) * 0.2}"><svg viewBox="0 0 24 24"><path d="m5 14 7-7 7 7"/></svg></i>`).join('')}</span>
                  <span class="ocw-coin"><i class="cc-ring"></i><i></i><img src="${COIN}" alt=""></span>
                  <span class="ocw-t"><small>Saldo HC</small><b class="ocw-v">${fmtC(saldo())}</b>${solto ? trilhaHTML() : mini ? '' : '<em>Vença fases para ganhar mais</em>'}</span>
                  ${solto ? `<span class="ocw-fase"><small>Nesta fase</small><b class="ocw-fv">+${fmtC(0)}</b><em>máx. ${fmtC(MOEDAS)}</em></span>` : ''}
                  <span class="ocw-gain"><b>+0,00</b><i class="cc-up"><svg viewBox="0 0 24 24"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></i></span>
                </div>` },
      ].filter(Boolean);
      return `
          <div class="oc-swap${mini ? ' mini' : ''}${solto ? ' solto' : ''}" role="button" tabindex="0" aria-label="Alternar informações">
            <div class="oc-swap-in">${faces.map((f, k) => `<div class="oc-face${k ? '' : ' on'}${f.saldo ? ' sd' : ''}" data-t="${f.t}">${f.h}</div>`).join('')}</div>
            <span class="oc-swap-dots" aria-hidden="true">${faces.map((_, k) => `<i${k ? '' : ' class="on"'}></i>`).join('')}</span>
          </div>`;
    };
    /* opts.volta: ms para voltar sozinho à 1ª face depois de um toque; opts.antes(face): true cancela o giro */
    function ligaSwap(sw, auto = true, opts = {}) {
      const inn = sw.querySelector('.oc-swap-in'), faces = [...sw.querySelectorAll('.oc-face')], dots = [...sw.querySelectorAll('.oc-swap-dots i')];
      const N = faces.length, A = 360 / N, iSaldo = faces.findIndex((f) => f.classList.contains('sd'));
      let pos = 0, t = 0, preso = false, tv = 0;
      const atual = () => ((pos % N) + N) % N;
      const poe = () => {
        const R = N > 2 ? inn.offsetHeight / 2 / Math.tan(Math.PI / N) : 0; // raio do prisma (2 faces: placa fina)
        faces.forEach((f, k) => { f.style.transform = `rotateX(${k * A}deg) translateZ(${R}px)`; f.classList.toggle('on', k === atual()); });
        inn.style.transform = `translateZ(${-R}px) rotateX(${-pos * A}deg)`;
        dots.forEach((d, k) => d.classList.toggle('on', k === atual()));
      };
      const vai = (k) => { let d = ((k - atual()) % N + N) % N; pos += d; poe(); return d; }; // sempre gira para o mesmo lado
      const agenda = () => { clearTimeout(t); if (preso || !auto) return; t = setTimeout(() => { if (!vivo || !sw.isConnected || preso) return; vai(atual() + 1); agenda(); }, +faces[atual()].dataset.t || 4000); };
      const volta = () => { clearTimeout(tv); if (opts.volta && !auto && atual() !== 0) tv = setTimeout(() => { if (vivo && sw.isConnected && !preso && atual() !== 0) vai(0); }, opts.volta); };
      const toque = () => { if (preso || opts.antes?.(atual())) return; vai(atual() + 1); agenda(); volta(); };
      sw.addEventListener('click', toque);
      sw.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toque(); } });
      inn.style.transition = 'none'; poe(); void inn.offsetWidth; inn.style.transition = '';
      if (window.ResizeObserver) new ResizeObserver(() => sw.isConnected && poe()).observe(inn);
      agenda();
      return {
        saldo() { clearTimeout(t); preso = true; return iSaldo < 0 ? 0 : vai(iSaldo) ? 800 : 0; }, // gira até o saldo e segura ali
        solta() { preso = false; if (!auto) vai(0); agenda(); }, // na fase: volta para jogadas/objetivos
        inicio() { if (!preso && atual() !== 0) { clearTimeout(tv); vai(0); } }, // volta já para a 1ª face
        face: atual,
      };
    }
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
      /* as músicas da tela inicial e do mapa baixam aqui (com o progresso real na barra), para a da tela
         inicial já entrar na hora. Se a internet estiver lenta, depois de 9 s o jogo segue e ela entra quando chegar */
      const parte = {}, PESO = { menu: 5, mapa: 3 };
      const a = somOn ? audio() : null;
      if (a) Object.keys(PESO).forEach((k) => {
        if (musicaBuf[k]) { parte[k] = 1; return; }
        parte[k] = 0;
        musicaLoad[k] = fetch(MUS[k].url).then(async (r) => {
          const len = +r.headers.get('content-length') || 0;
          if (!r.body || !len) return r.arrayBuffer();
          const rd = r.body.getReader(), pedacos = []; let got = 0;
          for (;;) { const { done, value } = await rd.read(); if (done) break; pedacos.push(value); got += value.length; parte[k] = Math.min(.95, (got / len) * .95); }
          const out = new Uint8Array(got); let o = 0; pedacos.forEach((x) => { out.set(x, o); o += x.length; });
          return out.buffer;
        }).then((b) => new Promise((ok, erro) => a.decodeAudioData(b, ok, erro)))
          .then((buf) => { parte[k] = 1; return (musicaBuf[k] = buf); })
          .catch(() => { parte[k] = 1; musicaLoad[k] = null; return null; });
      });
      // o desenho do tabuleiro em PixiJS (biblioteca + texturas das peças) também se prepara aqui;
      // se não der (sem WebGL, sem internet), o jogo usa o desenho em HTML e segue normalmente
      if (window.HC_comboPixi && !window.HC_comboPixi.pronto()) {
        parte.gfx = 0; PESO.gfx = 2;
        window.HC_comboPixi.preparar({ pecas: [0, 1, 2, 3, 4, 5].map(IMG3D), arq: ARQ, nuvem: NUVEM }).finally(() => { parte.gfx = 1; });
      }
      const baixando = () => Object.values(parte).some((v) => v < 1);
      const t0 = performance.now(), DUR = 1900, LIMITE = 9000;
      const tick = () => {
        if (!vivo || !s.isConnected) return;
        const dt = performance.now() - t0, k = Math.min(1, dt / DUR);
        const pesos = Object.keys(parte).reduce((t, x) => t + PESO[x], 0), total = imgs.length + 1 + pesos;
        const real = (feitos + 1 + Object.entries(parte).reduce((t, [x, v]) => t + v * PESO[x], 0)) / total;
        const p = dt > LIMITE ? 100 : Math.round(Math.min(k, real) * 100);
        s.querySelector('#cd-lb').style.transform = `scaleX(${p / 100})`;
        s.querySelector('#cd-lt').textContent = p >= 100 ? 'Pronto!' : baixando() ? `Baixando conteúdo… ${p}%` : `Carregando ${p}%`;
        if (p < 100) requestAnimationFrame(tick); else later(menu, 380);
      };
      requestAnimationFrame(tick);
    }

    /* ---------- 2. menu ---------- */
    /* elenco da tela inicial: 3 personagens da loja (o Renan Cyber no meio, maior) num palco de luz,
       com o logo do jogo por cima das pernas deles */
    const ELENCO = ['p-glitch', 'p-renan', 'p-mel'];
    const elencoHTML = () => {
      const ps = ELENCO.map((id) => window.HC_loja?.find?.(id)).filter(Boolean);
      if (ps.length < 3) return '';
      return `<div class="oc-elenco" aria-hidden="true" style="--c0:${ps[0].cores[0]};--c1:${ps[1].cores[0]};--c2:${ps[2].cores[0]}">
          <i class="oce-raios"></i><i class="oce-luz"></i>
          ${ps.map((p, k) => `<span class="oce-p p${k}"><img src="${p.img}" alt="" draggable="false"></span>`).join('')}
          <i class="oce-sp s1"></i><i class="oce-sp s2"></i><i class="oce-sp s3"></i><i class="oce-sp s4"></i>
        </div>`;
    };
    function menu() {
      musicaToca('menu');
      const s = tela(`
        ${cenario(8)}
        <div class="cd-menu">
          ${swapHTML(false)}
          ${elencoHTML()}
          <div class="oce-logo">${logoOC(true)}</div>
          <div class="cd-menu-stats oc-stats">
            <span class="oc-st st"><img src="assets/estrelas/estrela-amarela.png" alt=""><span><b>${totalEstrelas()}</b><small>estrelas</small></span></span>
            <span class="oc-st fs"><i class="oc-st-ic">${ico('mapa')}</i><span><b>${Object.keys(prog()).length}<em>/${FASES.length}</em></b><small>fases</small></span><i class="oc-st-bar"><i style="width:${(Object.keys(prog()).length / FASES.length) * 100}%"></i></i></span>
          </div>
          <button type="button" class="cd-btn big oc-play" data-a="jogar"><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">JOGAR</span></button>
          <div class="cd-menu-row">
            <button type="button" class="cd-btn soft oc-sec" data-a="ajuda">${ico('ajuda')}Como jogar</button>
            <button type="button" class="cd-btn soft oc-sec oc-loja" data-a="loja">${ico('loja')}Loja</button>
            <button type="button" class="cd-btn soft sq oc-sec" data-a="som" aria-label="Som e volume">${ico(somOn ? 'som' : 'mudo')}</button>
          </div>
          <a class="cd-ib oc-exit" href="#informatica/cursos" aria-label="Sair do jogo">${ico('x')}</a>
        </div>`, 'cd-s-menu');
      ligaSwap(s.querySelector('.oc-swap'));
      /* JOGAR: a tela inicial se desmonta (logo sobe, botões descem, terreno afunda), raios de luz saem do
         botão e um círculo do céu do mapa cobre tudo; aí o mapa entra com a sua própria animação */
      s.querySelector('[data-a="jogar"]').addEventListener('click', (e) => {
        if (s.classList.contains('cd-go')) return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) { SOM.entrar(); musicaPara(); return mapa(); }
        SOM.decola(); musicaPara('jogar');
        const b = e.currentTarget.getBoundingClientRect(), d = dev.getBoundingClientRect();
        const w = document.createElement('div'); w.className = 'cd-warp';
        w.style.setProperty('--wx', `${(b.left + b.width / 2 - d.left) / escTela()}px`); w.style.setProperty('--wy', `${(b.top + b.height / 2 - d.top) / escTela()}px`);
        w.innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="--a:${i * (360 / 22) + (i % 3) * 5}deg;--l:${(i * 7) % 4}"></i>`).join('');
        s.classList.add('cd-go'); s.appendChild(w);
        later(() => mapa(undefined, true), 640);
      });
      s.querySelector('[data-a="ajuda"]').addEventListener('click', ajuda);
      s.querySelector('[data-a="loja"]').addEventListener('click', () => loja());
      s.querySelector('[data-a="som"]').addEventListener('click', (e) => somMenu(e.currentTarget));
    }
    function modal(html, cls = '') {
      const m = document.createElement('div'); m.className = 'cd-modal ' + cls;
      m.innerHTML = `<div class="cd-sheet">${html}</div>`;
      dev.appendChild(m);
      requestAnimationFrame(() => m.classList.add('in')); SOM.abre();
      const fecha = () => { SOM.fecha(); m.classList.remove('in'); setTimeout(() => m.remove(), 260); };
      m.addEventListener('click', (e) => { if (e.target === m && !m.classList.contains('fixo')) fecha(); });
      return { m, fecha };
    }
    /* janela de som da tela inicial: liga/desliga e os volumes da música e dos efeitos */
    function somMenu(btn) {
      const somTxt = () => `<i class="oc-som-ic">${ico(somOn ? 'som' : 'mudo')}</i><span>Som<small>${somOn ? 'ligado' : 'desligado'}</small></span><b class="oc-tog${somOn ? ' on' : ''}"><i></i></b>`;
      const { m, fecha } = modal(`
        <h3>Som</h3>
        <button type="button" class="ps-som" data-a="som">${somTxt()}</button>
        ${volHTML()}
        <button type="button" class="cd-btn big oc-play" data-a="ok"><span class="oc-play-t">PRONTO</span></button>`, 'cd-somcfg');
      m.querySelector('[data-a="ok"]').addEventListener('click', fecha);
      ligaVol(m, () => SOM.troca()); ligaQual(m);
      m.querySelector('[data-a="som"]').addEventListener('click', (e) => {
        somOn = !somOn; try { localStorage.setItem('cd-som', somOn ? '1' : '0'); } catch {}
        e.currentTarget.innerHTML = somTxt(); btn.innerHTML = ico(somOn ? 'som' : 'mudo');
        if (somOn) { SOM.troca(); musicaToca('menu', .8); } else musicaPara();
      });
    }
    /* placar dos jogadores: "Nesta fase" (quem está na fase tocada agora) e "Geral" (todos, por estrelas) */
    function placar(fase) {
      const medalha = (j) => { const r = window.HC_xp?.rankOf(j.xp); return r ? `<img class="pl-med" src="${r.img}" alt=""><span>${esc(r.nome)}</span>` : ''; };
      const linha = (j, k) => `
        <li class="pl-row${j.voce ? ' eu' : ''}${k < 3 ? ' top t' + (k + 1) : ''}" style="--k:${Math.min(k, 12)}">
          <span class="pl-pos">${k + 1}</span>
          ${avJog(j, 'pl-av')}
          <span class="pl-who"><b>${esc(j.name.split(/\s+/).slice(0, 2).join(' '))}${j.voce ? '<em>Você</em>' : ''}</b><small>${medalha(j)}</small></span>
          <span class="pl-num"><b>${ico('star')}${j.stars}</b><small>Fase ${j.fase}${j.feitas >= FASES.length ? ' ✓' : ''}</small></span>
        </li>`;
      const lv = FASES[fase - 1], z = ZONAS[lv.zona];
      const { m, fecha } = modal(`
        <i class="lv-glow" aria-hidden="true"></i>
        <span class="lv-zone"><b>${lv.zona + 1}</b>${esc(z.nome)}</span>
        <h3 class="pl-t">Placar</h3>
        <div class="pl-tabs" role="tablist"><i></i><button type="button" class="on" data-t="fase" role="tab">Na fase ${fase}</button><button type="button" data-t="geral" role="tab">Geral</button></div>
        <ol class="pl-list"><li class="pl-vazio">Carregando os jogadores…</li></ol>
        <p class="pl-nota">Alunos de Informática e equipe que já jogaram</p>
        <button type="button" class="cd-ib pl-x" aria-label="Fechar">${ico('x')}</button>`, 'cd-pre cd-placar');
      m.querySelector('.pl-x').addEventListener('click', fecha);
      m.querySelector('.cd-sheet').style.setProperty('--zc', z.cor);
      const lista = m.querySelector('.pl-list'), tabs = m.querySelector('.pl-tabs');
      let aba = 'fase', todos = [];
      const pinta = () => {
        const js = (aba === 'fase' ? todos.filter((j) => j.fase === fase) : todos).slice().sort((a, b) => b.stars - a.stars || b.pts - a.pts || b.feitas - a.feitas);
        tabs.classList.toggle('dir', aba === 'geral');
        tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === aba));
        lista.innerHTML = js.length ? js.map(linha).join('') : `<li class="pl-vazio">${aba === 'fase' ? 'Ninguém nesta fase agora.' : 'Ainda não há jogadores.'}</li>`;
        lista.scrollTop = 0;
      };
      tabs.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (aba === b.dataset.t) return; aba = b.dataset.t; SOM.troca(); pinta(); }));
      jogadores().then((l) => { if (!m.isConnected) return; todos = comVoce(l); pinta(); });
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
          <li><span class="cd-p demo t2 s-k"><span class="cd-pi">${teclaHTML({ id: 0, t: 2 })}</span></span><div><b>Tecla</b><small>4 iguais formando um quadrado. Quando dispara, salta até uma casa do objetivo da fase e explode ela.</small></div></li>
        </ul>
        <p class="cd-help-c"><b>Dois toques</b> em cima de um especial ativam o poder dele na hora (gasta 1 jogada).</p>
        <button type="button" class="cd-btn" data-x>Entendi</button>`);
      m.querySelector('[data-x]').addEventListener('click', fecha);
    }


    /* =========================================================
       Loja do jogo (parecida com as lojas dos jogos de combinar): Kits, Poderes e Vidas,
       com pacotes em desconto. Paga com o Saldo HC; o botão de preço pede "Confirmar?" no 2º toque.
       ========================================================= */
    const PW_LOJA = (pw) => window.HC_loja?.find?.(pw.id) || {};
    const precoPw = (pw, k) => Math.round(PW_LOJA(pw).preco * k.n * (1 - k.d));
    const precoKit = (kit) => Math.round(PODERES_JOGO.reduce((t, pw) => t + PW_LOJA(pw).preco, 0) * kit.n * (1 - kit.d));
    const cheioKit = (kit) => PODERES_JOGO.reduce((t, pw) => t + PW_LOJA(pw).preco, 0) * kit.n;
    /* cada oferta vira um { titulo, preco, cheio, faz() } guardado pela chave do botão */
    function oferta(key) {
      const [tipo, a, b] = key.split(':');
      if (tipo === 'kit') { const kit = KITS.find((k) => k.id === a); return { titulo: kit.nome, d: kit.d, preco: precoKit(kit), cheio: cheioKit(kit), faz: () => window.HC_loja.buyPack(Object.fromEntries(PODERES_JOGO.map((pw) => [pw.id, kit.n])), precoKit(kit), kit.id) }; }
      if (tipo === 'pw') { const pw = PODERES_JOGO.find((x) => x.id === a), k = PACOTES_PW[+b]; return { titulo: `${k.n} × ${pw.nome}`, d: k.d, preco: precoPw(pw, k), cheio: PW_LOJA(pw).preco * k.n, faz: () => window.HC_loja.buyPack({ [pw.id]: k.n }, precoPw(pw, k), `${pw.id}x${k.n}`) }; }
      const k = PACOTES_VIDA[+a]; return { titulo: `${k.n} ${k.n === 1 ? 'vida' : 'vidas'}`, preco: k.preco, cheio: VIDA_PRECO * k.n, faz: () => window.HC_loja.buyVidas(k.n, k.preco) };
    }
    const off = (o) => Math.round((o.d ?? 1 - o.preco / o.cheio) * 100);
    const btnPreco = (key) => { const o = oferta(key); return `<button type="button" class="lj2-buy" data-buy="${key}">${o.preco < o.cheio ? `<s>${fmtC(o.cheio)}</s>` : ''}<span><img src="${COIN}" alt="">${fmtC(o.preco)}</span></button>`; };
    const selo = (o, tag) => `${off(o) > 0 ? `<i class="lj2-off">−${off(o)}%</i>` : ''}${tag ? `<em class="lj2-tag">${tag}</em>` : ''}`;
    const HEART = (cls = '') => `<span class="oc-heart ${cls}">${ico('vida')}</span>`;
    /* um grupo: cabeçalho do item + os 3 pacotes lado a lado */
    function grupoPw(pw) {
      const it = PW_LOJA(pw);
      return `<section class="lj2-g" style="--pc:${pw.cor}">
        <header><span class="lj2-gi"><img src="${PW_IMG(pw)}" alt=""></span><span class="lj2-gt"><b>${esc(pw.nome)}</b><small>${esc(it.frase || pw.dica)}</small></span><span class="lj2-tem">Você tem <b data-tem="${pw.id}">${qtdPw(pw.id)}</b></span></header>
        <div class="lj2-tiles">${PACOTES_PW.map((k, i) => { const key = `pw:${pw.id}:${i}`; return `<div class="lj2-tile${k.tag ? ' hot' : ''}">${selo(oferta(key))}<span class="lj2-ti"><img src="${PW_IMG(pw)}" alt="">${k.n > 1 ? `<img src="${PW_IMG(pw)}" alt="" class="b2">` : ''}${k.n > 2 ? `<img src="${PW_IMG(pw)}" alt="" class="b3">` : ''}</span><b class="lj2-n">×${k.n}</b>${btnPreco(key)}</div>`; }).join('')}</div>
      </section>`;
    }
    function grupoVidas() {
      return `<section class="lj2-g lj2-gv" style="--pc:#f43f5e">
        <div class="lj2-vst" data-vidas="longo"><span class="lj2-vhs">${Array.from({ length: 5 }, () => HEART('oc-vh')).join('')}</span><small data-vt></small></div>
        <p class="lj2-vtxt">Cada fase que você começa usa 1 vida e, se vencer, ela volta. Cada vida que falta volta sozinha em <b>30 minutos</b>.</p>
        <div class="lj2-tiles">${PACOTES_VIDA.map((k, i) => { const key = `vida:${i}`; return `<div class="lj2-tile${k.tag ? ' hot' : ''}">${selo(oferta(key))}<span class="lj2-ti v">${HEART()}<b>${k.n}</b></span><b class="lj2-n">${k.n === 1 ? '1 vida' : `${k.n} vidas`}</b>${btnPreco(key)}</div>`; }).join('')}</div>
      </section>`;
    }
    function cartaoKit(kit) {
      const key = `kit:${kit.id}`;
      return `<article class="lj2-kit${kit.tag ? ' hot' : ''} k${KITS.indexOf(kit)}">${selo(oferta(key), kit.tag)}
        <span class="lj2-kims">${PODERES_JOGO.map((pw) => `<span><img src="${PW_IMG(pw)}" alt=""><b>×${kit.n}</b></span>`).join('')}</span>
        <span class="lj2-kt"><b>${kit.nome}</b><small>${kit.frase}</small></span>
        ${btnPreco(key)}
      </article>`;
    }
    /* deixa os números e os botões em dia (saldo, quantos tem, botões sem saldo) */
    function pintaLoja(m) {
      const sd = saldo();
      m.querySelectorAll('[data-saldo]').forEach((e) => { e.textContent = fmtC(sd); });
      m.querySelectorAll('[data-tem]').forEach((e) => { e.textContent = qtdPw(e.dataset.tem); });
      m.querySelectorAll('[data-buy]').forEach((b) => { const o = oferta(b.dataset.buy); b.classList.toggle('pobre', sd < o.preco); });
      pintaVidas();
      dev.querySelectorAll('.cd-s-map .cd-wallet-s').forEach((e) => { e.innerHTML = `<img src="${COIN}" alt="">${fmtC(sd)}`; });
    }
    /* liga os botões de preço: 1º toque pede confirmação, 2º compra (ou avisa que falta saldo) */
    function ligaCompras(m, depois) {
      let conf = null, confT = 0;
      const desarma = () => { if (conf) { conf.classList.remove('conf'); conf.innerHTML = conf.dataset.html; conf = null; } clearTimeout(confT); };
      m.addEventListener('click', (e) => {
        const b = e.target.closest('[data-buy]'); if (!b) return;
        const o = oferta(b.dataset.buy);
        if (saldo() < o.preco) { desarma(); return aviso(m, `Faltam <b>${fmtC(o.preco - saldo())}</b> moedas. Vença fases para ganhar mais!`, 'ruim'); }
        if (conf !== b) {
          desarma(); conf = b; b.dataset.html = b.innerHTML; b.classList.add('conf');
          b.innerHTML = `<span>Confirmar?</span>`; confT = setTimeout(desarma, 3500); return;
        }
        desarma();
        const r = o.faz();
        if (!r?.ok) return aviso(m, 'Saldo insuficiente.', 'ruim');
        SOM.moeda(); vibra(20);
        const card = b.closest('.lj2-tile, .lj2-kit'); card?.classList.remove('comprou'); void card?.offsetWidth; card?.classList.add('comprou');
        aviso(m, `<b>${esc(o.titulo)}</b> ${o.titulo.endsWith('vida') || o.titulo.endsWith('vidas') ? 'adicionadas' : 'no seu inventário'}!`, 'bom');
        pintaLoja(m); depois?.();
      });
    }
    function aviso(m, html, cls) {
      const box = m.querySelector('.cd-sheet'); box.querySelector('.lj2-aviso')?.remove();
      const t = document.createElement('div'); t.className = `lj2-aviso ${cls}`; t.innerHTML = html; box.appendChild(t);
      setTimeout(() => t.classList.add('out'), 2200); setTimeout(() => t.remove(), 2600);
    }
    const topoLoja = (titulo) => `
      <i class="lv-glow" aria-hidden="true"></i>
      <button type="button" class="cd-x" data-x aria-label="Fechar">${ico('x')}</button>
      <div class="lv-num ps-t lj2-titulo"><span class="lv-n"><span class="s">${titulo}</span><span class="f">${titulo}</span></span></div>
      <div class="lj2-carteira"><span class="lj2-sd"><img src="${COIN}" alt=""><b data-saldo>${fmtC(saldo())}</b></span>${vidasChip()}</div>`;
    /* a loja completa, com abas */
    function loja(aba = 'kits') {
      const ABAS = [['kits', 'Kits'], ['poderes', 'Poderes'], ['vidas', 'Vidas']];
      const corpo = (a) => a === 'kits' ? KITS.map(cartaoKit).join('') : a === 'poderes' ? PODERES_JOGO.map(grupoPw).join('') : grupoVidas();
      const { m, fecha } = modal(`
        ${topoLoja('LOJA')}
        <div class="pl-tabs lj2-tabs" role="tablist" style="--i:${ABAS.findIndex(([k]) => k === aba)}"><i></i>${ABAS.map(([k, t]) => `<button type="button" data-t="${k}" role="tab" class="${k === aba ? 'on' : ''}">${t}</button>`).join('')}</div>
        <div class="lj2-list">${corpo(aba)}</div>`, 'cd-pre cd-loja2');
      m.querySelector('.cd-sheet').style.setProperty('--zc', '236, 72, 153');
      m.querySelector('[data-x]').addEventListener('click', fecha);
      m.querySelector('[data-a="vidas"]').addEventListener('click', () => troca('vidas'));
      const lista = m.querySelector('.lj2-list'), tabs = m.querySelector('.lj2-tabs');
      function troca(k) {
        if (aba === k) return; aba = k; SOM.troca();
        tabs.style.setProperty('--i', ABAS.findIndex(([x]) => x === k));
        tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === k));
        lista.innerHTML = corpo(k); lista.scrollTop = 0; pintaLoja(m);
      }
      tabs.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => troca(b.dataset.t)));
      ligaCompras(m); pintaLoja(m);
      return { m, fecha };
    }
    /* janela de compra de UM item (na partida, ao tocar num poder que acabou) */
    function comprarPw(pw, depois) {
      const { m, fecha } = modal(`
        ${topoLoja('COMPRAR')}
        <div class="lj2-list solo">${grupoPw(pw)}</div>
        <button type="button" class="cd-btn soft sm lj2-tudo" data-a="tudo">${ico('loja')}Ver a loja completa</button>
        <button type="button" class="cd-btn big oc-play" data-a="ok"><span class="oc-play-t">CONTINUAR</span></button>`, 'cd-pre cd-loja2');
      m.querySelector('.cd-sheet').style.setProperty('--zc', '236, 72, 153');
      const sai = () => { fecha(); depois?.(); };
      m.querySelector('[data-x]').addEventListener('click', sai);
      m.querySelector('[data-a="ok"]').addEventListener('click', sai);
      m.querySelector('[data-a="vidas"]').addEventListener('click', () => { m.remove(); loja('vidas'); depois?.(); });
      m.querySelector('[data-a="tudo"]').addEventListener('click', () => { m.remove(); loja('poderes'); depois?.(); });
      ligaCompras(m); pintaLoja(m);
    }
    /* sem vidas: relógio da próxima e as vidas à venda; com pelo menos 1, o botão JOGAR começa a fase */
    function semVidas(n) {
      const { m, fecha } = modal(`
        ${topoLoja('SEM VIDAS')}
        <p class="lj2-sem">Suas vidas acabaram. Espere a próxima encher ou compre mais para continuar agora.</p>
        <div class="lj2-list solo">${grupoVidas()}</div>
        <button type="button" class="cd-btn big oc-play" data-a="ok" disabled><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">JOGAR</span></button>`, 'cd-pre cd-loja2');
      m.querySelector('.cd-sheet').style.setProperty('--zc', '244, 63, 94');
      const ok = m.querySelector('[data-a="ok"]');
      const libera = () => { ok.disabled = V().n < 1; };
      const t = setInterval(() => { if (!m.isConnected) return clearInterval(t); libera(); }, 1000);
      m.querySelector('[data-x]').addEventListener('click', fecha);
      m.querySelector('[data-a="vidas"]').addEventListener('click', () => {});
      ok.addEventListener('click', () => { if (V().n < 1) return; m.remove(); iniciar(n); });
      ligaCompras(m, libera); pintaLoja(m); libera();
    }
    /* começar uma fase gasta 1 vida (volta se vencer); sem vidas, abre a janela de vidas */
    function iniciar(n) {
      if (!window.HC_loja?.perdeVida) return partida(n);
      if (!window.HC_loja.perdeVida()) { if (!dev.querySelector('.cd-s-map')) mapa(n); return semVidas(n); }
      return partida(n, null, true);
    }

    /* curiosidade nova: janela no centro com 10 s de leitura (anel contando); no fim, as 50 moedas
       entram no saldo e só então aparece o botão de fechar. Cada curiosidade paga uma vez só */
    function curiosidade(q, btn, tela) {
      const [t, txt] = CURIOSIDADES[q];
      const { m, fecha } = modal(`
        <i class="lv-glow" aria-hidden="true"></i>
        <span class="cd-fact-ic cu-ic">${ico('luz')}</span>
        <small class="cu-kick">Você sabia?</small>
        <h3 class="cu-t">${esc(t)}</h3>
        <p class="cu-txt">${esc(txt)}</p>
        <div class="cu-pe">
          <div class="cu-conta" role="timer" aria-live="off"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="tr"/><circle cx="22" cy="22" r="19" class="fl"/></svg><b>${CURIO_SEG}</b></div>
          <span class="cu-msg">Leia com calma: em <b>${CURIO_SEG} segundos</b> você ganha <span class="cu-moe"><img src="${COIN}" alt="">${CURIO_MOEDAS}</span></span>
        </div>
        <button type="button" class="cd-btn big oc-play cu-ok" data-a="ok" hidden><span class="oc-play-t">FECHAR</span></button>`, 'fixo cd-pre cd-curio');
      m.querySelector('.cd-sheet').style.setProperty('--zc', '250, 204, 21');
      const conta = m.querySelector('.cu-conta'), num = conta.querySelector('b'), fl = conta.querySelector('.fl');
      let seg = 0; // conta só com a tela à vista
      fl.style.strokeDashoffset = 0;
      const tk = setInterval(() => {
        if (!m.isConnected || !vivo) return clearInterval(tk);
        if (document.hidden) return;
        seg++; num.textContent = Math.max(0, CURIO_SEG - seg); fl.style.strokeDashoffset = (seg / CURIO_SEG) * 119.4;
        if (seg < CURIO_SEG) return;
        clearInterval(tk);
        const nova = window.HC_loja?.marca?.(`${COD}-curio-${q}`) ?? true;
        if (nova) window.HC_cash?.add(CURIO_MOEDAS, `jogo-${COD}:curiosidade-${q + 1}`);
        SOM.moeda(); vibra(20);
        m.querySelector('.cu-pe').innerHTML = `<span class="cu-ganhou"><img src="${COIN}" alt="">+${fmtC(CURIO_MOEDAS)}<small>moedas no seu saldo!</small></span>`;
        const ok = m.querySelector('.cu-ok'); ok.hidden = false;
        ok.addEventListener('click', () => {
          fecha();
          btn.classList.remove('novo', 'l', 'r'); btn.classList.add('lido'); btn.querySelectorAll('.cf-ex, .cf-bal').forEach((e) => e.remove());
          tela.querySelectorAll('.cd-wallet-s').forEach((e) => { e.innerHTML = `<img src="${COIN}" alt="">${fmtC(saldo())}`; });
        });
      }, 1000);
    }

    /* ---------- barra de baixo do mapa ----------
       História · Arquivos · MAPA DO SISTEMA (no meio, maior) · Personagens · Ajustes.
       Os ícones são desenhados aqui (SVG); o de Personagens é o rosto do personagem equipado */
    const engrenagem = () => { // engrenagem de 8 dentes
      let d = ''; const N = 8, R1 = 19, R2 = 14.5;
      for (let i = 0; i < N * 4; i++) { const a = (i / (N * 4)) * Math.PI * 2 - Math.PI / 2, r = (i % 4 < 2) ? R1 : R2; d += `${i ? 'L' : 'M'}${(24 + Math.cos(a) * r).toFixed(1)} ${(24 + Math.sin(a) * r).toFixed(1)}`; }
      return d + 'Z';
    };
    const DOCK_ICO = {
      historia: () => `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="dkh1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdba74"/><stop offset=".5" stop-color="#f97316"/><stop offset="1" stop-color="#c2410c"/></linearGradient></defs>
        <rect x="10" y="8" width="31" height="35" rx="4" fill="#7c2d12"/>
        <rect x="12" y="9" width="28" height="31" rx="3" fill="#fef3c7"/><path d="M16 15h20M16 20h20M16 25h14" stroke="#fcd34d" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="6" y="5" width="30" height="34" rx="4" fill="url(#dkh1)" stroke="#7c2d12" stroke-width="1.6"/>
        <rect x="6" y="5" width="6" height="34" rx="3" fill="#9a3412" opacity=".55"/>
        <rect x="14" y="8" width="18" height="2.4" rx="1.2" fill="#fff" opacity=".45"/>
        <circle cx="23.5" cy="21" r="7.5" fill="#fde68a" stroke="#92400e" stroke-width="1.6"/>
        <path d="m23.5 16.2 1.5 3.1 3.4.4-2.5 2.3.7 3.4-3.1-1.7-3 1.7.6-3.4-2.5-2.3 3.4-.4Z" fill="#ea580c"/>
        <path d="M29 37h6v9l-3-2.6-3 2.6Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.2" stroke-linejoin="round"/></svg>`,
      arquivos: () => `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="dka1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef08a"/><stop offset=".45" stop-color="#facc15"/><stop offset="1" stop-color="#d97706"/></linearGradient></defs>
        <path d="M4 12a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3Z" fill="#b45309"/>
        <rect x="11" y="10" width="25" height="20" rx="2" fill="#fff" transform="rotate(-6 23 20)"/>
        <rect x="14" y="12" width="25" height="18" rx="2" fill="#e0f2fe"/><path d="M18 17h14M18 21h10" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M3 21a3 3 0 0 1 3-3h36a3 3 0 0 1 3 3.3l-1.9 16.9A3 3 0 0 1 40.1 41H7.9a3 3 0 0 1-3-2.8Z" fill="url(#dka1)" stroke="#92400e" stroke-width="1.6"/>
        <path d="M8 22h31" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
        <rect x="20" y="27" width="8" height="5" rx="1.5" fill="#92400e" opacity=".35"/></svg>`,
      mapa: () => `<svg viewBox="0 0 64 50" aria-hidden="true">
        <g stroke="#0c4a6e" stroke-width="2.2" stroke-linejoin="round">
          <path d="M4 9 22 4v37L4 46Z" fill="#7dd3fc"/><path d="M22 4l20 5v37l-20-5Z" fill="#38bdf8"/><path d="M42 9l18-5v37l-18 5Z" fill="#7dd3fc"/></g>
        <g fill="#4ade80" stroke="#15803d" stroke-width="1.4" stroke-linejoin="round">
          <path d="M8 14c4-2 9-1 10 3s-3 5-2 9-4 6-6 3-5-12-2-15Z"/><path d="M26 11c5 0 9 3 8 7s-6 2-7 6-4 3-5-1 0-12 4-12Z"/>
          <path d="M30 30c3-1 7 1 6 5s-5 6-8 4 0-8 2-9Z"/><path d="M45 14c5-2 11 0 11 5s-6 4-6 8-5 4-6 0-3-11 1-13Z"/></g>
        <path d="M13 36c6-3 10 1 16-2s10-9 17-8" fill="none" stroke="#ef4444" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round"/>
        <path d="M50 8c-4 0-6.5 3-6.5 6.3 0 4.5 6.5 10.7 6.5 10.7s6.5-6.2 6.5-10.7C56.5 11 54 8 50 8Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.6"/><circle cx="50" cy="14.4" r="2.4" fill="#fff"/>
        <path d="M6 10 21 6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/></svg>`,
      ajustes: () => `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="dkg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5eead4"/><stop offset=".55" stop-color="#14b8a6"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs>
        <path d="${engrenagem()}" fill="url(#dkg1)" stroke="#134e4a" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="24" cy="24" r="8" fill="#134e4a"/><circle cx="24" cy="24" r="4.6" fill="#99f6e4"/>
        <path d="M14 15a13 13 0 0 1 9-5" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".6"/></svg>`,
      pers: () => {
        const p = window.HC_loja?.equipped?.('personagem');
        return p ? `<span class="dk-av" style="--h1:${p.cores[0]};--h2:${p.cores[1]}"><i style="background-image:url('${p.img}')"></i></span><b class="dk-star">${ico('star')}</b>`
          : `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="dkp1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0abfc"/><stop offset="1" stop-color="#a21caf"/></linearGradient></defs>
            <circle cx="24" cy="24" r="20" fill="url(#dkp1)" stroke="#701a75" stroke-width="1.8"/><circle cx="24" cy="19" r="7" fill="#fff"/><path d="M11 37c2-7 7-10 13-10s11 3 13 10a18 18 0 0 1-26 0Z" fill="#fff"/></svg>`;
      },
    };
    const DOCK = [['historia', 'História'], ['arquivos', 'Arquivos'], ['mapa', 'Mapa do sistema'], ['pers', 'Personagens'], ['ajustes', 'Ajustes']];
    const dockHTML = (ativo = 'mapa') => `<nav class="cd-dock" aria-label="Menu do mapa">${DOCK.map(([k, t]) => `<button type="button" class="dk-b${k === 'mapa' ? ' main' : ''}${k === ativo ? ' on' : ''}" data-d="${k}"><span class="dk-ic">${DOCK_ICO[k]()}</span><span class="dk-t">${t}</span>${k === 'historia' || k === 'arquivos' ? '<em class="dk-breve">Em breve</em>' : ''}</button>`).join('')}</nav>`;

    /* "em breve": cartão com o ícone grande e uma prévia do que vem */
    const BREVE = {
      historia: ['Modo História', 'O Sistema foi invadido por vírus e worms. Logo você vai seguir a missão zona por zona para salvar o computador.', ['Capítulos em cada zona do mapa', 'Conversas com os personagens', 'Um chefão no fim de cada área']],
      arquivos: ['Arquivos Secretos', 'Cada fase esconde arquivos com segredos da informática. Logo você vai poder colecionar e abrir todos eles aqui.', ['Arquivos raros escondidos nas fases', 'Álbuns de coleção por tema', 'Moedas ao completar uma coleção']],
    };
    function emBreve(k) {
      const [t, txt, itens] = BREVE[k];
      const { m, fecha } = modal(`
        <i class="lv-glow" aria-hidden="true"></i>
        <button type="button" class="cd-x" data-x aria-label="Fechar">${ico('x')}</button>
        <span class="eb-ic eb-${k}">${DOCK_ICO[k]()}</span>
        <span class="eb-tag">${ico('rel')}Em breve</span>
        <h3 class="eb-t">${esc(t)}</h3>
        <p class="eb-txt">${esc(txt)}</p>
        <ul class="eb-lista">${itens.map((x, i) => `<li style="--k:${i}"><i>${ico('lock')}</i>${esc(x)}</li>`).join('')}</ul>
        <button type="button" class="cd-btn big oc-play" data-a="ok"><span class="oc-play-t">QUE LEGAL!</span></button>`, 'cd-pre cd-breve2');
      m.querySelector('.cd-sheet').style.setProperty('--zc', k === 'historia' ? '249, 115, 22' : '250, 204, 21');
      m.querySelector('[data-x]').addEventListener('click', fecha);
      m.querySelector('[data-a="ok"]').addEventListener('click', fecha);
    }

    /* barra de baixo: o mesmo comportamento no mapa e na tela de personagens */
    function ligaDock(s, acoes = {}) {
      s.querySelectorAll('.cd-dock [data-d]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.d;
        b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap'); vibra(10);
        if (acoes[k]) return acoes[k]();
        if (k === 'mapa') { SOM.ui(); return mapa(); }
        if (k === 'pers') { SOM.ui(); return telaPersonagens(); }
        if (k === 'ajustes') return somMenu(document.createElement('i'));
        if (BREVE[k]) emBreve(k);
      }));
    }

    /* ---------- tela de personagens ----------
       Vitrine estilo "seleção de personagem": o escolhido em pé num pedestal de luz, com as cores dele no
       fundo; embaixo o nome, a habilidade no Overclock Match e o botão de equipar; uma fileira com todos para
       trocar (ou deslizar o dedo no palco) */
    /* elementos em volta do personagem na tela de seleção, ligados ao poder de cada um.
       m: sobe (sai de baixo e sobe), cai (chuva de cima), pulsa (aparece nos lados e some), orb (gira em volta).
       x: extra de fundo (ondas, scanner, equalizador, matrix...) */
    const PA_G = {
      heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8 3.4 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.8 0 6.4 4 4.8 7.8C19.5 16.4 12 21 12 21z"/></svg>',
      note: '<svg viewBox="0 0 24 24"><path d="M9 17.5V5.2l11-2.2v12.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="6.5" cy="17.5" r="3"/><circle cx="17.5" cy="15.5" r="3"/></svg>',
      clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l-3 2"/></svg>',
      rew: '<svg viewBox="0 0 24 24"><path d="M11 6v12L2 12zM21 6v12l-9-6z"/></svg>',
      wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1.3" fill="currentColor"/></svg>',
      ball: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#fff"/><path d="M12 7.5l4 2.9-1.5 4.7h-5L8 10.4z" fill="#111"/><path d="M12 2v5.5M16 10.4l5-1.6M14.5 15.1l3 4.2M9.5 15.1l-3 4.2M8 10.4 3 8.8" stroke="#111" stroke-width="1.3" fill="none"/></svg>',
      bug: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="7" y="7" width="10" height="13" rx="5" fill="currentColor" fill-opacity=".35"/><path d="M9 7a3 3 0 0 1 6 0M3 13h4M17 13h4M4 8l3 2M20 8l-3 2M4 19l3-2M20 19l-3-2"/></svg>',
      shield: '<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="m8.5 12 2.5 2.5 4.5-5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      rocket: '<svg viewBox="0 0 24 24"><path d="M12 2c3.5 2.5 5 6.5 4.5 11h-9C7 8.5 8.5 4.5 12 2z"/><circle cx="12" cy="9" r="2" fill="#fff"/><path d="M7.5 13 5 17h4zM16.5 13l2.5 4h-4z"/><path d="M10 15h4l-2 6z" fill="#fb923c"/></svg>',
      ufo: '<svg viewBox="0 0 32 24"><path d="M10 11a6 6 0 0 1 12 0z" fill="#a5f3fc" fill-opacity=".9"/><ellipse cx="16" cy="13" rx="14" ry="4.5"/><circle cx="9" cy="13" r="1.3" fill="#fde047"/><circle cx="16" cy="14" r="1.3" fill="#fde047"/><circle cx="23" cy="13" r="1.3" fill="#fde047"/></svg>',
      target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/></svg>',
      star: '<svg viewBox="0 0 24 24"><path d="M12 1c1 6 5 10 11 11-6 1-10 5-11 11-1-6-5-10-11-11 6-1 10-5 11-11z"/></svg>',
      orb: '<b class="pa-orbe"></b>', risco: '<b class="pa-risco"></b>', bloco: '<b class="pa-bloco"></b>', pix: '<b class="pa-pix"></b>',
    };
    const paT = (t) => `<b class="pa-txt">${t}</b>`;
    const paK = (t) => `<b class="pa-tecla">${t}</b>`;
    const AURA = {
      'p-diretor': { x: 'relogio', it: [['clock', 'orb', 3, 30], ['rew', 'pulsa', 4, 22]] },
      'p-bia': { x: 'ondas', it: [['wifi', 'pulsa', 5, 28]] },
      'p-bia-amor': { it: [['heart', 'sobe', 11, 22, '#fb7185'], ['heart', 'pulsa', 3, 30, '#f9a8d4']] },
      'p-duda': { x: 'ondas', it: [['ball', 'sobe', 4, 26], [paT('GOL!'), 'pulsa', 3, 0, '#fde047']] },
      'p-davi': { x: 'scan', it: [['bug', 'pulsa', 4, 26, '#f87171'], ['shield', 'pulsa', 2, 32, '#4ade80']] },
      'p-leo': { it: [['rocket', 'sobe', 5, 26], ['risco', 'sobe', 10, 0], [paT('x3'), 'pulsa', 2, 0, '#fde047']] },
      'p-lia': { it: [[paK('Ctrl+C'), 'pulsa', 2, 0], [paK('Ctrl+V'), 'pulsa', 2, 0], ['peca', 'pulsa', 4, 34]] },
      'p-kai': { x: 'eq', it: [['note', 'sobe', 9, 24]] },
      'p-theo': { it: [['ufo', 'orb', 3, 42], ['star', 'pulsa', 5, 16, '#fff']] },
      'p-glitch': { x: 'glitch', it: [['target', 'pulsa', 3, 34], ['orb', 'sobe', 6, 18]] },
      'p-nova': { it: [['pix', 'cai', 16, 14, 'arco'], ['star', 'pulsa', 3, 18, '#fff']] },
      'p-kai-lenda': { it: [['bloco', 'cai', 11, 24, 'arco'], [paT('x3'), 'pulsa', 2, 0, '#fde047']] },
      'p-mel': { it: [['moeda', 'cai', 11, 28], [paT('777'), 'pulsa', 2, 0, '#fde047']] },
      'p-renan': { x: 'matrix', it: [[paT('&lt;/&gt;'), 'pulsa', 2, 0], [paT('root#'), 'pulsa', 2, 0], ['wifi', 'pulsa', 1, 26]] },
    };
    const ARCO = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a78bfa', '#f472b6'];
    function auraHTML(p) {
      const A = AURA[p.id]; if (!A) return '';
      const r = (a, b) => a + Math.random() * (b - a);
      const lado = (k) => (k % 2 ? r(72, 92) : r(3, 22)); // pulsa e sobe ficam nas laterais, sem cobrir o personagem
      let h = '', k = 0;
      for (const [g, m, n, tam, cor] of A.it) for (let j = 0; j < n; j++, k++) {
        const c = cor === 'arco' ? ARCO[(k * 3) % ARCO.length] : cor || '';
        const glifo = g === 'peca' ? `<img src="${IMG3D(j % 5)}" alt="">` : g === 'moeda' ? `<img src="${COIN}" alt="">` : PA_G[g] || g;
        const st = [`--s:${tam ? Math.round(tam * r(.8, 1.2)) : 0}px`, c && `--c:${c}`];
        if (m === 'sobe') st.push(`--x:${g === 'risco' ? r(2, 98) : lado(k)}%`, `--t:${r(3.2, 5.2).toFixed(2)}s`, `--d:-${r(0, 5).toFixed(2)}s`, `--w:${r(-18, 18).toFixed(0)}px`);
        if (m === 'cai') st.push(`--x:${r(2, 98)}%`, `--t:${r(3, 5).toFixed(2)}s`, `--d:-${r(0, 5).toFixed(2)}s`, `--g:${r(-200, 200).toFixed(0)}deg`);
        if (m === 'pulsa') st.push(`--x:${lado(k)}%`, `--y:${r(6, 70)}%`, `--t:${r(2.6, 4).toFixed(2)}s`, `--d:-${r(0, 4).toFixed(2)}s`);
        if (m === 'orb') st.push(`--t:${(7 + j).toFixed(0)}s`, `--d:-${(j * (7 + j) / n).toFixed(2)}s`, `--oy:${r(22, 46)}%`);
        h += m === 'orb' ? `<i class="pa orb" style="${st.filter(Boolean).join(';')}"><i class="pa-oy">${glifo}</i></i>` : `<i class="pa ${m}${tam ? '' : ' txt'}" style="${st.filter(Boolean).join(';')}">${glifo}</i>`;
      }
      const X = {
        ondas: '<i class="px-ondas"><i></i><i></i><i></i></i>',
        relogio: '<i class="px-relogio"><i></i><i></i></i>',
        scan: '<i class="px-scan"></i>',
        eq: `<i class="px-eq">${Array.from({ length: 13 }, (_, i) => `<i style="--d:-${(i * .23 % 1).toFixed(2)}s;--t:${(.5 + (i % 4) * .12).toFixed(2)}s"></i>`).join('')}</i>`,
        glitch: `<i class="px-glitch">${Array.from({ length: 5 }, (_, i) => `<i style="--y:${10 + i * 17}%;--d:-${(i * .7).toFixed(1)}s"></i>`).join('')}</i>`,
        matrix: `<i class="px-matrix">${Array.from({ length: 11 }, (_, i) => `<i style="--x:${4 + i * 9}%;--t:${r(2.4, 4.4).toFixed(2)}s;--d:-${r(0, 4).toFixed(2)}s">${Array.from({ length: 14 }, () => (Math.random() < .5 ? '0' : '1')).join('')}</i>`).join('')}</i>`,
      };
      return (X[A.x] || '') + h;
    }
    const PG_RAR = { raro: 'Raro', epico: 'Épico', lenda: 'Lendário' };
    const PG_TIPO = { pecas: 'Mexe nas peças', pontos: 'Mais pontos', jogadas: 'Mais jogadas', saldo: 'Rende moedas HC' };
    function telaPersonagens() {
      const L = window.HC_loja; if (!L) return;
      const eqId = () => L.equipped('personagem')?.id || null;
      const todos = L.CATALOGO.personagens.filter((p) => p.match).sort((a, b) => (eqId() === b.id) - (eqId() === a.id) || L.owns(b.id) - L.owns(a.id) || a.preco - b.preco);
      let i = 0, troca = 0;
      const meus = () => todos.filter((p) => L.owns(p.id)).length;
      const s = tela(`
        <div class="cd-bg pg-bg"><i class="pg-cor"></i><i class="pg-raios"></i><i class="pg-grade"></i></div>${flutuantes(6)}
        <header class="cd-top pg-topo"><button type="button" class="cd-ib" data-a="voltar" aria-label="Voltar ao mapa">${ico('back')}</button>
          <span class="cd-top-t">Personagens<small id="pg-conta"></small></span>
          <span class="cd-wallet-s"><img src="${COIN}" alt="">${fmtC(saldo())}</span></header>
        <div class="pg-main">
          <div class="pg-palco" id="pg-palco">
            <div class="pg-aura" id="pg-aura" aria-hidden="true"></div>
            <i class="pg-base" aria-hidden="true"><i></i></i>
            <div class="pg-fig" id="pg-fig"></div>
            <button type="button" class="pg-seta l" data-v="-1" aria-label="Anterior">${ico('back')}</button>
            <button type="button" class="pg-seta r" data-v="1" aria-label="Próximo">${ico('back')}</button>
          </div>
          <div class="pg-info" id="pg-info"></div>
        </div>
        <div class="pg-tira" id="pg-tira">${todos.map((p, k) => `<button type="button" class="pg-th" data-k="${k}" style="--h1:${p.cores[0]};--h2:${p.cores[1]}" aria-label="${esc(p.nome)}"><i style="background-image:url('${p.img}')"></i></button>`).join('')}</div>
        ${dockHTML('pers')}`, 'cd-s-pers');
      musicaToca('mapa', 1.2);
      const fig = s.querySelector('#pg-fig'), info = s.querySelector('#pg-info'), tira = s.querySelector('#pg-tira');
      function pinta(dir = 0) {
        const p = todos[i], tem = L.owns(p.id), eq = eqId() === p.id, h = p.match;
        s.style.setProperty('--h1', p.cores[0]); s.style.setProperty('--h2', p.cores[1]);
        s.querySelector('#pg-conta').textContent = `${meus()} de ${todos.length} são seus`;
        // personagem: o velho sai para o lado e o novo entra do outro
        // trocas rápidas: o que ainda estava saindo da troca anterior some na hora (só 1 sai por vez, nada empilha)
        fig.querySelectorAll('img.saindo').forEach((e) => e.remove());
        fig.querySelectorAll('img').forEach((velho) => { if (!dir) return velho.remove(); velho.classList.add('saindo', dir > 0 ? 'sai-l' : 'sai-r'); setTimeout(() => velho.remove(), 350); });
        // elementos do poder: o conjunto velho some e o novo entra
        const au = s.querySelector('#pg-aura');
        au.querySelectorAll('.pa-set.sai').forEach((e) => e.remove());
        au.querySelectorAll('.pa-set').forEach((auV) => { auV.classList.add('sai'); setTimeout(() => auV.remove(), 400); });
        const set = document.createElement('div'); set.className = 'pa-set' + (tem ? '' : ' lock'); set.innerHTML = auraHTML(p); au.appendChild(set);
        const im = document.createElement('img'); im.src = p.img; im.alt = p.nome; im.draggable = false;
        im.className = (tem ? '' : 'lock ') + (dir > 0 ? 'vem-r' : dir < 0 ? 'vem-l' : 'vem');
        fig.appendChild(im);
        info.innerHTML = `
          <div class="pg-id"><span class="pg-rar ${p.raridade}">${PG_RAR[p.raridade] || ''}</span>${eq ? `<span class="pg-campo">${ico('ok')}Em campo</span>` : ''}</div>
          <h2 class="pg-nome"><span class="s">${esc(p.nome)}</span><span class="f">${esc(p.nome)}</span></h2>
          <div class="pg-hab">
            <small>No Overclock Match</small>
            <b>${esc(h.nome)}</b>
            <p>${esc(h.desc)}</p>
            <span class="pg-chips"><i>Carrega com ${h.carga} ${h.pecas.map((t) => `<img src="${IMG3D(t)}" alt="">`).join('')}</i><i>${ico('star')}${PG_TIPO[h.tipo] || ''}</i></span>
          </div>
          ${tem ? (eq ? `<button type="button" class="cd-btn big pg-bt em" data-a="tirar"><span class="oc-play-ic">${ico('ok')}</span><span class="oc-play-t">EM CAMPO</span></button><small class="pg-dica">Toque para jogar sem personagem</small>`
            : `<button type="button" class="cd-btn big oc-play pg-bt" data-a="equipar"><span class="oc-play-t">EQUIPAR</span></button>`)
            : `<div class="pg-preco">${ico('lock')}<span>Disponível na <b>Loja de itens</b> do curso</span><em><img src="${COIN}" alt="">${fmtC(p.preco)}</em></div>`}`;
        info.classList.remove('in'); void info.offsetWidth; info.classList.add('in');
        tira.querySelectorAll('.pg-th').forEach((b, k) => { const x = todos[k]; b.classList.toggle('on', k === i); b.classList.toggle('lock', !L.owns(x.id)); b.classList.toggle('eq', eqId() === x.id); });
        tira.querySelector('.pg-th.on')?.scrollIntoView({ behavior: dir ? 'smooth' : 'auto', inline: 'center', block: 'nearest' });
        const bt = info.querySelector('[data-a]');
        bt?.addEventListener('click', () => {
          if (!L.equip('personagem', bt.dataset.a === 'equipar' ? p.id : null)) return;
          SOM.moeda(); vibra(25);
          const d = s.querySelector('.cd-dock [data-d="pers"] .dk-ic'); if (d) d.innerHTML = DOCK_ICO.pers();
          if (bt.dataset.a === 'equipar') { fig.classList.remove('festa'); void fig.offsetWidth; fig.classList.add('festa'); }
          pinta();
        });
      }
      const vai = (k) => { const n = todos.length, novo = ((k % n) + n) % n; if (novo === i) return; const dir = k > i ? 1 : -1; i = novo; SOM.troca(); pinta(dir); };
      s.querySelectorAll('.pg-seta').forEach((b) => b.addEventListener('click', () => vai(i + +b.dataset.v)));
      tira.querySelectorAll('.pg-th').forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.k; if (k !== i) { const dir = k > i ? 1 : -1; i = k; SOM.troca(); pinta(dir); } }));
      // deslizar o dedo no palco troca de personagem
      const palco = s.querySelector('#pg-palco');
      palco.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; troca = e.clientX; });
      palco.addEventListener('pointerup', (e) => { if (!troca) return; const dx = e.clientX - troca; troca = 0; if (Math.abs(dx) > 40) vai(i + (dx < 0 ? 1 : -1)); });
      palco.addEventListener('pointercancel', () => { troca = 0; });
      s.querySelector('[data-a="voltar"]').addEventListener('click', () => mapa());
      ligaDock(s);
      pinta();
    }

    /* ---------- 3. mapa das fases ---------- */
    function mapa(foco, entrada) {
      const f = prog(), lib = liberada(), N = FASES.length, GAP = 118, TOPO = 400, CHAO = 250, H = TOPO + (N - 1) * GAP + CHAO;
      const xDe = (i) => 50 + Math.sin(i * .9 + .4) * 27; // % da largura
      const yDe = (i) => H - CHAO - i * GAP + 40;
      const zonaDe = (k) => ({ top: k === ZONAS.length - 1 ? 0 : yDe(k * 5 + 4) - GAP / 2, bot: k === 0 ? H : yDe(k * 5) + GAP / 2 });
      const zAtual = FASES[Math.min(lib, N) - 1].zona;
      const s = tela(`
        <div class="cd-bg map"></div>
        <header class="cd-top cd-top-map"><button type="button" class="cd-ib" data-a="menu" aria-label="Menu">${ico('back')}</button>
          <span class="cd-top-t">Mapa<small>${zAtual + 1}. ${esc(ZONAS[zAtual].nome)}</small></span>
          ${vidasChip()}<span class="cd-chip">${ico('star')}${totalEstrelas()}</span><span class="cd-wallet-s"><img src="${COIN}" alt="">${fmtC(saldo())}</span></header>
        <div class="cd-map" id="cd-map"><div class="cd-map-in" id="cd-map-in" style="height:${H}px"></div></div>
        ${dockHTML()}`, 'cd-s-map' + (entrada ? ' cd-entra' : ''));
      if (entrada) SOM.mapaEntra();
      musicaToca('mapa', entrada ? 2.2 : 1.4); // na entrada animada, chega devagar depois da parada de fita da tela inicial
      const alvoI = (foco || lib) - 1;
      const box = s.querySelector('#cd-map'), inn = s.querySelector('#cd-map-in');
      const W = Math.max(300, box.clientWidth || 375);
      const px = (i) => (xDe(i) / 100) * W;

      // céu de cada zona (com o desenho de circuitos) e a faixa com o nome dela
      const DECOR = [[2, 0], [0, 3], [1, 5], [5, 3], [4, 2], [3, 1]]; // peças 3D que enfeitam cada zona
      let h = '';
      ZONAS.forEach((z, k) => {
        const { top, bot } = zonaDe(k), feitas = FASES.slice(k * 5, k * 5 + 5).reduce((a, lv) => a + starsOf(f[lv.n] || 0), 0);
        const fechada = k > zAtual; // área à frente da fase atual: escura e sem toque (só as pílulas dos jogadores respondem)
        h += `<div class="cd-zone z${k}${fechada ? ' lock' : ''}" style="top:${top}px;height:${bot - top}px;--zc:${z.cor}"></div>`;
        if (fechada) h += `<div class="cd-zlock" style="top:${top}px;height:${bot - top}px" aria-hidden="true"></div>`;
        const yb = k ? yDe(k * 5) + GAP * .52 : yDe(0) + 92, meio = k ? (xDe(k * 5) + xDe(k * 5 - 1)) / 2 : xDe(0);
        h += `<div class="cd-zbanner ${meio > 50 ? 'l' : 'r'}${fechada ? ' lock' : ''}" style="top:${yb}px;--zc:${z.cor}"${fechada ? ' aria-label="Área fechada"' : ''}><b>${fechada ? ico('lock') : k + 1}</b><span><strong>${esc(z.nome)}</strong><small>Fases ${k * 5 + 1}–${k * 5 + 5} · ${ico('star')}${feitas}/25</small></span></div>`;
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
        ${lib > 1 ? `<path d="${dFeito}" class="r3" pathLength="1"/><path d="${dFeito}" class="r4"/>` : ''}</svg>`;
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
        return `<button type="button" class="cd-node${ok ? ' ok' : ''}${livre ? '' : ' lock'}${cur ? ' cur' : ''}${rk ? ' ' + rk : ''}" style="left:${xDe(i)}%;top:${yDe(i)}px;--zc:${z.cor};--i:${i};--e:${Math.min(9, Math.abs(i - alvoI))}" data-f="${lv.n}" ${livre ? '' : 'disabled'} aria-label="Fase ${lv.n}${ok ? `, ${st} estrelas` : livre ? '' : ', trancada'}">
          <i class="cd-nshadow"></i>
          <span class="cd-nb"><span class="cd-nn">${livre ? lv.n : ico('lock')}</span></span>
          ${ok ? `<span class="cd-nst">${Array.from({ length: 5 }, (_, k) => `<img src="assets/estrelas/estrela-${k < st ? kind : 'vazia'}.png" alt="" style="--a:${(k - 2) * 24}deg">`).join('')}</span>` : ''}
        </button>`;
      }).join('');
      // curiosidades: botões "Você sabia?" no espaço livre ao lado das fases (no meio entre a borda e o caminho)
      // novidades: em cada área onde estreia um tipo de objetivo, um selo com o ícone dele (abre a explicação
      // só quando o jogador já está naquela área)
      const estreias = {}, jaVisto = new Set();
      FASES.forEach((lv, i) => tiposDe(lv).forEach((t) => { if (jaVisto.has(t)) return; jaVisto.add(t); (estreias[lv.zona] ||= { i, tipos: [] }).tipos.push({ t, lv }); }));
      const selos = Object.entries(estreias).map(([zk, e]) => {
        const xn = xDe(e.i), esq = xn - 12, dir = 88 - xn, lado = esq > dir ? 'l' : 'r';
        return { zona: +zk, i: e.i, tipos: e.tipos, y: yDe(e.i) - 40, x: lado === 'l' ? esq / 2 : xn + 12 + dir / 2 };
      });
      h += selos.map((sl, k) => {
        const fechado = sl.zona > zAtual, t0 = sl.tipos[0], it = itemDe(t0.t, t0.lv);
        return `<button type="button" class="cd-novo-selo${fechado ? ' lock' : ''}" data-selo="${k}" style="left:${sl.x}%;top:${sl.y}px;--zc:${ZONAS[sl.zona].cor}" ${fechado ? 'disabled aria-label="Objetivo novo: abre quando você chegar nesta área"' : `aria-label="Objetivo novo nesta área: ${esc(NOVO_OBJ[t0.t]?.[0] || '')}"`}>
          <i class="ns-ring" aria-hidden="true"></i>${objIco(it)}<span class="ns-tag">${fechado ? ico('lock') : ''}Novo</span>${sl.tipos.length > 1 ? `<b class="ns-n">+${sl.tipos.length - 1}</b>` : ''}</button>`;
      }).join('');
      const fatos = [];
      for (let i = 1, qi = 0; i < N && qi < CURIOSIDADES.length; i += 2) {
        if (i % 5 === 0) i++; // longe das faixas das zonas
        if (i >= N) break;
        const xn = xDe(i), lado = xn > 50 ? 'l' : 'r';
        const livre = lado === 'l' ? xn - 12 : 88 - xn; // % de espaço até a fase
        if (livre < 26) continue;
        const x = lado === 'l' ? (xn - 12) / 2 : xn + 12 + (88 - xn) / 2; // centro do espaço livre
        if (selos.some((sl) => Math.abs(sl.y - yDe(i)) < 80 && Math.abs(sl.x - x) < 22)) continue; // não fica em cima de um selo
        fatos.push({ y: yDe(i), lado, x, q: qi++, fechado: FASES[i].zona > zAtual });
      }
      // curiosidade liberada e ainda não lida: vira um aviso chamando o aluno (balão "Você sabia? +50" e um "!")
      h += fatos.map((f) => { const nova = !f.fechado && !curioLida(f.q); return `<button type="button" class="cd-fact${f.fechado ? ' lock' : nova ? ' novo ' + f.lado : ' lido'}" data-q="${f.q}" style="left:${f.x}%;top:${f.y}px" ${f.fechado ? 'disabled aria-label="Curiosidade: abre quando você chegar nesta área"' : `aria-label="Você sabia? ${esc(CURIOSIDADES[f.q][0])}${nova ? ` (ganhe ${CURIO_MOEDAS} moedas)` : ''}"`}><i>${ico('luz')}</i>${nova ? `<b class="cf-ex">!</b><span class="cf-bal">Você sabia?<em><img src="${COIN}" alt="">+${CURIO_MOEDAS}</em></span>` : ''}</button>`; }).join('');
      h += '<div class="cd-fact-pop" id="cd-fact-pop" hidden></div>';
      // enfeites: peças 3D flutuando dos lados, longe da estrada e dos botões de curiosidade
      ZONAS.forEach((z, k) => [0, 1, 2].forEach((q) => {
        const i = k * 5 + 1 + q * 1.6, y = yDe(Math.min(i, N - 1)) - GAP * .3, xr = xDe(i), lado = xr > 50 ? 4 + (q % 2) * 5 : 82 - (q % 2) * 5;
        const ladoF = lado < 50 ? 'l' : 'r';
        if (fatos.some((f) => Math.abs(f.x - lado - 4) < 16 && Math.abs(f.y - y) < 90)) return;
        h += `<img class="cd-deco" src="${IMG3D(DECOR[k][q % 2])}" alt="" style="left:${lado}%;top:${y}px;--d:${3 + q}s;--r:${q % 2 ? -14 : 12}deg;--s:${q === 1 ? .8 : 1}">`;
      }));
      inn.innerHTML = h;
      // outros jogadores: uma pílula ao lado de cada fase com até 3 fotos de quem está nela agora; tocar abre o placar
      const pilulas = (lista) => {
        if (!s.isConnected) return;
        const porFase = {};
        (meuId() ? comVoce(lista) : lista).forEach((j) => (porFase[j.fase] ||= []).push(j)); // você entra junto, sempre a primeira foto
        const antes = new Set([...inn.querySelectorAll('.cd-ppl')].map((e) => e.dataset.pf + ':' + e.dataset.q));
        inn.querySelectorAll('.cd-ppl').forEach((e) => e.remove());
        Object.entries(porFase).forEach(([fase, js]) => {
          const i = +fase - 1, lado = xDe(i) > 50 ? 'l' : 'r', q = js.length;
          js.sort((a, b) => !!b.voce - !!a.voce || b.stars - a.stars || b.pts - a.pts);
          const b = document.createElement('button');
          b.type = 'button'; b.className = `cd-ppl ${lado}${js[0].voce ? ' eu' : ''}${antes.has(fase + ':' + q) ? '' : ' novo'}`; b.dataset.pf = fase; b.dataset.q = q;
          b.style.cssText = `left:${xDe(i)}%;top:${yDe(i)}px`;
          b.setAttribute('aria-label', `${q} ${q === 1 ? 'jogador' : 'jogadores'} na fase ${fase}: ver placar`);
          b.innerHTML = `<span class="cd-ppl-avs">${js.slice(0, 3).map((j) => avJog(j, 'cd-ppl-av' + (j.voce ? ' eu' : ''))).join('')}</span>${q > 3 ? `<b>+${q - 3}</b>` : ''}`;
          b.addEventListener('click', (e) => { e.stopPropagation(); SOM.abre(); placar(+fase); });
          inn.appendChild(b);
        });
      };
      jogadores().then(pilulas);
      const sync = setInterval(() => { if (!s.isConnected || !vivo) return clearInterval(sync); if (!document.hidden) jogadores(true).then(pilulas); }, 45000);
      // tocar no botão abre a curiosidade num cartão maior, no centro, por cima do mapa; tocar fora ou no X fecha
      const pop = s.querySelector('#cd-fact-pop');
      const fechaPop = () => { if (pop.hidden) return; pop.classList.remove('in'); s.querySelectorAll('.cd-fact.on').forEach((b) => b.classList.remove('on')); setTimeout(() => { if (!pop.classList.contains('in')) pop.hidden = true; }, 330); };
      s.querySelectorAll('.cd-novo-selo:not(.lock)').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation(); fechaPop();
        const sl = selos[+b.dataset.selo];
        cartoesObj(sl.tipos.map(({ t, lv }) => ({ t, it: itemDe(t, lv) })), ZONAS[sl.zona].cor);
      }));
      s.querySelectorAll('.cd-fact:not(.lock)').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (b.classList.contains('novo')) { fechaPop(); return curiosidade(+b.dataset.q, b, s); }
        if (b.classList.contains('on')) return fechaPop();
        s.querySelectorAll('.cd-fact.on').forEach((x) => x.classList.remove('on'));
        const [t, txt] = CURIOSIDADES[+b.dataset.q];
        pop.innerHTML = `<button type="button" class="cd-fact-x" aria-label="Fechar">${ico('x')}</button><span class="cd-fact-ic">${ico('luz')}</span><small>Você sabia?</small><strong>${esc(t)}</strong><div class="cd-fact-txt">${esc(txt)}</div>`;
        const yb = b.offsetTop, h0 = inn.offsetHeight;
        pop.style.top = Math.max(90, Math.min(h0 - 260, yb + 40)) + 'px';
        pop.hidden = false; void pop.offsetWidth; pop.classList.add('in'); b.classList.add('on'); SOM.abre();
        pop.querySelector('.cd-fact-x').addEventListener('click', (ev) => { ev.stopPropagation(); fechaPop(); });
      }));
      pop.addEventListener('click', (e) => e.stopPropagation());
      box.addEventListener('click', fechaPop);
      s.querySelector('[data-a="menu"]').addEventListener('click', menu);
      s.querySelector('[data-a="vidas"]').addEventListener('click', () => loja('vidas'));
      // barra de baixo: no mapa, o botão do mapa rola até a fase atual
      ligaDock(s, { mapa: () => { SOM.ui(); const a = s.querySelector(`[data-f="${lib}"]`); if (a) box.scrollTo({ top: a.offsetTop - box.clientHeight * .55, behavior: 'smooth' }); } });
      s.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { SOM.nivel(); antes(+b.dataset.f); }));
      const alvo = s.querySelector(`[data-f="${foco || lib}"]`);
      requestAnimationFrame(() => {
        if (alvo) box.scrollTop = alvo.offsetTop - box.clientHeight * .55;
        if (!entrada) return;
        // a entrada do mapa abre num círculo a partir da fase atual (e dá um zoom de lá)
        const ix = alvo ? alvo.offsetLeft : W / 2, iy = alvo ? alvo.offsetTop - box.scrollTop : box.clientHeight / 2;
        box.style.setProperty('--ix', `${ix}px`); box.style.setProperty('--iy', `${iy}px`);
        inn.style.transformOrigin = `${ix}px ${alvo ? alvo.offsetTop : 0}px`;
        later(() => s.classList.remove('cd-entra'), 2600);
      });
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
      const enfeite = [2, 0, 1, 5, 4, 3][lv.zona] ?? 2;
      const { m, fecha } = modal(`
        <i class="lv-glow" aria-hidden="true"></i>
        <img class="lv-peek a" src="${IMG3D(enfeite)}" alt=""><img class="lv-peek b" src="${IMG3D((enfeite + 3) % 6)}" alt="">
        <button type="button" class="cd-x" data-x aria-label="Fechar">${ico('x')}</button>
        <span class="lv-zone"><b>${lv.zona + 1}</b>${esc(z.nome)}</span>
        <div class="lv-num"><small>Fase</small><span class="lv-n"><span class="s">${n}</span><span class="f">${n}</span></span></div>
        <div class="lv-stars${st ? '' : ' none'}">${Array.from({ length: 5 }, (_, k) => `<img src="assets/estrelas/estrela-${k < st ? kind : 'vazia'}.png" alt="" style="--k:${k}">`).join('')}</div>
        ${rk ? `<img class="lv-rank" src="assets/estrelas/titulo-${kind}.png" alt="${rk === 'mega' ? 'Megastar' : 'Superstar'}">` : ''}
        ${pts ? `<span class="lv-rec">${ico('star')}Recorde <b>${fmtP(pts)}</b></span>` : `<span class="lv-rec new"><img src="${COIN}" alt="">Até <b>${fmtC(MOEDAS)}</b> moedas por vitória</span>`}
        <div class="lv-sec"><small>Objetivo</small><div class="cd-objs big">${objHTML(lv, M, O, 0, true)}</div></div>
        <p class="lv-dica"><i>${ico('luz')}</i><span>${esc(lv.dica)}</span></p>
        <div class="lv-go">
          <span class="lv-mov"><b>${lv.mov}</b><small>jogadas</small></span>
          <button type="button" class="cd-btn big oc-play" data-go><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">JOGAR</span></button>
        </div>
        <div class="lv-vidas" data-vidas="longo"><span class="lj2-vhs">${Array.from({ length: 5 }, (_, k) => HEART('oc-vh' + (k < V().n ? ' on' : ''))).join('')}</span><small data-vt></small></div>`, 'cd-pre');
      m.querySelector('.cd-sheet').style.setProperty('--zc', z.cor);
      // aberto por cima de uma fase já terminada (botão PRÓXIMA): fechar leva ao mapa, senão o jogo ficaria preso nela
      const foraDoMapa = !dev.querySelector('.cd-s-map');
      if (foraDoMapa) m.classList.add('fixo');
      m.querySelector('[data-x]').addEventListener('click', () => { fecha(); if (foraDoMapa) later(() => mapa(n), 200); });
      pintaVidas();
      m.querySelector('[data-go]').addEventListener('click', () => {
        if (V().n < 1) { fecha(); return later(() => semVidas(n), 160); }
        SOM.entrar(); musicaPara('jogar'); fecha(); later(() => iniciar(n), 160);
      });
    }

    /* =========================================================
       5. a partida
       ========================================================= */
    /* ---------- objetivo novo: na primeira vez que o jogador encontra um tipo de objetivo, uma tela explica ----------
       Conta como já visto o que está guardado neste aparelho e os objetivos das fases que ele já venceu */
    const TIPO_OBJ = (it) => (it.k[0] === 'p' && it.k !== 'pontos' ? 'coletar' : it.k);
    const NOVO_OBJ = {
      pontos: ['Faça os pontos', 'Combine peças antes de acabarem as jogadas até chegar na pontuação pedida.', ['Combinações em cadeia multiplicam os pontos', 'Especiais valem mais pontos']],
      coletar: ['Junte as peças', 'Combine as peças mostradas no objetivo até o contador de cada uma chegar a zero.', ['Uma Nuvem trocada com a peça certa leva todas daquele tipo', 'O contador desce a cada peça combinada']],
      listras: ['Crie Varreduras', 'Junte 4 peças iguais em fila para criar uma Varredura. Crie quantas o objetivo pede.', ['Na horizontal ela limpa a coluna; na vertical, a linha']],
      sobrecarga: ['Crie Sobrecargas', 'Junte peças iguais em formato de L ou T para criar uma Sobrecarga.', ['Ela explode tudo em volta (3×3)']],
      nuvem: ['Crie Nuvens', 'Junte 5 peças iguais em fila para criar a Nuvem.', ['Troque a Nuvem com uma peça e todas daquele tipo somem']],
      virus: ['Limpe os vírus', 'Os vírus turquesa ficam por baixo das peças. Combine peças em cima deles até não sobrar nenhum.', ['Os vírus escuros têm duas camadas: limpe duas vezes', 'Varreduras limpam muitos de uma vez']],
      blocos: ['Quebre os blocos', 'Os blocos corrompidos não deixam as peças passarem. Combine peças do lado deles para quebrar.', ['Os blocos duplos precisam de dois golpes', 'Especiais também quebram os blocos']],
      arquivos: ['Baixe os arquivos', 'Leve os arquivos até a saída embaixo do tabuleiro: abra espaço e eles descem sozinhos.', ['Eles só saem pela parte de baixo de cada coluna']],
      worms: ['Elimine os worms', 'Os worms são pragas que se copiam! Eles quebram como os blocos: com combinações ao lado ou especiais.', ['Se uma jogada termina sem destruir nenhum, um worm se copia para a casa vizinha', 'Ataque um pouco a cada jogada para eles não crescerem']],
    };
    const vistosKey = () => `hc:oc-obj-vistos:${meuId() || 'anon'}`;
    function objVistos() {
      let v = []; try { v = JSON.parse(localStorage.getItem(vistosKey()) || '[]'); } catch {}
      const set = new Set(Array.isArray(v) ? v : []), f = prog();
      FASES.forEach((lv) => { if (f[lv.n] > 0) tiposDe(lv).forEach((t) => set.add(t)); });
      return set;
    }
    function tiposDe(lv) {
      const o = lv.obj, out = [];
      if (o.pontos) out.push('pontos'); if (o.coletar) out.push('coletar');
      if (o.esp) Object.keys(o.esp).forEach((k) => out.push(k));
      ['virus', 'blocos', 'arquivos', 'worms'].forEach((k) => { if (o[k]) out.push(k); });
      return out;
    }
    function marcaVistos(ts) { const set = objVistos(); ts.forEach((t) => set.add(t)); try { localStorage.setItem(vistosKey(), JSON.stringify([...set])); } catch {} }
    /* mostra as telas (uma por objetivo novo) e resolve quando o jogador toca em "Entendi" */
    /* item de objetivo (para o ícone) de um tipo numa fase: "coletar" usa a 1ª peça pedida */
    const itemDe = (t, lv) => (t === 'coletar' ? { k: 'p' + Object.keys(lv.obj.coletar)[0], t: +Object.keys(lv.obj.coletar)[0] } : { k: t });
    function telaNovoObj(lv, O) {
      const vistos = objVistos(), its = O.itens(0), novos = [];
      tiposDe(lv).forEach((t) => { if (!vistos.has(t) && NOVO_OBJ[t] && !novos.some((x) => x.t === t)) novos.push({ t, it: its.find((x) => TIPO_OBJ(x) === t) }); });
      if (!novos.length) return Promise.resolve();
      return cartoesObj(novos, ZONAS[lv.zona].cor, true);
    }
    /* cartões de explicação (um por tipo); marca = guardar como vistos ao terminar */
    function cartoesObj(novos, cor, marca = false) {
      return new Promise((ok) => {
        let i = 0;
        const { m, fecha } = modal('', 'cd-pre cd-novo' + (marca ? ' fixo' : ''));
        const sheet = m.querySelector('.cd-sheet'); sheet.style.setProperty('--zc', cor);
        const pinta = () => {
          const { t, it } = novos[i], [tit, txt, dicas] = NOVO_OBJ[t], ult = i === novos.length - 1;
          sheet.innerHTML = `
            <i class="lv-glow" aria-hidden="true"></i>
            <span class="nv-kick">${ico('star')}Novo objetivo</span>
            <div class="nv-ic">${it ? objIco(it) : `<span class="cd-oi ${t}">${OBJ_ICO[t] || ''}</span>`}<i></i></div>
            <h3 class="nv-t">${esc(tit)}</h3>
            <p class="nv-txt">${esc(txt)}</p>
            <ul class="nv-dicas">${dicas.map((d) => `<li>${ico('luz')}<span>${esc(d)}</span></li>`).join('')}</ul>
            ${novos.length > 1 ? `<div class="nv-dots">${novos.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>` : ''}
            <button type="button" class="cd-btn big oc-play" data-a="ok"><span class="oc-play-t">${ult ? 'ENTENDI!' : 'PRÓXIMO'}</span></button>`;
          sheet.classList.remove('nv-troca'); void sheet.offsetWidth; sheet.classList.add('nv-troca');
          sheet.querySelector('[data-a="ok"]').addEventListener('click', () => {
            if (!ult) { i++; SOM.troca(); return pinta(); }
            if (marca) marcaVistos(novos.map((x) => x.t)); fecha(); setTimeout(ok, 280);
          });
        };
        pinta();
      });
    }
    function partida(n, extra = null, comVida = false) {
      let vidaVolta = comVida; // a vida gasta para começar volta quando vence
      musicaPara(); // durante a fase não tem música (se ainda houver alguma tocando, some num fade)
      { const a = audio(); if (a) carregaMusica(a, 'oc'); } // deixa a do OVERCLOCK pronta para entrar sem atraso
      jogo?.stop();
      const lv = JSON.parse(JSON.stringify(FASES[n - 1])), z = ZONAS[lv.zona];
      const M = Mo.criar(lv), O = Mo.objetivo(lv, M);
      O.itens(0);
      let raw = 0, piso = 0, ganhoFase = 0, saldoTela = saldo(), mov = lv.mov, limpas = 0, xpFase = 0, ocupado = false, acabou = false, modo = '', sel = null, ociosoT = 0;
      const pts13 = () => Math.max(piso, Math.round((raw * PTS_MAX) / (lv.teto * FACIL))); // passa de 13.000 à vontade (as conquistas vão até o Megastar)
      /* personagem equipado na loja: o topo vira o banner dele (jogadas, objetivos e a barra da habilidade) */
      const PERS = window.HC_loja?.equipped?.('personagem'), HAB = PERS?.match?.pecas ? PERS.match : null;
      const heroiHTML = () => `<i class="och-bg" aria-hidden="true"><i class="och-glow"></i><i class="och-ray"></i><i class="och-dots"></i></i>
              <div class="och-l"><div class="cd-mov och-mov"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="t" cx="32" cy="32" r="28"/><circle class="a" id="och-arc" cx="32" cy="32" r="28" pathLength="100"/></svg><b id="cd-mov">${mov}</b><small>jogadas</small></div>
                <span class="och-fase"><b>Fase ${n}</b><small>${esc(z.nome)}</small></span></div>
              <div class="och-m"><small class="och-k">Objetivos</small><div class="cd-objs" id="cd-objs"></div>
                <div class="och-carga"><span class="och-pcs">${HAB.pecas.map((t) => `<img src="${IMG3D(t)}" alt="">`).join('')}</span><i class="och-trk"><i class="och-fill" id="och-fill"></i></i><b class="och-n" id="och-n">0/${HAB.carga}</b></div></div>
              <span class="och-buff" id="och-buff" hidden></span>
              <span class="och-char"><img src="${PERS.img}" alt="${esc(PERS.nome)}" draggable="false"></span>
              <span class="och-pronto">Toque para usar</span>
              <div class="och-act" aria-hidden="true"><small>Habilidade</small><b><span class="s">${esc(HAB.nome)}</span><span class="f">${esc(HAB.nome)}</span></b></div>`;
      const s = tela(`
        <div class="cd-zone z${lv.zona} cd-gamebg" style="--zc:${z.cor}"></div>
        <svg class="cd-gterrain" style="--zc:${z.cor}" viewBox="0 0 400 160" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 56 C 70 22, 140 30, 210 50 S 340 14, 400 40 V160 H0Z" class="t1"/>
          <path d="M0 92 C 90 64, 170 86, 250 76 S 360 58, 400 80 V160 H0Z" class="t2"/>
          <path d="M0 126 C 110 106, 210 124, 300 114 S 380 110, 400 120 V160 H0Z" class="t3"/>
          <g class="tr" fill="none" stroke-width="2" stroke-linecap="round"><path d="M28 148 h46 v-12 h36"/><path d="M262 154 h52 v-14 h46"/></g>
          <g class="tp"><circle cx="110" cy="136" r="3.5"/><circle cx="360" cy="140" r="3.5"/></g>
        </svg>
        ${[[6, 8, 0], [38, 6, 3.6], [-10, 18, 7.1]].map(([x, y, dl], k) => `<i class="cd-shoot" style="left:${x}%;top:${y}%;--dl:${dl}s;--t:${9 + k * 2.5}s"></i>`).join('')}
        <div class="cd-score">
          ${HAB ? swapHTML(true, heroiHTML(), true, 'oc-hero') : swapHTML(true, `<div class="cd-mov"><b id="cd-mov">${mov}</b><small>jogadas</small></div><div class="oc-info-fase"><small>Fase</small><b>${n}</b><em>${lv.zona + 1}. ${esc(z.nome)}</em></div><div class="oc-info-obj"><small>Objetivo</small><div class="cd-objs" id="cd-objs"></div></div>`, true)}
          <div class="cd-lin" id="cd-arc">
            <div class="cd-lbar">
              <i class="trk"><i class="fill" id="cd-afill"></i>${MARCAS.slice(1, -1).map((t) => `<i class="tk" style="left:${barPct(t).toFixed(2)}%"></i>`).join('')}</i>
              <span class="cd-pts fora" id="cd-ptag"><b id="cd-pts">0</b><small>pontos</small></span>
              ${MARCAS.slice(1).map((t, k) => { const id = k < 5 ? k : k === 5 ? 'super' : 'mega', img = k < 5 ? 'amarela' : k === 5 ? 'superstar' : 'megastar'; return `<span class="cd-sm${k >= 5 ? ' rk' : ''}" style="left:${barPct(t).toFixed(2)}%;--i:${k}" data-s="${id}"><img class="e" src="assets/estrelas/estrela-vazia.png" alt=""><img class="f" src="assets/estrelas/estrela-${img}.png" alt=""></span>`; }).join('')}
            </div>
          </div>
        </div>
        <div class="cd-stage" id="cd-stage"><div class="cd-board" id="cd-board"></div><div class="cd-fx" id="cd-fx"></div></div>
        <footer class="cd-boost">
          <button type="button" class="cd-bt oc-pause" data-a="pausa" aria-label="Pausar"><i class="cd-bt-ic">${ico('pause')}</i><span>Pausa</span></button>
          ${PODERES_JOGO.map((pw) => `<button type="button" class="cd-bt" data-b="${pw.b}"><i class="cd-bt-ic"><img src="${PW_IMG(pw)}" alt="" draggable="false"></i><span>${pw.curto}</span><em class="cd-bt-n" data-n="${pw.id}">${qtdPw(pw.id) || '+'}</em></button>`).join('')}
        </footer>

        <div class="cd-banner" id="cd-banner"></div>`, 'cd-s-game');
      const board = s.querySelector('#cd-board'), fx = s.querySelector('#cd-fx'), stage = s.querySelector('#cd-stage');
      // jogadas/objetivos (ou o banner do personagem) → distintivo → saldo, só com toque; depois de 10 s volta sozinho
      const swap = s.querySelector('.oc-swap') ? ligaSwap(s.querySelector('.oc-swap'), false, { volta: 10000, antes: (f) => f === 0 && !!heroi?.tenta() }) : null;
      if (HAB) { s.classList.add('com-heroi'); s.style.setProperty('--h1', PERS.cores[0]); s.style.setProperty('--h2', PERS.cores[1]); }
      s.style.setProperty('--zc', z.cor); // o tabuleiro usa a cor da zona para se destacar do fundo
      let cell = 40;

      /* ---------- desenho do tabuleiro ----------
         Quem desenha é o "desenhista" B: em PixiJS (WebGL, curso/jogos/combo-pixi.js) quando o aparelho
         permite, ou o desenho antigo em HTML/CSS (domBoard, logo abaixo) como reserva. Os dois têm a mesma
         interface; as regras e o resto do jogo não sabem qual está desenhando. */
      const B = window.HC_comboPixi?.pronto?.() && window.HC_comboPixi.criar({ board, M, lv, zc: z.cor, cores: COR_PECA, teclaDe }) || domBoard();
      s.classList.toggle('cd-gl-on', !!B.pixi);
      function medir() {
        const w = stage.clientWidth - 8, h = stage.clientHeight - 8;
        cell = Math.max(26, Math.floor(Math.min(w / M.C, h / M.R)));
        stage.style.setProperty('--cell', cell + 'px');
        board.style.width = cell * M.C + 'px'; board.style.height = cell * M.R + 'px';
        fx.style.width = board.style.width; fx.style.height = board.style.height;
        B.medir(cell);
      }
      function pecas() { for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) { const p = M.pc[r][c]; if (p) B.peca(p, r, c); } }
      function atualizaFundo(ev) {
        ev.virus?.forEach(({ r, c, v }) => B.virus(r, c, v));
        ev.blocks?.forEach(({ r, c, b, w }) => B.bloco(r, c, b, w));
      }
      /* desenho antigo, em HTML e CSS (reserva para aparelhos sem WebGL) */
      function domBoard() {
        const els = new Map();
        const pos = (el, r, c) => { el.style.setProperty('--x', c); el.style.setProperty('--y', r); };
        const vista = (el, id) => ({
          el,
          mover(r, c) { pos(el, r, c); },
          troca(r, c) { el.classList.add('swap'); pos(el, r, c); },
          volta(r, c) { pos(el, r, c); el.classList.add('nope'); },
          fimTroca() { el.classList.remove('swap', 'nope'); },
          queda(r, c, ms) { el.classList.remove('new'); el.classList.add('fall'); el.style.transitionDuration = ms + 'ms'; pos(el, r, c); setTimeout(() => { el.classList.remove('fall'); el.style.transitionDuration = ''; }, ms + 20); },
          embaralha(r, c) { el.classList.add('shuf'); pos(el, r, c); setTimeout(() => el.classList.remove('shuf'), 520); },
          nasce() { el.classList.add('born'); },
          sai(i) { els.delete(id); el.style.setProperty('--dl', Math.min(i * 6, 120) + 'ms'); el.classList.add('out'); setTimeout(() => el.remove(), 360); },
          saiu() { els.delete(id); el.classList.add('saiu'); setTimeout(() => el.remove(), 500); },
          comida() { els.delete(id); el.classList.add('comida'); setTimeout(() => el.remove(), 380); },
          esconde() { el.style.opacity = '0'; },
          ativa() { el.classList.add('ativa'); },
          sel(on) { el.classList.toggle('sel', on); },
          dica(on) { el.classList.toggle('hint', on); },
          fx(nome, on = true) {
            if (nome === 'abduz') { const [, y] = centro(+el.style.getPropertyValue('--y'), 0); el.style.setProperty('--uy', `${-y}px`); }
            el.classList.toggle('och-' + nome, on);
          },
          remove() { els.delete(id); el.remove(); },
        });
        const D = {
          pixi: false,
          medir() {},
          fundo() {
            let h = '';
            for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) {
              const ce = M.cell[r][c]; if (ce.hole) continue;
              h += `<i class="cd-cell${(r + c) % 2 ? ' alt' : ''}${ce.virus ? ' v' + ce.virus : ''}" data-cl="${r}-${c}" style="--x:${c};--y:${r}"></i>`;
              if (ce.block) h += `<i class="cd-blk b${ce.block}${ce.worm ? ' wm' : ''}" data-bk="${r}-${c}" style="--x:${c};--y:${r}"></i>`;
            }
            // saídas dos arquivos (embaixo de cada coluna)
            if (lv.obj.arquivos) for (let c = 0; c < M.C; c++) { let r = M.R - 1; while (r >= 0 && M.cell[r][c].hole) r--; if (r >= 0) h += `<i class="cd-exit" style="--x:${c};--y:${r + 1}"></i>`; }
            board.innerHTML = h;
          },
          peca(p, r, c) {
            const el = document.createElement('div');
            el.className = `cd-p ${p.t === 'f' ? 'arq' : 't' + p.t}${p.s ? ' s-' + p.s : ''}`;
            el.innerHTML = `<span class="cd-pi">${pecaSvg(p)}</span>`;
            pos(el, r, c); board.appendChild(el);
            const v = vista(el, p.id); els.set(p.id, v);
            return v;
          },
          get: (id) => els.get(id),
          tira(id) { const v = els.get(id); els.delete(id); return v; },
          todas: () => [...els.values()],
          preparaQueda() { void board.offsetHeight; }, // aplica a posição de partida das novas antes de animar
          virus(r, c, v) { const el = board.querySelector(`[data-cl="${r}-${c}"]`); if (!el) return; el.classList.remove('v1', 'v2'); if (v) el.classList.add('v' + v); D.faisca(r, c, '#67e8f9', 5); },
          bloco(r, c, b, w) { const el = board.querySelector(`[data-bk="${r}-${c}"]`); if (!el) return; if (!b) { el.classList.add('out'); setTimeout(() => el.remove(), 300); } else { el.className = `cd-blk b${b}${w ? ' wm' : ''} hit`; } D.faisca(r, c, w ? '#4ade80' : '#fdba74', w ? 9 : 7); },
          blocoNasce(r, c) { const b = document.createElement('i'); b.className = 'cd-blk b1 wm nasce'; b.dataset.bk = `${r}-${c}`; pos(b, r, c); board.appendChild(b); setTimeout(() => b.classList.remove('nasce'), 420); },
          blocoFx(r, c, nome) { board.querySelector(`[data-bk="${r}-${c}"]`)?.classList.add('och-' + nome + 'b'); },
          faisca(r, c, cor, n = 8) {
            const [x, y] = centro(r, c);
            for (let i = 0; i < n; i++) {
              const e = document.createElement('i'); e.className = 'cd-spark'; e.style.background = cor;
              e.style.left = x + 'px'; e.style.top = y + 'px'; fx.appendChild(e);
              const a = Math.random() * Math.PI * 2, d = cell * (.5 + Math.random() * .9);
              e.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.2)`, opacity: 0 }], { duration: 420 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => e.remove();
            }
          },
          impacto(r, c, cor) { D.faisca(r, c, cor, 12); },
          raio(b) {
            const e = document.createElement('i');
            if (b.k === 'h') { e.className = 'cd-beam h'; e.style.top = (b.r + .5) * cell + 'px'; }
            else if (b.k === 'v') { e.className = 'cd-beam v'; e.style.left = (b.c + .5) * cell + 'px'; }
            else if (b.k === 'b') { const [x, y] = centro(b.r, b.c); e.className = 'cd-boom'; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.setProperty('--sz', cell * ((b.raio || 1) * 2 + 1.6) + 'px'); }
            else if (b.k === 'c' || b.k === 'cc') {
              const [x0, y0] = centro(b.r, b.c);
              const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'cd-zap'); sv.setAttribute('viewBox', `0 0 ${M.C * cell} ${M.R * cell}`);
              sv.innerHTML = b.cells.map(([r, c]) => { const [x, y] = centro(r, c); return `<line x1="${x0}" y1="${y0}" x2="${x}" y2="${y}"/>`; }).join('') + `<circle cx="${x0}" cy="${y0}" r="${cell * .7}"/>`;
              fx.appendChild(sv); setTimeout(() => sv.remove(), 700);
              return;
            }
            fx.appendChild(e); setTimeout(() => e.remove(), 650);
          },
          intro(on) { board.classList.toggle('intro', on); },
          rew(on) { board.classList.toggle('och-rew', on); },
          poderModo() {},
          destroy() {},
        };
        return D;
      }

      /* ---------- HUD ---------- */
      let ptsMostrado = 0, starsMostradas = 0;
      /* objetivos no topo: cabem 2 por vez; com mais de 2, eles se alternam sozinhos de 2 em 2 */
      let objPag = 0;
      function objPagina(anima) {
        const box = s.querySelector('#cd-objs'); if (!box) return;
        const itens = [...box.children], pags = Math.ceil(itens.length / 2);
        if (objPag >= pags) objPag = 0;
        itens.forEach((el, k) => {
          const ve = itens.length <= 2 || Math.floor(k / 2) === objPag;
          el.hidden = !ve;
          if (ve && anima) { el.classList.remove('vem'); void el.offsetWidth; el.classList.add('vem'); }
        });
      }
      const objTimer = setInterval(() => {
        if (!vivo || !s.isConnected) return clearInterval(objTimer);
        const n = s.querySelector('#cd-objs')?.children.length || 0;
        if (n > 2) { objPag = (objPag + 1) % Math.ceil(n / 2); objPagina(true); }
      }, 3200);
      function hud() {
        const movEl = s.querySelector('#cd-mov');
        if (movEl.textContent !== String(mov)) { movEl.textContent = mov; movEl.classList.remove('tic'); void movEl.offsetWidth; movEl.classList.add('tic'); } // o número dá um pulinho quando muda
        s.querySelector('.cd-mov').classList.toggle('low', mov <= 5);
        // cor das jogadas: verde com folga, passa por amarelo e laranja e chega ao vermelho nas últimas
        const folga = Math.max(0, Math.min(1, (mov - 3) / Math.max(1, lv.mov - 3))) ** .8; // muda aos poucos desde a 1ª jogada
        s.style.setProperty('--mc', `hsl(${Math.round(folga * 135)} 92% ${Math.round(60 + folga * 4)}%)`);
        const arc = s.querySelector('#och-arc'); if (arc) arc.style.strokeDasharray = `${Math.max(0, Math.min(100, (mov / lv.mov) * 100)).toFixed(1)} 100`;
        s.querySelector('#cd-objs').innerHTML = objHTML(lv, M, O, pts13());
        objPagina(false);
        const p = pts13();
        // a barra enche e a pontuação vai junto, na ponta; as estrelas acendem atrás dela
        const pct = barPct(p), tag = s.querySelector('#cd-ptag');
        s.querySelector('#cd-afill').style.width = `${pct.toFixed(2)}%`;
        tag.style.left = `${pct.toFixed(2)}%`; tag.classList.toggle('fora', (tag.parentElement.clientWidth * pct) / 100 < tag.offsetWidth + 22); // cabe dentro da parte cheia? senão vai logo depois da ponta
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
          // e XP na plataforma: um "+123 XP" sobe da estrela
          if (window.HC_xp) { window.HC_xp.add(XP_ESTRELA); xpFase += XP_ESTRELA; xpVoa(m); }
        });
        starsMostradas = st;
        let prox = false; s.querySelectorAll('.cd-sm').forEach((m) => { const vem = !prox && !m.classList.contains('on'); m.classList.toggle('next', vem); if (vem) prox = true; }); // a próxima estrela aparece apagada
        s.querySelectorAll('.oc-swap .ocw-pip').forEach((e) => { const k = e.dataset.k; e.classList.toggle('on', k === 'super' ? p >= SUPER_AT : k === 'mega' ? p >= MEGA_AT : +k < st); });
        const el = s.querySelector('#cd-pts'), de = ptsMostrado; ptsMostrado = p;
        const t0 = performance.now(); const run = (t) => { const k = Math.min(1, (t - t0) / 400); el.textContent = fmtP(de + (p - de) * k); if (k < 1 && el.isConnected) requestAnimationFrame(run); }; requestAnimationFrame(run);
      }
      /* saldo na tela: no meio do arco, a pontuação dá lugar a uma moeda grande girando com o valor
         que entrou; as moedinhas saem da estrela, caem na moeda e o saldo sobe; depois a pontuação volta */
      function xpVoa(de) {
        const a = de.getBoundingClientRect(), b = s.getBoundingClientRect(), e = document.createElement('span');
        e.className = 'cd-xpfly'; e.innerHTML = `+${XP_ESTRELA}<small>XP</small>`;
        e.style.left = (a.left - b.left + a.width / 2) / escTela() + 'px'; e.style.top = (a.top - b.top) / escTela() + 'px';
        s.appendChild(e); setTimeout(() => e.remove(), 1500);
      }
      let filaMoedas = Promise.resolve();
      function setSaldo(v) { saldoTela = v; const b = s.querySelector('.oc-swap .ocw-v'); if (b) b.textContent = fmtC(v); }
      // "Nesta fase": o quanto a partida já rendeu (estrelas + habilidade do personagem); sobe junto com as moedinhas
      let faseTela = 0;
      function setFase(v) { const b = s.querySelector('.oc-swap .ocw-fv'); if (b && v !== faseTela) { b.textContent = '+' + fmtC(v); b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick'); } faseTela = v; }
      function chuvaMoedas(de, valor) { filaMoedas = filaMoedas.then(() => vivo && moedasNoArco(de, valor)); }
      /* moedas de uma estrela, dentro do widget do topo:
         1) a placa vira do distintivo para o saldo (o mesmo giro da alternância);
         2) a moeda gira, as moedinhas voam da estrela até ela, o "+0,00" sobe até o valor ganho, setas verdes
            sobem na placa e o Saldo HC cresce;
         3) o valor brilha, o "+" some e a placa volta para jogadas/objetivos */
      async function moedasNoArco(de, valor) {
        const card = s.querySelector('.oc-swap .oc-wcard'), alvo = card?.querySelector('.ocw-coin');
        if (!card || !de.isConnected || !swap) { setSaldo(saldoTela + valor); setFase(ganhoFase); return; }
        const vEl = card.querySelector('.ocw-gain b');
        let ganho = 0; vEl.textContent = '+' + fmtC(0);
        setSaldo(saldoTela);
        card.classList.remove('fin', 'ganha');
        await sleep(swap.saldo()); // 1) vira para o saldo
        if (!vivo) return;
        card.classList.add('ganha'); SOM.moeda(); vibra(15); // 2) o dinheiro entra
        await sleep(300);
        const sb0 = s.getBoundingClientRect(), a = de.getBoundingClientRect(), b = alvo.getBoundingClientRect();
        const k = escTela(), x0 = (a.left + a.width / 2 - sb0.left) / k, y0 = (a.top + a.height / 2 - sb0.top) / k;
        const x1 = (b.left + b.width / 2 - sb0.left) / k, y1 = (b.top + b.height / 2 - sb0.top) / k;
        const N = 7, parte = valor / N;
        await new Promise((ok) => {
          let falta = N;
          for (let i = 0; i < N; i++) {
            const c = document.createElement('img'); c.src = COIN; c.alt = ''; c.className = 'cd-coinfly';
            c.style.left = x0 + 'px'; c.style.top = y0 + 'px'; s.appendChild(c);
            const mx = (x1 - x0) / 2 + (i % 2 ? 1 : -1) * (18 + Math.random() * 30), my = Math.min(0, y1 - y0) / 2 - 40 - Math.random() * 30;
            c.animate([
              { transform: 'translate(-50%,-50%) translate(0,0) rotateY(0) scale(.3)', opacity: 0 },
              { transform: `translate(-50%,-50%) translate(${mx}px,${my}px) rotateY(400deg) scale(1.15)`, opacity: 1, offset: .5 },
              { transform: `translate(-50%,-50%) translate(${x1 - x0}px,${y1 - y0}px) rotateY(800deg) scale(.45)`, opacity: .9 },
            ], { duration: 680, delay: i * 95, easing: 'cubic-bezier(.45,.05,.55,1)', fill: 'forwards' }).onfinish = () => {
              c.remove();
              ganho = Math.min(valor, Math.round((ganho + parte) * 100) / 100); vEl.textContent = '+' + fmtC(falta === 1 ? valor : ganho);
              setSaldo(Math.round((saldoTela + parte) * 100) / 100); setFase(Math.min(ganhoFase, Math.round((faseTela + parte) * 100) / 100));
              alvo.classList.remove('hit'); void alvo.offsetWidth; alvo.classList.add('hit');
              vEl.classList.remove('tick'); void vEl.offsetWidth; vEl.classList.add('tick');
              if (i % 2 === 0) SOM.moeda();
              if (--falta === 0) ok();
            };
          }
        });
        setSaldo(saldo()); setFase(ganhoFase); // os valores exatos
        card.classList.add('fin'); // 3) brilho final
        await sleep(1100);
        card.classList.remove('ganha');
        await sleep(400);
        card.classList.remove('fin');
        swap.solta();
      }

      /* ---------- efeitos ---------- */
      const centro = (r, c) => [(c + .5) * cell, (r + .5) * cell];
      const faisca = (r, c, cor, n = 8) => B.faisca(r, c, cor, n);
      function texto(r, c, t, cls = '') {
        const [x, y] = centro(r, c), e = document.createElement('b');
        e.className = 'cd-float ' + cls; e.textContent = t; e.style.left = x + 'px'; e.style.top = y + 'px';
        fx.appendChild(e); setTimeout(() => e.remove(), 900);
      }
      /* tecla: sai do lugar, cresce como se viesse na direção do jogador (girando, com rastro neon),
         desce sobre o alvo marcado com uma mira e explode só aquela casa, na cor dela */
      function teclaVoa(b) {
        const [x0, y0] = centro(b.r, b.c), [x1, y1] = centro(...b.to), kc = COR_PECA[b.t] || '#22d3ee';
        B.get(b.id)?.esconde();
        const mira = document.createElement('i'); mira.className = 'cd-kmira'; mira.style.cssText = `left:${x1}px;top:${y1}px;--kc:${kc};--sz:${cell * 1.25}px`; fx.appendChild(mira);
        const k = document.createElement('div'); k.className = 'cd-keyfly'; k.style.cssText = `left:${x0}px;top:${y0}px;width:${cell}px;height:${cell}px`;
        k.innerHTML = teclaHTML({ id: b.id, t: b.t }); fx.appendChild(k);
        const dx = x1 - x0, dy = y1 - y0, mx = dx / 2, my = dy / 2 - cell * 1.4, giro = dx < 0 ? -1 : 1;
        SOM.raio(); vibra(15);
        const D = 760;
        k.animate([
          { transform: 'translate(-50%,-50%) translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
          { transform: `translate(-50%,-50%) translate(0px,${-cell * .5}px) scale(1.5) rotate(${-12 * giro}deg)`, offset: .18 },
          { transform: `translate(-50%,-50%) translate(${mx}px,${my}px) scale(2.7) rotate(${180 * giro}deg)`, offset: .55 },
          { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(1.15) rotate(${360 * giro}deg)`, offset: .9, opacity: 1 },
          { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.7) rotate(${360 * giro}deg)`, opacity: 0 },
        ], { duration: D, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' }).onfinish = () => {
          k.remove(); mira.remove();
          const bo = document.createElement('i'); bo.className = 'cd-kboom'; bo.style.cssText = `left:${x1}px;top:${y1}px;--kc:${kc};--sz:${cell * 1.9}px`; fx.appendChild(bo); setTimeout(() => bo.remove(), 700);
          if (B.pixi) B.faisca(...b.to, kc, 16);
          SOM.boom(); vibra(30);
        };
        // rastro: faíscas na cor da tecla pelo caminho
        for (let i = 1; i <= 6; i++) setTimeout(() => {
          const q = i / 7, x = x0 + dx * q, y = y0 + dy * q - Math.sin(q * Math.PI) * cell * 1.4, e = document.createElement('i');
          e.className = 'cd-ktrail'; e.style.cssText = `left:${x}px;top:${y}px;--kc:${kc}`; fx.appendChild(e); setTimeout(() => e.remove(), 600);
        }, D * (i / 7) * .9);
      }
      function raio(b) {
        if (b.k === 'k') { if (b.to) teclaVoa(b); return; }
        B.raio(b);
        if (b.k === 'b') { SOM.boom(); vibra(25); }
        else if (b.k === 'c' || b.k === 'cc') {
          SOM.nuvem(); vibra(30);
          if (b.k === 'cc') { stage.classList.add('flash'); setTimeout(() => stage.classList.remove('flash'), 600); }
        } else if (b.k === 'h' || b.k === 'v') SOM.raio();
      }

      /* ---------- animações de um evento do motor ---------- */
      const PAL = ['Bom!', 'Ótimo!', 'Incrível!', 'Turbo!', 'Lendário!'];
      async function mostra(ev, mult, rapido = false) {
        const bx = heroi?.mult(mult) || 1; if (bx > 1) ev.pts = Math.round(ev.pts * bx); // bônus de pontos de uma habilidade
        raw += ev.pts; O.soma(ev); limpas += ev.clears.length;
        heroi?.carrega(ev);
        // a tecla precisa de tempo para saltar até o alvo antes das peças sumirem
        if (ev.beams.length) { ev.beams.forEach(raio); await sleep(ev.beams.some((b) => b.k === 'k' && b.to) ? (rapido ? 620 : 860) : rapido ? 90 : B.pixi ? 130 : 170); }
        const cores = COR_PECA;
        ev.clears.forEach((x, i) => {
          const v = B.tira(x.id); if (!v) return;
          v.sai(i); // em PixiJS cada peça explode com as próprias partículas
          if (!B.pixi && i % (ev.clears.length > 14 ? 4 : 2) === 0) faisca(x.r, x.c, cores[x.t] || '#fde047', 3);
        });
        if (ev.clears.length) { SOM.pop(mult); const m = ev.clears[Math.floor(ev.clears.length / 2)]; texto(m.r, m.c, '+' + fmtP((ev.pts * PTS_MAX) / (lv.teto * FACIL))); }
        atualizaFundo(ev);
        ev.created.forEach((x) => { B.peca(x, x.r, x.c).nasce(); SOM.esp(); });
        hud();
        await sleep(rapido ? 170 : B.pixi ? 210 : 290); // em PixiJS as peças somem mais rápido
      }
      /* queda: o motor calcula a queda inteira e cada peça desliza de uma vez só até o lugar final
         (antes era casa por casa, aos trancos). Peças novas entram de cima, empilhadas por coluna. */
      async function assenta(rapido = false) {
        for (;;) {
          const fim = new Map(), ini = new Map(), novos = [], porCol = {};
          let g;
          while ((g = M.queda())) {
            g.spawns.forEach((x) => { porCol[x.c] = (porCol[x.c] || 0) + 1; ini.set(x.id, [-porCol[x.c], x.c]); novos.push(x); fim.set(x.id, [x.r, x.c]); });
            g.moves.forEach((m) => { if (!ini.has(m.id)) ini.set(m.id, m.de); fim.set(m.id, m.para); });
          }
          if (fim.size) {
            novos.forEach((x) => { const [r, c] = ini.get(x.id); B.peca(x, r, c).el?.classList.add('new'); });
            B.preparaQueda();
            let maior = 0;
            for (const [id, [r, c]] of fim) {
              const v = B.get(id); if (!v) continue;
              const dist = Math.max(1, r - (ini.get(id)?.[0] ?? r));
              const ms = B.pixi ? Math.min(rapido ? 260 : 380, (rapido ? 95 : 125) + dist * (rapido ? 26 : 40)) // PixiJS: queda mais rápida (o quique vem depois)
                : Math.min(rapido ? 320 : 480, (rapido ? 110 : 160) + dist * (rapido ? 32 : 50));
              maior = Math.max(maior, ms);
              v.queda(r, c, ms); // em PixiJS: cai acelerando, achata ao bater e dá um pulinho
            }
            await sleep(maior + 20);
          }
          const fs = M.baixar();
          if (fs.length) {
            fs.forEach(({ r, c, id }) => { B.tira(id)?.saiu(); texto(r, c, 'Baixado!', 'ok'); faisca(r, c, '#fde047', 10); });
            SOM.baixar(); hud(); await sleep(380); continue;
          }
          break;
        }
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
        ocupado = true; dica(false); sel = null; marca(); limpas = 0;
        let hack = false;
        const pa = M.pc[a[0]][a[1]], pb = M.pc[b[0]][b[1]], ea = B.get(pa.id), eb = B.get(pb.id);
        SOM.troca();
        ea.troca(b[0], b[1]); eb.troca(a[0], a[1]);
        await sleep(B.pixi ? 160 : 170);
        let ev = M.combo(a, b), mult = 1;
        if (ev) {
          mov--; vibra(20);
          await mostra(ev, 1); await assenta(); mult = 2;
          if (ev.beams.some((x) => x.k === 'cc') || ev.clears.length > 20) { frase('Hackeou!', 'h'); hack = true; }
        } else {
          M.trocar(a, b);
          ev = M.passo([a, b], 1);
          if (!ev) { // não forma nada: volta
            M.trocar(a, b); SOM.erro(); vibra(40);
            ea.volta(a[0], a[1]); eb.volta(b[0], b[1]);
            await sleep(240); ea.fimTroca(); eb.fimTroca();
            ocupado = false; ocioso(); return;
          }
          mov--;
          await mostra(ev, 1); await assenta(); mult = 2;
        }
        ea.fimTroca(); eb.fimTroca();
        mult = await cascata(mult);
        // elogio: pelas cascatas (Bom! → Lendário!) ou por uma jogada que limpou muitas peças de uma vez
        const nivel = mult >= 4 ? Math.min(PAL.length - 1, mult - 4) : limpas >= 10 ? 0 : -1;
        if (!hack && nivel >= 0) frase(PAL[nivel], nivel, mult - 1);
        heroi?.fimJogada(); hud();
        await depois();
      }
      /* worm: se a jogada não destruiu nenhum, um worm estica até a casa vizinha e engole a peça dela */
      async function verme() {
        const w = M.espalhar(); if (!w) return;
        const el = B.tira(w.id);
        const [x0, y0] = centro(...w.de), [x1, y1] = centro(w.r, w.c);
        const ponte = document.createElement('i'); ponte.className = 'cd-wbridge';
        ponte.style.cssText = `left:${x0}px;top:${y0}px;width:${Math.hypot(x1 - x0, y1 - y0)}px;rotate:${Math.atan2(y1 - y0, x1 - x0)}rad`;
        fx.appendChild(ponte); setTimeout(() => ponte.remove(), 700);
        SOM.verme?.();
        await sleep(260);
        el?.comida();
        B.blocoNasce(w.r, w.c);
        texto(w.r, w.c, 'Copiou!', 'wm'); vibra(25); hud();
        await sleep(420);
        if (!M.temJogada()) await reposiciona();
      }
      async function depois() {
        await verme();
        if (fim()) return;
        if (!M.temJogada()) { banner('Sem jogadas: embaralhando…'); await sleep(700); SOM.embaralhar(); M.embaralhar(); await reposiciona(); }
        ocupado = false; ocioso();
      }
      async function reposiciona() {
        for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) { const p = M.pc[r][c]; if (p) B.get(p.id)?.embaralha(r, c); }
        await sleep(520);
        await cascata(1);
      }
      /* elogio animado: cada nível tem cor e efeito próprios (Bom! verde, Ótimo! azul, Incrível! roxo,
         Turbo! em chamas, Lendário! dourado, Hackeou! verde-terminal com falha de tela); as letras saltam
         uma a uma sobre um estouro de raios, com faíscas e a etiqueta do combo embaixo */
      function frase(t, nivel = 0, combo = 0) {
        stage.querySelector('.cd-word')?.remove();
        const b = document.createElement('div'); b.className = `cd-word t${nivel}`; b.setAttribute('aria-hidden', 'true');
        const letras = [...t].map((ch, i) => `<span class="cw-l" style="--i:${i}"><i>${esc(ch)}</i><b>${esc(ch)}</b></span>`).join('');
        b.innerHTML = `<i class="cw-burst"></i><i class="cw-ring"></i><span class="cw-txt">${letras}</span>`
          + (combo >= 2 ? `<span class="cw-tag">Combo ×${combo}</span>` : '')
          + Array.from({ length: 10 }, (_, i) => `<i class="cw-sp" style="--a:${i * 36 + 8}deg;--d:${70 + (i % 3) * 26}px"></i>`).join('');
        stage.appendChild(b);
        setTimeout(() => b.remove(), 1600); SOM.frase(); if (nivel === 'h' || nivel >= 3) vibra(35);
      }
      /* fase vencida com jogadas sobrando: a logo do jogo entra com tudo anunciando o OVERCLOCK */
      async function overclock() {
        const o = document.createElement('div'); o.className = 'cd-ocx'; o.setAttribute('role', 'status');
        o.innerHTML = `<i class="ocx-bg"></i><i class="ocx-rays"></i><i class="ocx-flash"></i>
          ${Array.from({ length: 6 }, (_, i) => `<svg class="ocx-bolt" style="--i:${i}" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4 13.5h6.5L9 22l10-12h-6.6z"/></svg>`).join('')}
          <span class="ocx-tag">Objetivo cumprido!</span>
          <div class="ocx-logo">${logoOC(true)}</div>
          <span class="ocx-sub"><b>${mov}</b> ${mov > 1 ? 'jogadas extras viram' : 'jogada extra vira'} Varredura${mov > 1 ? 's' : ''}</span>`;
        s.appendChild(o); SOM.overclock(); vibra(60);
        musicaToca('oc', .02); // sem fade: entra junto com a logo e vai até o resultado
        await sleep(2300);
        o.classList.add('out'); setTimeout(() => o.remove(), 500);
        stage.classList.add('oc-on'); fundoOC(true);
        await sleep(250);
      }
      /* fundo em modo overclock: o céu pulsa em dourado e rosa, raios giram devagar, linhas de velocidade
         sobem e as peças 3D voam rápido de baixo para cima (como na tela inicial, só que acelerado) */
      function fundoOC(liga) {
        const velho = s.querySelector('.cd-ocbg');
        if (!liga) { SOM.motor(false); if (velho) { velho.classList.add('out'); s.classList.remove('oc-mode'); setTimeout(() => velho.remove(), 600); } return; }
        if (velho) return;
        const w = document.createElement('div'); w.className = 'cd-ocbg'; w.setAttribute('aria-hidden', 'true');
        w.innerHTML = `<i class="ocb-glow"></i><i class="ocb-rays"></i>`
          + Array.from({ length: 14 }, (_, i) => `<i class="ocb-ln" style="--x:${(i * 41 + 7) % 100}%;--d:${.55 + (i % 4) * .18}s;--dl:${-(i * .23)}s;--h:${60 + (i % 3) * 40}px"></i>`).join('')
          + flutuantes(16);
        s.insertBefore(w, s.querySelector('.cd-gterrain')); s.classList.add('oc-mode'); SOM.motor(true);
      }
      /* aviso no meio do tabuleiro: cartão que surge com um pulo, brilho passando e sai subindo */
      function banner(t, cls = '', ms = 1500) {
        const b = s.querySelector('#cd-banner');
        const sr = s.getBoundingClientRect(), br = board.getBoundingClientRect();
        if (br.height) b.style.top = (br.top - sr.top + br.height / 2) / escTela() + 'px'; // centro do tabuleiro
        b.className = 'cd-banner ' + cls; b.innerHTML = `<i class="bn-shine" aria-hidden="true"></i>${t}`;
        void b.offsetWidth; b.classList.add('in');
        clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove('in'); b.classList.add('out'); }, ms);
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
        if (mov > 0) await overclock();
        else { banner('<b>Fase concluída!</b>', 'win'); SOM.vitoria(); await sleep(1300); }
        // overclock: cada jogada que sobrou vira uma Varredura que dispara
        let carga = 0;
        while (mov > 0 && vivo) {
          const c = M.turbo(); if (!c) break;
          SOM.carga(carga++);
          const p = M.pc[c[0]][c[1]];
          if (B.get(p.id)) { B.tira(p.id).remove(); B.peca(p, c[0], c[1]).nasce(); } // a peça vira Varredura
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
        stage.classList.remove('oc-on'); fundoOC(false);
        if (!vivo) return;
        await sleep(400);
        piso = STAR_AT[0]; hud(); // vencer garante pelo menos 1 estrela (e as moedas dela)
        if (vidaVolta) { vidaVolta = false; window.HC_loja?.devolveVida?.(); }
        const p = pts13();
        const recorde = (prog()[n] || 0);
        J.salvar(COD, n, p);
        await filaMoedas; await sleep(250); // deixa as últimas moedas entrarem no saldo
        if (!vivo) return;
        window.HC_xp?.flush();
        telaVitoria(p, recorde, ganhoFase);
      }
      /* tela de resultado: céu da zona com raios girando e confete, título no estilo da logo,
         5 estrelas grandes que caem uma a uma, o título Superstar/Megastar, pontos, moedas e os botões */
      function telaVitoria(p, recorde, ganho) {
        const st = starsOf(p), rk = rankOf(p), kind = rk === 'mega' ? 'megastar' : rk === 'super' ? 'superstar' : 'amarela';
        const ultima = n >= FASES.length, novo = recorde && p > recorde;
        const titulo = rk === 'mega' ? 'PERFEITO!' : rk === 'super' ? 'INCRÍVEL!' : st >= 4 ? 'MUITO BEM!' : st >= 2 ? 'BOA!' : 'VENCEU!';
        const CF = ['#fde047', '#fb923c', '#f472b6', '#60a5fa', '#34d399', '#c084fc', '#22d3ee'];
        const { m } = modal(`
          <div class="rs-fx" aria-hidden="true"><i class="r1"></i><i class="r2"></i><i class="glow"></i>
            ${Array.from({ length: 34 }, (_, k) => `<i class="cf" style="left:${(k * 29) % 100}%;--c:${CF[k % CF.length]};--d:${2.6 + (k % 5) * .5}s;--dl:${(k % 9) * .18}s;--r:${(k * 47) % 360}deg;--w:${6 + (k % 3) * 3}px"></i>`).join('')}</div>
          <span class="lv-zone rs-zone"><b>${lv.zona + 1}</b>Fase ${n} · ${esc(z.nome)}</span>
          <div class="rs-title"><span class="s">${titulo}</span><span class="f">${titulo}</span></div>
          <div class="rs-stars">${Array.from({ length: 5 }, (_, k) => `<span class="rs-st" style="--k:${k}"><img class="e" src="assets/estrelas/estrela-vazia.png" alt=""><img class="f" src="assets/estrelas/estrela-${k < st ? kind : 'vazia'}.png" alt=""><i class="ring"></i></span>`).join('')}</div>
          ${rk ? `<img class="rs-rank" src="assets/estrelas/titulo-${kind}.png" alt="${rk === 'mega' ? 'Megastar' : 'Superstar'}">` : ''}
          <div class="rs-pts"><small>Pontuação</small><b id="cd-wp">0</b>${novo ? '<span class="rs-rec">Novo recorde!</span>' : ''}</div>
          ${ganho ? `<div class="rs-coin">
            <div class="rs-coin-top"><span class="cd-wc"><img src="${COIN}" alt=""></span><span><small>Moedas ganhas</small><b>+${fmtC(ganho)}</b></span></div>
            <div class="rs-coin-chips">
              <span><img src="assets/estrelas/estrela-amarela.png" alt="">${st}× <b>${fmtC(st * POR_ESTRELA)}</b></span>
              ${rk ? `<span class="s"><img src="assets/estrelas/estrela-superstar.png" alt="">Superstar <b>+${fmtC(SUPERSTAR)}</b></span>` : ''}
              ${rk === 'mega' ? `<span class="m"><img src="assets/estrelas/estrela-megastar.png" alt="">Megastar <b>+${fmtC(MEGASTAR)}</b></span>` : ''}
              ${xpFase ? `<span class="xp"><i>XP</i>Plataforma <b>+${xpFase.toLocaleString('pt-BR')}</b></span>` : ''}
            </div>
            <div class="rs-coin-saldo"><img src="${COIN}" alt="">Seu Saldo HC <em>${fmtC(saldo())}</em></div>
          </div>` : ''}
          <div class="rs-act">
            ${ultima ? '' : `<button type="button" class="cd-btn big oc-play" data-a="prox"><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">PRÓXIMA</span></button>`}
            <div class="cd-menu-row"><button type="button" class="cd-btn soft oc-sec" data-a="de-novo">${ico('refresh')}De novo</button><button type="button" class="cd-btn soft oc-sec" data-a="mapa">${ico('mapa')}Mapa</button></div>
          </div>`, 'cd-win rs fixo');
        m.style.setProperty('--zc', z.cor);
        const T0 = 650;
        m.querySelectorAll('.rs-st').forEach((e, k) => later(() => { e.classList.add('on'); if (k < st) { e.classList.add('got'); SOM.estrela(k); vibra(12); } }, T0 + k * 280));
        if (rk) later(() => { m.querySelector('.rs-rank')?.classList.add('in'); SOM.frase(); }, T0 + 5 * 280 + 150);
        const el = m.querySelector('#cd-wp'), t0 = performance.now() + 500;
        const run = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 1500)); el.textContent = fmtP(p * (1 - (1 - k) ** 3)); if (k < 1 && el.isConnected) requestAnimationFrame(run); }; requestAnimationFrame(run);
        if (ganho) later(() => { const c = m.querySelector('.rs-coin'); if (!c) return; c.querySelector('em').textContent = fmtC(saldo()); c.classList.add('in'); SOM.moeda(); }, T0 + 5 * 280 + (rk ? 600 : 250));
        later(() => m.querySelector('.rs-act')?.classList.add('in'), T0 + 5 * 280 + (rk ? 900 : 500));
        m.querySelector('[data-a="prox"]')?.addEventListener('click', () => { m.remove(); antes(n + 1); });
        m.querySelector('[data-a="de-novo"]').addEventListener('click', () => { musicaPara('jogar'); m.remove(); iniciar(n); });
        m.querySelector('[data-a="mapa"]').addEventListener('click', () => { m.remove(); mapa(n + 1); });
      }
      function derrota() {
        SOM.derrota();
        ocupado = true; dica(false);
        const pode = saldo() >= PRECO.mais5;
        const { m, fecha } = modal(`
          <h3>Acabaram as jogadas!</h3>
          <p>Faltou pouco. Veja o que ainda falta:</p>
          ${vidaVolta ? `<div class="lv-vidas perdeu" data-vidas="longo"><span class="lj2-vhs">${Array.from({ length: 5 }, (_, k) => HEART('oc-vh' + (k < V().n ? ' on' : ''))).join('')}</span><small data-vt></small></div><small class="cd-miss">Se desistir, você perde 1 vida.</small>` : ''}
          <div class="cd-objs big">${objHTML(lv, M, O, pts13(), true)}</div>
          <button type="button" class="cd-btn big gold" data-a="mais"${pode ? '' : ' disabled'}>${ico('mais')}+5 jogadas <span class="cd-price"><img src="${COIN}" alt="">${fmtC(PRECO.mais5)}</span></button>
          ${pode ? '' : `<small class="cd-miss">Seu saldo: ${fmtC(saldo())}. Vença fases para ganhar moedas.</small>`}
          <div class="cd-menu-row"><button type="button" class="cd-btn soft" data-a="de-novo">${ico('refresh')}Tentar de novo</button><button type="button" class="cd-btn soft" data-a="mapa">${ico('mapa')}Mapa</button></div>`, 'cd-lose fixo');
        m.querySelector('[data-a="mais"]').addEventListener('click', () => {
          if (!window.HC_cash?.spend(PRECO.mais5, `jogo-${COD}:mais5`)) return;
          fecha(); SOM.moeda(); setSaldo(saldo()); mov += 5; acabou = false; ocupado = false; hud(); banner('<b>+5 jogadas!</b>', 'win'); ocioso();
        });
        m.querySelector('[data-a="de-novo"]').addEventListener('click', () => { m.remove(); iniciar(n); });
        m.querySelector('[data-a="mapa"]').addEventListener('click', () => { m.remove(); mapa(n); });
      }

      /* ---------- toque e arraste ---------- */
      const casa = (e) => { const b = board.getBoundingClientRect(), k = escTela(); return [Math.floor((e.clientY - b.top) / k / cell), Math.floor((e.clientX - b.left) / k / cell)]; };
      let marcada = null;
      const marca = () => { marcada?.sel(false); marcada = null; if (sel) { const p = M.pc[sel[0]][sel[1]]; marcada = B.get(p?.id) || null; marcada?.sel(true); } };
      let toque = null;
      board.addEventListener('pointerdown', (e) => {
        if (ocupado || acabou) return;
        const [r, c] = casa(e); if (!M.jogavel(r, c) || !M.pc[r][c]) return;
        if (modo === 'martelo' || modo === 'pulso') return usarNaPeca(modo, r, c);
        toque = { r, c, x: e.clientX, y: e.clientY, foi: false };
        try { board.setPointerCapture(e.pointerId); } catch {}
      });
      board.addEventListener('pointermove', (e) => {
        if (!toque || toque.foi) return;
        const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * .32 * escTela()) return;
        toque.foi = true;
        const b = Math.abs(dx) > Math.abs(dy) ? [toque.r, toque.c + Math.sign(dx)] : [toque.r + Math.sign(dy), toque.c];
        jogada([toque.r, toque.c], b);
      });
      /* dois toques seguidos num especial (Varredura, Sobrecarga, Nuvem ou Tecla) ativam o poder dele (gasta 1 jogada) */
      let ultimo = null;
      async function ativar(r, c) {
        const p = M.pc[r][c]; if (ocupado || acabou || !p?.s || p.t === 'f') return;
        ocupado = true; dica(false); sel = null; marca(); limpas = 0;
        mov--; vibra(25); hud();
        B.get(p.id)?.ativa();
        await sleep(200);
        await mostra(M.dispara(r, c, 1), 1); await assenta();
        const mult = await cascata(2);
        const nivel = mult >= 4 ? Math.min(PAL.length - 1, mult - 4) : limpas >= 10 ? 0 : -1;
        if (nivel >= 0) frase(PAL[nivel], nivel, mult - 1);
        heroi?.fimJogada(); hud();
        await depois();
      }
      board.addEventListener('pointerup', () => {
        if (!toque) return;
        const t = toque; toque = null;
        if (t.foi) return;
        const agora = performance.now(), duplo = ultimo && ultimo.r === t.r && ultimo.c === t.c && agora - ultimo.t < 380;
        ultimo = duplo ? null : { r: t.r, c: t.c, t: agora };
        if (duplo && M.pc[t.r][t.c]?.s) { ultimo = null; return ativar(t.r, t.c); }
        if (sel && Math.abs(sel[0] - t.r) + Math.abs(sel[1] - t.c) === 1) { const a = sel; sel = null; marca(); return jogada(a, [t.r, t.c]); }
        sel = sel && sel[0] === t.r && sel[1] === t.c ? null : [t.r, t.c]; marca();
      });
      board.addEventListener('pointercancel', () => { toque = null; });

      /* ---------- dica: depois de alguns segundos parado, uma jogada balança ---------- */
      let dicas = [];
      function dica(on) { dicas.forEach((v) => v.dica(false)); dicas = []; if (!on) clearTimeout(ociosoT); }
      function ocioso() {
        clearTimeout(ociosoT);
        ociosoT = later(() => {
          if (ocupado || acabou) return;
          const js = M.jogadas(); if (!js.length) return;
          const [a, b] = js[Math.floor(Math.random() * js.length)];
          dicas.forEach((v) => v.dica(false)); dicas = [a, b].map(([r, c]) => B.get(M.pc[r][c]?.id)).filter(Boolean); dicas.forEach((v) => v.dica(true));
        }, n === 1 ? 2500 : 6000);
      }

      /* ---------- reforços ---------- */
      /* poderes: cada uso gasta 1 do inventário da loja; sem nenhum, mostra o caminho até a loja */
      const pinta = () => PODERES_JOGO.forEach((pw) => { const e = s.querySelector(`[data-n="${pw.id}"]`); if (e) { const n = qtdPw(pw.id); e.textContent = n || '+'; e.closest('.cd-bt').classList.toggle('zero', !n); } });
      pinta();
      const sairModo = () => { modo = ''; s.classList.remove('hammer', 'pulse'); B.poderModo(null); };
      /* poder ativado: o tabuleiro escurece na cor do poder, raios giram, a peça 3D sai voando do botão
         girando até o meio da tela, uma onda de choque e faíscas, e o nome entra no estilo da logo;
         depois tudo some subindo. Devolve uma promessa que termina quando dá para seguir */
      function poderFx(pw, btn) {
        const sr = s.getBoundingClientRect(), b = btn.getBoundingClientRect();
        const fx = document.createElement('div'); fx.className = 'cd-pwfx'; fx.setAttribute('role', 'status');
        fx.style.setProperty('--pc', pw.cor);
        fx.style.setProperty('--dx', `${(b.left + b.width / 2 - (sr.left + sr.width / 2)) / escTela()}px`);
        fx.style.setProperty('--dy', `${(b.top + b.height / 2 - (sr.top + sr.height / 2)) / escTela()}px`);
        fx.innerHTML = `<i class="pwf-bg"></i><i class="pwf-rays"></i><i class="pwf-ring"></i><i class="pwf-ring r2"></i>
          ${Array.from({ length: 12 }, (_, i) => `<i class="pwf-sp" style="--a:${i * 30 + (i % 2) * 12}deg;--d:${90 + (i % 3) * 36}px"></i>`).join('')}
          <img class="pwf-ic" src="${PW_IMG(pw)}" alt="">
          <span class="pwf-kick">Poder ativado</span>
          <b class="pwf-nome"><span class="s">${esc(pw.nome)}</span><span class="f">${esc(pw.nome)}</span></b>`;
        s.appendChild(fx); SOM.poder(); vibra(25);
        setTimeout(() => fx.classList.add('out'), 1150);
        setTimeout(() => fx.remove(), 1600);
        return sleep(1250);
      }
      function semPoder(pw) {
        const pausado = ocupado; ocupado = true; dica(false);
        return comprarPw(pw, () => { ocupado = pausado; pinta(); if (!acabou) ocioso(); });
      }
      function usarNaPeca(tipo, r, c) {
        const pw = PODERES_JOGO.find((x) => x.b === tipo);
        sairModo();
        if (!window.HC_loja?.usar(pw.id)) { pinta(); return semPoder(pw); }
        pinta(); ocupado = true; dica(false);
        const ev = tipo === 'pulso' ? M.pulso(r, c) : M.martelo(r, c);
        if (!ev) { ocupado = false; return; }
        B.impacto(r, c, pw.cor); // brilho do poder na casa tocada
        if (tipo === 'pulso') { SOM.raio(); vibra(30); } else { SOM.martelo(); vibra(30); faisca(r, c, '#fde047', 12); }
        (async () => { await mostra(ev, 1); await assenta(); await cascata(2); hud(); await depois(); })();
      }
      PODERES_JOGO.forEach((pw) => s.querySelector(`[data-b="${pw.b}"]`).addEventListener('click', async (e) => {
        if (ocupado || acabou) return;
        if (modo === pw.b) return sairModo();
        if (qtdPw(pw.id) < 1) return semPoder(pw);
        const btn = e.currentTarget;
        if (pw.b === 'embaralhar') {
          if (!window.HC_loja.usar(pw.id)) return semPoder(pw);
          pinta(); sairModo(); ocupado = true; dica(false); hud();
          await poderFx(pw, btn); if (!vivo) return;
          SOM.embaralhar(); M.embaralhar(); await reposiciona(); ocupado = false; ocioso();
          return;
        }
        sairModo(); ocupado = true; dica(false);
        await poderFx(pw, btn); if (!vivo) return;
        ocupado = false; modo = pw.b; s.classList.add(pw.b === 'martelo' ? 'hammer' : 'pulse'); B.poderModo(pw.cor);
        banner(`<b>${esc(pw.nome)}</b><small>${esc(pw.dica)}</small>`);
      }));
      const offLoja = window.HC_loja?.onChange?.(pinta);

      /* ---------- personagem: barra da habilidade e efeitos ----------
         A barra enche com as peças do personagem (HAB.pecas). Cheia, o banner brilha; um toque nele ativa:
         o personagem vai para a esquerda, o nome da habilidade entra à direita e o efeito acontece no tabuleiro.
         Usar não gasta jogada. Depois a barra zera e recomeça a encher. */
      const heroi = HAB ? criaHeroi() : null;
      function criaHeroi() {
        const el = s.querySelector('.oc-hero'), fill = el.querySelector('#och-fill'), num = el.querySelector('#och-n'), buffEl = el.querySelector('#och-buff');
        let carga = 0, usando = false, buff = null;
        const cheio = () => carga >= HAB.carga;
        function desenha() {
          fill.style.width = `${Math.min(100, (carga / HAB.carga) * 100).toFixed(1)}%`;
          num.textContent = cheio() ? 'Pronta!' : `${carga}/${HAB.carga}`;
          el.classList.toggle('pronto', cheio() && !usando && !acabou);
          buffEl.hidden = !buff;
          if (buff) buffEl.innerHTML = `×${buff.x}<small>${buff.cascata ? 'cascatas · ' : ''}${buff.jog} ${buff.jog > 1 ? 'jogadas' : 'jogada'}</small>`;
        }
        desenha();

        /* ---- ajudantes dos efeitos ---- */
        const fxAdd = (cls, css = '', ms = 1000, html = '') => { const e = document.createElement('i'); e.className = cls; if (css) e.style.cssText = css; if (html) e.innerHTML = html; fx.appendChild(e); if (ms) setTimeout(() => e.remove(), ms); return e; };
        const pEl = (r, c) => B.get(M.pc[r]?.[c]?.id);
        const sorteia = (arr, k) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); };
        const conta = () => { const k = {}; M.comuns().forEach(([r, c]) => { const t = M.pc[r][c].t; k[t] = (k[t] || 0) + 1; }); return k; };
        const tiposObj = () => O.itens(pts13()).filter((x) => x.t != null && x.feito < x.alvo).map((x) => x.t); // peças que ainda faltam no objetivo
        const ordemTipos = () => { const k = conta(), ob = tiposObj(); return Object.keys(k).map(Number).sort((a, b) => (ob.includes(b) - ob.includes(a)) || k[b] - k[a]); };
        // quanto vale estourar uma casa: vírus, blocos e peças do objetivo valem mais
        const valor = (r, c, ob) => { const ce = M.cell[r]?.[c]; if (!ce || ce.hole) return 0; const p = M.pc[r][c]; let v = (ce.virus ? 3 : 0) + (ce.block ? 2 : 0); if (p && p.t !== 'f') v += 1 + (ob.includes(p.t) ? 2 : 0) + (p.s ? 1 : 0); return v; };
        const doTipo = (t) => { const out = []; for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) { const p = M.pc[r][c]; if (p && p.t === t && p.s !== 'c') out.push([r, c]); } return out; };
        function refaz(x) { B.tira(x.id)?.remove(); const v = B.peca(M.pc[x.r][x.c], x.r, x.c); v.nasce(); return v; }
        async function solta(ev, rapido = false) { await mostra(ev, 1, rapido); await assenta(); await cascata(2); hud(); }
        const treme = (ms = 420) => { stage.classList.remove('och-shake'); void stage.offsetWidth; stage.classList.add('och-shake'); later(() => stage.classList.remove('och-shake'), ms); };
        function paga(v) {
          v = Math.round(v * 100) / 100; if (v <= 0) return;
          ganhoFase = Math.round((ganhoFase + v) * 100) / 100;
          window.HC_cash?.add(v, `jogo-${COD}-fase-${n}:hab-${PERS.id}`);
          chuvaMoedas(board, v);
        }
        const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 5.3 3 1.7-1.9 3.2-3 5.3-3 3.7 0 5.9 3.8 4.3 7.3C19.5 16.4 12 21 12 21Z"/></svg>';

        const EFEITO = {
          /* Diretor: fita rebobinando (linhas de VHS, "◀◀ REW") e o anel das jogadas volta 3 casas */
          'p-diretor': async () => {
            const ov = fxAdd('och-ov och-vhs', '', 0, '<i class="vhs-lines"></i><b class="vhs-t">◀◀ REW</b><i class="vhs-bar"></i>');
            B.rew(true); SOM.embaralhar(); vibra(20);
            for (let i = 0; i < HAB.jogadas; i++) {
              await sleep(420); mov++; hud(); SOM.carga(4 + i * 3); vibra(15);
              const m = el.querySelector('.och-mov'); m.classList.remove('mais'); void m.offsetWidth; m.classList.add('mais');
            }
            await sleep(450); B.rew(false); ov.classList.add('out'); setTimeout(() => ov.remove(), 400);
            banner(`<b>+${HAB.jogadas} jogadas!</b>`, 'win', 1100);
          },
          /* Yumi: as ondas de Wi-Fi correm pela melhor linha e estouram tudo nela */
          'p-bia': async () => {
            const ob = tiposObj(); let best = -1, row = 0;
            for (let r = 0; r < M.R; r++) { let v = 0; for (let c = 0; c < M.C; c++) v += valor(r, c, ob); if (v > best) { best = v; row = r; } }
            fxAdd('och-wifi', `top:${(row + .5) * cell}px;--sz:${cell * 1.6}px`, 1500, '<i></i><i></i><i></i><i></i><b><svg viewBox="0 0 24 24"><path d="M2 8.8a15 15 0 0 1 20 0M5 12.6a10 10 0 0 1 14 0M8.5 16.4a5 5 0 0 1 7 0"/><circle cx="12" cy="20" r="1.2"/></svg></b>');
            SOM.nuvem();
            for (let c = 0; c < M.C; c++) later(() => pEl(row, c)?.fx('onda'), 260 + c * 70);
            await sleep(260 + M.C * 70 + 280);
            raio({ k: 'h', r: row });
            await solta(M.limpa(M.area('h', row, 0)));
          },
          /* Bia: chuva de corações; alguns caem em peças e viram Varreduras */
          'p-bia-amor': async () => {
            for (let i = 0; i < 16; i++) fxAdd('och-heart chuva', `left:${(i * 37 + 11) % 100}%;--d:${1 + (i % 4) * .2}s;--dl:${(i % 7) * .09}s;--s:${.6 + (i % 3) * .3}`, 2400, HEART);
            SOM.nuvem();
            const alvos = sorteia(M.comuns(), HAB.n);
            for (const [k, [r, c]] of alvos.entries()) {
              await sleep(320);
              const [x, y] = centro(r, c);
              fxAdd('och-heart cai', `left:${x}px;top:${y}px;--sz:${cell}px`, 700, HEART);
              await sleep(380);
              const [nv] = M.converte([{ r, c, s: k % 2 ? 'v' : 'h' }]); if (nv) refaz(nv);
              fxAdd('och-hboom', `left:${x}px;top:${y}px;--sz:${cell * 2.4}px`, 700); faisca(r, c, '#fb7185', 12); SOM.esp(); vibra(20);
            }
            await sleep(450);
          },
          /* Duda: GOOOL! confete e ondas do megafone; as próximas jogadas valem o dobro */
          'p-duda': async () => {
            const CF = ['#fde047', '#f472b6', '#60a5fa', '#34d399', '#fb923c'];
            fxAdd('och-ov och-gol', '', 2200, '<i class="gol-w"></i><i class="gol-w w2"></i><i class="gol-w w3"></i>' + Array.from({ length: 26 }, (_, i) => `<i class="cf" style="left:${(i * 31 + 5) % 100}%;--c:${CF[i % 5]};--d:${1.2 + (i % 4) * .25}s;--dl:${(i % 6) * .07}s;--r:${(i * 53) % 360}deg"></i>`).join(''));
            frase('GOOOL!', 3); SOM.vitoria(); vibra(50); treme();
            await sleep(1500);
            buff = { x: HAB.x, jog: HAB.jogadas }; desenha();
          },
          /* Davi: a varredura do antivírus desce pelo tabuleiro, marca as peças de um tipo e apaga todas */
          'p-davi': async () => {
            const t = ordemTipos()[0]; if (t == null) return;
            const cells = doTipo(t);
            fxAdd('och-scan', `--c:${COR_PECA[t]}`, 1500, '<i></i><b>ANTIVÍRUS</b>');
            SOM.raio();
            cells.forEach(([r, c]) => later(() => { pEl(r, c)?.fx('infect'); SOM.pop(2); }, ((r + .5) / M.R) * 1100));
            await sleep(1300);
            stage.classList.add('flash'); later(() => stage.classList.remove('flash'), 600);
            await solta(M.limpa(cells));
          },
          /* Léo: um foguete cruza o tabuleiro com linhas de velocidade; cascatas valem o triplo */
          'p-leo': async () => {
            fxAdd('och-ov och-turbo', '', 1700, Array.from({ length: 12 }, (_, i) => `<i class="sl" style="left:${(i * 43 + 9) % 100}%;--d:${.35 + (i % 4) * .1}s;--dl:${(i % 5) * .06}s"></i>`).join('')
              + '<b class="rk"><svg viewBox="0 0 64 64"><path class="b" d="M32 4c10 8 14 20 13 34l-6 8H25l-6-8C18 24 22 12 32 4Z"/><circle class="w" cx="32" cy="24" r="6"/><path class="f" d="M19 38 9 48l2-14 8-4ZM45 38l10 10-2-14-8-4Z"/><path class="fl" d="M26 47h12l-6 15Z"/></svg></b>');
            SOM.decola(); frase('Turbo!', 3); vibra(40);
            await sleep(1500);
            buff = { x: HAB.x, jog: HAB.jogadas, cascata: true }; desenha();
          },
          /* Lia: Ctrl+C numa peça, Ctrl+V em 7 casas: as cópias voam e formam combinações */
          'p-lia': async () => {
            const t = ordemTipos()[0]; if (t == null) return;
            const fonte = sorteia(M.comuns().filter(([r, c]) => M.pc[r][c].t === t), 1)[0]; if (!fonte) return;
            const alvos = sorteia(M.comuns().filter(([r, c]) => M.pc[r][c].t !== t), HAB.n);
            const [x0, y0] = centro(...fonte);
            pEl(...fonte)?.fx('fonte'); fxAdd('och-tag', `left:${x0}px;top:${y0 - cell * .7}px`, 1100, 'Ctrl+C'); SOM.ui();
            await sleep(600);
            for (const [r, c] of alvos) {
              const [x, y] = centro(r, c), g = fxAdd('och-ghost', `left:${x0}px;top:${y0}px;width:${cell}px;height:${cell}px`, 0, `<img src="${IMG3D(t)}" alt="">`);
              g.animate([{ transform: 'translate(-50%,-50%) scale(.8)', opacity: .5 }, { transform: `translate(calc(-50% + ${(x - x0) / 2}px), calc(-50% + ${(y - y0) / 2 - cell}px)) scale(1.35)`, opacity: 1, offset: .5 }, { transform: `translate(calc(-50% + ${x - x0}px), calc(-50% + ${y - y0}px)) scale(1)`, opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'forwards' }).onfinish = () => {
                g.remove(); const [nv] = M.converte([{ r, c, t }]); if (nv) refaz(nv);
                fxAdd('och-tag v', `left:${x}px;top:${y - cell * .6}px`, 700, 'Ctrl+V'); faisca(r, c, COR_PECA[t], 6); SOM.esp();
              };
              await sleep(130);
            }
            await sleep(650);
            pEl(...fonte)?.fx('fonte', false);
            await cascata(1); hud();
          },
          /* Kai: o grave do fone pulsa em ondas, 8 peças dançam no ritmo e estouram em moedas */
          'p-kai': async () => {
            const alvos = sorteia(M.comuns(), HAB.n);
            const ov = fxAdd('och-ov och-eq', '', 0, Array.from({ length: 16 }, (_, i) => `<i style="--i:${i};--h:${30 + ((i * 37) % 60)}%"></i>`).join(''));
            for (let i = 0; i < 4; i++) later(() => { fxAdd('och-pulse', `--sz:${Math.max(M.R, M.C) * cell * 1.3}px`, 900); SOM.martelo(); vibra(15); }, i * 300);
            alvos.forEach(([r, c], i) => later(() => pEl(r, c)?.fx('beat'), 150 + i * 110));
            await sleep(150 + alvos.length * 110 + 450);
            ov.classList.add('out'); setTimeout(() => ov.remove(), 400);
            alvos.forEach(([r, c]) => { const [x, y] = centro(r, c); fxAdd('och-coinpop', `left:${x}px;top:${y}px;--sz:${cell * .8}px`, 1000, `<img src="${COIN}" alt="">`); });
            SOM.moeda();
            await solta(M.limpa(alvos));
            paga(alvos.length * HAB.moedas);
          },
          /* Theo: o disco voador passa pelo tabuleiro e puxa 12 peças com o raio trator */
          'p-theo': async () => {
            const ob = tiposObj(), pool = M.comuns();
            const pref = sorteia(pool.filter(([r, c]) => ob.includes(M.pc[r][c].t)), HAB.n);
            const alvos = pref.concat(sorteia(pool.filter(([r, c]) => !ob.includes(M.pc[r][c].t)), HAB.n - pref.length));
            alvos.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
            const ufo = fxAdd('och-ufo', `left:-15%;--w:${cell * 2.3}px`, 0, '<i class="och-feixe"></i><svg viewBox="0 0 80 40"><ellipse class="d" cx="40" cy="16" rx="14" ry="12"/><ellipse class="c" cx="40" cy="25" rx="36" ry="10"/><ellipse class="r" cx="40" cy="22" rx="22" ry="4"/><circle class="l" cx="16" cy="27" r="2.6"/><circle class="l" cx="32" cy="30" r="2.6"/><circle class="l" cx="48" cy="30" r="2.6"/><circle class="l" cx="64" cy="27" r="2.6"/></svg>');
            SOM.decola(); await sleep(60);
            for (const [r, c] of alvos) {
              const [x, y] = centro(r, c);
              ufo.style.left = x + 'px'; await sleep(200);
              ufo.style.setProperty('--fh', `${y + cell * .3}px`); ufo.classList.add('puxa');
              pEl(r, c)?.fx('abduz');
              SOM.esp(); vibra(10);
              await sleep(190); ufo.classList.remove('puxa');
            }
            ufo.style.left = '118%'; setTimeout(() => ufo.remove(), 800);
            await solta(M.limpa(alvos), true);
          },
          /* Glitch: mira, rajada de plasma saindo do personagem e explosão 3×3, três vezes */
          'p-glitch': async () => {
            const ob = tiposObj(), feitos = [];
            for (let k = 0; k < HAB.tiros; k++) {
              let best = -1, alvo = null;
              for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) {
                if (M.cell[r][c].hole || feitos.some(([y, x]) => Math.abs(y - r) < 3 && Math.abs(x - c) < 3)) continue;
                let v = Math.random() * .5; for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) v += valor(y, x, ob);
                if (v > best) { best = v; alvo = [r, c]; }
              }
              if (alvo) feitos.push(alvo);
            }
            const fr = fx.getBoundingClientRect(), cr = el.querySelector('.och-char').getBoundingClientRect();
            const ox = (cr.left + cr.width * .5 - fr.left) / escTela(), oy = (cr.top + cr.height * .45 - fr.top) / escTela();
            for (const [r, c] of feitos) {
              const [x, y] = centro(r, c);
              fxAdd('och-mira', `left:${x}px;top:${y}px;--sz:${cell * 3}px`, 650); SOM.ui();
              await sleep(380);
              fxAdd('och-plasma', `left:${ox}px;top:${oy}px;width:${Math.hypot(x - ox, y - oy)}px;rotate:${Math.atan2(y - oy, x - ox)}rad`, 420);
              SOM.raio(); await sleep(150);
              raio({ k: 'b', r, c, raio: 1 }); treme(); faisca(r, c, '#5eead4', 14);
              await mostra(M.limpa(M.area('b', r, c, 1)), 1, true);
            }
            await assenta(); await cascata(2); hud();
          },
          /* Nova: onda arco-íris; um tipo de peça vira outro e todas desse tipo estouram juntas */
          'p-nova': async () => {
            const [b, a] = ordemTipos(); if (b == null) return;
            fxAdd('och-ov och-rainbow', '', 1700, '<i></i>');
            SOM.nuvem();
            if (a != null) M.comuns().filter(([r, c]) => M.pc[r][c].t === a).forEach(([r, c]) => later(() => { const [nv] = M.converte([{ r, c, t: b }]); if (nv) refaz(nv).fx('pixel'); }, 120 + (c / M.C) * 700));
            await sleep(1000);
            const todas = doTipo(b);
            todas.forEach(([r, c]) => pEl(r, c)?.fx('brilha'));
            await sleep(500);
            stage.classList.add('flash'); later(() => stage.classList.remove('flash'), 600); SOM.nuvem(); vibra(40);
            await solta(M.limpa(todas));
          },
          /* Beto: blocos gigantes despencam nas 2 linhas de baixo; a próxima jogada vale o triplo */
          'p-kai-lenda': async () => {
            const rows = []; for (let r = M.R - 1; r >= 0 && rows.length < HAB.linhas; r--) if (M.cell[r].some((ce) => !ce.hole)) rows.push(r);
            const CB = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#a855f7'], cells = [];
            rows.forEach((r, i) => { for (let c = 0; c < M.C; c++) if (!M.cell[r][c].hole) { cells.push([r, c]); fxAdd('och-brick', `left:${c * cell}px;top:${r * cell}px;width:${cell}px;height:${cell}px;--dl:${(i * .16 + (c % 3) * .05).toFixed(2)}s;--c:${CB[(c + i * 2) % CB.length]};--dy:${-(r + 3) * cell}px`, 1500); } });
            SOM.decola();
            await sleep(650 + rows.length * 160);
            SOM.boom(); vibra(60); treme(520);
            await solta(M.limpa(cells));
            buff = { x: HAB.x, jog: 1 }; desenha();
          },
          /* Mel: caça-níquel gira e para no JACKPOT; 10 peças viram ouro e estouram em moedas */
          'p-mel': async () => {
            const K = lv.cores, h = Math.round(cell * 1.3);
            const slot = fxAdd('och-ov och-slot', `--rh:${h}px`, 0, `<div class="och-maq"><div class="och-reels">${[0, 1, 2].map((i) => `<span class="och-reel"><span class="och-strip" style="--i:${i};--n:14">${Array.from({ length: 15 }, (_, k) => `<img src="${k === 14 ? COIN : IMG3D((k + i * 2) % K)}" alt="">`).join('')}</span></span>`).join('')}</div><b class="och-jack">JACKPOT!</b></div>`);
            SOM.embaralhar();
            [0, 1, 2].forEach((i) => later(() => { SOM.moeda(); vibra(15); }, 1000 + i * 280));
            await sleep(1700);
            slot.classList.add('win'); SOM.vitoria(); vibra(50);
            const alvos = sorteia(M.comuns(), HAB.n);
            alvos.forEach(([r, c], i) => later(() => pEl(r, c)?.fx('ouro'), 200 + i * 60));
            await sleep(1000);
            slot.classList.add('out'); setTimeout(() => slot.remove(), 400);
            alvos.forEach(([r, c]) => { const [x, y] = centro(r, c); fxAdd('och-coinpop', `left:${x}px;top:${y}px;--sz:${cell * .8}px`, 1000, `<img src="${COIN}" alt="">`); });
            SOM.moeda();
            await solta(M.limpa(alvos));
            paga(alvos.length * HAB.moedas);
            buff = { x: HAB.x, jog: 1 }; desenha();
          },
          /* Renan Cyber (exclusiva): chuva de código verde e um terminal digitando; com o acesso root ele acerta
             todos os vírus e blocos, transforma 5 peças em especiais (2 Varreduras, 2 Sobrecargas e 1 Nuvem)
             e detona tudo de uma vez, em cadeia */
          'p-renan': async () => {
            const COLS = Math.max(10, M.C * 2), CH = '01{}<>/$#*01';
            const ov = fxAdd('och-ov och-matrix', '', 0, Array.from({ length: COLS }, (_, i) => `<i style="left:${((i + .2) / COLS) * 100}%;--d:${(1.1 + ((i * 37) % 10) / 12).toFixed(2)}s;--dl:${(-((i * 53) % 10) / 10).toFixed(1)}s">${Array.from({ length: 16 }, (_, k) => CH[(i * 7 + k * 5) % CH.length]).join('<br>')}</i>`).join('') + '<b class="mx-term"><span></span><i></i></b>');
            const term = ov.querySelector('.mx-term span');
            SOM.raio(); vibra(20);
            for (const l of ['> sudo invadir_sistema', '> ACESSO ROOT LIBERADO']) {
              for (let k = 1; k <= l.length; k++) { term.textContent = l.slice(0, k); if (k % 4 === 0) SOM.ui(); await sleep(26); }
              await sleep(280);
            }
            ov.classList.add('root');
            const alvos = []; for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) { const ce = M.cell[r][c]; if (!ce.hole && (ce.virus || ce.block)) alvos.push([r, c]); }
            alvos.forEach(([r, c]) => { pEl(r, c)?.fx('hack'); B.blocoFx(r, c, 'hack'); });
            const ESP = ['h', 'v', 'b', 'b', 'c'].slice(0, HAB.especiais), novas = sorteia(M.comuns(), ESP.length);
            for (const [k, [r, c]] of novas.entries()) {
              const [nv] = M.converte([{ r, c, s: ESP[k] }]);
              if (nv) { refaz(nv).fx('hack'); faisca(r, c, '#4ade80', 10); fxAdd('och-tag hk', `left:${centro(r, c)[0]}px;top:${centro(r, c)[1] - cell * .6}px`, 800, '0x' + (k * 37 + 160).toString(16).toUpperCase()); SOM.esp(); vibra(12); }
              await sleep(200);
            }
            await sleep(450);
            ov.classList.add('out'); setTimeout(() => ov.remove(), 400);
            stage.classList.add('flash'); later(() => stage.classList.remove('flash'), 600); treme(520); SOM.boom(); vibra(60);
            await solta(M.limpa(alvos.concat(novas)));
          },
        };

        async function usar() {
          sairModo(); usando = true; ocupado = true; dica(false); sel = null; marca(); limpas = 0;
          carga = 0; desenha();
          el.classList.remove('ativa'); void el.offsetWidth; el.classList.add('ativa');
          SOM.poder(); vibra(40);
          await sleep(1300); // o personagem desliza para a esquerda e o nome da habilidade entra
          if (!vivo) return;
          try { await EFEITO[PERS.id]?.(); } catch (e) { console.error(e); }
          if (!vivo) return;
          await sleep(250);
          el.classList.remove('ativa'); usando = false; desenha(); hud();
          if (fim()) return;
          if (!M.temJogada()) { banner('Sem jogadas: embaralhando…'); await sleep(700); SOM.embaralhar(); M.embaralhar(); await reposiciona(); }
          ocupado = false; ocioso();
        }
        return {
          /* toque no banner: com a barra cheia usa a habilidade (e não gira a placa) */
          tenta() { if (!cheio() || usando) return false; if (!ocupado && !acabou) usar(); return true; },
          carrega(ev) {
            if (usando || acabou) return;
            const k = ev.clears.filter((x) => HAB.pecas.includes(x.t)).length; if (!k) return;
            const antes = cheio(); carga = Math.min(HAB.carga, carga + k); desenha();
            el.classList.remove('ganha'); void el.offsetWidth; el.classList.add('ganha');
            if (!antes && cheio()) { SOM.carga(12); vibra(30); swap?.inicio(); }
          },
          mult: (m) => (!buff || acabou || usando || (buff.cascata && m < 2) ? 1 : buff.x),
          fimJogada() { if (buff && --buff.jog <= 0) buff = null; desenha(); },
          enche() { carga = HAB.carga; desenha(); }, // para testes
        };
      }

      /* ---------- pausa ---------- */
      s.querySelector('[data-a="pausa"]').addEventListener('click', () => {
        SOM.pausa();
        const p = pts13(), st = starsOf(p), rk = rankOf(p), kind = rk === 'mega' ? 'megastar' : rk === 'super' ? 'superstar' : 'amarela';
        const somTxt = () => `<i class="oc-som-ic">${ico(somOn ? 'som' : 'mudo')}</i><span>Som<small>${somOn ? 'ligado' : 'desligado'}</small></span><b class="oc-tog${somOn ? ' on' : ''}"><i></i></b>`;
        const { m, fecha } = modal(`
          <i class="lv-glow" aria-hidden="true"></i>
          <span class="lv-zone"><b>${lv.zona + 1}</b>Fase ${n} · ${esc(z.nome)}</span>
          <div class="lv-num ps-t"><span class="lv-n"><span class="s">PAUSA</span><span class="f">PAUSA</span></span></div>
          <div class="ps-stats">
            <span><b>${mov}</b><small>jogadas</small></span>
            <span><b>${fmtP(p)}</b><small>pontos</small></span>
            <span class="ps-st">${Array.from({ length: 5 }, (_, k) => `<img src="assets/estrelas/estrela-${k < st ? kind : 'vazia'}.png" alt="">`).join('')}<small>${st} ${st === 1 ? 'estrela' : 'estrelas'}</small></span>
          </div>
          <div class="lv-sec"><small>Objetivo</small><div class="cd-objs big">${objHTML(lv, M, O, p, true)}</div></div>
          <button type="button" class="cd-btn big oc-play" data-a="volta"><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">CONTINUAR</span></button>
          <div class="cd-menu-row"><button type="button" class="cd-btn soft oc-sec" data-a="re">${ico('refresh')}Recomeçar</button><button type="button" class="cd-btn soft oc-sec" data-a="mapa">${ico('mapa')}Mapa</button></div>
          ${vidaVolta ? `<small class="cd-miss ps-vida">${ico('vida')}Sair ou recomeçar gasta 1 vida</small>` : ''}
          <button type="button" class="ps-som" data-a="som">${somTxt()}</button>
          ${volHTML()}`, 'cd-pre cd-pausa');
        ligaVol(m, () => SOM.troca()); ligaQual(m);
        m.querySelector('.cd-sheet').style.setProperty('--zc', z.cor);
        m.querySelector('[data-a="volta"]').addEventListener('click', fecha);
        m.querySelector('[data-a="re"]').addEventListener('click', () => { m.remove(); iniciar(n); });
        m.querySelector('[data-a="mapa"]').addEventListener('click', () => { m.remove(); mapa(n); });
        m.querySelector('[data-a="som"]').addEventListener('click', (e) => { somOn = !somOn; if (!somOn) SOM.motor(false); try { localStorage.setItem('cd-som', somOn ? '1' : '0'); } catch {} e.currentTarget.innerHTML = somTxt(); });
      });

      /* nomes dos poderes: o maior possível sem passar da largura do botão (se algum nome ficar comprido) */
      // primeiro estreita as letras (como numa fonte condensada, mantendo a altura); só se ainda não couber, diminui
      const cabeNomes = () => s.querySelectorAll('.cd-boost .cd-bt:not(.oc-pause) > span').forEach((sp) => {
        sp.style.fontSize = ''; sp.style.transform = '';
        const cabe = sp.parentElement.clientWidth - 20; let f = parseFloat(getComputedStyle(sp).fontSize);
        while (sp.offsetWidth * .78 > cabe && f > 10) { f -= .5; sp.style.fontSize = f + 'px'; }
        const k = Math.min(1, cabe / sp.offsetWidth); if (k < 1) sp.style.transform = `skewX(-4deg) scaleX(${k.toFixed(3)})`;
      });
      const roNomes = new ResizeObserver(cabeNomes); roNomes.observe(s.querySelector('.cd-boost'));
      document.fonts?.ready.then(() => vivo && cabeNomes());
      const ro = new ResizeObserver(() => medir()); ro.observe(stage);
      medir(); B.fundo(); pecas(); hud();
      // entrada: as peças caem no tabuleiro
      // entrada: a tela se monta em sequência (topo desce, arco se desenha e as estrelas acendem,
      // as casas do tabuleiro aparecem em onda, as peças caem, os poderes sobem); só depois dá para jogar
      s.classList.add('monta'); B.intro(true); ocupado = true;
      // objetivo que o jogador nunca viu: a tela de explicação aparece antes de liberar o tabuleiro
      const explica = new Promise((ok) => later(() => telaNovoObj(lv, O).then(ok), 1300));
      later(() => { B.intro(false); s.classList.remove('monta'); explica.then(() => { if (!vivo) return; ocupado = false; ocioso(); }); }, 2100);
      explica.then(() => vivo && banner(`<span class="bn-kick">${esc(z.nome)}</span><b class="bn-big"><span class="s">FASE ${n}</span><span class="f">FASE ${n}</span></b><div class="bn-objs">${objHTML(lv, M, O, 0)}</div><small>${O.itens(0).map(objTxt).join(' · ')}</small>`, 'fase', 2300));
      ocioso();
      jogo = { stop: () => { ro.disconnect(); roNomes.disconnect(); clearTimeout(ociosoT); offLoja?.(); B.destroy(); }, M, B, jogada, heroi, livre: () => !ocupado && !acabou }; // M/B/jogada/heroi: para testes
      atual = jogo;
      return jogo;
    }

    carregando();
  }

  let atual = null, topoOriginal = null; // cor do topo do site antes de abrir o jogo
  window.HC_combo = { open, PECAS, atual: () => atual };
})();
