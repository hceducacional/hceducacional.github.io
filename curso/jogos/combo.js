/* =========================================================
   JC-01 "Overclock Match" — a parte visual (tela de carregamento, menu, mapa,
   tabuleiro, especiais, vitória e derrota). As regras ficam em combo-motor.js
   e as fases em combo-fases.js.

   Pontuação: na escala de 13.000 do site (5 estrelas a cada 2.000, Megastar em 11.000
   e Ultrastar em 12.000). As estrelas rendem moedas do Saldo HC na hora
   em que acendem no arco (7,00 cada, +6,57 no Megastar e +8,00 no Ultrastar: até 49,57 por
   partida); as moedas descem girando até o saldo, embaixo no centro.
   Reforços pagos com o Saldo HC: Caneta Laser, Desfragmentador (embaralha), Pulso e +5 jogadas (quando acabam),
   comprados na Loja do jogo (pacotes com desconto). 5 vidas: cada fase começada gasta 1 (volta se vencer); recarga de 30 min.
   ========================================================= */
(() => {
  const Mo = window.HC_comboMotor, { FASES, ZONAS } = window.HC_comboFases;
  const COD = 'JC-01', MOEDAS = 49.57;
  const POR_ESTRELA = 7, SUPERSTAR = 6.57, MEGASTAR = 8; // 5 × 7,00 + 6,57 + 8,00 = 49,57
  const XP_ESTRELA = 123; // XP da plataforma por estrela acesa na partida (as 5 + Megastar + Ultrastar)
  const moedasDe = (p) => { const st = STAR_AT.filter((t) => p >= t).length, rk = p >= MEGA_AT ? 2 : p >= SUPER_AT ? 1 : 0; return Math.round((st * POR_ESTRELA + (rk >= 1 ? SUPERSTAR : 0) + (rk >= 2 ? MEGASTAR : 0)) * 100) / 100; };
  /* facilidade: a barra enche mais rápido que a do robô de calibragem (teto × FACIL) */
  const FACIL = .88; // 1 = tão difícil quanto o robô de calibragem; menor = mais fácil (era .62 e ficou fácil demais)
  const PTS_MAX = 13000, STAR_AT = [2000, 4000, 6000, 8000, 10000], SUPER_AT = 11000, MEGA_AT = 12000;
  const PRECO = { mais5: 35 };
  /* ---------- loja do jogo: pacotes com desconto (pagos com o Saldo HC) ----------
     preço de 1 unidade fica em curso/loja-itens.js (Caneta 30, Desfragmentador 20, Pulso 45); aqui os pacotes.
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
    { id: 'pw-embaralhar', b: 'embaralhar', curto: 'Desfrag', nome: 'Desfragmentador', dica: 'Peças reorganizadas', img: 'hd', cor: '#38bdf8' },
    { id: 'pw-pulso', b: 'pulso', curto: 'Pulso', nome: 'Pulso Elétrico', dica: 'Toque numa peça para soltar a descarga em cruz', img: 'raio', cor: '#facc15' },
  ];
  const PW_IMG = (pw) => `assets/jogos/combo/poderes/${pw.img.includes('.') ? pw.img : pw.img + '.webp'}`;
  const qtdPw = (id) => window.HC_loja?.quantos?.(id) || 0;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmtC = (v) => (window.HC_cashFmt ? window.HC_cashFmt(v) : (+v).toFixed(2).replace('.', ','));
  const fmtP = (v) => Math.round(v).toLocaleString('pt-BR');
  const starsOf = (p) => STAR_AT.filter((t) => p >= t).length;
  /* posição na barra: as 5 estrelas, o Megastar e o Ultrastar com o mesmo espaço entre si */
  const MARCAS = [0, ...STAR_AT, SUPER_AT, MEGA_AT];
  /* ponto do arco (0 a 100% da esquerda para a direita), em % da caixa do arco */
  const barPct = (p) => { if (p >= MEGA_AT) return 100; const i = MARCAS.findIndex((t) => t > p) - 1; const k = (p - MARCAS[i]) / (MARCAS[i + 1] - MARCAS[i]); return ((i + k) / (MARCAS.length - 1)) * 100; };
  const rankOf = (p) => (p >= MEGA_AT ? 'mega' : p >= SUPER_AT ? 'super' : '');
  const COIN = 'assets/moeda/moeda.webp';

  /* ---------- Hall da Fama: BYTES, o armazenamento de cada jogador ----------
     Só rende quem termina a fase infinita com 5 estrelas ou mais. Os mesmos valores estão no
     Supabase (supabase/42-hall-da-fama.sql, função hall_resultado): ao mudar aqui, mude lá também. */
  const HALL = { ESTRELA: 1024, SUPERSTAR: 8192, MEGASTAR: 16384, MIN_ESTRELAS: 5, SEM_REPETIR: 3 }; // máx. 29 KB por fase
  const bytesDe = (p) => { const st = starsOf(p), rk = rankOf(p); return st < HALL.MIN_ESTRELAS ? 0 : st * HALL.ESTRELA + (rk ? HALL.SUPERSTAR : 0) + (rk === 'mega' ? HALL.MEGASTAR : 0); };
  /* cada unidade é um nível de armazenamento, com cor e selo próprios */
  const UNID = [
    { u: 'bytes', nome: 'Bytes', c1: '#e2e8f0', c2: '#64748b' },
    { u: 'KB', nome: 'Kilobyte', c1: '#7dd3fc', c2: '#2563eb' },
    { u: 'MB', nome: 'Megabyte', c1: '#d8b4fe', c2: '#7c3aed' },
    { u: 'GB', nome: 'Gigabyte', c1: '#fde68a', c2: '#d97706' },
  ];
  const nivelB = (b) => (b < 1024 ? 0 : b < 1024 ** 2 ? 1 : b < 1024 ** 3 ? 2 : 3);
  const num2 = (v) => (Math.floor(v * 100 + 1e-6) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2, useGrouping: false });
  /* sempre na maior unidade alcançada, com até 2 casas: "1024 bytes", "37 KB", "1,25 MB" */
  const fmtB = (b) => { b = Math.max(0, Math.floor(+b || 0)); const k = nivelB(b); return k ? `${num2(b / 1024 ** k)} ${UNID[k].u}` : `${b} bytes`; };
  /* quanto falta para a próxima unidade: { cur, pct, txt: "640 KB / 1024 KB até 1 MB" } */
  const proxB = (b) => {
    const k = nivelB(b), cur = b / 1024 ** k, prox = k < 3 ? UNID[k + 1].u : 'TB';
    return { k, pct: Math.min(100, (cur / 1024) * 100), txt: `${num2(cur)} ${UNID[k].u} / 1024 ${UNID[k].u} até 1 ${prox}` };
  };
  const seloB = (b, cls = '') => { const k = nivelB(b); return `<span class="hf-selo u${k}${cls ? ' ' + cls : ''}" style="--u1:${UNID[k].c1};--u2:${UNID[k].c2}">${ico('disco')}${UNID[k].u}</span>`; };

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
    coroa: '<path d="M3 7.5l4.6 4.2L12 4.5l4.4 7.2L21 7.5 19.2 18H4.8z" fill="currentColor" stroke-linejoin="round"/><path d="M5 20.5h14"/>',
    disco: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 14h4"/><circle cx="16.5" cy="12" r="1.3" fill="currentColor"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/>',
    vib: '<rect x="8" y="3" width="8" height="18" rx="2"/><path d="M4 8v8M20 8v8M1.5 10.5v3M22.5 10.5v3"/>',
    infinito: '<path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4Zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4Z"/>',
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
  /* calado: enquanto o TURBO pula a animação, os efeitos não tocam (senão tudo soaria de uma vez) */
  let calado = false;
  function audio() {
    if (!somOn || calado) return null;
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
  function nota(f, { d = .25, tipo = 'sine', vol = .12, at = .008, glide = 0, corte = 0, quando = 0, dest = null } = {}) {
    const a = audio(); if (!a) return;
    try {
      const t = a.currentTime + quando, o = a.createOscillator(), g = a.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t);
      if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * glide), t + d);
      let saida = o;
      if (corte) { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = corte; o.connect(lp); saida = lp; }
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      saida.connect(g); g.connect(dest || bus); o.start(t); o.stop(t + d + .05);
    } catch {}
  }
  /* ruído filtrado (sopros, explosões, passadas de vento): de 'de' Hz até 'ate' Hz */
  let ruidoBuf = null;
  function ruido(d, { vol = .1, de = 600, ate = 0, tipo = 'bandpass', q = .9, quando = 0, at = .01, dest = null } = {}) {
    const a = audio(); if (!a) return;
    try {
      if (!ruidoBuf) { ruidoBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const x = ruidoBuf.getChannelData(0); for (let k = 0; k < x.length; k++) x[k] = Math.random() * 2 - 1; }
      const t = a.currentTime + quando, src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      src.buffer = ruidoBuf; src.loop = true;
      fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(de, t); if (ate) fl.frequency.exponentialRampToValueAtTime(ate, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      src.connect(fl); fl.connect(g); g.connect(dest || bus); src.start(t); src.stop(t + d + .05);
    } catch {}
  }
  /* escala das combinações em cascata: uma oitava acima da antiga (Sol 4 … Dó 6), na faixa que o celular toca bem;
     o "corpo" grave vem de uma camada uma oitava abaixo, curtinha */
  const PENTA = [392, 440, 523, 587, 659, 784, 880, 1047];
  /* som das peças (refeito): uma quinta abaixo da escala antiga (Dó 4 … Mi 5), mais encorpado, sem o estalo
     de chiado no ataque (agora um "toc" suave em 1,6 kHz) e com o brilho num triângulo filtrado.
     Cada som tem o próprio volume: quando o próximo começa, o anterior sai num fade curto em vez de
     se embolar com ele (era isso que dava o "corte agudo"); sons a menos de 45 ms um do outro viram um só. */
  const POP = [262, 294, 330, 392, 440, 523, 587, 659];
  let popUlt = null, popT = -1;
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
      const t = ac.currentTime, fita = modo === 'jogar', suave = modo === 'suave', d = fita ? .85 : suave ? 1.9 : .6;
      m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t); m.g.gain.exponentialRampToValueAtTime(.0001, t + d);
      if (suave) { // 'suave': o volume cai devagar e o som vai ficando abafado (como se afastasse), sem mudar a altura
        m.fl.frequency.cancelScheduledValues(t); m.fl.frequency.setValueAtTime(m.fl.frequency.value, t); m.fl.frequency.exponentialRampToValueAtTime(420, t + d);
      }
      if (fita) { // parada de fita: a rotação cai e o som abafa
        m.src.playbackRate.setValueAtTime(1, t); m.src.playbackRate.exponentialRampToValueAtTime(.45, t + d);
        m.fl.frequency.cancelScheduledValues(t); m.fl.frequency.setValueAtTime(18000, t); m.fl.frequency.exponentialRampToValueAtTime(350, t + d);
      }
      m.src.stop(t + d + .05);
    } catch {}
  }
  const musicaPara = (modo = 'fade') => musicaSai(modo, true);
  /* trilha do MODO INFINITO (sintetizada, no canal da música, sem os filtros dos efeitos):
     - "espaço": um tapete grave em Lá menor (dois serrotes desafinados + triângulos) num filtro que respira e vai abrindo,
       um sub-grave, vento cósmico (ruído filtrado subindo devagar) e brilhos de um arpejo com eco longo;
     - batida (quando não há música tocando): bumbo macio a 120 BPM a partir de ~1 s, com um chimbal bem baixinho.
     Com a música do OVERCLOCK seguindo (jornada), toca só o vento e o sub-grave, para não brigar com ela.
     ambPara(d) desliga num fade de d segundos; ela também se desliga sozinha depois de 'dur'. */
  let ambAtual = null;
  function ambPara(d = 1.6) {
    const m = ambAtual; ambAtual = null; if (!m || !ac) return;
    try {
      const t = ac.currentTime;
      m.out.gain.cancelScheduledValues(t); m.out.gain.setValueAtTime(Math.max(.0001, m.out.gain.value), t); m.out.gain.exponentialRampToValueAtTime(.0001, t + d);
      m.lp?.frequency.cancelScheduledValues(t); m.lp?.frequency.setValueAtTime(m.lp.frequency.value, t); m.lp?.frequency.exponentialRampToValueAtTime(220, t + d);
      m.nos.forEach((o) => { try { o.stop(t + d + .1); } catch {} });
      setTimeout(() => { try { m.out.disconnect(); } catch {} }, (d + .3) * 1000);
    } catch {}
  }
  function ambInf({ dur = 5.5, cheia = true } = {}) {
    ambPara(.3);
    const a = audio(); if (!a || !musBus) return;
    try {
      const t0 = a.currentTime + .05, fim = t0 + dur + 3, nos = [];
      const out = a.createGain(); out.gain.setValueAtTime(.0001, t0); out.gain.exponentialRampToValueAtTime(cheia ? .55 : .4, t0 + 1.1); out.connect(musBus);
      const osc = (f, tipo, dest, quando = t0) => { const o = a.createOscillator(); o.type = tipo; o.frequency.value = f; o.connect(dest); o.start(quando); o.stop(fim); nos.push(o); return o; };
      // eco espacial (com o retorno abafado, para não ficar estridente)
      const dl = a.createDelay(1), fb = a.createGain(), dlf = a.createBiquadFilter();
      dl.delayTime.value = .375; fb.gain.value = .42; dlf.type = 'lowpass'; dlf.frequency.value = 1800;
      dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(out);
      // sub-grave que pulsa devagar
      const sg = a.createGain(); sg.gain.value = .07; sg.connect(out); osc(55, 'sine', sg);
      const sl = a.createGain(); sl.gain.value = .03; sl.connect(sg.gain); osc(.5, 'sine', sl);
      // vento cósmico: ruído num passa-banda que sobe devagar
      if (!ruidoBuf) { ruidoBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const x = ruidoBuf.getChannelData(0); for (let k = 0; k < x.length; k++) x[k] = Math.random() * 2 - 1; }
      const ns = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain();
      ns.buffer = ruidoBuf; ns.loop = true; nf.type = 'bandpass'; nf.Q.value = 2.5;
      nf.frequency.setValueAtTime(220, t0); nf.frequency.exponentialRampToValueAtTime(1300, t0 + dur);
      ng.gain.value = .05; ns.connect(nf); nf.connect(ng); ng.connect(out); ng.connect(dl); ns.start(t0); ns.stop(fim); nos.push(ns);
      let lp = null;
      if (cheia) {
        // tapete em Lá menor, num filtro que respira e vai abrindo
        lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
        lp.frequency.setValueAtTime(260, t0); lp.frequency.exponentialRampToValueAtTime(1500, t0 + dur * .85);
        const pg = a.createGain(); pg.gain.value = .045; lp.connect(pg); pg.connect(out); pg.connect(dl);
        const lg = a.createGain(); lg.gain.value = 180; lg.connect(lp.frequency); osc(.3, 'sine', lg);
        [[110, 'sawtooth'], [110.7, 'sawtooth'], [164.8, 'triangle'], [220, 'triangle'], [261.6, 'sine']].forEach(([f, ti]) => osc(f, ti, lp));
        // brilhos: arpejo suave (região média) que vai para o eco
        const ARP = [440, 523.3, 659.3, 523.3, 587.3, 440, 659.3, 784];
        for (let k = 0, tt = t0 + .6; tt < t0 + dur - .3; k++, tt += .75) {
          const g = a.createGain(); g.gain.setValueAtTime(.0001, tt); g.gain.exponentialRampToValueAtTime(.035, tt + .02); g.gain.exponentialRampToValueAtTime(.0001, tt + .7);
          g.connect(out); g.connect(dl); osc(ARP[k % ARP.length], 'triangle', g, tt);
        }
        // batida: bumbo macio a 120 BPM e chimbal bem baixo nos contratempos, entrando aos poucos
        for (let k = 0, tt = t0 + 1.05; tt < t0 + dur - .2; k++, tt += .5) {
          const kv = Math.min(1, .45 + k * .08);
          const kg = a.createGain(); kg.gain.setValueAtTime(.0001, tt); kg.gain.exponentialRampToValueAtTime(.5 * kv, tt + .006); kg.gain.exponentialRampToValueAtTime(.0001, tt + .32); kg.connect(out);
          const ko = osc(130, 'sine', kg, tt); ko.frequency.setValueAtTime(130, tt); ko.frequency.exponentialRampToValueAtTime(42, tt + .16);
          if (k >= 2) {
            const h = a.createBufferSource(), hf = a.createBiquadFilter(), hg = a.createGain(), th = tt + .25;
            h.buffer = ruidoBuf; hf.type = 'bandpass'; hf.frequency.value = 4200; hf.Q.value = 1.2;
            hg.gain.setValueAtTime(.0001, th); hg.gain.exponentialRampToValueAtTime(.012 * kv, th + .004); hg.gain.exponentialRampToValueAtTime(.0001, th + .07);
            h.connect(hf); hf.connect(hg); hg.connect(out); h.start(th); h.stop(th + .1); nos.push(h);
          }
        }
      }
      const m = { out, lp, nos };
      ambAtual = m;
      setTimeout(() => { if (ambAtual === m) ambPara(1.2); }, (dur + 1.5) * 1000); // segurança: não fica tocando se algo der errado
    } catch {}
  }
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
  /* fio do trilho da habilidade: um zumbido elétrico que fica ligado enquanto o plugue é arrastado.
     Dois serrotes quase iguais + um quadrado uma oitava acima, num filtro que abre, com um tremor rápido
     (o "bzzz" de corrente) e um chiado por baixo. Quanto mais longe o plugue, mais agudo, mais aberto e
     mais forte (a corrente subindo), com estalos soltos. Soltar antes da tomada: a corrente cai (desce e some). */
  let fioOC = null;
  const fio = {
    inicia() {
      const a = audio(); if (!a || fioOC) return;
      try {
        const t = a.currentTime, g = a.createGain(), bp = a.createBiquadFilter(), trem = a.createGain(), lfo = a.createOscillator(), lfoG = a.createGain();
        bp.type = 'bandpass'; bp.Q.value = 3.5; bp.frequency.value = 700;
        lfo.type = 'square'; lfo.frequency.value = 22; lfoG.gain.value = .35; trem.gain.value = .65; lfo.connect(lfoG); lfoG.connect(trem.gain);
        const oscs = [[70, 'sawtooth'], [70.5, 'sawtooth'], [140, 'square']].map(([f, tipo]) => { const o = a.createOscillator(); o.type = tipo; o.frequency.value = f; o.connect(bp); o.start(t); return o; });
        const src = a.createBufferSource(), hp = a.createBiquadFilter(), ng = a.createGain();
        if (!ruidoBuf) { ruidoBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const x = ruidoBuf.getChannelData(0); for (let k = 0; k < x.length; k++) x[k] = Math.random() * 2 - 1; }
        src.buffer = ruidoBuf; src.loop = true; hp.type = 'bandpass'; hp.Q.value = .8; hp.frequency.value = 1500; ng.gain.value = .005;
        src.connect(hp); hp.connect(ng); ng.connect(g); src.start(t);
        bp.connect(trem); trem.connect(g);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.04, t + .06);
        g.connect(bus); lfo.start(t);
        fioOC = { oscs, g, bp, ng, lfo, src, base: [70, 70.5, 140], fim: setTimeout(() => fio.para(), 8000) };
      } catch {}
      // o plugue é agarrado: estalo seco
      ruido(.04, { vol: .04, de: 1400, q: 1.2, at: .003 }); nota(150, { d: .09, vol: .1, glide: .6, at: .004 });
    },
    ajusta(p) {
      const m = fioOC; if (!m || !ac) return;
      try {
        const t = ac.currentTime, k = 2 ** (p * .9); // sobe quase uma oitava (antes eram duas: ficava agudo demais)
        m.oscs.forEach((o, i) => o.frequency.setTargetAtTime(m.base[i] * k, t, .04));
        m.bp.frequency.setTargetAtTime(600 + p * 1300, t, .05);
        m.g.gain.setTargetAtTime(.04 + p * .045, t, .05);
        m.ng.gain.setTargetAtTime(.005 + p * .014, t, .05);
        m.lfo.frequency.setTargetAtTime(20 + p * 16, t, .05);
      } catch {}
      if (Math.random() < .15 + p * .25) ruido(.03, { vol: .012 + p * .02, de: 1300 + Math.random() * 1200, q: 1.4, at: .002 }); // faíscas soltas (no médio, sem chiar)
    },
    para(caiu) {
      const m = fioOC; fioOC = null; if (!m || !ac) return;
      clearTimeout(m.fim);
      try {
        const t = ac.currentTime, d = caiu ? .35 : .06;
        m.oscs.forEach((o) => { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(o.frequency.value, t); if (caiu) o.frequency.exponentialRampToValueAtTime(Math.max(20, o.frequency.value * .3), t + d); o.stop(t + d + .05); });
        m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(Math.max(.0001, m.g.gain.value), t); m.g.gain.exponentialRampToValueAtTime(.0001, t + d);
        m.lfo.stop(t + d + .05); m.src.stop(t + d + .05);
      } catch {}
    },
  };
  const SOM = {
    fio,
    /* entrada da fase, no tempo da animação (.monta, ~2 s):
       0s     o topo desce: sopro descendo e um baque macio quando ele assenta (0,35s);
       0,15s  a barra de pontos se desenha: um zíper que sobe;  0,3s+ as estrelas da barra acendem (plins);
       0,3s   as casas do tabuleiro aparecem em onda: um sopro que cresce;
       1,1s+  as peças caem e quicam: chuva de "tocs" com um corpo grave;
       1,1s+  o trilho e os poderes sobem: bolhas que sobem de tom (baixinho) */
    montaFase: () => {
      ruido(.45, { vol: .05, de: 1800, ate: 350, tipo: 'lowpass', q: .8, at: .12 });
      nota(98, { d: .22, vol: .12, glide: .7, at: .008, quando: .35 });
      nota(196, { d: .62, tipo: 'triangle', vol: .022, glide: 2, corte: 1500, at: .1, quando: .15 });
      ruido(.6, { vol: .02, de: 600, ate: 1800, q: 4, at: .1, quando: .15 });
      [392, 440, 523, 587, 659].forEach((f, k) => nota(f, { d: .28, tipo: 'triangle', vol: .028, at: .006, quando: .32 + k * .07, corte: 2400 }));
      ruido(.55, { vol: .035, de: 350, ate: 1200, q: 1.6, at: .25, quando: .3 });
      [0, .05, .11, .16, .22, .27, .33, .38].forEach((q, k) => ruido(.05, { vol: .03 - k * .002, de: 1000 + (k % 3) * 220, q: 1.4, at: .004, quando: 1.12 + q }));
      nota(110, { d: .3, vol: .08, glide: .75, at: .01, quando: 1.2 });
      [262, 330, 392, 523].forEach((f, k) => nota(f, { d: .14, vol: .02, glide: 1.25, at: .008, quando: 1.12 + k * .1, corte: 1800 }));
    },
    /* nome da fase entrando no meio do tabuleiro: um sopro rápido e um acorde de abertura */
    faseNome: () => {
      ruido(.3, { vol: .05, de: 400, ate: 1600, q: .9, at: .12 });
      nota(131, { d: .5, vol: .1, at: .01, quando: .12 });
      [262, 330, 392].forEach((f, k) => nota(f, { d: .6, tipo: 'triangle', vol: .045, at: .015, quando: .12 + k * .05, corte: 2200 }));
      nota(523, { d: .5, vol: .02, at: .03, quando: .26 });
    },
    /* cada 10% do trilho: um tique grave e curto que sobe meio tom */
    passo: (q) => nota(196 * 2 ** (q / 12), { d: .07, tipo: 'triangle', vol: .03, corte: 1800, at: .004 }),
    /* o plugue entra na tomada: um "toc" grave e macio do encaixe, a energia subindo rapidinho
       (um sopro e um serrote abafado) e um acorde quente de "ligado", tudo com ataque suave (sem estalo) */
    plugue: () => {
      nota(120, { d: .14, vol: .13, glide: .7, at: .008 }); ruido(.06, { vol: .025, de: 900, q: 1.2, at: .006 });
      ruido(.32, { vol: .04, de: 300, ate: 1300, q: 1, at: .18 });
      nota(130, { d: .3, tipo: 'sawtooth', vol: .03, glide: 2, corte: 1100, at: .16 });
      nota(65, { d: .7, vol: .13, at: .03, quando: .14 });
      [196, 262, 330, 392].forEach((f, k) => nota(f, { d: .85, tipo: 'triangle', vol: .04, at: .03, quando: .14 + k * .03, corte: 2000 }));
      nota(784, { d: .7, vol: .012, at: .08, quando: .2 });
    },
    ui: () => { nota(392, { d: .09, tipo: 'triangle', vol: .07, glide: .7, corte: 3200 }); nota(196, { d: .06, vol: .04, glide: .7 }); clique(.025, 3000); },
    abre: () => { nota(196, { d: .45, vol: .07, at: .04 }); nota(294, { d: .45, vol: .05, at: .05, quando: .05 }); ruido(.3, { vol: .04, de: 300, ate: 1400, at: .12 }); },
    fecha: () => { nota(262, { d: .18, tipo: 'triangle', vol: .06, glide: .7, corte: 1200 }); },
    nivel: () => { nota(147, { d: .26, vol: .16, glide: 1.5 }); nota(294, { d: .18, tipo: 'triangle', vol: .05, quando: .06, corte: 1400 }); },
    entrar: () => { ruido(.55, { vol: .09, de: 220, ate: 1800, at: .2 }); [196, 247, 294, 392].forEach((f, k) => nota(f, { d: .5, tipo: 'triangle', vol: .06, quando: .12 + k * .06, corte: 1600 })); },
    troca: () => { ruido(.13, { vol: .045, de: 500, ate: 1700, q: 1.2 }); nota(392, { d: .12, vol: .045, glide: 1.25, at: .006 }); nota(196, { d: .09, tipo: 'triangle', vol: .035, glide: 1.2 }); ruido(.03, { vol: .015, de: 1800, q: 1.2, at: .003, quando: .01 }); },
    erro: () => { nota(247, { d: .15, tipo: 'triangle', vol: .09, corte: 2400 }); nota(247, { d: .12, tipo: 'square', vol: .015, corte: 1800 }); nota(185, { d: .2, tipo: 'triangle', vol: .09, quando: .11, corte: 2000 }); nota(185, { d: .16, tipo: 'square', vol: .015, quando: .11, corte: 1500 }); },
    pop: (n) => {
      const a = audio(); if (!a) return;
      const agora = a.currentTime; if (agora - popT < .045) return; popT = agora;
      const f = POP[Math.min(Math.max(n - 1, 0), POP.length - 1)];
      let g; try { g = a.createGain(); g.gain.value = 1; g.connect(bus); } catch { return; }
      if (popUlt) try { popUlt.gain.setTargetAtTime(.0001, agora, .04); } catch {}
      popUlt = g; setTimeout(() => { if (popUlt === g) popUlt = null; try { g.disconnect(); } catch {} }, 700);
      nota(f, { d: .36, vol: .11, at: .007, dest: g });                                   // corpo
      nota(f / 2, { d: .16, vol: .07, glide: .8, at: .006, dest: g });                    // peso
      nota(f * 2, { d: .18, tipo: 'triangle', vol: .026, corte: 2800, at: .008, dest: g }); // brilho, sem chiar
      ruido(.045, { vol: .022, de: 1600, q: 1.3, at: .004, dest: g });                    // "toc" do ataque
    },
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
    /* Hall da Fama: tique da contagem de bytes (sobe de altura), o "plim" de quando 1024 bytes formam 1 KB
       e a fanfarra de quando o armazenamento sobe de unidade */
    tique: (k) => { nota(523 * 2 ** ((k % 12) / 12), { d: .05, tipo: 'triangle', vol: .022, corte: 3200, at: .002 }); },
    kb: (k) => { [784, 1047, 1319].forEach((f, i) => nota(f * 2 ** (Math.min(k, 4) / 24), { d: .32, vol: .06, quando: i * .06, at: .004 })); ruido(.12, { vol: .03, de: 2400, tipo: 'highpass', at: .003 }); },
    sobe: () => { nota(98, { d: .5, vol: .2, glide: .5, at: .004 }); ruido(.4, { vol: .08, de: 300, ate: 3600, q: 1, at: .05 }); [523, 659, 784, 1047, 1319].forEach((f, k) => nota(f, { d: .55, tipo: 'triangle', vol: .055, quando: .08 + k * .07, corte: 3000 })); },
    /* entrada do OVERCLOCK, no tempo da animação da logo:
       0s     a máquina "carrega": serrote subindo e um chiado que sobe junto;
       0,42s  a logo bate na tela (com o clarão): impacto grave + acorde de força brilhante;
       0,7s   o MATCH salta: um zap subindo;  0,8s  as peças entram: brilhos;
       1,1s   estalos elétricos dos raios */
    /* TURBO: o botão liga (clique de chave), o motor gira subindo e dá a arrancada */
    turbo: () => {
      clique(.05, 2600); nota(98, { d: .1, tipo: 'square', vol: .03, corte: 900 });
      nota(110, { d: .6, tipo: 'sawtooth', vol: .05, glide: 5, corte: 1800, at: .05, quando: .05 });
      ruido(.55, { vol: .07, de: 400, ate: 5000, q: 1.4, at: .4, quando: .05 });
      nota(55, { d: .6, vol: .22, glide: .5, at: .005, quando: .6 });
      ruido(.5, { vol: .16, de: 3000, ate: 200, tipo: 'lowpass', q: .7, at: .004, quando: .6 });
      [262, 330, 392, 523].forEach((f, k) => nota(f, { d: .9, tipo: 'triangle', vol: .045, at: .02, quando: .62 + k * .04, corte: 2400 }));
    },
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
  /* vibração: no Android usa navigator.vibrate (navegador e app). O iPhone não tem vibrate no Safari, mas a
     partir do iOS 18 o interruptor nativo (<input switch>) dá um toque do sistema ao ser acionado: cada pulso
     vira um toque desses (no máximo um a cada 45 ms). Dá para desligar em Pausa → Vibração. */
  let vibOn = true; try { vibOn = localStorage.getItem('cd-vib') !== '0'; } catch {}
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let toqueT = 0;
  const toqueIOS = () => {
    const n = performance.now(); if (n - toqueT < 45) return; toqueT = n;
    try { const l = document.createElement('label'), i = document.createElement('input'); l.setAttribute('aria-hidden', 'true'); l.style.display = 'none'; i.type = 'checkbox'; i.setAttribute('switch', ''); l.appendChild(i); document.head.appendChild(l); l.click(); l.remove(); } catch {}
  };
  const vibra = (ms) => {
    if (!vibOn) return;
    if (!IOS) { try { navigator.vibrate?.(ms); } catch {} return; }
    const pulsos = Array.isArray(ms) ? ms.filter((_, k) => k % 2 === 0) : [ms];
    const quando = pulsos.length === 1 && pulsos[0] >= 40 ? [0, 90] : pulsos.map((_, k) => k * 90); // vibração longa = dois toques
    quando.forEach((d) => (d ? setTimeout(toqueIOS, d) : toqueIOS()));
  };
  const vibTxt = () => `<i class="oc-som-ic">${ico('vib')}</i><span>Vibração<small>${vibOn ? 'ligada' : 'desligada'}</small></span><b class="oc-tog${vibOn ? ' on' : ''}"><i></i></b>`;
  const ligaVib = (m) => m.querySelector('[data-a="vib"]')?.addEventListener('click', (e) => { vibOn = !vibOn; try { localStorage.setItem('cd-vib', vibOn ? '1' : '0'); } catch {} e.currentTarget.innerHTML = vibTxt(); vibra(30); });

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
    /* economia: animações que repetem para sempre (brilhos, raios, enfeites do mapa, Hall da Fama, elenco)
       ficam pausadas enquanto estão fora da tela e voltam quando aparecem. Um olhar a cada 2,5 s pega
       os elementos novos de cada tela; a logo (SVG) também para as animações dela quando sai da tela. */
    if (window.IntersectionObserver) {
      const vistos = new Set();
      /* pausa SÓ as animações infinitas (nunca as de entrada). Quem é observado é o BLOCO onde a animação está
         (o pai), não o elemento que se mexe: uma peça que voa até a borda, pausada lá fora, nunca mais voltava;
         e um banner que desce de cima, pausado antes de entrar, ficava sumido */
      const filhos = new Map(); // bloco observado -> elementos com animação infinita dentro dele
      const SEM_PAUSA = '.cd-sm, .cd-lbar, .vt-s, .vt-bar, .hfr-st, .hfr-stars, .cd-nst, .lv-stars, .rs-rank, .lv-rank, .ocw-pip, .mh-e, .ocp-st, .hf-tab-i, [class*="estrela"], [class*="star"]';
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        const el = e.target, fora = !e.isIntersecting;
        if (el.tagName === 'svg' && el.pauseAnimations) { if (fora) el.pauseAnimations(); else el.unpauseAnimations(); return; }
        (filhos.get(el) || []).forEach((f) => f.getAnimations({ subtree: true }).forEach((an) => {
          if (an.effect?.target !== f || an.effect.getTiming().iterations !== Infinity) return;
          if (fora) { if (an.playState === 'running') an.pause(); } else if (an.playState === 'paused') an.play();
        }));
      }), { rootMargin: '60px' });
      const olha = () => {
        if (!root.isConnected) { clearInterval(tOlha); io.disconnect(); vistos.clear(); filhos.clear(); return; }
        filhos.forEach((lista, b) => { if (!b.isConnected) { io.unobserve(b); filhos.delete(b); } });
        vistos.forEach((el) => { if (!el.isConnected) vistos.delete(el); });
        root.getAnimations?.({ subtree: true }).forEach((an) => {
          const el = an.effect?.target;
          if (!el || vistos.has(el) || an.effect.getTiming().iterations !== Infinity) return;
          vistos.add(el);
          if (el.closest(SEM_PAUSA)) return; // estrelas e seus brilhos nunca pausam (travavam ao voltar para a tela)
          const b = an.effect.pseudoElement ? el : (el.parentElement || el); // ::before/::after não movem o próprio elemento: dá para olhar ele mesmo
          if (!filhos.has(b)) { filhos.set(b, []); io.observe(b); }
          filhos.get(b).push(el);
        });
        root.querySelectorAll('.oc-logo2 svg').forEach((el) => { if (!vistos.has(el)) { vistos.add(el); io.observe(el); } });
      };
      const tOlha = setInterval(olha, 2500); setTimeout(olha, 900);
    }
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
    const sair = () => { vivo = false; calado = false; timers.forEach(clearTimeout); clearInterval(tickVidas); SOM.motor(false); musicaPara(); ambPara(.4); document.removeEventListener('visibilitychange', visivel); document.body.classList.remove('cd-open'); jogo?.stop(); if (!location.hash.startsWith('#informatica/jogo-') && topoOriginal) { if (meta && topoOriginal.meta) meta.content = topoOriginal.meta; document.documentElement.style.backgroundColor = topoOriginal.bg; topoOriginal = null; } };
    window.addEventListener('hashchange', sair, { once: true });
    /* gesto de voltar do celular (deslizar da borda da tela / botão voltar do Android) durante a partida:
       ao começar uma fase entra uma "guarda" no histórico (mesmo endereço). Se o gesto acontece no meio da
       partida, a guarda é posta de volta e nada acontece: o gesto fica bloqueado. Para sair, só pela Pausa → Mapa
       (que pergunta "Desistir?"). Fora da partida (mapa, resultado) o gesto passa direto, como antes. */
    let partidaAtiva = null, naGuarda = history.state?.oc === 'partida';
    const armaGuarda = () => { if (history.state?.oc !== 'partida') history.pushState({ ...(history.state || {}), oc: 'partida' }, '', location.href); naGuarda = true; };
    const naVolta = () => {
      const estava = naGuarda; naGuarda = history.state?.oc === 'partida';
      if (!estava || naGuarda || !vivo) return;
      if (partidaAtiva?.ativa()) armaGuarda(); // bloqueado: continua na partida
      else history.back(); // a guarda sobrou de uma partida que já acabou: completa o "voltar" que a pessoa queria
    };
    window.addEventListener('popstate', naVolta);
    window.addEventListener('hashchange', () => window.removeEventListener('popstate', naVolta), { once: true });
    const saldo = () => window.HC_cash?.get().saldo || 0;
    const prog = () => J.progresso(COD).f;
    const liberada = () => { const f = prog(); let n = 1; while (n <= FASES.length && f[n]) n++; return Math.min(n, FASES.length); };
    const totalEstrelas = () => Object.values(prog()).reduce((s, v) => s + starsOf(v), 0);
    let jogo = null;
    /* Ordem de Serviço (mini evento em Arquivos, curso/jogos/combo-os.js): o resultado da última partida fica
       guardado aqui até o mapa abrir e mostrar a ordem enchendo acima da barra de baixo */
    const OS = window.HC_comboOS || null;
    let osFeedback = null;
    let HM = null; // Missão do Hall: último estado lido do servidor (fica aqui em cima porque o osDot usa)
    const osDot = () => document.querySelectorAll('.cd-dock [data-d="arquivos"]').forEach((b) => b.classList.toggle('alerta', !!OS?.pronto() || !!(HM && !HM.semScript && HM.feitas >= HM.pede)));
    OS?.carregar().then(() => vivo && osDot());
    /* Hall da Fama: o último estado guardado neste aparelho (o mapa abre na hora) e, logo depois, o do Supabase.
       HST.ok = o script 42 já está no Supabase; sem ele o bloco não aparece no mapa */
    let HST = J.hall?.local(COD) || { ok: false, bytes: 0, visto: false };
    /* jornada infinita: as Fases Infinitas encadeadas sem sair da partida (n = fase da jornada, bytes = ganhos nela) */
    let jornada = { n: 0, bytes: 0 };
    const heroiJornada = () => { const P = window.HC_loja?.equipped?.('personagem'); return P?.img ? P : window.HC_loja?.find?.('p-renan') || null; };
    const hallBusca = () => (J.hall ? J.hall.estado(COD).then((h) => (HST = h), () => HST) : Promise.resolve(HST));
    hallBusca();
    const hallAberto = () => !!prog()[FASES.length]; // concluiu a última fase publicada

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
    /* logo "Overclock Match" (SVG, desenhada em referencias/logo-overclock/propostas.html):
       OVERCLOCK cromado (azul em cima, esquentando para laranja embaixo) dentro de uma moldura de processador
       com borda laranja e pinos dourados; luzes entram pelos pinos de cima e da esquerda; dois tubos levam um
       fluido laranja até o chip MATCH, que brilha ao recebê-lo. Fonte Russo One guardada no site (combo.css).
       Gráficos em "Baixa": a mesma logo, parada (sem as animações nem os brilhos que andam).
       Leve para o celular: nenhum desfoque (os brilhos são contornos transparentes) e só 6 luzes andando. */
    let ocLogoN = 0;
    /* contornos de "OVERCLOCK" (62 px, de x 44 a 374, base 118) e "MATCH" (30 px, centrado em 204, base 189), gerados da fonte */
    const OC_D = 'M71.8 86.4Q71.8 82.7 68.5 82.7H59.3Q56 82.7 56 86.4V106.2Q56 109.9 59.3 109.9H68.5Q71.8 109.9 71.8 106.2ZM81.6 106.2Q81.6 112.7 79 115.7Q76.4 118.6 70.7 118.6H57.1Q51.4 118.6 48.8 115.7Q46.2 112.7 46.2 106.2V86.4Q46.2 79.9 48.8 76.9Q51.4 74 57.1 74H70.7Q76.4 74 79 76.9Q81.6 79.9 81.6 86.4ZM103.1 105 112.4 74.6H123L108.6 118H97.7L83.2 74.6H93.9ZM156 118H125.7V74.6H156V83.3H135.5V91.7H151.6V100.3H135.5V109.3H156ZM160.3 74.6H183.2Q188.9 74.6 191.5 77.5Q194.1 80.5 194.1 87V92.6Q194.1 97.7 192.6 100.6Q191.1 103.4 187.9 104.4L194.7 118H184L177.8 105H170.1V118H160.3ZM184.3 87Q184.3 83.3 181 83.3H170.1V96.3H181Q184.3 96.3 184.3 92.6ZM229 117.4Q216.8 118.6 208.8 118.6Q203.5 118.6 201 115.8Q198.5 112.9 198.5 106.8V87Q198.5 80.5 201.1 77.5Q203.7 74.6 209.4 74.6H229V83.3H211.6Q208.3 83.3 208.3 87V106.8Q208.3 108.3 209 109.1Q209.8 109.9 210.9 109.9Q212.1 109.9 213.4 109.9Q214.8 109.9 216.2 109.8Q217.7 109.8 219.2 109.7Q220.7 109.6 223.1 109.4Q225.5 109.3 229 109ZM243.2 109.3H263.1V118H233.4V74.6H243.2ZM291.4 86.4Q291.4 82.7 288.1 82.7H278.9Q275.6 82.7 275.6 86.4V106.2Q275.6 109.9 278.9 109.9H288.1Q291.4 109.9 291.4 106.2ZM301.2 106.2Q301.2 112.7 298.6 115.7Q296 118.6 290.3 118.6H276.7Q271 118.6 268.4 115.7Q265.8 112.7 265.8 106.2V86.4Q265.8 79.9 268.4 76.9Q271 74 276.7 74H290.3Q296 74 298.6 76.9Q301.2 79.9 301.2 86.4ZM336.1 117.4Q323.9 118.6 315.9 118.6Q310.6 118.6 308.1 115.8Q305.6 112.9 305.6 106.8V87Q305.6 80.5 308.1 77.5Q310.7 74.6 316.5 74.6H336.1V83.3H318.6Q315.4 83.3 315.4 87V106.8Q315.4 108.3 316.1 109.1Q316.8 109.9 318 109.9Q319.1 109.9 320.5 109.9Q321.9 109.9 323.3 109.8Q324.8 109.8 326.3 109.7Q327.8 109.6 330.2 109.4Q332.5 109.3 336.1 109ZM350.2 118H340.4V74.6H350.2V91.7H355.1L363.6 74.6H374L363.3 96L373.9 118H363.6L355.1 100.3H350.2Z';
    const MT_D = 'M164.2 177.3 159.3 184.8H154.4L149.4 177.3V189H143.1V168H149.8L156.8 179.1L163.9 168H170.6V189H164.2ZM179.2 189H172.3L181.7 168H188.7L198 189H191.2L189.6 185.2H180.8ZM182.4 181.3H188L185.2 174.3ZM211.7 189H205.4V172.2H198V168H219.1V172.2H211.7ZM240.6 188.7Q232.8 189.3 227.6 189.3Q224.1 189.3 222.5 187.9Q220.9 186.5 220.9 183.6V174Q220.9 170.8 222.6 169.4Q224.2 168 227.9 168H240.6V172.2H229.3Q227.2 172.2 227.2 174V183.6Q227.2 184.3 227.7 184.7Q228.2 185.1 228.9 185.1Q229.7 185.1 230.5 185.1Q231.4 185.1 232.4 185Q233.3 185 234.3 185Q235.3 184.9 236.8 184.9Q238.3 184.8 240.6 184.7ZM264.9 189H258.6V180.4H249.8V189H243.4V168H249.8V176.2H258.6V168H264.9Z';
    const logoOC = (big) => {
      const u = `ocl${++ocLogoN}-`, vivo = !window.HC_comboPixi?.baixa?.();
      const A = (s) => (vivo ? s : '');
      const tubos = [['M95 144 V154.5 l13.5 13.5 H229', 151, 0], ['M71 144 V176 l10 10 H229', 195, .25]].map(([d, len, at]) => `
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d="${d}" stroke="#ff7a00" stroke-opacity=".28" stroke-width="17" stroke-dasharray="${len} ${len}" stroke-dashoffset="${vivo ? len : 0}">${A(`<animate attributeName="stroke-dashoffset" from="${len}" to="0" dur="1.3s" begin="${at}s" fill="freeze"/>`)}</path>
          <path d="${d}" stroke="#0a0626" stroke-width="11"/><path d="${d}" stroke="#2a1660" stroke-width="7.5"/>
          <path d="${d}" stroke="#ff7a00" stroke-width="5" stroke-dasharray="${len} ${len}" stroke-dashoffset="${vivo ? len : 0}">${A(`<animate attributeName="stroke-dashoffset" from="${len}" to="0" dur="1.3s" begin="${at}s" fill="freeze"/>`)}</path>
          <g opacity="${vivo ? 0 : 1}">${A(`<animate attributeName="opacity" from="0" to="1" dur=".3s" begin="${at + 1.2}s" fill="freeze"/>`)}
            <path d="${d}" stroke="#ffd36b" stroke-width="2.6" stroke-dasharray="9 15">${A('<animate attributeName="stroke-dashoffset" values="0;-24" dur=".45s" repeatCount="indefinite"/>')}</path>
            <path d="${d}" stroke="#fff" stroke-width="1.8" stroke-dasharray="0.1 37" opacity=".9">${A('<animate attributeName="stroke-dashoffset" values="0;-37.1" dur=".6s" repeatCount="indefinite"/>')}</path>
          </g>
          <path d="${d}" stroke="#fff" stroke-opacity=".28" stroke-width="1" transform="translate(0 -1.6)"/>
        </g>`).join('');
      const pinos = Array.from({ length: 14 }, (_, i) => `<rect x="${44 + i * 24}" y="52" width="6" height="10" rx="1.5"/><rect x="${44 + i * 24}" y="134" width="6" height="10" rx="1.5"/>`).join('')
        + Array.from({ length: 5 }, (_, i) => `<rect x="20" y="${70 + i * 11}" width="10" height="6" rx="1.5"/><rect x="386" y="${70 + i * 11}" width="10" height="6" rx="1.5"/>`).join('');
      /* trilhas finas chegando nos pinos de cima e da esquerda; com animação, uma luz corre por elas e o pino acende */
      const LUZES = ['t1', 't4', 't7', 't10', 't13', 'l2']; // só estes pinos recebem a luz andando (leve para o celular)
      const energia = [...Array.from({ length: 14 }, (_, i) => ['t', i]), ...Array.from({ length: 5 }, (_, i) => ['l', i])].map(([lado, i]) => {
        const j = LUZES.indexOf(lado + i), b = (j * .4).toFixed(2), d = '2.4s', t = lado === 't';
        const c = t ? 47 + i * 24 : 73 + i * 11, ini = t ? 40 - (i % 2) * 6 : 6 + (i % 2) * 6, fim = t ? 52 : 20;
        const trilha = `<path d="${t ? `M${c} ${ini} V${fim}` : `M${ini} ${c} H${fim}`}" stroke="#38e1ff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>
          <circle r="2" fill="#38e1ff" opacity=".6" cx="${t ? c : ini}" cy="${t ? ini : c}"/>`;
        if (!vivo || j < 0) return trilha;
        const pino = t ? `<rect x="${c - 5}" y="50" width="10" height="14" rx="3" opacity=".35"/><rect x="${c - 3}" y="52" width="6" height="10" rx="1.5"/>` : `<rect x="18" y="${c - 5}" width="14" height="10" rx="3" opacity=".35"/><rect x="20" y="${c - 3}" width="10" height="6" rx="1.5"/>`;
        return `${trilha}
          <g opacity="0"><circle r="4.5" cx="${t ? c : ini}" cy="${t ? ini : c}" fill="#38e1ff" opacity=".35"/><circle r="2.2" cx="${t ? c : ini}" cy="${t ? ini : c}" fill="#fff"/>
            <animateTransform attributeName="transform" type="translate" values="0 0;${t ? `0 ${fim - ini}` : `${fim - ini} 0`};${t ? `0 ${fim - ini}` : `${fim - ini} 0`}" keyTimes="0;.4;1" dur="${d}" begin="${b}s" repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.08;.38;.42;1" dur="${d}" begin="${b}s" repeatCount="indefinite"/>
          </g>
          <g fill="#7ff0ff" opacity="0">${pino}<animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.37;.44;.7;1" dur="${d}" begin="${b}s" repeatCount="indefinite"/></g>`;
      }).join('');
      /* o degradê cromado usa as coordenadas da logo (userSpaceOnUse), não a caixa do texto: no Safari do iPhone a caixa
         era medida antes de esticar o texto (textLength), e o "K" ficava fora dela, sem o degradê (parecia apagado) */
      /* as letras são desenhos fixos (contornos da fonte Russo One já esticados na largura da placa), não texto:
         o Safari do iPhone errava o esticamento do texto (textLength) e o "K" de OVERCLOCK sumia, ficando só o fundo */
      const L = (extra) => `<path d="${OC_D}" ${extra}/>`;
      return `
        <div class="oc-logo oc-logo2${big ? ' big' : ''}" role="img" aria-label="Overclock Match">
          <svg viewBox="-6 24 416 196" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="${u}c" gradientUnits="userSpaceOnUse" x1="0" y1="61" x2="0" y2="135.4"><stop offset="0" stop-color="#fff"/><stop offset=".36" stop-color="#cdf3ff"/><stop offset=".5" stop-color="#7cc8ff"/><stop offset=".51" stop-color="#3b5bff"/><stop offset=".66" stop-color="#7a3df0"/><stop offset=".8" stop-color="#ff5a3c"/><stop offset="1" stop-color="#ffad2e"/></linearGradient>
              <linearGradient id="${u}gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".5" stop-color="#ffd24a"/><stop offset=".51" stop-color="#f5a10f"/><stop offset="1" stop-color="#ffcf4d"/></linearGradient>
              <linearGradient id="${u}hot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".3" stop-color="#ffc233"/><stop offset=".5" stop-color="#ff9a00"/><stop offset=".51" stop-color="#ff6a00"/><stop offset="1" stop-color="#ff4d00"/></linearGradient>
              <linearGradient id="${u}hotT" gradientUnits="userSpaceOnUse" x1="0" y1="161.1" x2="0" y2="197.1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".3" stop-color="#ffc233"/><stop offset=".5" stop-color="#ff9a00"/><stop offset=".51" stop-color="#ff6a00"/><stop offset="1" stop-color="#ff4d00"/></linearGradient>
              <linearGradient id="${u}chip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1460"/><stop offset="1" stop-color="#140934"/></linearGradient>
              <radialGradient id="${u}nucleo"><stop offset="0" stop-color="#ff7a2f"/><stop offset=".55" stop-color="#ff5a3c" stop-opacity=".45"/><stop offset="1" stop-color="#ff5a3c" stop-opacity="0"/></radialGradient>
            </defs>
            <g transform="rotate(-3 200 115)"><g transform="translate(200 120) skewX(-8) translate(-200 -120)" font-family="'HC Russo One', 'Russo One', sans-serif" font-size="62" stroke-linejoin="round">
              ${tubos}
              <g fill="url(#${u}gold)" stroke="#0a0626" stroke-width="1.5"><rect x="221" y="162" width="10" height="12" rx="2"/><rect x="221" y="180" width="10" height="12" rx="2"/></g>
              <rect x="30" y="60" width="356" height="74" rx="14" fill="none" stroke="#38e1ff" stroke-opacity=".12" stroke-width="22"/><rect x="30" y="60" width="356" height="74" rx="14" fill="none" stroke="#38e1ff" stroke-opacity=".2" stroke-width="12"/>
              <g fill="url(#${u}gold)" stroke="#0a0626" stroke-width="1.4">${pinos}</g>
              ${energia}
              <rect x="30" y="60" width="356" height="74" rx="14" fill="#0a0626" stroke="#0a0626" stroke-width="10" transform="translate(0 7)"/>
              <rect x="30" y="60" width="356" height="74" rx="14" fill="#0a0626" stroke="#0a0626" stroke-width="10"/>
              <rect x="30" y="60" width="356" height="74" rx="14" fill="url(#${u}chip)" stroke="url(#${u}hot)" stroke-width="7.5"/>
              <rect x="38" y="68" width="340" height="58" rx="8" fill="none" stroke="#ffd24a" stroke-opacity=".45" stroke-width="1.2"/>
              <circle cx="44" cy="74" r="2.2" fill="#ffd24a"/>
              <ellipse cx="208" cy="97" rx="160" ry="32" fill="url(#${u}nucleo)" opacity=".45">${A('<animate attributeName="opacity" values=".25;.6;.25" dur="1.6s" repeatCount="indefinite"/>')}</ellipse>
              ${L('fill="#0a0626" stroke="#0a0626" stroke-width="10" transform="translate(0 6)"')}
              ${L('fill="#0a0626" stroke="#0a0626" stroke-width="8"')}
              ${L('fill="#b2340f" transform="translate(0 5)"')}
              ${L(`fill="url(#${u}c)"`)}
              ${L('fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"')}
              <g class="ocl-match"><g transform="translate(107 0)">
                <g fill="url(#${u}gold)" stroke="#0a0626" stroke-width="1.5">${Array.from({ length: 7 }, (_, i) => `<rect x="${142 + i * 20}" y="142" width="8" height="12" rx="2"/><rect x="${142 + i * 20}" y="198" width="8" height="12" rx="2"/>`).join('')}</g>
                <g fill="none" stroke="#ff7a00" opacity="${vivo ? 0 : .5}"><rect x="122" y="150" width="164" height="52" rx="10" stroke-width="26" stroke-opacity=".12"/><rect x="122" y="150" width="164" height="52" rx="10" stroke-width="16" stroke-opacity=".18"/><rect x="122" y="150" width="164" height="52" rx="10" stroke-width="8" stroke-opacity=".3"/>${A('<animate attributeName="opacity" from="0" to=".45" dur=".6s" begin="1.4s" fill="freeze"/><animate attributeName="opacity" values=".45;1;.45" keyTimes="0;.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" dur="2.4s" begin="2s" repeatCount="indefinite"/>')}</g>
                <rect x="122" y="150" width="164" height="52" rx="10" fill="#0a0626" transform="translate(0 6)"/>
                <rect x="122" y="150" width="164" height="52" rx="10" fill="url(#${u}chip)" stroke="#0a0626" stroke-width="4"/>
                <rect x="128" y="156" width="152" height="40" rx="7" fill="none" stroke="#ffd24a" stroke-opacity=".7" stroke-width="1.5"/>
                <circle cx="136" cy="164" r="2.6" fill="#ffd24a"/>
                <path d="${MT_D}" fill="url(#${u}hotT)" stroke="#0a0626" stroke-width="5" paint-order="stroke"/>
              </g></g>
            </g></g>
          </svg>
        </div>`;
    };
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
    /* na fase, o cartão do saldo mostra os 7 prêmios da partida (5 estrelas, Megastar e Ultrastar) com o valor de cada um */
    const trilhaHTML = () => `<span class="ocw-trilha" aria-label="Prêmios da fase">${[0, 1, 2, 3, 4, 'super', 'mega'].map((k) => {
      const img = k === 'super' ? 'megastar' : k === 'mega' ? 'ultrastar' : 'amarela', v = k === 'super' ? SUPERSTAR : k === 'mega' ? MEGASTAR : POR_ESTRELA;
      return `<i class="ocw-pip${typeof k === 'string' ? ' rk' : ''}" data-k="${k}" title="+${fmtC(v)}"><img src="assets/estrelas/estrela-${img}.png?v=2" alt=""></i>`;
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
      const imgs = ['estrela-vazia', 'estrela-amarela', 'estrela-megastar', 'estrela-ultrastar', 'titulo-megastar', 'titulo-ultrastar', 'selo-megastar', 'selo-ultrastar'].map((n) => `assets/estrelas/${n}.png?v=${n.startsWith('selo') ? 3 : 2}`).concat(COIN);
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
    const ELENCO = ['p-lia', 'p-renan', 'p-glitch']; // Lia Touch à esquerda, Renan no meio, o robô Glitch à direita
    const ELENCO_HALL = ['p-theo', 'p-lia', 'p-nova']; // Hall da Fama: a Lia Touch no meio, Theo VR e Nova Pixel dos lados
    const elencoHTML = (ids = ELENCO) => {
      const ps = ids.map((id) => window.HC_loja?.find?.(id)).filter(Boolean);
      if (ps.length < 3) return '';
      return `<div class="oc-elenco" aria-hidden="true" style="--c0:${ps[0].cores[0]};--c1:${ps[1].cores[0]};--c2:${ps[2].cores[0]}">
          <i class="oce-raios"></i><i class="oce-luz"></i>
          ${ps.map((p, k) => `<span class="oce-p p${k}"><img src="${p.img}" alt="" draggable="false"></span>`).join('')}
          <i class="oce-sp s1"></i><i class="oce-sp s2"></i><i class="oce-sp s3"></i><i class="oce-sp s4"></i>
        </div>`;
    };
    function menu() {
      musicaToca('menu');
      /* topo: o cartão do perfil/saldo vira um banner de ponta a ponta, igual ao das fases (nas cores do
         personagem equipado; sem nenhum, nas do Renan, que fica no meio do elenco) */
      const corTopo = (window.HC_loja?.equipped?.('personagem') || window.HC_loja?.find?.('p-renan'))?.cores || ['#a855f7', '#6d28d9'];
      const s = tela(`
        ${cenario(8)}
        <div class="oc-topo">
          ${swapHTML(false)}
          <button type="button" class="oc-aba" aria-expanded="false" aria-label="Mostrar perfil e saldo"><span class="oc-aba-t"><b>Veja seu perfil</b><b>Fechar</b></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        </div>
        <a class="cd-ib oc-exit" href="#informatica/cursos" aria-label="Sair do jogo">${ico('x')}</a>
        <div class="cd-menu">
          ${elencoHTML()}
          <div class="oce-logo">${logoOC(true)}</div>
          <button type="button" class="cd-btn big oc-play" data-a="jogar"><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">JOGAR</span></button>
          <div class="cd-menu-row">
            <button type="button" class="cd-btn soft oc-sec" data-a="ajuda">${ico('ajuda')}Como jogar</button>
            <button type="button" class="cd-btn soft oc-sec oc-loja" data-a="loja">${ico('loja')}Loja</button>
            <button type="button" class="cd-btn soft sq oc-sec" data-a="som" aria-label="Som e volume">${ico(somOn ? 'som' : 'mudo')}</button>
          </div>
        </div>`, 'cd-s-menu');
      s.style.setProperty('--h1', corTopo[0]); s.style.setProperty('--h2', corTopo[1] || corTopo[0]);
      ligaSwap(s.querySelector('.oc-swap'));
      ligaAba(s.querySelector('.oc-topo'));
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
    /* tela inicial: o banner do perfil/saldo fica recolhido lá em cima (só a aba aparece) para não cobrir os
       personagens. Tocar na aba abre/fecha; também dá para puxar a aba para baixo (abrir) ou o banner para cima (fechar).
       Aberto, ele fecha sozinho depois de 8 s sem toque. */
    function ligaAba(topo) {
      if (!topo) return;
      const aba = topo.querySelector('.oc-aba');
      let aberto = false, tFecha = 0, y0 = null, arrastou = false;
      const poe = (v) => {
        aberto = v; topo.classList.toggle('aberto', v); aba.setAttribute('aria-expanded', String(v));
        aba.setAttribute('aria-label', v ? 'Esconder perfil e saldo' : 'Mostrar perfil e saldo');
        clearTimeout(tFecha); if (v) tFecha = setTimeout(() => topo.isConnected && poe(false), 8000);
      };
      aba.addEventListener('click', () => { if (arrastou) { arrastou = false; return; } SOM.abre?.(); poe(!aberto); });
      // o movimento é ouvido na janela (o dedo sai logo da aba); sem capturar o toque, para os cliques continuarem normais
      const move = (e) => {
        if (y0 === null) return;
        const dy = e.clientY - y0;
        if (!aberto && dy > 18) { arrastou = true; y0 = null; poe(true); }
        else if (aberto && dy < -18) { arrastou = true; y0 = null; poe(false); }
      };
      const fim = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', fim); window.removeEventListener('pointercancel', fim); if (y0 !== null && aberto) poe(true); y0 = null; }; // um toque no banner aberto reinicia os 8 s
      topo.addEventListener('pointerdown', (e) => {
        y0 = e.clientY; arrastou = false;
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', fim); window.addEventListener('pointercancel', fim);
      });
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
        <button type="button" class="ps-som" data-a="vib">${vibTxt()}</button>
        ${volHTML()}
        <button type="button" class="cd-btn big oc-play" data-a="ok"><span class="oc-play-t">PRONTO</span></button>`, 'cd-somcfg');
      m.querySelector('[data-a="ok"]').addEventListener('click', fecha);
      ligaVol(m, () => SOM.troca()); ligaQual(m); ligaVib(m);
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
    function semVidas(n, inf = false) {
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
      ok.addEventListener('click', () => { if (V().n < 1) return; m.remove(); iniciar(n, inf); });
      ligaCompras(m, libera); pintaLoja(m); libera();
    }
    /* começar uma fase gasta 1 vida (volta se vencer); sem vidas, abre a janela de vidas */
    function iniciar(n, inf = false) {
      if (!window.HC_loja?.perdeVida) return carregaFase(n, inf).then((ok) => ok && partida(n, null, false, inf));
      if (!window.HC_loja.perdeVida()) { if (!dev.querySelector('.cd-s-map')) mapa(inf ? 'hall' : n); return semVidas(n, inf); }
      return carregaFase(n, inf).then((ok) => ok && partida(n, null, true, inf));
    }

    /* ---------- carregando a fase (6 s) ----------
       Logo depois do JOGAR: um personagem sorteado conta uma DICA de jogada (com o desenho do formato e
       quantas peças precisa, como Varredura, Sobrecarga e Nuvem) ou uma CURIOSIDADE de informática.
       Metade das vezes a dica é sobre um objetivo da própria fase. */
    const CARGA_MS = 4500;
    const CARGA_PERS = ['p-renan', 'p-lia', 'p-theo', 'p-nova', 'p-glitch', 'p-mel', 'p-davi', 'p-duda', 'p-leo', 'p-diretor', 'p-bia', 'p-kai', 'p-kai-lenda', 'p-bia-amor'];
    // dicas: chave (objetivo que ela explica), título, texto, desenho: forma (X = peça igual) e o especial que nasce
    const CARGA_DICAS = [
      { k: 'trio', t: 'Combinação básica', txt: 'Arraste uma peça para o lado e junte 3 iguais em linha ou coluna.', forma: ['XXX'] },
      { k: 'listras', t: 'Como fazer uma Varredura', txt: 'Junte 4 peças iguais em fila. Na horizontal ela limpa a coluna; na vertical, a linha inteira.', forma: ['XXXX'], vira: 'listras', qtd: 4 },
      { k: 'sobrecarga', t: 'Como fazer uma Sobrecarga', txt: 'Junte 5 peças iguais em formato de L ou T. Ela explode tudo em volta (3×3).', forma: ['X..', 'X..', 'XXX'], vira: 'sobrecarga', qtd: 5 },
      { k: 'sobrecarga', t: 'Sobrecarga em T', txt: 'O formato de T também vale: 3 peças em cima e 2 descendo do meio.', forma: ['XXX', '.X.', '.X.'], vira: 'sobrecarga', qtd: 5 },
      { k: 'nuvem', t: 'Como fazer uma Nuvem', txt: 'Junte 5 peças iguais em fila. Troque a Nuvem com uma peça e todas daquele tipo somem!', forma: ['XXXXX'], vira: 'nuvem', qtd: 5 },
      { k: 'virus', t: 'Limpando os vírus', txt: 'Os vírus laranja ficam por baixo das peças. Combine peças em cima deles; os escuros precisam de 2 vezes.', ico: 'virus' },
      { k: 'blocos', t: 'Blocos corrompidos', txt: 'Combine peças do lado dos blocos para quebrar. Os duplos levam 2 golpes.', ico: 'blocos' },
      { k: 'arquivos', t: 'Baixando arquivos', txt: 'Os arquivos só saem por baixo do tabuleiro: abra caminho embaixo deles.', ico: 'arquivos' },
      { k: 'worms', t: 'Cuidado com os worms', txt: 'Se uma jogada não acerta nenhum worm, ele se copia. Ataque um pouco a cada jogada!', ico: 'worms' },
      { k: 'poder', t: 'Desfragmentador', txt: 'Sem boas jogadas? O Desfragmentador gira o HD e reorganiza todas as peças.', pw: 'pw-embaralhar' },
      { k: 'poder', t: 'Pulso Elétrico', txt: 'Toque numa peça e a descarga limpa a linha e a coluna inteiras.', pw: 'pw-pulso' },
      { k: 'poder', t: 'Caneta Laser', txt: 'Apaga a peça que você escolher, sem gastar jogada.', pw: 'pw-martelo' },
    ];
    const CARGA_CURIO = [
      ['O primeiro mouse era de madeira', 'Douglas Engelbart criou o mouse em 1964: uma caixinha de madeira com duas rodinhas de metal.'],
      ['Por que erro se chama "bug"?', 'Em 1947 acharam uma mariposa (bug, em inglês) presa dentro de um computador, causando um defeito.'],
      ['Um computador de 27 toneladas', 'O ENIAC, de 1946, ocupava uma sala inteira. Um celular de hoje é milhões de vezes mais rápido.'],
      ['O disquete era minúsculo', 'Um disquete guardava só 1,44 MB: menos do que uma única foto de celular.'],
      ['Por que 1 KB tem 1024 bytes?', 'O computador conta em potências de 2: 2 × 2 × 2… dez vezes dá 1024.'],
      ['O primeiro HD', 'Em 1956 a IBM lançou um HD do tamanho de duas geladeiras, que guardava menos de 5 MB.'],
      ['O @ do e-mail', 'Ray Tomlinson mandou o primeiro e-mail em 1971 e escolheu o @ para separar o nome do computador.'],
      ['Ctrl+C e Ctrl+V', 'Copiar e colar foi popularizado por Larry Tesler. Hoje são dos atalhos mais usados do mundo.'],
      ['O primeiro site ainda existe', 'O primeiro site da internet, de 1991, continua no ar até hoje: info.cern.ch.'],
      ['A RAM esquece tudo', 'A memória RAM se apaga quando o computador desliga. O HD e o SSD guardam os arquivos.'],
      ['SSD não tem peças girando', 'O HD tem um disco que gira; o SSD guarda tudo em chips, por isso é bem mais rápido.'],
      ['Desfragmentar é arrumar', 'Com o tempo, os pedaços de um arquivo se espalham pelo HD. Desfragmentar junta esses pedaços.'],
      ['Bilhões de transistores', 'Um processador de hoje tem bilhões de transistores, minúsculas chaves que ligam e desligam.'],
      ['O primeiro emoji', 'Os emojis nasceram no Japão, em 1999, criados por Shigetaka Kurita para celulares.'],
      ['Teclado de máquina de escrever', 'A ordem QWERTY das letras veio das máquinas de escrever do século 19.'],
      ['Pendrive x disquetes', 'Um pendrive de 64 GB guarda o mesmo que mais de 40 mil disquetes.'],
    ];
    const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
    function cargaDesenho(d) {
      if (d.forma) {
        const t = Math.floor(Math.random() * 5), C = Math.max(...d.forma.map((l) => l.length));
        let k = 0;
        const cel = d.forma.map((l) => [...l.padEnd(C, '.')].map((c) => (c === 'X' ? `<i class="cg-c on" style="--k:${k++}"><img src="${IMG3D(t)}" alt=""></i>` : '<i class="cg-c"></i>')).join('')).join('');
        return `<div class="cg-des"><div class="cg-grade" style="--cols:${C}">${cel}</div>
          ${d.vira ? `<i class="cg-seta" style="--k:${k}">${ico('play')}</i><span class="cg-vira" style="--k:${k}">${objIco({ k: d.vira })}<small>${d.qtd} peças</small></span>` : ''}</div>`;
      }
      if (d.pw) { const pw = PODERES_JOGO.find((x) => x.id === d.pw); return pw ? `<div class="cg-des"><img class="cg-pw" src="${PW_IMG(pw)}" alt=""></div>` : ''; }
      if (d.ico) return `<div class="cg-des"><span class="cg-ico">${objIco({ k: d.ico })}</span></div>`;
      return '';
    }
    function carregaFase(n, inf) {
      if (inf) return modoInfinito();
      const lv = FASES[n - 1], z = ZONAS[lv.zona];
      // objetivos da fase (para a dica certa)
      const ks = Object.keys(lv.obj || {}).flatMap((k) => (k === 'esp' ? Object.keys(lv.obj.esp) : [k]));
      const daFase = CARGA_DICAS.filter((d) => ks.includes(d.k));
      const r = Math.random();
      const item = daFase.length && r < .5 ? { dica: sorteia(daFase) } : r < .75 ? { dica: sorteia(CARGA_DICAS) } : { curio: sorteia(CARGA_CURIO) };
      const ps = CARGA_PERS.map((id) => window.HC_loja?.find?.(id)).filter((p) => p?.img);
      const P = ps.length ? sorteia(ps) : null;
      const [tit, txt] = item.dica ? [item.dica.t, item.dica.txt] : item.curio;
      const s = tela(`
        <div class="cd-zone z${lv.zona} cd-gamebg" style="--zc:${z.cor}"></div>
        <i class="cg-luz" aria-hidden="true" style="--pc:${P?.cores?.[0] || '#a78bfa'}"></i>
        <div class="cg-flut" aria-hidden="true">${flutuantes(10)}</div>
        <header class="cg-top"><small>${inf ? 'Hall da Fama' : esc(z.nome)}</small><b>${inf ? 'Fase Infinita' : `Fase ${n}`}</b></header>
        ${P ? `<div class="cg-pers" style="--pc:${P.cores[0]}"><img src="${P.img}" alt="" draggable="false"></div>` : ''}
        <div class="cg-card${item.dica ? ' dica' : ' curio'}${P ? ' fala' : ''}" role="status">
          ${P ? `<span class="cg-nome" style="--pc:${P.cores[0]};--pc2:${P.cores[1] || P.cores[0]}">${esc(P.nome)}</span>` : ''}
          <span class="cg-kick">${item.dica ? `${ico('luz')}Dica de jogada` : `${ico('luz')}Você sabia?`}</span>
          <h3>${esc(tit)}</h3>
          <p>${esc(txt)}</p>
          ${item.dica ? cargaDesenho(item.dica) : ''}
        </div>
        <div class="cg-pe"><div class="cg-bar"><i style="--ms:${CARGA_MS}ms"></i></div><small>Carregando a fase…</small></div>`, 'cd-s-carga');
      requestAnimationFrame(() => { s.classList.add('in'); cargaVariada(s.querySelector('.cg-bar i'), CARGA_MS); });
      return sleep(CARGA_MS).then(() => vivo && s.isConnected);
    }

    /* barra de "Carregando a fase…" com ritmo de carregamento de verdade: arranca, empaca, dá um salto, anda
       devagar... sorteado a cada vez, mas sempre chegando ao fim no tempo configurado (CARGA_MS).
       Usa a própria animação do navegador (só transform), então continua leve */
    function cargaVariada(el, ms) {
      if (!el?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const n = 5 + Math.floor(Math.random() * 3), pesos = Array.from({ length: n }, () => .25 + Math.random() ** 2 * 2.2); // trechos de progresso desiguais
      const soma = pesos.reduce((a, b) => a + b, 0), frames = [{ transform: 'scaleX(0)', offset: 0 }];
      let p = 0, t = 0;
      pesos.forEach((w, k) => {
        p += w / soma;
        t = k === n - 1 ? 1 : Math.min(.97, t + (.5 + Math.random()) / n); // tempo de cada trecho também varia
        const pausa = k < n - 1 && Math.random() < .35; // às vezes empaca um pouco antes de seguir
        frames.push({ transform: `scaleX(${Math.min(1, p).toFixed(4)})`, offset: +t.toFixed(4), easing: Math.random() < .5 ? 'cubic-bezier(.2,.7,.3,1)' : 'cubic-bezier(.5,0,.6,1)' });
        if (pausa) { t = Math.min(.98, t + .04 + Math.random() * .05); frames.push({ transform: `scaleX(${Math.min(1, p).toFixed(4)})`, offset: +t.toFixed(4) }); }
      });
      frames[frames.length - 1].offset = 1; frames[frames.length - 1].transform = 'scaleX(1)';
      for (let k = 1; k < frames.length; k++) if (frames[k].offset < frames[k - 1].offset) frames[k].offset = frames[k - 1].offset; // ordem garantida
      el.style.animation = 'none';
      el.animate(frames, { duration: ms, fill: 'forwards' });
    }

    /* mesmo sorteio de ritmo, como função: recebe o tempo (0–1) e devolve o progresso (0–1), sempre subindo */
    function curvaVariada() {
      const n = 5 + Math.floor(Math.random() * 3), pesos = Array.from({ length: n }, () => .25 + Math.random() ** 2 * 2.2);
      const soma = pesos.reduce((a, b) => a + b, 0), pts = [[0, 0]];
      let p = 0, t = 0;
      pesos.forEach((w, k) => {
        p = Math.min(1, p + w / soma);
        t = k === n - 1 ? 1 : Math.min(.97, t + (.5 + Math.random()) / n);
        pts.push([t, p]);
        if (k < n - 1 && Math.random() < .35) { t = Math.min(.98, t + .04 + Math.random() * .05); pts.push([t, p]); }
      });
      pts[pts.length - 1] = [1, 1];
      return (k) => {
        let i = 1; while (i < pts.length - 1 && pts[i][0] < k) i++;
        const [t0, p0] = pts[i - 1], [t1, p1] = pts[i], u = t1 > t0 ? Math.min(1, Math.max(0, (k - t0) / (t1 - t0))) : 1;
        return p0 + (p1 - p0) * (u * u * (3 - 2 * u)); // suave em cada trecho
      };
    }

    /* ---------- entrada da Fase Infinita: "o sistema está entrando em MODO INFINITO" ----------
       Um túnel de anéis vem na direção da tela, o terminal digita três linhas, o ∞ se desenha e um cometa
       corre por ele sem parar; o título entra e um clarão dourado abre a partida (que tira o clarão aos poucos).
       Na jornada (2ª fase em diante) é mais curta e mostra o número da fase da jornada. */
    const INF_D = 'M100 50C122 22 168 18 172 50 168 82 122 78 100 50 78 22 32 18 28 50 32 82 78 78 100 50Z';
    function modoInfinito() {
      const nj = Math.max(1, jornada.n), cont = nj > 1, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const ms = quieto ? 1400 : 4500, P = heroiJornada();
      const linhas = cont ? ['> jornada.continuar()', `> setor ${String(nj).padStart(2, '0')} sorteado`, '> MODO INFINITO: mantido']
        : ['> hall_da_fama.exe', '> sorteando um setor…', '> MODO INFINITO: ativado'];
      const s = tela(`
        <div class="mi-bg" aria-hidden="true"><i class="mi-grade"></i><i class="mi-luz"></i>
          <div class="mi-tunel">${Array.from({ length: 7 }, (_, k) => `<i style="--k:${k}"></i>`).join('')}</div>
          <div class="mi-bits">${Array.from({ length: 18 }, (_, k) => `<i style="--a:${(k * 47) % 360}deg;--k:${k % 6}">${k % 3 ? 1 : 0}</i>`).join('')}</div></div>
        ${P ? `<div class="mi-pers" aria-hidden="true" style="--pc:${P.cores?.[0] || '#fbbf24'};--pc2:${P.cores?.[1] || P.cores?.[0] || '#a855f7'}"><i class="mi-pers-luz"></i><img src="${P.img}" alt="" draggable="false"></div>` : ''}
        <i class="mi-veu" aria-hidden="true"></i>
        <div class="mi-term" aria-hidden="true">${linhas.map((l, k) => `<span style="--k:${k}">${esc(l)}</span>`).join('')}</div>
        <div class="mi-sim" aria-hidden="true"><svg viewBox="0 0 200 100"><path class="g" d="${INF_D}" pathLength="1"/><path class="t" d="${INF_D}" pathLength="1"/><path class="c" d="${INF_D}" pathLength="1"/></svg></div>
        <div class="mi-tit" role="status">
          <small>${cont ? 'Jornada infinita' : 'Sistema entrando em'}</small>
          <b class="mi-word"><span class="s">MODO INFINITO</span><span class="f">MODO INFINITO</span></b>
          <em>${cont ? `<b>${nj}ª</b> fase da jornada` : 'Fase Infinita · Hall da Fama'}</em>
        </div>
        <div class="mi-load" style="--ms:${ms - 550}ms">
          <div class="mi-load-top"><small data-ml>Conectando ao Hall da Fama…</small><b data-mp>0%</b></div>
          <span class="mi-load-bar"><i></i></span>
        </div>
        <i class="mi-flash" aria-hidden="true" style="--fl:${ms - 420}ms"></i>`, 'cd-s-inf' + (cont ? ' cont' : '') + (quieto ? ' quieto' : ''));
      requestAnimationFrame(() => s.classList.add('in'));
      SOM.decola?.();
      ambInf({ dur: ms / 1000, cheia: !musica }); // com a música do OVERCLOCK ainda tocando, só o vento e o sub-grave por baixo
      later(() => SOM.frase?.(), cont ? 700 : 1300);
      later(() => SOM.sobe?.(), ms - 450);
      /* barra de carregamento: o número sobe junto com a barra e a frase muda pelo caminho */
      const ETAPAS = ['Conectando ao Hall da Fama…', 'Sorteando um setor…', 'Montando o tabuleiro…', 'Calibrando o objetivo…', 'Pronto!'];
      const bar = s.querySelector('.mi-load-bar > i'), pc = s.querySelector('[data-mp]'), et = s.querySelector('[data-ml]'), t0 = performance.now(), dur = ms - 550;
      let ultE = 0;
      const curva = quieto ? (k) => k : curvaVariada(); // ritmo sorteado (arranca, empaca, dá saltos), mas termina no tempo
      const anda = (t) => {
        if (!vivo || !s.isConnected) return;
        const k = Math.min(1, (t - t0) / dur), v = k < 1 ? Math.min(99, Math.floor(curva(k) * 100)) : 100;
        pc.textContent = v + '%'; bar.style.transform = `scaleX(${v / 100})`;
        const e = v >= 100 ? ETAPAS.length - 1 : Math.min(ETAPAS.length - 2, Math.floor((v / 100) * (ETAPAS.length - 1)));
        if (e !== ultE) { ultE = e; et.textContent = ETAPAS[e]; et.classList.remove('troca'); void et.offsetWidth; et.classList.add('troca'); }
        if (k < 1) requestAnimationFrame(anda);
      };
      requestAnimationFrame(anda);
      return sleep(ms).then(() => vivo && s.isConnected);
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
      /* personagens: dois bonecos (um atrás, outro na frente) num distintivo, no lugar do rosto do personagem equipado */
      pers: () => `<svg viewBox="0 0 48 48" aria-hidden="true"><defs>
          <linearGradient id="dkp1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0abfc"/><stop offset=".5" stop-color="#d946ef"/><stop offset="1" stop-color="#86198f"/></linearGradient>
          <linearGradient id="dkp2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5b4fc"/><stop offset="1" stop-color="#4338ca"/></linearGradient></defs>
        <circle cx="31" cy="15" r="7" fill="url(#dkp2)" stroke="#1e1b4b" stroke-width="1.6"/>
        <path d="M20 37c1.2-8 5.6-12 11-12s9.8 4 11 12Z" fill="url(#dkp2)" stroke="#1e1b4b" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="19" cy="18" r="8.5" fill="url(#dkp1)" stroke="#4a044e" stroke-width="1.8"/>
        <path d="M4.5 43c1.4-9.6 7.2-14.5 14.5-14.5S32.1 33.4 33.5 43Z" fill="url(#dkp1)" stroke="#4a044e" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M13.5 14.5a6 6 0 0 1 5-3.5" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/>
        <path d="M9 38.5c.8-3.4 2.6-5.6 5-6.8" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"/>
        <path d="m39 5.5 1.2 2.5 2.7.3-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.3Z" fill="#fde047" stroke="#92400e" stroke-width=".9" stroke-linejoin="round"/></svg>`,
    };
    const DOCK = [['historia', 'História'], ['arquivos', 'Arquivos'], ['mapa', 'Mapa do sistema'], ['pers', 'Personagens'], ['ajustes', 'Ajustes']];
    const dockHTML = (ativo = 'mapa') => `<nav class="cd-dock" aria-label="Menu do mapa">${DOCK.map(([k, t]) => `<button type="button" class="dk-b${k === 'mapa' ? ' main' : ''}${k === ativo ? ' on' : ''}" data-d="${k}"><span class="dk-ic">${DOCK_ICO[k]()}</span><span class="dk-t">${t}</span>${k === 'historia' ? '<em class="dk-breve">Em breve</em>' : ''}${k === 'arquivos' ? '<i class="dk-dot" aria-hidden="true">!</i>' : ''}</button>`).join('')}</nav>`;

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

    /* ---------- Arquivos: mini eventos ----------
       1º evento: ORDEM DE SERVIÇO. O jogador é o técnico da oficina: cada ordem pede X peças de um tipo
       (sorteado) e paga em moedas HC. Visual de ficha de oficina: faixa com o número da ordem, a peça pedida
       num nicho de luz na cor dela, a barra de entrega, o pagamento e, quando completa, o carimbo CONCLUÍDA
       e o botão RECEBER. Embaixo, uma vaga trancada para os próximos eventos. */
    const osCard = () => {
      const e = OS.estado(), pr = e.tem >= e.pede, pc = PECAS[e.t], pct = Math.min(100, (e.tem / e.pede) * 100);
      return `<article class="os-card${pr ? ' pronta' : ''}" style="--pc:${COR_PECA[e.t]}">
          <header class="os-top"><span class="os-tag">${ico('lista')}Ordem de Serviço</span><b class="os-num">Nº ${String(e.n).padStart(3, '0')}</b></header>
          <div class="os-body">
            <div class="os-peca"><i class="os-luz" aria-hidden="true"></i>${pecaImg(e.t)}</div>
            <div class="os-info">
              <small>Pedido do cliente</small>
              <b><span class="os-q">${e.pede}×</span> ${esc(pc.nome)}</b>
              <div class="os-bar"><i style="width:${pct.toFixed(1)}%"></i><span>${e.tem} / ${e.pede}</span></div>
            </div>
          </div>
          <div class="os-pag"><span>Pagamento</span><b><img src="${COIN}" alt="">${fmtC(e.paga)}</b></div>
          ${pr ? '<span class="os-carimbo" aria-hidden="true">Concluída</span><button type="button" class="cd-btn big oc-play os-receber" data-a="receber"><span class="oc-play-t">RECEBER</span></button>'
            : `<p class="os-dica">Limpe <b>${esc(pc.nome)}</b> nas fases: cada peça dessas entra no pedido.</p>`}
        </article>
        <small class="os-prox">${ico('rel')}Próxima ordem: ${OS.PEDE(e.n + 1)} peças · paga ${fmtC(OS.PAGA(e.n + 1))}</small>`;
    };
    /* 2º evento: MISSÃO DO HALL, só para quem está no Hall da Fama. Cada missão pede N Fases Infinitas
       concluídas (5★, as que dão bytes) e paga um prêmio em bytes (KB, depois MB) que soma no armazenamento
       e no ranking. Tudo conferido no Supabase (script 43); sem o script, a vaga continua "Em breve". */
    const HM_PEDE = (n) => Math.min(15, 3 + 2 * (Math.max(1, n) - 1)), HM_PAGA = (n) => Math.min(1024, 64 * Math.max(1, n)) * 1024;
    const hmCard = () => {
      if (!hallAberto() || !HST.ok) return `<div class="ar-breve hm-trancada"><i>${ico('lock')}</i><span><b>Missão do Hall</b><small>Libera quando você entrar no Hall da Fama</small></span></div>`;
      if (!HM) return `<div class="ar-breve"><i>${ico('rel')}</i><span><b>Missão do Hall</b><small>Carregando…</small></span></div>`;
      if (HM.semScript) return `<div class="ar-breve"><i>${ico('lock')}</i><span><b>Novo evento</b><small>Em breve</small></span></div>`;
      const pr = HM.feitas >= HM.pede, pct = Math.min(100, (HM.feitas / HM.pede) * 100), k = nivelB(HM.paga);
      return `<article class="os-card hm-card${pr ? ' pronta' : ''}" style="--pc:#38e1ff;--u1:${UNID[k].c1};--u2:${UNID[k].c2}">
          <header class="os-top"><span class="os-tag">${ico('coroa')}Missão do Hall</span><b class="os-num">Nº ${String(HM.n).padStart(3, '0')}</b></header>
          <div class="os-body">
            <div class="os-peca hm-ic"><i class="os-luz" aria-hidden="true"></i>${ico('infinito')}</div>
            <div class="os-info">
              <small>Desafio do armazenamento</small>
              <b>Conclua <span class="os-q">${HM.pede}</span> Fases Infinitas</b>
              <div class="os-bar"><i style="width:${pct.toFixed(1)}%"></i><span>${HM.feitas} / ${HM.pede}</span></div>
            </div>
          </div>
          <div class="os-pag"><span>Prêmio</span><b class="hm-premio">${seloB(HM.paga)}+${fmtB(HM.paga)}</b></div>
          ${pr ? '<span class="os-carimbo" aria-hidden="true">Concluída</span><button type="button" class="cd-btn big oc-play os-receber" data-a="hm-receber"><span class="oc-play-t">RECEBER</span></button>'
            : '<p class="os-dica">Faça <b>5 estrelas</b> nas Fases Infinitas do Hall da Fama: cada uma conta na missão.</p>'}
        </article>
        <small class="os-prox">${ico('rel')}Próxima missão: ${HM_PEDE(HM.n + 1)} fases · prêmio ${fmtB(HM_PAGA(HM.n + 1))}</small>`;
    };
    function telaArquivos() {
      SOM.ui();
      const { m, fecha } = modal(`
        <i class="lv-glow" aria-hidden="true"></i>
        <button type="button" class="cd-x" data-x aria-label="Fechar">${ico('x')}</button>
        <span class="ar-ic">${DOCK_ICO.arquivos()}</span>
        <h3 class="ar-t">Arquivos</h3>
        <p class="ar-sub">Mini eventos: cumpra e ganhe prêmios</p>
        <div class="os-wrap" data-os>${osCard()}</div>
        <div class="os-wrap hm-wrap" data-hm>${hmCard()}</div>`, 'cd-pre cd-arq');
      m.querySelector('.cd-sheet').style.setProperty('--zc', '250, 204, 21');
      m.querySelector('[data-x]').addEventListener('click', fecha);
      const liga = () => m.querySelector('[data-a="receber"]')?.addEventListener('click', (ev) => {
        const b = ev.currentTarget; if (b.disabled) return; b.disabled = true;
        const v = OS.receber(); if (!v) return;
        SOM.moeda(); later(() => SOM.moeda(), 160); later(() => SOM.kb(2), 320); vibra([15, 30, 25]);
        const card = m.querySelector('.os-card'); card.classList.add('paga');
        const rc = card.querySelector('.os-pag b');
        for (let i = 0; i < 8; i++) { const c = document.createElement('img'); c.src = COIN; c.className = 'os-moeda'; c.style.setProperty('--k', i); rc.appendChild(c); }
        document.querySelectorAll('.cd-wallet-s').forEach((w) => { w.innerHTML = `<img src="${COIN}" alt="">${fmtC(saldo())}`; w.classList.remove('bate'); void w.offsetWidth; w.classList.add('bate'); });
        osDot();
        later(() => { const w = m.querySelector('[data-os]'); w.innerHTML = osCard(); w.querySelector('.os-card').classList.add('nova'); SOM.abre(); liga(); }, 1100);
      });
      liga();
      /* Missão do Hall: busca o estado no servidor e liga o RECEBER (o servidor confere e soma os bytes) */
      const hmPinta = () => { const w = m.querySelector('[data-hm]'); if (!w) return; w.innerHTML = hmCard(); ligaHm(); };
      const ligaHm = () => m.querySelector('[data-a="hm-receber"]')?.addEventListener('click', async (ev) => {
        const b = ev.currentTarget; if (b.disabled) return; b.disabled = true;
        try {
          const r = await J.hall.missaoReceber(COD);
          HST = { ...HST, bytes: r.bytes, posicao: r.posicao };
          SOM.kb(2); later(() => SOM.kb(3), 200); vibra([15, 30, 25]);
          const card = m.querySelector('.hm-card'); card?.classList.add('paga');
          later(async () => { HM = await J.hall.missao(COD).catch(() => null) || HM; hmPinta(); m.querySelector('.hm-card')?.classList.add('nova'); SOM.abre(); osDot(); }, 1100);
        } catch (e) { b.disabled = false; aviso(m, esc(e.message), 'ruim'); }
      });
      if (hallAberto() && HST.ok && J.hall?.missao) J.hall.missao(COD).then((r) => { HM = r || { semScript: true }; if (m.isConnected) hmPinta(); osDot(); });
    }
    /* volta ao mapa depois de uma partida: a ordem sobe de dentro do botão Arquivos, o anel enche com as
       peças entregues (o número conta junto) e ela volta para dentro do botão. Completou: anel dourado,
       "Concluída!" e o aviso fica aceso em Arquivos */
    function osEnche(s, r) {
      if (!s.isConnected || r.ate <= r.de) return;
      const btn = s.querySelector('.cd-dock [data-d="arquivos"]'); if (!btn) return;
      const k = escTela(), sr = s.getBoundingClientRect(), br = btn.getBoundingClientRect();
      const el = document.createElement('div'); el.className = 'os-pop'; el.style.setProperty('--pc', COR_PECA[r.t]);
      el.style.left = `${(br.left + br.width / 2 - sr.left) / k}px`; el.style.bottom = `${(sr.bottom - br.top) / k + 10}px`;
      el.innerHTML = `<span class="osp-anel" style="--p:${((r.de / r.pede) * 100).toFixed(1)}"><i class="osp-in">${pecaImg(r.t)}</i></span>
        <span class="osp-txt"><small>Ordem de Serviço</small><b data-c>${r.de}/${r.pede}</b></span><em class="osp-mais">+${r.ate - r.de}</em>`;
      s.appendChild(el); void el.offsetWidth; el.classList.add('in'); SOM.abre();
      const anel = el.querySelector('.osp-anel'), cont = el.querySelector('[data-c]');
      later(() => {
        const t0 = performance.now(), dur = Math.min(1500, 500 + (r.ate - r.de) * 25); let ult = r.de;
        const passo = (agora) => {
          if (!el.isConnected) return;
          const x = Math.min(1, (agora - t0) / dur), e = 1 - (1 - x) ** 3, v = Math.round(r.de + (r.ate - r.de) * e);
          anel.style.setProperty('--p', ((v / r.pede) * 100).toFixed(1)); cont.textContent = `${v}/${r.pede}`;
          if (v - ult >= Math.max(1, Math.ceil((r.ate - r.de) / 12))) { ult = v; SOM.tique(Math.round(e * 12)); }
          if (x < 1) return requestAnimationFrame(passo);
          if (r.completou) { el.classList.add('ok'); cont.textContent = 'Concluída!'; SOM.kb(3); vibra([20, 40, 20]); }
          later(() => { el.classList.add('out'); later(() => { el.remove(); osDot(); btn.classList.remove('pinga'); void btn.offsetWidth; btn.classList.add('pinga'); }, 420); }, r.completou ? 1700 : 1100);
        };
        requestAnimationFrame(passo);
      }, 520);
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
        if (k === 'arquivos' && OS) return telaArquivos();
        if (BREVE[k]) emBreve(k);
      }));
      osDot();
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
      const focoHall = foco === 'hall'; if (focoHall) foco = undefined;
      const temHall = !!HST.ok, HALL_ALT = temHall ? 930 : 0; // o Hall da Fama fica no alto do mapa, acima do "Novos níveis"
      const f = prog(), lib = liberada(), N = FASES.length, GAP = 118, TOPO = 400 + HALL_ALT, CHAO = 250, H = TOPO + (N - 1) * GAP + CHAO;
      const xDe = (i) => 50 + Math.sin(i * .9 + .4) * 27; // % da largura
      const yDe = (i) => H - CHAO - i * GAP + 40;
      const zonaDe = (k) => ({ top: k === ZONAS.length - 1 ? 0 : yDe(k * 5 + 4) - GAP / 2, bot: k === 0 ? H : yDe(k * 5) + GAP / 2 });
      const zAtual = FASES[Math.min(lib, N) - 1].zona;
      const s = tela(`
        <div class="cd-bg map"></div>
        <header class="cd-top cd-top-map mh" style="--zc:${ZONAS[zAtual].cor}">
          <div class="mh-bar">
            <button type="button" class="cd-ib mh-back" data-a="menu" aria-label="Menu">${ico('back')}</button>
            <div class="mh-res">
              <span class="mh-cap mh-v">${vidasChip()}<i class="mh-mais" aria-hidden="true">+</i></span>
              <span class="mh-cap mh-e"><img class="mh-ico" src="assets/estrelas/estrela-amarela.png?v=2" alt=""><b>${totalEstrelas()}</b></span>
              <span class="mh-cap mh-c"><span class="cd-wallet-s"><img src="${COIN}" alt="">${fmtC(saldo())}</span><button type="button" class="mh-mais" data-a="loja" aria-label="Loja">+</button></span>
            </div>
          </div>
          <div class="mh-zona" aria-label="Zona ${zAtual + 1}: ${esc(ZONAS[zAtual].nome)}"><i class="mh-zn">${zAtual + 1}</i><span><small>Zona</small><b>${esc(ZONAS[zAtual].nome)}</b></span></div>
        </header>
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
          <div class="cd-bv-card"><span class="cd-bv-ico">${ico('mais')}</span><strong>Novos níveis em breve!</strong><small>${!temHall ? 'Estamos montando a próxima zona. Enquanto isso, busque o Ultrastar em todas as fases.' : hallAberto() ? 'Estamos montando a próxima zona. Enquanto isso, suba para o <b>Hall da Fama</b>, jogue as Fases Infinitas e encha o seu armazenamento!' : 'Estamos montando a próxima zona. Conclua todas as fases para entrar no <b>Hall da Fama</b>, logo acima.'}</small></div>
        </div>`;
      // acima de tudo: o Hall da Fama (o caminho pontilhado continua do "Novos níveis" até ele)
      if (temHall) h += `<svg class="cd-road cd-road-fim" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path d="M ${W / 2} ${yFim - 270} V ${yFim - 340}"/></svg>${hallHTML(yFim - 330)}`;
      // as fases
      h += FASES.map((lv, i) => {
        const pts = f[lv.n] || 0, ok = pts > 0, livre = lv.n <= lib, cur = lv.n === lib && !ok, z = ZONAS[lv.zona];
        const st = starsOf(pts), rk = rankOf(pts), kind = rk === 'mega' ? 'ultrastar' : rk === 'super' ? 'megastar' : 'amarela';
        return `<button type="button" class="cd-node${ok ? ' ok' : ''}${livre ? '' : ' lock'}${cur ? ' cur' : ''}${rk ? ' ' + rk : ok ? ' ouro' : ''}" style="left:${xDe(i)}%;top:${yDe(i)}px;--zc:${z.cor};--i:${i};--e:${Math.min(9, Math.abs(i - alvoI))}" data-f="${lv.n}" ${livre ? '' : 'disabled'} aria-label="Fase ${lv.n}${ok ? `, ${st} estrelas` : livre ? '' : ', trancada'}">
          <i class="cd-nshadow"></i>
          <span class="cd-nb"><span class="cd-nn">${livre ? lv.n : ico('lock')}</span></span>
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
      if (temHall) ligaHall(s);
      // 1ª vez neste aparelho: o Supabase ainda não tinha respondido; se o Hall existe, o mapa se refaz com ele
      else hallBusca().then(() => { if (HST.ok && s.isConnected && vivo) mapa(focoHall ? 'hall' : foco); });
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
      s.querySelector('.mh [data-a="loja"]')?.addEventListener('click', () => { SOM.ui(); loja(); });
      // barra de baixo: no mapa, o botão do mapa rola até a fase atual
      ligaDock(s, { mapa: () => { SOM.ui(); const a = s.querySelector(`[data-f="${lib}"]`); if (a) box.scrollTo({ top: a.offsetTop - box.clientHeight * .55, behavior: 'smooth' }); } });
      if (osFeedback) { const r = osFeedback; osFeedback = null; later(() => osEnche(s, r), 700); }
      s.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { SOM.nivel(); antes(+b.dataset.f); }));
      // Hall da Fama: o mapa abre nele quando vem de uma fase infinita ou quando acabou de ser liberado
      const hfEl = s.querySelector('#hf'), estreia = hfEl && hallAberto() && !HST.visto, vaiHall = hfEl && (focoHall || estreia);
      const alvo = vaiHall ? null : s.querySelector(`[data-f="${foco || lib}"]`);
      if (estreia) later(() => acessoConcedido(s), entrada ? 1500 : 500);
      requestAnimationFrame(() => {
        if (alvo) box.scrollTop = alvo.offsetTop - box.clientHeight * .55;
        if (vaiHall) box.scrollTop = Math.max(0, hfEl.offsetTop - hfEl.offsetHeight - 110);
        if (!entrada) return;
        // a entrada do mapa abre num círculo a partir da fase atual (e dá um zoom de lá)
        const ix = alvo ? alvo.offsetLeft : W / 2, iy = alvo ? alvo.offsetTop - box.scrollTop : box.clientHeight / 2;
        box.style.setProperty('--ix', `${ix}px`); box.style.setProperty('--iy', `${iy}px`);
        inn.style.transformOrigin = `${ix}px ${alvo ? alvo.offsetTop : 0}px`;
        later(() => s.classList.remove('cd-entra'), 2600);
      });
    }

    /* =========================================================
       Hall da Fama: bloco no alto do mapa para quem terminou todas as fases publicadas.
       Fases Infinitas (uma fase já existente, sorteada) rendem BYTES, o armazenamento do jogador.
       ========================================================= */
    const nome2 = (n) => esc(String(n || 'Aluno').trim().split(/\s+/).slice(0, 2).join(' '));
    const ordinal = (k) => `${k}º`;
    const tituloHall = () => `
        <div class="hf-logo" role="img" aria-label="Hall da Fama">
          <span class="oc-word hf-word"><span class="oc-s">HALL</span><span class="oc-f">HALL</span><span class="oc-g">HALL</span></span>
          <span class="oc-match hf-match">${ico('coroa')}DA FAMA</span>
        </div>`;
    const hdHTML = (b, pos, rot = 'Meu armazenamento') => { const pr = proxB(b); return `
        <div class="hf-hd" style="--u1:${UNID[pr.k].c1};--u2:${UNID[pr.k].c2}">
          <i class="hf-hd-scr" aria-hidden="true"><i></i><i></i><i></i></i>
          <div class="hf-hd-top"><i class="hf-hd-led" aria-hidden="true"></i><small>${rot}</small>${seloB(b)}</div>
          <b class="hf-hd-v" data-hv>${fmtB(b)}</b>
          <span class="hf-hd-bar" aria-hidden="true"><i data-hb style="width:${Math.max(1.5, pr.pct).toFixed(2)}%"></i></span>
          <div class="hf-hd-meta"><small data-ht>${pr.txt}</small><em data-hp>${pos ? `Sua posição: <b>${ordinal(pos)}</b>` : 'Ainda fora do ranking'}</em></div>
        </div>`; };
    const degrau = (j, k) => `
        <div class="hf-pd p${k + 1}${j ? '' : ' vazio'}${j && j.id === meuId() ? ' eu' : ''}">
          <span class="hf-pd-av">${k === 0 ? `<i class="hf-pd-coroa">${ico('coroa')}</i>` : ''}${j ? avJog(j, 'hf-av') : `<span class="hf-av hf-av-0">?</span>`}</span>
          <b class="hf-pd-n">${j ? nome2(j.name) : '—'}</b>
          ${j ? `<small class="hf-pd-b">${fmtB(j.bytes)}</small>${seloB(j.bytes, 'mini')}` : '<small class="hf-pd-b">Vaga livre</small>'}
          <span class="hf-pd-base"><em>${k + 1}</em></span>
        </div>`;
    const podioHTML = (lista = []) => [1, 0, 2].map((k) => degrau(lista[k], k)).join('');
    function hallHTML(yBase) {
      const aberto = hallAberto(), N = FASES.length, voltou = HST.visto || HST.bytes > 0;
      return `
        <section class="hf${aberto ? '' : ' lock'}" id="hf" style="top:${yBase}px" aria-label="Hall da Fama">
          <i class="hf-faixa" aria-hidden="true"></i>
          <div class="hf-fx" aria-hidden="true">${Array.from({ length: 12 }, (_, k) => `<i style="left:${(k * 37) % 100}%;top:${(k * 53) % 100}%;--d:${3 + (k % 4)}s;--dl:${-(k * .7)}s"></i>`).join('')}</div>
          <div class="hf-capa">
            <i class="hf-raios" aria-hidden="true"></i>
            <i class="hf-coroa" aria-hidden="true">${ico('coroa')}</i>
            ${elencoHTML(ELENCO_HALL)}
            ${tituloHall()}
          </div>
          <div class="hf-podio" data-podio>${podioHTML()}</div>
          <div data-hd>${hdHTML(HST.bytes, HST.posicao)}</div>
          <button type="button" class="cd-btn big hf-play" data-a="hall-jogar"${aberto ? '' : ' disabled'}><span class="oc-play-ic">${ico('infinito')}</span><span class="oc-play-t">JOGAR FASE INFINITA</span></button>
          <div class="hf-row">
            <button type="button" class="cd-btn soft hf-sec" data-a="hall-rank">${ico('lista')}Ver ranking completo</button>
            <button type="button" class="cd-btn soft hf-sec" data-a="hall-como">${ico('ajuda')}Como funciona</button>
          </div>
          ${aberto ? '' : `<div class="hf-lock-msg"><i>${ico('lock')}</i><b>${voltou ? 'Novas fases foram liberadas!' : 'Hall da Fama'}</b><small>${voltou ? `Conclua até a fase ${N} para voltar ao Hall da Fama. Seus bytes continuam guardados.` : `Conclua até a fase ${N} para entrar no Hall da Fama.`}</small></div>`}
        </section>`;
    }
    /* liga os botões do bloco e busca o ranking (pódio) e o estado mais novo do Supabase */
    function ligaHall(s) {
      const hf = s.querySelector('#hf'); if (!hf) return;
      const pinta = () => { const d = hf.querySelector('[data-hd]'); if (d) d.innerHTML = hdHTML(HST.bytes, HST.posicao); };
      hallBusca().then(() => hf.isConnected && pinta());
      J.hall.ranking(COD).then((l) => { if (hf.isConnected) hf.querySelector('[data-podio]').innerHTML = podioHTML(l); });
      hf.querySelector('[data-a="hall-jogar"]').addEventListener('click', (e) => jogarInfinita(e.currentTarget));
      hf.querySelector('[data-a="hall-rank"]').addEventListener('click', rankingHall);
      hf.querySelector('[data-a="hall-como"]').addEventListener('click', comoHall);
    }
    /* folha que sobe de baixo, sem sair do mapa */
    const folha = (html, cls = '') => modal(`<i class="hf-pega" aria-hidden="true"></i>${html}`, 'hf-folha ' + cls);
    function rankingHall() {
      const { m, fecha } = folha(`
        <button type="button" class="cd-ib hf-x" aria-label="Fechar">${ico('x')}</button>
        <span class="hf-fk">${ico('coroa')}Hall da Fama</span>
        <h3>Ranking</h3>
        <ol class="pl-list hf-rk"><li class="pl-vazio">Carregando o ranking…</li></ol>
        <p class="pl-nota">Os 20 maiores armazenamentos</p>`, 'hf-rank');
      m.querySelector('.hf-x').addEventListener('click', fecha);
      const ol = m.querySelector('.hf-rk');
      J.hall.ranking(COD).then((l) => {
        if (!m.isConnected) return;
        const eu = meuId(), meu = l.some((j) => j.id === eu);
        const linha = (j, k) => `<li class="pl-row${j.id === eu ? ' eu' : ''}${k < 3 ? ' top t' + (k + 1) : ''}" style="--k:${Math.min(k, 12)}">
            <span class="pl-pos">${j.posicao || k + 1}</span>${avJog(j, 'pl-av')}
            <span class="pl-who"><b>${nome2(j.name)}${j.id === eu ? '<em>Você</em>' : ''}</b><small>${seloB(j.bytes, 'mini')}</small></span>
            <span class="pl-num hf-num"><b>${fmtB(j.bytes)}</b></span></li>`;
        let html = l.map(linha).join('');
        if (!meu && HST.bytes > 0) { const p = auth?.profile || {}; html += `<li class="hf-rk-sep" aria-hidden="true">•••</li>` + linha({ id: eu, name: p.name || 'Você', avatar_url: p.avatar_url, avatar_focus: p.avatar_focus, bytes: HST.bytes, posicao: HST.posicao || '—' }, 99); }
        ol.innerHTML = html || '<li class="pl-vazio">Ninguém ganhou bytes ainda. Seja o primeiro!</li>';
        ol.querySelector('.eu')?.scrollIntoView({ block: 'nearest' });
      });
    }
    function comoHall() {
      const { m, fecha } = folha(`
        <button type="button" class="cd-ib hf-x" aria-label="Fechar">${ico('x')}</button>
        <span class="hf-fk">${ico('coroa')}Hall da Fama</span>
        <h3>Como funciona</h3>
        <p class="hf-como-l"><b>Faça 5 estrelas ou mais para ganhar bytes.</b> Quanto mais estrelas, mais bytes!</p>
        <div class="hf-tab">
          <div><span class="hf-tab-i">${Array.from({ length: 5 }, () => '<img src="assets/estrelas/estrela-amarela.png?v=2" alt="">').join('')}</span><span>Cada estrela = <b>1024 bytes</b><small>5 estrelas = 5 KB</small></span></div>
          <div><span class="hf-tab-i"><img src="assets/estrelas/estrela-megastar.png?v=2" alt=""></span><span>Megastar = <b>+8 KB</b></span></div>
          <div><span class="hf-tab-i"><img src="assets/estrelas/estrela-ultrastar.png?v=2" alt=""></span><span>Ultrastar = <b>+16 KB</b></span></div>
        </div>
        <div class="hf-escada">
          ${[[0, '1024 bytes', '1 KB'], [1, '1024 KB', '1 MB'], [2, '1024 MB', '1 GB']].map(([k, a, b]) => `<div style="--u1:${UNID[k + 1].c1};--u2:${UNID[k + 1].c2}"><small>${a}</small><i>${ico('back')}</i><b>${ico('disco')}${b}</b></div>`).join('')}
        </div>
        <p class="hf-como-l rep">${ico('refresh')}Com menos de 5 estrelas, você repete a mesma fase.</p>
        <button type="button" class="cd-btn hf-ok" data-x>Entendi</button>`, 'hf-como');
      m.querySelector('.hf-x').addEventListener('click', fecha);
      m.querySelector('[data-x]').addEventListener('click', fecha);
    }
    /* comemoração "Acesso concedido" (1ª vez); a de "Armazenamento expandido" fica na tela de resultado */
    function celebra(html, cls) {
      SOM.frase?.(); vibra(30);
      const { m, fecha } = modal(`
        <div class="hf-cel-fx" aria-hidden="true"><i class="r1"></i><i class="r2"></i>${Array.from({ length: 18 }, (_, k) => `<i class="sp" style="--a:${k * 20}deg;--dl:${(k % 6) * .08}s"></i>`).join('')}</div>
        ${html}
        <button type="button" class="cd-btn big hf-play" data-x><span class="oc-play-t">CONTINUAR</span></button>`, 'hf-cel fixo ' + cls);
      m.querySelector('[data-x]').addEventListener('click', fecha);
      return m;
    }
    function acessoConcedido(s) {
      if (!s.isConnected || HST.visto) return;
      HST.visto = true; J.hall.visto(COD);
      celebra(`<i class="hf-cel-ic">${ico('coroa')}</i><small class="hf-cel-k">Todas as fases concluídas</small>
        <h3 class="hf-cel-t">Acesso concedido ao <span>Hall da Fama!</span></h3>
        <p>Agora jogue as <b>Fases Infinitas</b> e ganhe <b>bytes</b> para encher o seu armazenamento.</p>`, 'acesso');
    }
    /* JOGAR FASE INFINITA: pede ao Supabase a fase sorteada (sempre a mesma até fazer 5 estrelas) */
    /* sem pré-tela: a entrada "MODO INFINITO" (modoInfinito) já começa a fase; o objetivo aparece no banner da partida.
       continua = vindo da tela "Continuar jornada infinita?" (a jornada segue contando) */
    async function jogarInfinita(btn, continua = false) {
      if (!hallAberto() || btn?.classList.contains('esp')) return;
      btn?.classList.add('esp');
      try {
        const n = await J.hall.sortear(COD, FASES.length);
        if (!(n >= 1 && n <= FASES.length) || !vivo) return;
        if (!continua || !jornada.n) jornada = { n: 1, bytes: 0 };
        SOM.entrar(); if (!continua) musicaPara('suave'); // na jornada a música do OVERCLOCK segue até a fase começar
        iniciar(n, true);
      } catch (e) {
        const foraDoMapa = !dev.querySelector('.cd-s-map');
        const { m, fecha } = modal(`<h3>Ops!</h3><p>${esc(e.message || 'Não deu para abrir a fase. Tente de novo.')}</p><button type="button" class="cd-btn" data-x>Entendi</button>`, foraDoMapa ? 'fixo' : '');
        m.querySelector('[data-x]').addEventListener('click', () => { fecha(); if (foraDoMapa) later(() => mapa('hall'), 200); });
      } finally { btn?.classList.remove('esp'); }
    }

    /* ---------- 4. antes da fase ---------- */
    function objHTML(lv, M, O, pts13 = 0, grande = false) {
      return O.itens(pts13).map((it) => {
        const falta = Math.max(0, it.alvo - it.feito), ok = !falta;
        return `<span class="cd-obj${ok ? ' ok' : ''}${grande ? ' big' : ''}" data-k="${it.k}">${objIco(it)}<b>${ok ? '✓' : it.k === 'pontos' ? fmtP(it.alvo) : falta}</b>${grande ? `<small>${objTxt(it)}</small>` : ''}</span>`;
      }).join('');
    }
    /* inf: fase infinita do Hall da Fama (o número da fase original fica escondido) */
    function antes(n, inf = false) {
      const lv = FASES[n - 1], z = ZONAS[lv.zona], pts = inf ? 0 : prog()[n] || 0;
      const M = Mo.criar(JSON.parse(JSON.stringify(lv))), O = Mo.objetivo(JSON.parse(JSON.stringify(lv)), M);
      const st = starsOf(pts), rk = rankOf(pts), kind = rk === 'mega' ? 'ultrastar' : rk === 'super' ? 'megastar' : 'amarela';
      const enfeite = [2, 0, 1, 5, 4, 3][lv.zona] ?? 2;
      const { m, fecha } = modal(`
        <i class="lv-glow" aria-hidden="true"></i>
        <img class="lv-peek a" src="${IMG3D(enfeite)}" alt=""><img class="lv-peek b" src="${IMG3D((enfeite + 3) % 6)}" alt="">
        <button type="button" class="cd-x" data-x aria-label="Fechar">${ico('x')}</button>
        ${inf ? `<span class="lv-zone hf-zone"><b>${ico('coroa')}</b>Hall da Fama</span>
        <div class="lv-num hf-num-t"><small>Fase</small><span class="lv-n"><span class="s">Infinita</span><span class="f">Infinita</span></span></div>
        <span class="lv-rec new hf-rec">${ico('disco')}Faça <b>5 estrelas</b> para ganhar até <b>29 KB</b></span>` : `<span class="lv-zone"><b>${lv.zona + 1}</b>${esc(z.nome)}</span>
        <div class="lv-num"><small>Fase</small><span class="lv-n"><span class="s">${n}</span><span class="f">${n}</span></span></div>
        <div class="lv-stars${st ? '' : ' none'}">${Array.from({ length: 5 }, (_, k) => `<img src="assets/estrelas/estrela-${k < st ? kind : 'vazia'}.png?v=2" alt="" style="--k:${k}">`).join('')}</div>
        ${rk ? `<img class="lv-rank" src="assets/estrelas/selo-${kind}.png?v=3" alt="${rk === 'mega' ? 'Ultrastar' : 'Megastar'}">` : ''}
        ${pts ? `<span class="lv-rec">${ico('star')}Recorde <b>${fmtP(pts)}</b></span>` : `<span class="lv-rec new"><img src="${COIN}" alt="">Até <b>${fmtC(MOEDAS)}</b> moedas por vitória</span>`}`}
        <div class="lv-sec"><small>Objetivo</small><div class="cd-objs big">${objHTML(lv, M, O, 0, true)}</div></div>
        <p class="lv-dica"><i>${ico('luz')}</i><span>${esc(lv.dica)}</span></p>
        <div class="lv-go">
          <span class="lv-mov"><b>${lv.mov}</b><small>jogadas</small></span>
          <button type="button" class="cd-btn big oc-play" data-go><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">JOGAR</span></button>
        </div>
        <div class="lv-vidas" data-vidas="longo"><span class="lj2-vhs">${Array.from({ length: 5 }, (_, k) => HEART('oc-vh' + (k < V().n ? ' on' : ''))).join('')}</span><small data-vt></small></div>`, 'cd-pre' + (inf ? ' hf-pre' : ''));
      m.querySelector('.cd-sheet').style.setProperty('--zc', inf ? '234, 179, 8' : z.cor);
      // aberto por cima de uma fase já terminada (botão PRÓXIMA): fechar leva ao mapa, senão o jogo ficaria preso nela
      const foraDoMapa = !dev.querySelector('.cd-s-map');
      if (foraDoMapa) m.classList.add('fixo');
      m.querySelector('[data-x]').addEventListener('click', () => { fecha(); if (foraDoMapa) later(() => mapa(inf ? 'hall' : n), 200); });
      pintaVidas();
      m.querySelector('[data-go]').addEventListener('click', () => {
        if (V().n < 1) { fecha(); return later(() => semVidas(n, inf), 160); }
        SOM.entrar(); musicaPara('jogar'); fecha(); later(() => iniciar(n, inf), 160);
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
      virus: ['Limpe os vírus', 'Os vírus laranja ficam por baixo das peças. Combine peças em cima deles até não sobrar nenhum.', ['Os vírus escuros têm duas camadas: limpe duas vezes', 'Varreduras limpam muitos de uma vez']],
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
    function partida(n, extra = null, comVida = false, inf = false) {
      calado = false; // nada de silêncio herdado de um TURBO
      let vidaVolta = comVida; // a vida gasta para começar volta quando vence
      musicaPara(inf ? 'suave' : 'fade'); // durante a fase não tem música (se ainda houver alguma tocando, some num fade)
      ambPara(1.9); // a trilha do MODO INFINITO some junto, abafando
      { const a = audio(); if (a) carregaMusica(a, 'oc'); } // deixa a do OVERCLOCK pronta para entrar sem atraso
      jogo?.stop();
      const lv = JSON.parse(JSON.stringify(FASES[n - 1])), z = ZONAS[lv.zona];
      const M = Mo.criar(lv), O = Mo.objetivo(lv, M);
      O.itens(0);
      // Ordem de Serviço: conta as peças do tipo pedido que saem do tabuleiro (se a ordem ainda não está completa)
      const osTipo = OS && !OS.pronto() ? OS.estado().t : -1;
      let osPegou = 0;
      const osFecha = () => { if (!OS || !osPegou) return; const r = OS.soma(osPegou); osPegou = 0; osFeedback = osFeedback ? { ...r, de: osFeedback.de } : r; };
      let raw = 0, piso = 0, ganhoFase = 0, saldoTela = saldo(), mov = lv.mov, limpas = 0, xpFase = 0, ocupado = false, acabou = false, modo = '', sel = null, ociosoT = 0;
      const pts13 = () => Math.max(piso, Math.round((raw * PTS_MAX) / (lv.teto * FACIL))); // passa de 13.000 à vontade (as conquistas vão até o Ultrastar)
      /* personagem equipado na loja: o topo vira o banner dele (jogadas, objetivos e a barra da habilidade) */
      const PERS = window.HC_loja?.equipped?.('personagem'), HAB = PERS?.match?.pecas ? PERS.match : null;
      const heroiHTML = () => `<i class="och-bg" aria-hidden="true"><i class="och-glow"></i><i class="och-ray"></i><i class="och-dots"></i></i>
              <div class="och-l"><div class="cd-mov och-mov"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="t" cx="32" cy="32" r="28"/><circle class="a" id="och-arc" cx="32" cy="32" r="28" pathLength="100"/></svg><b id="cd-mov">${mov}</b><small>jogadas</small></div>
                <span class="och-fase">${inf ? '<b>Fase Infinita</b><small>Hall da Fama</small>' : `<b>Fase ${n}</b><small>${esc(z.nome)}</small>`}</span></div>
              <div class="och-m"><small class="och-k">Objetivos</small><div class="cd-objs" id="cd-objs"></div>
                <div class="och-carga"><span class="och-pcs">${HAB.pecas.map((t) => `<img src="${IMG3D(t)}" alt="">`).join('')}</span><i class="och-trk"><i class="och-fill" id="och-fill"></i><b class="och-n" id="och-n">0/${HAB.carga}</b></i></div></div>
              <span class="och-buff" id="och-buff" hidden></span>
              <span class="och-char"><img src="${PERS.img}" alt="${esc(PERS.nome)}" draggable="false"></span>
              <span class="och-pronto">Arraste no trilho ↓</span>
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
        <div class="cd-score">
          ${HAB ? swapHTML(true, heroiHTML(), true, 'oc-hero') : swapHTML(true, `<div class="cd-mov"><b id="cd-mov">${mov}</b><small>jogadas</small></div><div class="oc-info-fase${inf ? ' inf' : ''}"><small>Fase</small><b>${inf ? '∞' : n}</b><em>${inf ? 'Infinita' : `${lv.zona + 1}. ${esc(z.nome)}`}</em></div><div class="oc-info-obj"><small>Objetivo</small><div class="cd-objs" id="cd-objs"></div></div>`, true)}
          <div class="cd-lin" id="cd-arc">
            <div class="cd-lbar">
              <i class="trk"><i class="fill" id="cd-afill"><i class="cor" aria-hidden="true"></i>${Array.from({ length: 7 }, (_, k) => `<i class="pp" style="--y:${[22, 62, 40, 78, 30, 55, 70][k]}%;--d:${(1.5 + (k % 3) * .35).toFixed(2)}s;--dl:${(-k * .41).toFixed(2)}s;--s:${[5, 3, 4, 3, 6, 4, 3][k]}px"></i>`).join('')}</i>${MARCAS.slice(1, -1).map((t) => `<i class="tk" style="left:${barPct(t).toFixed(2)}%"></i>`).join('')}<img class="cd-lselo" id="cd-lselo" alt="" aria-hidden="true"></i>
              <span class="cd-pts fora" id="cd-ptag" aria-label="Pontos"><b id="cd-pts">0</b></span>
              ${/* as 5 estrelas ficam juntinhas no meio, acima da barra (como na pontuação final das lições);
                   no Megastar e no Ultrastar as próprias 5 mudam de cor. Os marcadores super/mega ficam invisíveis
                   no centro, só para o ganho de moedas sair dali */ ''}
              ${MARCAS.slice(1).map((t, k) => { const id = k < 5 ? k : k === 5 ? 'super' : 'mega'; return k < 5
                ? `<span class="cd-sm" style="--k:${k - 2};--i:${k}" data-s="${id}"><img class="f" src="assets/estrelas/estrela-amarela.png?v=2" alt=""><img class="fs" src="assets/estrelas/estrela-megastar.png?v=2" alt=""><img class="fm" src="assets/estrelas/estrela-ultrastar.png?v=2" alt=""></span>`
                : `<span class="cd-sm rk oculta" data-s="${id}" aria-hidden="true"></span>`; }).join('')}
            </div>
          </div>
        </div>
        <div class="cd-stage" id="cd-stage"><div class="cd-board" id="cd-board"></div><div class="cd-fx" id="cd-fx"></div></div>
        <footer class="cd-boost${HAB ? ' com-trilho' : ''}">
          ${HAB ? `<div class="hb-rail" id="hb-rail">
            <i class="hb-trk" aria-hidden="true"><i class="hb-luz"></i><svg class="hb-raio" viewBox="0 0 300 24" preserveAspectRatio="none"><polyline points="0,12 10,12 20,5 32,18 46,6 60,17 74,4 90,18 104,7 120,16 136,5 150,19 166,6 180,17 196,4 212,18 226,7 242,16 258,5 272,18 288,9 300,12"/></svg></i>
            <span class="hb-txt" aria-hidden="true">Arraste: <b>${esc(HAB.nome)}</b><i class="hb-setas">›››</i></span>
            <i class="hb-fim" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4 13.5h6.5L9 22l11-12.5h-6.8z" fill="currentColor"/></svg></i>
            <button type="button" class="hb-knob" aria-label="Arraste para a direita para ativar ${esc(HAB.nome)}"><svg class="hb-plug" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 16h7" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" fill="none"/><rect x="9" y="8" width="13" height="16" rx="4" fill="currentColor"/><path d="M22 12h6M22 20h6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M14.6 11.5 12 16.6h3.4l-1.6 4 4.4-5.6h-3.3l1.7-3.5z" fill="#fde047"/></svg><i class="hb-faisca" aria-hidden="true"></i></button>
          </div>` : ''}
          <div class="cd-boost-row">
            <button type="button" class="cd-bt oc-pause" data-a="pausa" aria-label="Pausar"><i class="cd-bt-ic">${ico('pause')}</i><span>Pausa</span></button>
            ${PODERES_JOGO.map((pw) => `<button type="button" class="cd-bt" data-b="${pw.b}"><i class="cd-bt-ic"><img src="${PW_IMG(pw)}" alt="" draggable="false"></i><span>${pw.curto}</span><em class="cd-bt-n" data-n="${pw.id}">${qtdPw(pw.id) || '+'}</em></button>`).join('')}
          </div>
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
          virus(r, c, v) { const el = board.querySelector(`[data-cl="${r}-${c}"]`); if (!el) return; el.classList.remove('v1', 'v2'); if (v) el.classList.add('v' + v); D.faisca(r, c, '#fdba74', 5); },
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
        { const f = s.querySelector('#cd-afill'); f.style.width = `${pct.toFixed(2)}%`; f.style.backgroundSize = `${f.parentElement.clientWidth}px 100%`; } // o gradiente fica parado na barra inteira (amarelo no começo, rosa no fim), como na tela de pontuação
        tag.style.left = `${pct.toFixed(2)}%`; tag.classList.toggle('fora', (tag.parentElement.clientWidth * pct) / 100 < tag.offsetWidth + 22); // cabe dentro da parte cheia? senão vai logo depois da ponta
        const st = starsOf(p);
        s.querySelectorAll('.cd-sm').forEach((m, i) => {
          const k = m.dataset.s, on = k === 'super' ? p >= SUPER_AT : k === 'mega' ? p >= MEGA_AT : +k < st;
          if (!on || m.classList.contains('on')) return;
          m.classList.add('on'); SOM.estrela(i);
          // Megastar / Ultrastar: as 5 estrelas da barra mudam de cor de uma vez, com um quique
          if (k === 'super' || k === 'mega') { const lin = s.querySelector('#cd-arc'); lin.classList.add(k);
            // selo reduzido (Megastar / Ultrastar) entra deslizando no começo da barra
            const sl = s.querySelector('#cd-lselo');
            if (sl) { sl.src = `assets/estrelas/selo-${k === 'mega' ? 'ultrastar' : 'megastar'}.png?v=3`; sl.classList.remove('in'); void sl.offsetWidth; sl.classList.add('in'); } lin.querySelectorAll('.cd-sm:not(.oculta)').forEach((e) => { e.classList.remove('vira'); void e.offsetWidth; e.classList.add('vira'); }); }
          // cada conquista rende moedas na hora: elas saem girando da estrela e descem até o saldo
          const v = k === 'super' ? SUPERSTAR : k === 'mega' ? MEGASTAR : POR_ESTRELA;
          ganhoFase = Math.round((ganhoFase + v) * 100) / 100;
          window.HC_cash?.add(v, `jogo-${COD}-fase-${n}:${k === 'super' || k === 'mega' ? k : 'estrela'}`);
          later(() => chuvaMoedas(m, v), 350);
          // e XP na plataforma: um "+123 XP" sobe da estrela
          if (window.HC_xp) { window.HC_xp.add(XP_ESTRELA); xpFase += XP_ESTRELA; xpVoa(m); }
        });
        starsMostradas = st;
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
      /* TURBO: 'pulando' faz o fim da fase acontecer na hora (só as contas, sem animação nem som);
         aguarda() é a espera do jogo que o TURBO corta no meio */
      let pulando = false;
      const acordar = new Set();
      const aguarda = (ms) => (pulando ? Promise.resolve() : new Promise((ok) => { const f = () => { acordar.delete(f); clearTimeout(t); ok(); }; const t = setTimeout(f, ms); acordar.add(f); }));
      let filaMoedas = Promise.resolve();
      function setSaldo(v) { saldoTela = v; const b = s.querySelector('.oc-swap .ocw-v'); if (b) b.textContent = fmtC(v); }
      // "Nesta fase": o quanto a partida já rendeu (estrelas + habilidade do personagem); sobe junto com as moedinhas
      let faseTela = 0;
      function setFase(v) { const b = s.querySelector('.oc-swap .ocw-fv'); if (b && v !== faseTela) { b.textContent = '+' + fmtC(v); b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick'); } faseTela = v; }
      function chuvaMoedas(de, valor) { filaMoedas = filaMoedas.then(() => vivo && moedasNoArco(de, valor)); }
      /* moedas de uma estrela (e do Overclock / da habilidade do personagem): o banner do topo NÃO gira —
         o valor ganho aparece rapidinho no centro do tabuleiro (moeda girando + "+7,00") e sobe sumindo;
         o Saldo HC e o "Nesta fase" do banner são atualizados por baixo, sem chamar atenção */
      async function moedasNoArco(de, valor) {
        setSaldo(Math.round((saldoTela + valor) * 100) / 100); setFase(Math.min(ganhoFase, Math.round((faseTela + valor) * 100) / 100));
        if (pulando || !vivo || !stage.isConnected) return;
        const e = document.createElement('div'); e.className = 'cd-ganho'; e.setAttribute('aria-hidden', 'true');
        e.innerHTML = `<i class="cg-luz"></i><span class="cg-coin"><img src="${COIN}" alt=""></span><b>+${fmtC(valor)}</b>`;
        stage.appendChild(e); SOM.moeda(); vibra(15);
        setTimeout(() => e.remove(), 1300);
        await aguarda(420); // o próximo ganho (se houver) entra logo em seguida, sem esperar este sumir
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
        if (pulando) { if (osTipo >= 0) osPegou += ev.clears.reduce((a, x) => a + (x.t === osTipo), 0); return; } // TURBO: só a conta
        // a tecla precisa de tempo para saltar até o alvo antes das peças sumirem
        if (ev.beams.length) { ev.beams.forEach(raio); await aguarda(ev.beams.some((b) => b.k === 'k' && b.to) ? (rapido ? 620 : 860) : rapido ? 90 : B.pixi ? 130 : 170); }
        const cores = COR_PECA;
        ev.clears.forEach((x, i) => {
          const v = B.tira(x.id); if (!v) return;
          v.sai(i); // em PixiJS cada peça explode com as próprias partículas
          if (!B.pixi && i % (ev.clears.length > 14 ? 4 : 2) === 0) faisca(x.r, x.c, cores[x.t] || '#fde047', 3);
        });
        if (osTipo >= 0) osPegou += ev.clears.reduce((a, x) => a + (x.t === osTipo), 0);
        if (ev.clears.length) { SOM.pop(mult); vibra(mult >= 3 ? 16 : 9); const m = ev.clears[Math.floor(ev.clears.length / 2)]; texto(m.r, m.c, '+' + fmtP((ev.pts * PTS_MAX) / (lv.teto * FACIL))); }
        atualizaFundo(ev);
        ev.created.forEach((x) => { B.peca(x, x.r, x.c).nasce(); SOM.esp(); });
        hud();
        await aguarda(rapido ? 170 : B.pixi ? 210 : 290); // em PixiJS as peças somem mais rápido
      }
      /* queda: o motor calcula a queda inteira e cada peça desliza de uma vez só até o lugar final
         (antes era casa por casa, aos trancos). Peças novas entram de cima, empilhadas por coluna. */
      async function assenta(rapido = false) {
        if (pulando) { do while (M.queda()); while (M.baixar().length); return; } // TURBO: as peças caem sem animação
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
            await aguarda(maior + 20);
          }
          const fs = M.baixar();
          if (fs.length) {
            fs.forEach(({ r, c, id }) => { B.tira(id)?.saiu(); texto(r, c, 'Baixado!', 'ok'); faisca(r, c, '#fde047', 10); });
            SOM.baixar(); hud(); await aguarda(380); continue;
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
      /* botão TURBO (como o botão turbo dos PCs antigos): aparece quando a fase entra em Overclock. Tocado,
         ele mesmo se anima (a chave liga, o LED acende, a energia carrega e explode num clarão) e o jogo pula
         direto para o fim: as jogadas extras e os especiais são calculados na hora e a tela de pontuação
         já abre pronta, sem contagem. 'pico' é o momento do clarão, quando a tela de pontuação entra. */
      function botaoTurbo() {
        const b = turboBtn('tb-jogo'); b.setAttribute('aria-label', 'Turbo: pular para o resultado');
        // véu em degradê por cima da bandeja de poderes (no Overclock eles não servem mais) + o TURBO em destaque
        const veu = document.createElement('div'); veu.className = 'cd-tbveu'; veu.setAttribute('aria-hidden', 'true');
        veu.innerHTML = '<small class="tbveu-t">Toque para pular para o resultado</small>';
        s.appendChild(veu); s.appendChild(b); later(() => { veu.classList.add('in'); b.classList.add('in'); }, 60);
        let liga = null;
        const pico = new Promise((ok) => { liga = ok; });
        b.addEventListener('click', () => {
          if (pulando) return;
          turboFx(b).then(liga);
          pulando = true; acordar.forEach((f) => f()); dica(false);
          setTimeout(() => { calado = true; }, 30); // o som do TURBO já foi agendado; o resto fica em silêncio
        });
        let feito = false;
        const fim = () => { if (feito) return; feito = true; b.classList.add('out'); veu.classList.remove('in'); setTimeout(() => { b.remove(); veu.remove(); }, 350); };
        return { fim, pico };
      }
      /* desenho do botão TURBO (o mesmo na partida e na tela de pontuação) */
      function turboBtn(cls = '') {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'cd-turbo ' + cls;
        b.innerHTML = `<i class="tb-anel" aria-hidden="true"></i><i class="tb-led" aria-hidden="true"></i><span class="tb-t">TURBO</span><svg class="tb-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l7 7-7 7M12 5l7 7-7 7"/></svg>`;
        return b;
      }
      /* animação do TURBO: o botão afunda e liga, carrega com raios e solta um clarão que cobre a tela;
         a promessa resolve no auge do clarão (é aí que o resultado aparece por baixo) */
      function turboFx(b) {
        b.classList.add('liga'); SOM.turbo(); vibra([15, 40, 25, 30, 60]);
        const r = b.getBoundingClientRect(), d = dev.getBoundingClientRect();
        const fx = document.createElement('div'); fx.className = 'cd-tbfx'; fx.setAttribute('aria-hidden', 'true');
        fx.style.setProperty('--x', `${((r.left + r.width / 2 - d.left) / d.width * 100).toFixed(1)}%`);
        fx.style.setProperty('--y', `${((r.top + r.height / 2 - d.top) / d.height * 100).toFixed(1)}%`);
        fx.innerHTML = `<i class="tbfx-linhas"></i><i class="tbfx-onda"></i><i class="tbfx-luz"></i><b class="tbfx-t">TURBO</b>`;
        dev.appendChild(fx);
        setTimeout(() => fx.remove(), 1500);
        return new Promise((ok) => setTimeout(ok, 720));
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
        await aguarda(2300);
        o.classList.add('out'); setTimeout(() => o.remove(), 500);
        if (pulando) return;
        stage.classList.add('oc-on'); fundoOC(true);
        await aguarda(250);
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
        let tb = null;
        if (mov > 0) { tb = botaoTurbo(); await overclock(); }
        else { banner('<b>Fase concluída!</b>', 'win'); SOM.vitoria(); await sleep(1300); }
        // overclock: cada jogada que sobrou vira uma Varredura que dispara
        let carga = 0;
        while (mov > 0 && vivo) {
          const c = M.turbo(); if (!c) break;
          if (!pulando) SOM.carga(carga++);
          const p = M.pc[c[0]][c[1]];
          if (!pulando && B.get(p.id)) { B.tira(p.id).remove(); B.peca(p, c[0], c[1]).nasce(); } // a peça vira Varredura
          mov--; raw += 300; if (!pulando) hud(); // no TURBO o placar atualiza uma vez só, no fim
          await aguarda(110);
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
        if (pulando) hud();
        if (!vivo) { tb?.fim(); return; }
        await aguarda(400);
        piso = STAR_AT[0]; hud(); // vencer garante pelo menos 1 estrela (e as moedas dela)
        if (vidaVolta) { vidaVolta = false; window.HC_loja?.devolveVida?.(); }
        const p = pts13();
        const recorde = (prog()[n] || 0);
        // fase infinita: não mexe nas estrelas nem no progresso da fase original; o resultado vai para o Hall
        const bAntes = HST.bytes, hallRes = inf ? hallResultado(p) : null;
        if (!inf) J.salvar(COD, n, p);
        await filaMoedas; await aguarda(250); // deixa as últimas moedas entrarem no saldo
        if (pulando) await tb.pico; // TURBO: a tela de pontuação entra no clarão
        if (!vivo) { tb?.fim(); return; }
        window.HC_xp?.flush();
        osFecha();
        if (inf) telaJornada(p, ganhoFase, hallRes, bAntes); else telaVitoria(p, recorde, ganhoFase, pulando);
        tb?.fim();
      }
      /* TURBO na tela de pontuação: tocado, o botão faz a animação dele e, no clarão, a tela pula para o
         resultado final (contagem, estrelas, moedas e botões de uma vez, em silêncio, com um acorde no fim).
         pulado = o jogador já usou o TURBO no Overclock: a tela abre direto no final. */
      function ligaTurboTela(m, pulado, final) {
        const fecha = () => { m.classList.add('rapido', 'pulou'); final(); setTimeout(() => { calado = false; if (m.isConnected) { SOM.kb?.(3); vibra(20); } }, 400); };
        if (pulado) { calado = true; return fecha(); }
        const b = m.querySelector('[data-pula]');
        b?.addEventListener('click', () => {
          if (b.classList.contains('liga')) return;
          turboFx(b).then(() => { calado = true; fecha(); });
        });
      }
      /* tela de resultado (no estilo da do Hall da Fama, na cor da zona): brilho que respira, grade e bits subindo;
         a pontuação conta numa barra com as marcas das estrelas, e cada estrela acende quando a contagem passa
         pela marca dela; no Megastar e no Ultrastar as mesmas 5 mudam de cor. Depois as moedas e os botões.
         Um toque na tela acelera a contagem. */
      /* banner da conquista na tela de pontuação: aparece no Megastar e troca para Ultrastar quando a contagem chega lá */
      function mostraRank(m, cls) {
        const b = m.querySelector('.rs-rank'); if (!b) return;
        const nome = cls === 'mega' ? 'ultrastar' : 'megastar';
        b.src = `assets/estrelas/titulo-${nome}.png?v=2`; b.alt = nome === 'ultrastar' ? 'Ultrastar' : 'Megastar';
        b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
      }
      function telaVitoria(p, recorde, ganho, pulado = false) {
        const st = starsOf(p), rk = rankOf(p), kind = rk === 'mega' ? 'ultrastar' : rk === 'super' ? 'megastar' : 'amarela';
        const ultima = n >= FASES.length, novo = recorde && p > recorde;
        const titulo = rk === 'mega' ? 'PERFEITO!' : rk === 'super' ? 'INCRÍVEL!' : st >= 4 ? 'MUITO BEM!' : st >= 2 ? 'BOA!' : 'VENCEU!';
        const bits = Array.from({ length: 22 }, (_, k) => `<i style="left:${(k * 37 + 11) % 100}%;--d:${5 + (k % 5)}s;--dl:${-(k * .83).toFixed(2)}s;--s:${.7 + (k % 4) * .18}">${k % 3 ? 1 : 0}</i>`).join('');
        const { m } = modal(`
          <div class="hfr-bg" aria-hidden="true"><i class="hfr-grade"></i><i class="hfr-luz"></i><div class="hfr-bits">${bits}</div></div>
          <span class="lv-zone rs-zone hfr-zona"><b>${lv.zona + 1}</b>Fase ${n} · ${esc(z.nome)}</span>
          <div class="rs-title hfr-t"><span class="s">${titulo}</span><span class="f">${titulo}</span></div>
          ${rk ? `<img class="rs-rank" src="assets/estrelas/titulo-megastar.png?v=2" alt="Megastar">` : ''}
          <section class="hfr-card vt-card">
            <header class="hfr-card-h"><small>Pontuação</small><span class="hfr-tot vt-rec${novo ? ' novo' : ''}" data-rec>${novo ? 'Novo recorde!' : recorde ? `Recorde ${fmtP(recorde)}` : 'Primeira vez!'}</span></header>
            <div class="hfr-cont vt-cont" data-cont><span class="hfr-val"><b class="hfr-num" data-num>0</b></span><small class="hfr-sub" data-sub>&nbsp;</small><i class="hfr-cont-flash" aria-hidden="true"></i></div>
            <div class="vt-bar" data-stars aria-hidden="true"><i class="vt-trk"><i class="vt-fill" data-fill></i></i>
              ${Array.from({ length: 5 }, (_, k) => `<span class="vt-s" data-st="${k}" style="--k:${k - 2};--i:${k}"><img class="e" src="assets/estrelas/estrela-vazia.png?v=2" alt=""><img class="f" src="assets/estrelas/estrela-amarela.png?v=2" alt=""><img class="fs" src="assets/estrelas/estrela-megastar.png?v=2" alt=""><img class="fm" src="assets/estrelas/estrela-ultrastar.png?v=2" alt=""><i class="hfr-st-luz"></i></span>`).join('')}
            </div>
          </section>
          ${ganho ? `<div class="rs-coin vt-coin">
            <div class="rs-coin-top"><span class="cd-wc"><img src="${COIN}" alt=""></span><span><small>Moedas ganhas</small><b>+${fmtC(ganho)}</b></span></div>
            <div class="rs-coin-chips">
              <span><img src="assets/estrelas/estrela-amarela.png?v=2" alt="">${st}× <b>${fmtC(st * POR_ESTRELA)}</b></span>
              ${rk ? `<span class="s"><img src="assets/estrelas/estrela-megastar.png?v=2" alt="">Megastar <b>+${fmtC(SUPERSTAR)}</b></span>` : ''}
              ${rk === 'mega' ? `<span class="m"><img src="assets/estrelas/estrela-ultrastar.png?v=2" alt="">Ultrastar <b>+${fmtC(MEGASTAR)}</b></span>` : ''}
              ${xpFase ? `<span class="xp"><i>XP</i>Plataforma <b>+${xpFase.toLocaleString('pt-BR')}</b></span>` : ''}
            </div>
            <div class="rs-coin-saldo"><img src="${COIN}" alt="">Seu Saldo HC <em>${fmtC(saldo())}</em></div>
          </div>` : ''}
          <div class="rs-act">
            ${ultima ? (HST.ok ? `<button type="button" class="cd-btn big hf-play" data-a="hall"><span class="oc-play-ic">${ico('coroa')}</span><span class="oc-play-t">HALL DA FAMA</span></button>` : '') : `<button type="button" class="cd-btn big oc-play" data-a="prox"><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">PRÓXIMA</span></button>`}
            <div class="cd-menu-row"><button type="button" class="cd-btn soft oc-sec" data-a="de-novo">${ico('refresh')}De novo</button><button type="button" class="cd-btn soft oc-sec" data-a="mapa">${ico('mapa')}Mapa</button></div>
          </div>
          ${pulado ? '' : `<button type="button" class="cd-turbo hfr-pula in" data-pula aria-label="Turbo: pular para o resultado"><i class="tb-anel" aria-hidden="true"></i><i class="tb-led" aria-hidden="true"></i><span class="tb-t">TURBO</span><svg class="tb-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l7 7-7 7M12 5l7 7-7 7"/></svg></button>`}`, 'cd-win rs fixo hf-rs hfr vt');
        m.style.setProperty('--zc', z.cor);
        const $ = (q) => m.querySelector(q), num = $('[data-num]'), sub = $('[data-sub]'), fill = $('[data-fill]'), cont = $('[data-cont]');
        let vel = 1;
        const esperas = new Set();
        const espera = (ms) => new Promise((ok) => { const f = () => { esperas.delete(f); clearTimeout(t); ok(); }; const t = setTimeout(f, ms / vel); esperas.add(f); });
        m.addEventListener('pointerdown', (e) => { if (e.target.closest('button') || vel > 1) return; vel = 4; m.classList.add('rapido'); });
        ligaTurboTela(m, pulado, () => { vel = 1e6; esperas.forEach((f) => f()); });
        const vivoM = () => vivo && m.isConnected;
        const pisca = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
        const nomeNivel = (v) => (v >= MEGA_AT ? 'Ultrastar!' : v >= SUPER_AT ? 'Megastar!' : `${starsOf(v)} ${starsOf(v) === 1 ? 'estrela' : 'estrelas'}`);
        const proxMeta = (v) => { const t = MARCAS.find((x) => x > v); return t ? `faltam ${fmtP(t - v)} para ${t >= MEGA_AT ? 'Ultrastar' : t >= SUPER_AT ? 'Megastar' : `${STAR_AT.indexOf(t) + 1}ª estrela`}` : ''; };
        const viraEstrelas = (cls) => { const row = $('[data-stars]'); row.classList.add(cls); row.querySelectorAll('.vt-s').forEach((e) => pisca(e, 'vira')); mostraRank(m, cls); };
        (async () => {
          await espera(700); if (!vivoM()) return;
          // a pontuação conta de 0 até p; ao passar por cada marca, a estrela dela acende
          let acesas = 0, nivel = '';
          const D = 1400 + Math.min(1, p / MEGA_AT) * 1600;
          await new Promise((ok) => {
            let t0 = performance.now(), feito = 0, ult = performance.now();
            const passo = (t) => {
              if (!vivoM()) return ok();
              feito += (t - ult) * vel; ult = t;
              const k = Math.min(1, feito / D), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, v = Math.round(p * e);
              num.textContent = fmtP(v); fill.style.width = `${barPct(Math.min(v, MEGA_AT)).toFixed(2)}%`;
              while (acesas < st && v >= STAR_AT[acesas]) {
                const el = $(`[data-st="${acesas}"]`); el.classList.add('on', 'got');
                SOM.estrela(acesas); vibra(12); pisca(cont, 'forma'); acesas++;
              }
              if (!nivel && rk && v >= SUPER_AT) { nivel = 'super'; viraEstrelas('super'); SOM.frase(); vibra(20); }
              if (nivel !== 'mega' && rk === 'mega' && v >= MEGA_AT) { nivel = 'mega'; viraEstrelas('mega'); SOM.frase(); vibra(25); }
              sub.textContent = k < 1 ? (proxMeta(v) || nomeNivel(v)) : nomeNivel(v);
              if (k < 1) requestAnimationFrame(passo); else ok();
            };
            requestAnimationFrame(passo);
          });
          if (!vivoM()) return;
          pisca(cont, 'forma'); cont.classList.add('fim'); $('.vt-card').classList.add('cheia');
          if (novo) { pisca($('[data-rec]'), 'bate'); SOM.kb?.(4); }
          await espera(rk ? 550 : 300); if (!vivoM()) return;
          if (ganho) { const c = $('.rs-coin'); c.querySelector('em').textContent = fmtC(saldo()); c.classList.add('in'); SOM.moeda(); await espera(350); }
          $('.rs-act')?.classList.add('in'); $('[data-pula]')?.classList.add('fim');
        })();
        $('[data-a="prox"]')?.addEventListener('click', () => { m.remove(); antes(n + 1); });
        $('[data-a="hall"]')?.addEventListener('click', () => { m.remove(); mapa('hall'); });
        $('[data-a="de-novo"]').addEventListener('click', () => { musicaPara('jogar'); m.remove(); iniciar(n); });
        $('[data-a="mapa"]').addEventListener('click', () => { m.remove(); mapa(n + 1); });
      }
      /* ---------- fase infinita: o Supabase confere e soma os bytes (5 estrelas ou mais) ---------- */
      function hallResultado(p) {
        const st = starsOf(p), rk = rankOf(p), de = HST.bytes;
        if (st < HALL.MIN_ESTRELAS) return Promise.resolve({ de, bytes: de, ganho: 0 }); // nada muda: repete a mesma fase
        return J.hall.resultado(COD, n, st, rk === 'mega' ? 2 : rk === 'super' ? 1 : 0)
          .then((r) => { HST = { ...HST, bytes: r.bytes, posicao: r.posicao, fase: r.ganho ? null : HST.fase }; return { ...r, de }; })
          .catch((e) => ({ de, bytes: de, ganho: 0, erro: e.message || 'Não deu para guardar os bytes.' }));
      }
      /* ---------- jornada infinita: depois do Overclock, o personagem equipado pergunta se continua ----------
         CONTINUAR sorteia a próxima (no Supabase) e entra direto nela; CONFERIR ARMAZENAMENTO abre o resultado
         detalhado (telaInfinita); SAIR volta ao Hall. Os bytes só são gravados pelo servidor (hallResultado). */
      function telaJornada(p, moedas, resP, bAntes) {
        const st = starsOf(p), rk = rankOf(p), kind = rk === 'mega' ? 'ultrastar' : rk === 'super' ? 'megastar' : 'amarela';
        const ganhou = st >= HALL.MIN_ESTRELAS, total = bytesDe(p), nj = Math.max(1, jornada.n), P = heroiJornada();
        const falta = HALL.MIN_ESTRELAS - st;
        const fala = ganhou ? (rk === 'mega' ? 'Ultrastar! Que jornada!' : rk === 'super' ? 'Megastar! Tá voando!' : 'Mandou bem! Fase limpa.')
          : `Faltou ${falta === 1 ? '1 estrela' : `${falta} estrelas`}. A mesma fase te espera!`;
        const c1 = P?.cores?.[0] || '#fbbf24', c2 = P?.cores?.[1] || c1;
        const { m } = modal(`
          <div class="hfj-bg" aria-hidden="true"><i class="hfj-grade"></i><i class="hfj-luz"></i>
            <div class="hfj-tunel">${Array.from({ length: 5 }, (_, k) => `<i style="--k:${k}"></i>`).join('')}</div></div>
          <span class="hfj-k">${ico('infinito')}Jornada infinita · <b>${nj}ª fase</b> ${ganhou ? 'concluída' : 'quase lá'}</span>
          <div class="hfj-palco" style="--pc:${c1};--pc2:${c2}">
            <i class="hfj-aura" aria-hidden="true"></i><i class="hfj-chao" aria-hidden="true"></i>
            ${P ? `<img class="hfj-p" src="${P.img}" alt="${esc(P.nome)}" draggable="false">` : ''}
            <div class="hfj-balao">
              ${P ? `<small class="hfj-nome">${esc(P.nome)}</small>` : ''}
              <b class="hfj-q">Continuar jornada infinita?</b>
              <span class="hfj-fala">${fala}</span>
            </div>
          </div>
          <div class="hfj-res">
            <span class="hfj-st">${Array.from({ length: 5 }, (_, k) => `<img src="assets/estrelas/estrela-${k < st ? kind : 'vazia'}.png?v=2" alt="" style="--k:${k}">`).join('')}</span>
            ${ganhou ? `<span class="hfj-ganho">${seloB(total, 'mini')}<b>+${fmtB(total)}</b></span>` : `<span class="hfj-ganho off">${ico('lock')}<b>5★ liberam bytes</b></span>`}
            ${moedas ? `<span class="hfj-moe"><img src="${COIN}" alt="">+${fmtC(moedas)}</span>` : ''}
          </div>
          <div class="hfj-hd" data-hd>${hdHTML(bAntes, HST.posicao, 'Armazenamento total')}</div>
          <small class="hfj-nj" data-nj>${jornada.bytes ? `Nesta jornada: <b>+${fmtB(jornada.bytes)}</b>` : '&nbsp;'}</small>
          <div class="hfj-act">
            <button type="button" class="cd-btn big hf-play" data-a="cont"><span class="oc-play-ic">${ico('infinito')}</span><span class="oc-play-t">CONTINUAR</span></button>
            <div class="hf-row">
              <button type="button" class="cd-btn soft hf-sec" data-a="conf">${ico('disco')}Conferir armazenamento</button>
              <button type="button" class="cd-btn soft hf-sec hfj-sair" data-a="sair">${ico('x')}Sair</button>
            </div>
          </div>`, 'cd-win rs fixo hfj');
        SOM.vitoria(); vibra(20);
        const box = m.querySelector('[data-hd]');
        /* o total conta do antigo ao novo assim que o servidor responde (cores e selo trocam junto com a unidade) */
        resP.then((r) => {
          if (!vivo || !m.isConnected) return;
          if (r.erro) return box.insertAdjacentHTML('beforeend', `<p class="hf-erro">${esc(r.erro)}</p>`);
          if (!r.ganho) return;
          jornada.bytes += r.ganho;
          const nj2 = m.querySelector('[data-nj]'); nj2.innerHTML = `Nesta jornada: <b>+${fmtB(jornada.bytes)}</b>`; nj2.classList.add('in');
          const de = r.de, ate = r.bytes, t0 = performance.now(), dur = 1400;
          let kAtual = nivelB(de), ult = -1;
          setTimeout(() => {
            box.classList.add('enche');
            const passo = (t) => {
              if (!vivo || !m.isConnected) return;
              const k = Math.min(1, (t - t0 - 650) / dur); if (k < 0) return requestAnimationFrame(passo);
              const v = de + (ate - de) * (1 - (1 - k) ** 3), pr = proxB(v);
              if (pr.k !== kAtual) { kAtual = pr.k; box.innerHTML = hdHTML(v, HST.posicao, 'Armazenamento total'); SOM.sobe?.(); vibra(30); }
              box.querySelector('[data-hv]').textContent = fmtB(v);
              box.querySelector('[data-hb]').style.width = Math.max(1.5, pr.pct).toFixed(2) + '%';
              box.querySelector('[data-ht]').textContent = pr.txt;
              const q = Math.floor(k * 16); if (q !== ult) { ult = q; SOM.tique(q % 12); }
              if (k < 1) return requestAnimationFrame(passo);
              box.classList.remove('enche'); box.innerHTML = hdHTML(ate, r.posicao, 'Armazenamento total');
              box.classList.add('pronto'); SOM.kb?.(2);
            };
            requestAnimationFrame(passo);
          }, 0);
        });
        m.querySelector('[data-a="cont"]').addEventListener('click', (e) => continuaJornada(m, e.currentTarget, ganhou, resP));
        m.querySelector('[data-a="conf"]').addEventListener('click', async (e) => {
          e.currentTarget.classList.add('esp'); await resP; if (!vivo) return;
          m.classList.add('sai'); later(() => { m.remove(); telaInfinita(p, moedas, resP, false, bAntes); }, 260);
        });
        m.querySelector('[data-a="sair"]').addEventListener('click', async () => { await resP; jornada = { n: 0, bytes: 0 }; m.remove(); mapa('hall'); });
      }
      /* CONTINUAR: a tela é sugada para o centro (túnel) e a próxima Fase Infinita entra com o "MODO INFINITO" */
      async function continuaJornada(m, btn, ganhou, resP) {
        if (btn.classList.contains('esp')) return;
        btn.classList.add('esp');
        await resP; if (!vivo || !m.isConnected) return;
        if (ganhou) jornada.n = Math.max(1, jornada.n) + 1;
        m.classList.add('vai'); SOM.decola?.(); vibra(15);
        await sleep(420); if (!vivo) return;
        m.remove(); jogarInfinita(null, true);
      }
      /* ---------- tela de resultado da fase infinita: uma "transferência de dados" ----------
         1) as estrelas acendem uma a uma; de cada uma sai um pacote "+1024" que entra no contador e conta
            os bytes de 0 a 1024; em 1024 o número vira "1 KB" e desce para um chip do pente de memória
         2) Megastar e Ultrastar contam os KB que somam (+8 e +16), acendendo os outros chips
         3) o total da fase viaja até o disco do jogador, que conta do total antigo ao novo; ao passar de
            1024 (bytes → KB → MB → GB) mostra "1024 KB", vira "1 MB" (cor e selo novos) e continua contando
         Sem feixes girando: brilho que respira e bits (0 e 1) subindo. Um toque na tela acelera tudo.
         Com menos de 5 estrelas, os bytes contam "em espera", o cadeado fecha e eles escoam. */
      function telaInfinita(p, moedas, resP, pulado = false, bAntes = HST.bytes) {
        const nj = Math.max(1, jornada.n), P = heroiJornada();
        const st = starsOf(p), rk = rankOf(p), kind = rk === 'mega' ? 'ultrastar' : rk === 'super' ? 'megastar' : 'amarela';
        const ganhou = st >= HALL.MIN_ESTRELAS, total = bytesDe(p);
        const titulo = !ganhou ? 'QUASE!' : rk === 'mega' ? 'PERFEITO!' : rk === 'super' ? 'INCRÍVEL!' : 'MUITO BEM!';
        const KB_E = (5 * HALL.ESTRELA) / 1024, KB_S = HALL.SUPERSTAR / 1024, KB_M = HALL.MEGASTAR / 1024, KB_MAX = KB_E + KB_S + KB_M; // 5, 8, 16 → 29
        const grupo = (i) => (i < KB_E ? 'e' : i < KB_E + KB_S ? 's' : 'm');
        const bits = Array.from({ length: 26 }, (_, k) => `<i style="left:${(k * 37 + 11) % 100}%;--d:${5 + (k % 5)}s;--dl:${-(k * .83).toFixed(2)}s;--s:${.7 + (k % 4) * .18}">${k % 3 ? 1 : 0}</i>`).join('');
        const { m } = modal(`
          <div class="hfr-bg" aria-hidden="true"><i class="hfr-grade"></i><i class="hfr-luz"></i><div class="hfr-bits">${bits}</div></div>
          ${P ? `<div class="hfr-pers" aria-hidden="true" style="--pc:${P.cores?.[0] || '#fbbf24'};--pc2:${P.cores?.[1] || P.cores?.[0] || '#a855f7'}"><i class="hfr-pers-luz"></i><img src="${P.img}" alt="" draggable="false"></div>` : ''}
          <i class="hfr-veu" aria-hidden="true"></i>
          <span class="lv-zone hf-zone hfr-zona"><b>${ico('infinito')}</b>Jornada infinita · ${nj}ª fase</span>
          <i class="hfr-esp" aria-hidden="true"></i>
          <div class="rs-title hfr-t"><span class="s">${titulo}</span><span class="f">${titulo}</span></div>
          ${rk ? `<img class="rs-rank" src="assets/estrelas/titulo-megastar.png?v=2" alt="Megastar">` : ''}
          <div class="hfr-stars" data-stars>
            ${Array.from({ length: 5 }, (_, k) => `<span class="hfr-st" data-st="${k}" style="--i:${k}"><img class="e" src="assets/estrelas/estrela-vazia.png?v=2" alt=""><img class="f" src="assets/estrelas/estrela-${k < st ? 'amarela' : 'vazia'}.png?v=2" alt=""><img class="fs" src="assets/estrelas/estrela-megastar.png?v=2" alt=""><img class="fm" src="assets/estrelas/estrela-ultrastar.png?v=2" alt=""><i class="hfr-st-luz"></i></span>`).join('')}
          </div>
          <section class="hfr-card${ganhou ? '' : ' espera'}">
            <header class="hfr-card-h"><small>${ganhou ? 'Bytes desta fase' : 'Bytes em espera'}</small><span class="hfr-tot" data-tot>${ganhou ? '+0 bytes' : '5 estrelas liberam'}</span></header>
            <div class="hfr-cont" data-cont><span class="hfr-val"><b class="hfr-num" data-num>0</b><em data-un>bytes</em></span><small class="hfr-sub" data-sub>&nbsp;</small><i class="hfr-cont-flash" aria-hidden="true"></i></div>
            ${ganhou ? `<div class="hfr-ram" aria-hidden="true"><i class="hfr-ram-dente"></i>
                ${Array.from({ length: KB_MAX }, (_, i) => `<i class="hfr-chip ${grupo(i)}${i >= total / 1024 ? ' fora' : ''}" data-chip="${i}"></i>`).join('')}
              </div>
              <div class="hfr-leg"><span class="e"><i></i>Estrelas 5 KB</span><span class="s${rk ? '' : ' off'}"><i></i>Megastar 8 KB</span><span class="m${rk === 'mega' ? '' : ' off'}"><i></i>Ultrastar 16 KB</span></div>`
            : `<div class="hfr-fila" aria-hidden="true">${Array.from({ length: 5 }, (_, k) => `<i class="${k < st ? 'tem' : ''}" data-fila="${k}">${k + 1}</i>`).join('')}</div>
              <div class="hfr-tranca" data-tranca><i>${ico('lock')}</i><b>Faltam ${5 - st} ${5 - st === 1 ? 'estrela' : 'estrelas'}</b></div>`}
          </section>
          <div class="hfr-total"><div class="hfr-drive" data-hd>${hdHTML(bAntes, HST.posicao, 'Armazenamento total')}</div></div>
          ${moedas ? `<span class="hf-moedas"><img src="${COIN}" alt="">Moedas ganhas <b>+${fmtC(moedas)}</b></span>` : ''}
          <div class="rs-act hfr-act">
            <button type="button" class="cd-btn big hf-play" data-a="inf-prox"><span class="oc-play-ic">${ico('infinito')}</span><span class="oc-play-t">CONTINUAR</span></button>
            <button type="button" class="cd-btn soft hf-sec hfr-sair" data-a="mapa">${ico('x')}<span>Sair</span></button>
          </div>
          ${pulado ? '' : `<button type="button" class="cd-turbo hfr-pula in" data-pula aria-label="Turbo: pular para o resultado"><i class="tb-anel" aria-hidden="true"></i><i class="tb-led" aria-hidden="true"></i><span class="tb-t">TURBO</span><svg class="tb-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l7 7-7 7M12 5l7 7-7 7"/></svg></button>`}`, 'cd-win rs fixo hf-rs hfr hfr-pg');
        const sheet = m.querySelector('.cd-sheet'), $ = (q) => m.querySelector(q);
        const num = $('[data-num]'), un = $('[data-un]'), sub = $('[data-sub]'), cont = $('[data-cont]'), tot = $('[data-tot]');
        /* velocidade: um toque acelera (as esperas e contagens ficam 5× mais curtas) */
        let vel = 1, ritmo = 1; // ritmo: as estrelas seguintes contam mais rápido (crescendo)
        const esperas = new Set();
        const espera = (ms) => new Promise((ok) => { const f = () => { esperas.delete(f); clearTimeout(t); ok(); }; const t = setTimeout(f, ms / (vel * ritmo)); esperas.add(f); });
        m.addEventListener('pointerdown', (e) => { if (e.target.closest('button') || vel > 1) return; vel = 5; m.classList.add('rapido'); });
        ligaTurboTela(m, pulado, () => { vel = 1e6; esperas.forEach((f) => f()); });
        const vivoM = () => vivo && m.isConnected;
        /* o contador soma sem nunca voltar ao zero: em bytes até 1024, depois em KB (com 2 casas enquanto conta);
           embaixo, os bytes de verdade ("2048 bytes"), para o aluno ver os bytes formando os KB */
        const bytesTxt = (n) => (n < 10000 ? String(n) : n.toLocaleString('pt-BR'));
        const mostra = (v, fixo = false) => {
          const n = Math.round(v);
          if (n < 1024) { num.textContent = String(n); unSet('bytes'); sub.innerHTML = '&nbsp;'; return; }
          num.textContent = fixo ? fmtB(n).split(' ')[0] : num2(n / 1024); unSet('KB'); sub.textContent = `${bytesTxt(n)} bytes`;
        };
        const unSet = (u) => { if (un.textContent !== u) { un.textContent = u; un.classList.remove('troca'); void un.offsetWidth; un.classList.add('troca'); } };
        /* conta de 'de' até 'ate' (com freio no fim) chamando pinta(valor) a cada quadro */
        const conta = (de, ate, ms, pinta) => new Promise((ok) => {
          const t0 = performance.now();
          const passo = (t) => {
            if (!vivoM()) return ok();
            const k = Math.min(1, (t - t0) / (ms / (vel * ritmo))), e = 1 - (1 - k) ** 3;
            pinta(de + (ate - de) * e, k);
            if (k < 1) requestAnimationFrame(passo); else ok();
          };
          requestAnimationFrame(passo);
        });
        /* um pacote de dados voa de um elemento até outro (posições divididas pela escala do jogo) */
        const centro = (el) => { const r = el.getBoundingClientRect(), b = sheet.getBoundingClientRect(), k = escTela(); return [(r.left + r.width / 2 - b.left) / k, (r.top + r.height / 2 - b.top) / k]; };
        const voa = (de, para, html, cls = '') => new Promise((ok) => {
          if (!vivoM()) return ok();
          const [x0, y0] = centro(de), [x1, y1] = centro(para), d = document.createElement('i');
          d.className = 'hfr-pac ' + cls; d.innerHTML = html; const t = 520 / (vel * ritmo);
          d.style.cssText = `left:${x0}px;top:${y0}px;--dx:${x1 - x0}px;--dy:${y1 - y0}px;--t:${Math.round(t)}ms`;
          sheet.appendChild(d); requestAnimationFrame(() => d.classList.add('vai'));
          setTimeout(() => { d.remove(); ok(); }, t + 20);
        });
        const pisca = (el, cls = 'bate') => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
        let tick = -1;
        const contaBytes = (de, ate, ms) => conta(de, ate, ms, (v) => { mostra(v); const q = Math.floor(v / 128); if (q !== tick) { tick = q; SOM.tique(q); } });

        /* o disco do jogador: conta do total antigo ao novo, virando de unidade quando passa de 1024 */
        async function enche(r) {
          const box = $('[data-hd]'); if (!box) return;
          let de = r.de, k = nivelB(de);
          const pinta = (v, cheio) => {
            const cur = v / 1024 ** k;
            box.querySelector('[data-hv]').textContent = cheio ? `1024 ${UNID[k].u}` : k ? `${num2(cur)} ${UNID[k].u}` : `${Math.floor(v)} bytes`;
            box.querySelector('[data-hb]').style.width = Math.max(1.5, Math.min(100, (cur / 1024) * 100)).toFixed(2) + '%';
            box.querySelector('[data-ht]').textContent = `${cheio ? 1024 : num2(cur)} ${UNID[k].u} / 1024 ${UNID[k].u} até 1 ${k < 3 ? UNID[k + 1].u : 'TB'}`;
          };
          box.classList.add('enche');
          for (;;) {
            const lim = 1024 ** (k + 1), alvo = Math.min(r.bytes, lim);
            let ult = -1;
            await conta(de, alvo, 1300, (v) => { pinta(v, v >= lim); const q = Math.floor((v / lim) * 24); if (q !== ult) { ult = q; SOM.tique(q % 12); } });
            if (!vivoM()) return;
            if (r.bytes < lim) break;
            // passou de 1024: "1024 KB" bate, se desfaz e vira "1 MB" com a cor e o selo novos
            pisca(box, 'cheio'); SOM.kb(4); await espera(520);
            k++; de = lim;
            box.innerHTML = hdHTML(lim, HST.posicao, 'Armazenamento total'); box.classList.add('vira'); pisca(box, 'vira');
            SOM.sobe(); vibra(40);
            expandeAqui(k);
            await espera(900);
          }
          box.classList.remove('enche');
          box.innerHTML = hdHTML(r.bytes, r.posicao, 'Armazenamento total'); pisca(box, 'pronto');
        }
        /* "Armazenamento expandido!" em cima do disco, sem tirar o jogador da tela */
        function expandeAqui(k) {
          const b = document.createElement('div'); b.className = 'hfr-exp'; b.style.cssText = `--u1:${UNID[k].c1};--u2:${UNID[k].c2}`;
          b.innerHTML = `<i class="hfr-exp-raio" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg"></i>`).join('')}</i><span class="hfr-exp-u">${ico('disco')}${UNID[k].u}</span><b>Armazenamento expandido!</b><small>Você alcançou 1 ${UNID[k].u}!</small>`;
          $('[data-hd]').appendChild(b); setTimeout(() => b.classList.add('sai'), 2600); setTimeout(() => b.remove(), 3100);
        }
        const fimTela = () => { if (!vivoM()) return; $('.hf-moedas')?.classList.add('in'); if (moedas) SOM.moeda(); $('.rs-act')?.classList.add('in'); $('[data-pula]')?.classList.add('fim'); m.classList.add('pronta'); };

        /* as 5 estrelas mudam de cor juntas (Megastar / Ultrastar), como na pontuação das lições */
        const viraEstrelas = (cls) => { const row = $('[data-stars]'); row.classList.add(cls); row.querySelectorAll('.hfr-st').forEach((e) => pisca(e, 'vira')); mostraRank(m, cls); };
        (async () => {
          mostra(0); await espera(650);
          if (!ganhou) {
            // as estrelas que vieram contam bytes "em espera"; o cadeado fecha e eles escoam
            for (let k = 0; k < 5 && vivoM(); k++) {
              const e = $(`[data-st="${k}"]`); e.classList.add('on');
              if (k >= st) { await espera(120); continue; }
              e.classList.add('got'); SOM.estrela(k); vibra(10);
              await voa(e, cont, '+1024', 'cinza');
              await contaBytes(k * 1024, (k + 1) * 1024, 520);
              $(`[data-fila="${k}"]`)?.classList.add('on');
            }
            await espera(350); if (!vivoM()) return;
            $('[data-tranca]').classList.add('in'); SOM.erro(); vibra(30); await espera(700);
            cont.classList.add('escoa'); await contaBytes(st * 1024, 0, 800); mostra(0);
            $('.hf-falta')?.classList.add('in'); await espera(250);
            return fimTela();
          }
          // 1) as 5 estrelas: cada uma soma 1024 bytes no contador (sem zerar); a cada 1024 forma 1 KB e acende um chip
          for (let k = 0; k < 5 && vivoM(); k++) {
            ritmo = [1, 1.15, 1.3, 1.45, 1.6][k];
            const e = $(`[data-st="${k}"]`); e.classList.add('on', 'got'); SOM.estrela(k); vibra(12);
            await voa(e, cont, '+1024');
            await contaBytes(k * 1024, (k + 1) * 1024, 900);
            if (!vivoM()) return;
            mostra((k + 1) * 1024, true);
            cont.classList.add('kb'); pisca(cont, 'forma'); SOM.kb(k);
            if (k === 0) sub.textContent = '1024 bytes = 1 KB'; // a primeira vez explica a conta
            const chip = $(`[data-chip="${k}"]`); chip.classList.add('on');
            tot.textContent = `+${fmtB((k + 1) * 1024)}`; pisca(tot);
            await espera(k === 0 ? 900 : 380);
          }
          ritmo = 1;
          if (!vivoM()) return;
          await espera(250);
          // 2) Megastar (+8 KB) e Ultrastar (+16 KB): as 5 estrelas mudam de cor e a contagem continua de onde parou
          let b0 = KB_E * 1024;
          for (const [tipo, n] of [['super', rk ? KB_S : 0], ['mega', rk === 'mega' ? KB_M : 0]]) {
            if (!n || !vivoM()) continue;
            viraEstrelas(tipo); SOM.frase(); vibra(20);
            await espera(450);
            await voa($('[data-st="2"]'), cont, `+${n} KB`, tipo);
            let aceso = b0 / 1024;
            await conta(b0, b0 + n * 1024, 1300 + n * 40, (v) => {
              mostra(v);
              while (aceso < Math.floor(v / 1024 + 1e-6)) { $(`[data-chip="${aceso}"]`)?.classList.add('on'); aceso++; SOM.tique(aceso % 12); }
              tot.textContent = `+${fmtB(Math.round(v))}`;
            });
            b0 += n * 1024; mostra(b0, true); pisca(cont, 'forma'); pisca(tot);
            await espera(350);
          }
          if (!vivoM()) return;
          // total desta fase
          tot.textContent = `+${fmtB(total)}`; $('.hfr-card').classList.add('cheia'); SOM.vitoria(); vibra(25);
          await espera(700);
          // 3) o total viaja até o disco e entra na contagem geral
          const r = await resP; if (!vivoM()) return;
          const box = $('[data-hd]');
          if (r.erro) { box.insertAdjacentHTML('beforeend', `<p class="hf-erro">${esc(r.erro)}</p>`); return fimTela(); }
          await voa(tot, box, `+${fmtB(total)}`, 'grande'); SOM.moeda();
          await enche(r);
          await espera(300);
          fimTela();
        })();

        m.querySelector('[data-a="inf-prox"]').addEventListener('click', (e) => continuaJornada(m, e.currentTarget, ganhou, resP));
        m.querySelector('[data-a="mapa"]').addEventListener('click', async () => { await resP; jornada = { n: 0, bytes: 0 }; m.remove(); mapa('hall'); });
      }
      function derrota() {
        osFecha(); SOM.derrota();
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
        m.querySelector('[data-a="de-novo"]').addEventListener('click', () => { m.remove(); iniciar(n, inf); });
        m.querySelector('[data-a="mapa"]').addEventListener('click', () => { m.remove(); mapa(inf ? 'hall' : n); });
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
      /* Desfragmentador: um prato de HD gira sobre o tabuleiro, o braço de leitura varre o disco e uma faixa
         de blocos (como no desfragmentador do Windows) sai bagunçada e termina em grupos arrumados;
         no meio do giro as peças se reorganizam. Só transform/opacity. */
      async function desfrag() {
        const CORES = ['#ff6b6b', '#c084fc', '#4ade80', '#f472b6', '#818cf8', '#22d3ee'];
        const N = 24, bag = Array.from({ length: N }, (_, i) => CORES[(i * 7 + (i % 5) * 3) % 6]);
        const arr = [...bag].sort((a, b) => CORES.indexOf(a) - CORES.indexOf(b));
        const d = document.createElement('div'); d.className = 'cd-defrag'; d.setAttribute('aria-hidden', 'true');
        d.innerHTML = `<i class="dfg-luz"></i>
          <i class="dfg-prato"><i class="dfg-anel"></i><i class="dfg-anel a2"></i><i class="dfg-anel a3"></i><i class="dfg-reflexo"></i><i class="dfg-eixo"></i></i>
          <i class="dfg-braco"><i></i></i>
          <span class="dfg-info"><b>Desfragmentando<em>…</em></b><small data-pct>0%</small>
            <span class="dfg-blocos">${bag.map((c, i) => `<i style="--c:${c};--d:${arr[i]};--i:${i}"></i>`).join('')}</span></span>`;
        stage.appendChild(d); SOM.embaralhar(); vibra(15);
        requestAnimationFrame(() => d.classList.add('in'));
        const pct = d.querySelector('[data-pct]'), t0 = performance.now(), DUR = 1500;
        const conta = () => { const k = Math.min(1, (performance.now() - t0) / DUR); pct.textContent = `${Math.round(k * 100)}%`; if (k < 1 && d.isConnected) requestAnimationFrame(conta); };
        requestAnimationFrame(conta);
        await sleep(420); if (!vivo) return d.remove();
        d.classList.add('arruma'); // os blocos trocam para a cor arrumada, um a um
        M.embaralhar();
        for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) { const p = M.pc[r][c]; if (p) B.get(p.id)?.embaralha(r, c); }
        await sleep(DUR - 420); if (!vivo) return d.remove();
        d.classList.add('fim'); SOM.kb?.(3); vibra(12); // risco de luz da agulha e "100%"
        await sleep(380);
        d.classList.add('out'); setTimeout(() => d.remove(), 360);
        await cascata(1);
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
          await desfrag(); ocupado = false; ocioso();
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
        const rail = s.querySelector('#hb-rail');
        function desenha() {
          fill.style.width = `${Math.min(100, (carga / HAB.carga) * 100).toFixed(1)}%`;
          num.textContent = cheio() ? 'Pronta!' : `${carga}/${HAB.carga}`;
          el.classList.toggle('pronto', cheio() && !usando && !acabou);
          rail?.classList.toggle('on', cheio() && !usando && !acabou);
          rastro(cheio() && !usando && !acabou);
          buffEl.hidden = !buff;
          if (buff) buffEl.innerHTML = `×${buff.x}<small>${buff.cascata ? 'cascatas · ' : ''}${buff.jog} ${buff.jog > 1 ? 'jogadas' : 'jogada'}</small>`;
        }
        /* habilidade pronta: rastros de energia saem do personagem e voam até o botão do trilho, uma vez só.
           Só 2 elementos, movidos com transform/opacity (leve); somem quando a habilidade é usada */
        let rastroEl = null, rastroFeito = false; // uma vez só a cada vez que a habilidade fica pronta
        function rastro(on) {
          if (!on || !rail) { rastroEl?.remove(); rastroEl = null; rastroFeito = false; return; }
          if (rastroFeito) return;
          const knob = rail.querySelector('.hb-knob'), alvo = el.querySelector('.och-char img') || el;
          const sr = s.getBoundingClientRect(), a = alvo.getBoundingClientRect(), b = knob.getBoundingClientRect(), k = escTela();
          if (!a.width || !b.width) return;
          const x0 = (a.left + a.width * .5 - sr.left) / k, y0 = (a.top + a.height * .32 - sr.top) / k;
          const dx = (b.left + b.width / 2 - sr.left) / k - x0, dy = (b.top + b.height / 2 - sr.top) / k - y0;
          rastroEl = document.createElement('div'); rastroEl.className = 'och-rastro'; rastroEl.setAttribute('aria-hidden', 'true');
          rastroEl.style.cssText = `left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px;--ang:${Math.atan2(dy, dx).toFixed(3)}rad;--h1:${getComputedStyle(el).getPropertyValue('--h1').trim() || '#67e8f9'}`;
          rastroEl.innerHTML = '<i></i><i></i>';
          s.appendChild(rastroEl); rastroFeito = true;
          const e = rastroEl; setTimeout(() => { e.remove(); if (rastroEl === e) rastroEl = null; }, 1700);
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

        /* trilho da habilidade: arrastar o personagem da esquerda até a tomada da direita "liga o circuito":
           o raio vai acendendo atrás dele (com estalos que sobem de tom) e, no fim, a habilidade dispara.
           Soltar antes do fim faz ele voltar. Pelo teclado (Enter/Espaço no botão) também ativa. */
        if (rail) {
          const knob = rail.querySelector('.hb-knob');
          let arr = null, ultTique = -1;
          const max = () => rail.clientWidth - knob.offsetWidth - 8;
          const poe = (p) => { rail.style.setProperty('--p', p.toFixed(3)); knob.style.transform = `translateX(${(p * max()).toFixed(1)}px)`; };
          const pode = () => cheio() && !usando && !acabou && !ocupado;
          const liga = () => {
            arr = null; rail.classList.remove('puxa'); rail.classList.add('liga'); poe(1);
            SOM.fio.para(); SOM.plugue(); vibra([20, 30, 40]); stage.classList.add('flash'); later(() => stage.classList.remove('flash'), 600);
            later(() => { rail.classList.remove('liga'); poe(0); }, 700);
            usar();
          };
          knob.addEventListener('pointerdown', (e) => {
            if (!pode()) { if (cheio() && !usando) banner('Espere a jogada terminar', '', 900); return; }
            e.preventDefault(); knob.setPointerCapture(e.pointerId);
            const k = escTela(); arr = { x0: e.clientX, k }; ultTique = -1; rail.classList.add('puxa'); knob.style.transition = 'none'; SOM.fio.inicia();
          });
          knob.addEventListener('pointermove', (e) => {
            if (!arr) return;
            const p = Math.max(0, Math.min(1, (e.clientX - arr.x0) / arr.k / max()));
            poe(p);
            SOM.fio.ajusta(p);
            const q = Math.floor(p * 10); if (q > ultTique) { ultTique = q; SOM.passo(q); if (q % 2) vibra(6); }
            if (p >= .97) liga();
          });
          const solta = () => { if (!arr) return; arr = null; SOM.fio.para(true); rail.classList.remove('puxa'); knob.style.transition = ''; poe(0); };
          knob.addEventListener('pointerup', solta); knob.addEventListener('pointercancel', solta);
          knob.addEventListener('click', (e) => { if (e.detail === 0 && pode()) liga(); }); // teclado
        }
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
          tenta() { if (!cheio() || usando) return false; const r = s.querySelector('#hb-rail'); r?.classList.remove('chama'); void r?.offsetWidth; r?.classList.add('chama'); return true; }, // a habilidade agora se ativa no trilho: o toque no banner só aponta para ele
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
        const p = pts13(), st = starsOf(p), rk = rankOf(p), kind = rk === 'mega' ? 'ultrastar' : rk === 'super' ? 'megastar' : 'amarela';
        const somTxt = () => `<i class="oc-som-ic">${ico(somOn ? 'som' : 'mudo')}</i><span>Som<small>${somOn ? 'ligado' : 'desligado'}</small></span><b class="oc-tog${somOn ? ' on' : ''}"><i></i></b>`;
        const { m, fecha } = modal(`
          <i class="lv-glow" aria-hidden="true"></i>
          ${inf ? `<span class="lv-zone hf-zone"><b>${ico('coroa')}</b>Fase Infinita · Hall da Fama</span>` : `<span class="lv-zone"><b>${lv.zona + 1}</b>Fase ${n} · ${esc(z.nome)}</span>`}
          <div class="lv-num ps-t"><span class="lv-n"><span class="s">PAUSA</span><span class="f">PAUSA</span></span></div>
          <div class="ps-stats">
            <span><b>${mov}</b><small>jogadas</small></span>
            <span><b>${fmtP(p)}</b><small>pontos</small></span>
            <span class="ps-st">${Array.from({ length: 5 }, (_, k) => `<img src="assets/estrelas/estrela-${k < st ? kind : 'vazia'}.png?v=2" alt="">`).join('')}<small>${st} ${st === 1 ? 'estrela' : 'estrelas'}</small></span>
          </div>
          <div class="lv-sec"><small>Objetivo</small><div class="cd-objs big">${objHTML(lv, M, O, p, true)}</div></div>
          <button type="button" class="cd-btn big oc-play" data-a="volta"><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">CONTINUAR</span></button>
          <div class="cd-menu-row"><button type="button" class="cd-btn soft oc-sec" data-a="re">${ico('refresh')}Recomeçar</button><button type="button" class="cd-btn soft oc-sec" data-a="mapa">${ico('mapa')}Mapa</button></div>
          ${vidaVolta ? `<small class="cd-miss ps-vida">${ico('vida')}Sair ou recomeçar gasta 1 vida</small>` : ''}
          <button type="button" class="ps-som" data-a="som">${somTxt()}</button>
          <button type="button" class="ps-som" data-a="vib">${vibTxt()}</button>
          ${volHTML()}`, 'cd-pre cd-pausa');
        ligaVol(m, () => SOM.troca()); ligaQual(m); ligaVib(m);
        m.querySelector('.cd-sheet').style.setProperty('--zc', z.cor);
        m.querySelector('[data-a="volta"]').addEventListener('click', fecha);
        m.querySelector('[data-a="re"]').addEventListener('click', () => { m.remove(); iniciar(n, inf); });
        m.querySelector('[data-a="mapa"]').addEventListener('click', () => { m.remove(); perguntaDesistir(); });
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
      s.classList.add('monta'); B.intro(true); ocupado = true; SOM.montaFase();
      if (inf) { s.insertAdjacentHTML('beforeend', '<i class="mi-saida" aria-hidden="true"></i>'); later(() => s.querySelector('.mi-saida')?.remove(), 1200); }
      // objetivo que o jogador nunca viu: a tela de explicação aparece antes de liberar o tabuleiro
      const explica = new Promise((ok) => later(() => telaNovoObj(lv, O).then(ok), 1300));
      later(() => { B.intro(false); s.classList.remove('monta'); explica.then(() => { if (!vivo) return; ocupado = false; ocioso(); }); }, 2100);
      const nomeFase = inf ? 'FASE INFINITA' : `FASE ${n}`;
      explica.then(() => vivo && (SOM.faseNome(), banner(`<span class="bn-kick">${inf ? 'Hall da Fama' : esc(z.nome)}</span><b class="bn-big${inf ? ' inf' : ''}"><span class="s">${nomeFase}</span><span class="f">${nomeFase}</span></b><div class="bn-objs">${objHTML(lv, M, O, 0)}</div><small>${O.itens(0).map(objTxt).join(' · ')}</small>`, 'fase', 2300)));
      ocioso();
      /* aviso ao sair pela Pausa → Mapa: continuar é o botão principal */
      let aviso = null;
      const perguntaDesistir = () => {
        if (aviso?.isConnected) return; vibra(15);
        const { m, fecha } = modal(`
          <i class="lv-glow" aria-hidden="true"></i>
          <div class="lv-num ps-t ds-t"><span class="lv-n"><span class="s">DESISTIR?</span><span class="f">DESISTIR?</span></span></div>
          <p class="ds-p">Tem certeza que quer sair da ${inf ? 'Fase Infinita' : `fase ${n}`}? O progresso desta partida será perdido.</p>
          ${vidaVolta ? `<small class="cd-miss ps-vida">${ico('vida')}Desistir gasta 1 vida</small>` : ''}
          <button type="button" class="cd-btn big oc-play" data-a="volta"><span class="oc-play-ic">${ico('play')}</span><span class="oc-play-t">CONTINUAR</span></button>
          <button type="button" class="cd-btn soft oc-sec ds-sai" data-a="sai">${ico('mapa')}Sim, desistir</button>`, 'cd-pre cd-pausa cd-desiste');
        aviso = m; m.querySelector('.cd-sheet').style.setProperty('--zc', z.cor);
        m.querySelector('[data-a="volta"]').addEventListener('click', fecha);
        m.querySelector('[data-a="sai"]').addEventListener('click', () => { m.remove(); mapa(inf ? 'hall' : n); });
      };
      armaGuarda();
      partidaAtiva = { ativa: () => vivo && s.isConnected && !acabou };
      jogo = { stop: () => { ro.disconnect(); roNomes.disconnect(); clearTimeout(ociosoT); offLoja?.(); B.destroy(); }, M, B, jogada, heroi, livre: () => !ocupado && !acabou }; // M/B/jogada/heroi: para testes
      atual = jogo;
      return jogo;
    }

    carregando();
  }

  let atual = null, topoOriginal = null; // cor do topo do site antes de abrir o jogo
  window.HC_combo = { open, PECAS, atual: () => atual };
})();
