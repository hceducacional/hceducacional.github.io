/* =========================================================
   PLATAFORMA DE INFORMÁTICA — LOJA DE ITENS (#informatica/loja)
   Aberta pelo botão "loja de itens" da tela de seleção (curso/menu.js). Página clara de loja de jogo:
   - Topo: título, progresso da coleção e a carteira (Saldo HC).
   - Vitrine (cartão grande à esquerda): o item escolhido no palco, raridade, detalhes, o par
     normal/lendário dos avatares e o botão Comprar / Equipar; embaixo, o que está equipado.
   - Prateleira: abas, filtros, ordenação e os cartões dos itens (com a cor da raridade).
   O catálogo e o inventário ficam em curso/loja-itens.js (window.HC_loja); as moedas em HC_cash.
   - Início (aba que abre primeiro): vitrine de novidades em cartões, com os personagens "vazando"
     para fora dos cartões. O que aparece nela fica em VITRINE (logo abaixo de TABS).
   Teclado: ← → escolhem o item, 1 a 5 trocam a aba (1 = Início), Enter compra ou equipa, Esc volta.
   ========================================================= */
(() => {
  const ICO = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2M9 9.5h.01M15 9.5h.01"/>',
    party: '<path d="M4 20l4.5-12L16 15.5 4 20z"/><path d="M13 4.5c.6 1.2.6 2.4 0 3.5M18 8c1-.6 2.2-.7 3.3-.2M15.5 3l.5 1.5M20 11.5l1.5.5M17.5 5.5l-2.5 2.5"/>',
    martelo: '<path d="M14 6l4 4M5 19l8.5-8.5M12 4.5l2-2 7.5 7.5-2 2zM9.5 8l5 5"/>',
    embaralhar: '<path d="M4 7h3c4 0 6 10 10 10h3M17 14l3 3-3 3M4 17h3c1.6 0 2.8-1.5 3.8-3.5M13.2 9.5C14.2 8 15.4 7 17 7h3M17 4l3 3-3 3"/>',
    pulso: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/><path d="M2 12h2M20 12h2"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    shield: '<path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z"/><path d="M9 12l2 2 4-4"/>',
    code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    wand: '<path d="M15 4V2M15 10V8M11 6h2M17 6h2M4 20 14 10"/><path d="M19 13l1 1M19 1l1 1M11 1l-1 1"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    storm: '<path d="M7 16a5 5 0 1 1 1.6-9.7A6 6 0 0 1 20 9a4 4 0 0 1-1 7.9"/><path d="M13 12l-3 5h4l-3 5"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8Z"/>',
    magnet: '<path d="M6 3v8a6 6 0 0 0 12 0V3"/><path d="M6 7h4M14 7h4M10 3v8a2 2 0 0 0 4 0V3"/>',
    combo: '<path d="M4 17l4-4 4 4M4 11l4-4 4 4"/><path d="M15 6h5M15 12h5M15 18h5"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    rewind: '<path d="M11 19 2 12l9-7v14zM22 19l-9-7 9-7v14z"/>',
    megafone: '<path d="M3 11v3a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1Z"/><path d="M17 8a5 5 0 0 1 0 8M20 5a9 9 0 0 1 0 14"/>',
    vr: '<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-4l-2-3h-2l-2 3H5a2 2 0 0 1-2-2Z"/><circle cx="8" cy="11.5" r="1.5"/><circle cx="16" cy="11.5" r="1.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/>',
    bag: '<path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    /* habilidades do Overclock Match */
    wifi: '<path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1.2" fill="currentColor"/>',
    bug: '<rect x="8" y="7" width="8" height="13" rx="4"/><path d="M12 7V4M9 4.5l1.5 2.5M15 4.5 13.5 7M8 11H4M8 15H4M16 11h4M16 15h4M5 7l3 2M19 7l-3 2M5 20l3-2M19 20l-3-2"/>',
    rocket: '<path d="M12 2c3 2 5 6 5 10l-2 4H9l-2-4c0-4 2-8 5-10Z"/><circle cx="12" cy="10" r="2"/><path d="M9 16l-3 3 1-5M15 16l3 3-1-5M10.5 19.5 12 22l1.5-2.5"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15V5.5A2.5 2.5 0 0 1 7.5 3H15"/>',
    music: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="7" rx="2"/><rect x="16.5" y="14" width="4.5" height="7" rx="2"/>',
    ufo: '<path d="M8 10a4 4 0 0 1 8 0"/><ellipse cx="12" cy="12" rx="10" ry="3.5"/><path d="M8 16l-2 5M16 16l2 5M12 16v6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
    blocks: '<rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><rect x="8" y="3" width="8" height="8" rx="1.5"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 14v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-4c0-1.7-2.7-3-6-3"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k] || ''}</svg>`;
  const COIN = 'assets/moeda/moeda.webp';
  const fmt = (v) => window.HC_cashFmt(v);
  const TABS = [
    { cat: 'personagens', nome: 'Personagens', tipo: 'Personagem com poder', slot: 'personagem', ico: 'user', a: '#4aa3ff', b: '#0a5fd7' },
    { cat: 'avatares', nome: 'Avatares', tipo: 'Avatar', slot: 'avatar', ico: 'smile', a: '#34c759', b: '#1f9d55' },
    { cat: 'parabens', nome: 'Parabéns', tipo: 'Estilo do “Parabéns!”', slot: 'parabens', ico: 'party', a: '#ff6fb5', b: '#e0287a' },
    { cat: 'poderes', nome: 'Poderes', tipo: 'Poder do Overclock Match', slot: null, ico: 'bolt', a: '#ffb340', b: '#f08a00' },
  ];
  const HOME_TAB = { a: '#ffb444', b: '#ff6a3d' }; // cores da aba Início
  /* VITRINE da aba Início. Para trocar as novidades, mude os ids (de curso/loja-itens.js):
     hero: o banner largo do topo (os personagens do grupo saem por cima do cartão);
     destaque: o cartão grande da esquerda; poderes/avatares/parabens: os cartões menores. */
  const VITRINE = {
    hero: { tag: 'Chegaram agora', t: 'Novos personagens', d: 'Seis amigos novos, cada um com um poder para as lições',
      ids: ['p-bia', 'p-glitch', 'p-renan', 'p-theo', 'p-mel'], novo: 'p-renan' },
    destaque: 'p-renan',
    poderes: ['pw-martelo', 'pw-pulso', 'pw-embaralhar'],
    avatares: 6, // quantos avatares lendários mostrar
    parabens: 'pb-neon',
  };
  /* círculo colorido atrás da figurinha, só na loja (o avatar em si é só a imagem recortada) */
  const AV_BG = [['#bfdbfe', '#3b82f6'], ['#fbcfe8', '#db2777'], ['#a7f3d0', '#059669'], ['#fde68a', '#f97316'], ['#ddd6fe', '#7c3aed'], ['#a5f3fc', '#0891b2'], ['#fecdd3', '#e11d48'], ['#d9f99d', '#16a34a'], ['#e9d5ff', '#9333ea'], ['#bae6fd', '#0369a1']];
  const avBg = (it) => { if (!it.img) return ''; let h = 0; for (const c of it.id.replace(/-ouro$/, '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; const [a, b] = AV_BG[h % AV_BG.length]; return ` fig" style="--a1:${a};--a2:${b}`; };
  /* raridade: a cor do cartão e o selo. Avatares lendários (lenda) são sempre Lendário; personagens usam a raridade do catálogo; o resto vai pelo preço */
  const RAR = { comum: { nome: 'Comum', c: '#64748b', s: '#e2e8f0' }, raro: { nome: 'Raro', c: '#2563eb', s: '#dbeafe' }, epico: { nome: 'Épico', c: '#9333ea', s: '#f3e8ff' }, lenda: { nome: 'Lendário', c: '#d97706', s: '#fef3c7' }, uso: { nome: 'Consumível', c: '#ea580c', s: '#ffedd5' } };
  const rar = (it) => it.qtd ? 'uso' : it.lenda ? 'lenda'
    : it.cat === 'avatares' ? (it.preco >= 300 ? 'epico' : it.preco >= 200 ? 'raro' : 'comum')
      : it.cat === 'personagens' ? (it.raridade || (it.preco >= 4200 ? 'lenda' : it.preco >= 2500 ? 'epico' : 'raro'))
        : it.preco >= 450 ? 'epico' : it.preco >= 300 ? 'raro' : 'comum';
  const GRUPO = { pessoas: 'Pessoas', bichos: 'Bichos e criaturas', estilo: 'Estilosos' };
  const ORDENS = [{ k: 'destaque', nome: 'Destaques' }, { k: 'barato', nome: 'Menor preço' }, { k: 'caro', nome: 'Maior preço' }, { k: 'nome', nome: 'Nome (A–Z)' }];
  const FILTROS = [{ k: 'todos', nome: 'Todos' }, { k: 'pessoas', nome: 'Pessoas' }, { k: 'bichos', nome: 'Bichos e criaturas' }, { k: 'estilo', nome: 'Estilosos' }, { k: 'lenda', nome: 'Lendários' }];
  /* tipos de poder dos personagens (tipo em PODERES, curso/loja-itens.js): filtros da aba Personagens */
  const PTIPO = { tempo: 'Tempo', protecao: 'Proteção', xp: 'XP', moedas: 'Moedas' };
  /* tipo da habilidade do Overclock Match (HABILIDADES_MATCH em curso/loja-itens.js) */
  const MPECA = ['Cartão', 'Cursor', 'Chip', 'Pendrive', 'Disquete', 'Monitor'];
  const MTIPO = { pecas: 'mexe nas peças', pontos: 'mais pontos', jogadas: 'mais jogadas', saldo: 'rende moedas HC' };
  const FILTROS_P = [{ k: 'todos', nome: 'Todos' }, ...Object.entries(PTIPO).map(([k, nome]) => ({ k, nome })), { k: 'lenda', nome: 'Lendários' }];
  const WORD = 'Parabéns!';
  const letters = (w) => [...w].map((c, n) => `<span class="lr-ch" style="--n:${n}">${c}</span>`).join('');
  const mem = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch {} return null; };

  let run = 0;
  function render(view, d) {
    const id = ++run;
    const H = window.HC_loja, C = window.HC_cash;
    // itens de uma aba (com cat e slot); os que saíram da loja (oculto) só aparecem para quem já tem
    const doCat = (cat) => H.ALL.filter((x) => x.cat === cat && (!x.oculto || H.owns(x.id)));
    let filtro = FILTROS.some((f) => f.k === mem('hc:lj:filtro')) ? mem('hc:lj:filtro') : 'todos'; // filtro dos avatares
    let filtroP = FILTROS_P.some((f) => f.k === mem('hc:lj:filtroP')) ? mem('hc:lj:filtroP') : 'todos'; // filtro dos personagens
    const ptipo = (it) => H.PODERES[it.poder]?.tipo;
    let ordem = ORDENS.some((o) => o.k === mem('hc:lj:ordem')) ? mem('hc:lj:ordem') : 'destaque';
    const ordena = (l) => ordem === 'barato' ? [...l].sort((a, b) => a.preco - b.preco) : ordem === 'caro' ? [...l].sort((a, b) => b.preco - a.preco)
      : ordem === 'nome' ? [...l].sort((a, b) => a.nome.localeCompare(b.nome, 'pt')) : l;
    const items = (cat) => ordena(cat === 'avatares' && filtro !== 'todos' ? doCat(cat).filter((x) => (filtro === 'lenda' ? x.lenda : x.grupo === filtro))
      : cat === 'personagens' && filtroP !== 'todos' ? doCat(cat).filter((x) => (filtroP === 'lenda' ? x.raridade === 'lenda' : ptipo(x) === filtroP))
        : doCat(cat));
    // coleção: itens únicos (não os poderes em quantidade) que o aluno já tem
    const colecao = () => { const l = H.ALL.filter((x) => !x.qtd && !x.oculto); return { tem: l.filter((x) => H.owns(x.id)).length, total: l.length }; };
    const par = (it) => it.cat !== 'avatares' || !it.img ? null : H.find(it.lenda ? it.id.replace(/-ouro$/, '') : it.id + '-ouro');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tab = -1; // -1 = Início (vitrine); 0.. = as abas de TABS
    const sel = {}; // item escolhido em cada aba
    TABS.forEach((t) => { sel[t.cat] = mem('hc:lj:sel:' + t.cat) || items(t.cat)[0]?.id; });
    let shown = 0; // saldo mostrado na carteira (para contar até o novo valor)

    /* ---------- pedaços de HTML ---------- */
    const status = (it) => (it.qtd ? 'buy' : H.equipped(it.slot)?.id === it.id ? 'eq' : H.owns(it.id) ? 'own' : 'buy');
    const priceTag = (v) => `<span class="lj-price"><img src="${COIN}" alt="" draggable="false">${fmt(v)}</span>`;
    const tileFoot = (it) => it.qtd ? `${priceTag(it.preco)}<span class="lj-qtd">×${H.quantos(it.id)}</span>` : ({ eq: `<span class="lj-badge eq">${svg('check')}Equipado</span>`, own: '<span class="lj-badge own">No inventário</span>', buy: priceTag(it.preco) }[status(it)]);
    const tileArt = (it) => it.cat === 'personagens'
      ? `<span class="lj-ta-shape"></span><img class="lj-ta-char" src="${it.img}" alt="" draggable="false" decoding="async"><span class="lj-ta-pw">${svg(H.PODERES[it.poder]?.ico)}</span>`
      : it.cat === 'avatares' ? `<span class="lj-ta-av${avBg(it)}">${H.avatarSVG(it)}</span>`
        : it.cat === 'poderes' ? `<span class="lj-ta-pw2" style="--c1:${it.cores[0]};--c2:${it.cores[1]}">${it.img ? `<img class="lj-pw-img" src="${it.img}" alt="" draggable="false" decoding="async">` : `<i>${svg(it.ico)}</i>`}</span>`
        : `<span class="lj-ta-pb" style="--f1:${it.fundo[0]};--f2:${it.fundo[1]}"><b class="hcpb hcpb-${it.estilo}">${letters(WORD)}</b></span>`;
    const tile = (it, i) => `
      <button class="lj-tile k-${it.cat} r-${rar(it)}${it.lenda ? ' lenda' : ''}" type="button" role="option" data-id="${it.id}" aria-selected="false" style="--i:${Math.min(i, 24)};--c1:${it.cores?.[0] || '#93c5fd'};--c2:${it.cores?.[1] || '#2563eb'};--rc:${RAR[rar(it)].c};--rs:${RAR[rar(it)].s}">
        <span class="lj-tile-rar">${RAR[rar(it)].nome}</span>
        <span class="lj-tile-art">${tileArt(it)}</span>
        <span class="lj-tile-name">${esc(it.lenda ? it.nome.replace(/ de Ouro$/, '') : it.nome)}</span>
        <span class="lj-tile-foot">${tileFoot(it)}</span>
      </button>`;
    const stageHTML = (it) => {
      if (it.cat === 'personagens') {
        const pd = H.PODERES[it.poder];
        return `<div class="lj-st k-p" style="--c1:${it.cores[0]};--c2:${it.cores[1]}">
          <span class="lj-st-glow"></span><span class="lj-st-shape"><i class="lj-st-shine"></i></span><span class="lj-st-ring"></span>
          <span class="lj-st-fl"><img class="lj-st-char" src="${it.img}" alt="" draggable="false"></span>
          <span class="lj-st-pw" title="${esc(pd?.nome || '')}">${svg(pd?.ico)}</span>
          ${[0, 1, 2, 3, 4].map((k) => `<i class="lj-st-spk" style="--k:${k}"></i>`).join('')}
        </div>`;
      }
      if (it.cat === 'poderes') return `<div class="lj-st k-pw" style="--c1:${it.cores[0]};--c2:${it.cores[1]}"><span class="lj-st-rays">${[0, 1, 2, 3, 4, 5].map((k) => `<i style="--k:${k}"></i>`).join('')}</span>${it.img ? `<img class="lj-pw-img big" src="${it.img}" alt="" draggable="false" decoding="async">` : `<span class="lj-pw-big"><i>${svg(it.ico)}</i></span>`}<b class="lj-pw-n">×${H.quantos(it.id)}</b>${[0, 1, 2, 3, 4].map((k) => `<i class="lj-st-spk" style="--k:${k}"></i>`).join('')}</div>`;
      if (it.cat === 'avatares') return `<div class="lj-st k-a${it.lenda ? ' lenda' : ''}"><span class="lj-st-orbit"></span><span class="lj-st-av${avBg(it)}">${H.avatarSVG(it)}</span>${[0, 1, 2, 3, 4].map((k) => `<i class="lj-st-spk" style="--k:${k}"></i>`).join('')}</div>`;
      return `<div class="lj-st k-b" style="--f1:${it.fundo[0]};--f2:${it.fundo[1]}"><span class="lj-st-rays">${[0, 1, 2, 3, 4, 5].map((k) => `<i style="--k:${k}"></i>`).join('')}</span><b class="lj-st-word hcpb hcpb-${it.estilo}">${letters(WORD)}</b><small>como fica na tela final das lições</small></div>`;
    };
    const infoHTML = (it) => {
      const t = TABS.find((x) => x.cat === it.cat), st = status(it), pd = it.cat === 'personagens' ? H.PODERES[it.poder] : null, r = RAR[rar(it)], pr = par(it);
      const action = it.qtd
        ? `<span class="lj-have${H.quantos(it.id) ? ' on' : ''}">Você tem <b>${H.quantos(it.id)}</b></span>${priceTag(it.preco)}<button class="lj-btn buy" type="button" data-act="buy">${svg('bag')}Comprar +1</button>`
        : st === 'buy'
        ? `${priceTag(it.preco)}<button class="lj-btn buy" type="button" data-act="buy">${svg('bag')}Comprar</button>`
        : st === 'own' ? `<span class="lj-have">${svg('check')}Você já tem</span><button class="lj-btn equip" type="button" data-act="equip">Equipar</button>`
          : `<span class="lj-have on">${svg('check')}Equipado</span><button class="lj-btn off" type="button" data-act="off">Tirar</button>`;
      const situ = it.qtd ? `Você tem ${H.quantos(it.id)}` : st === 'eq' ? 'Equipado' : st === 'own' ? 'No inventário' : 'Disponível';
      const nota = it.cat === 'avatares' ? 'Aparece no lugar da sua foto em toda a Plataforma de Informática.'
        : it.cat === 'parabens' ? 'Aparece na palavra “Parabéns!” quando você termina uma lição.'
          : it.cat === 'poderes' ? 'Use no Overclock Match, nos botões embaixo do tabuleiro. Cada uso gasta 1.' : '';
      return `
        <div class="lj-tags"><span class="lj-rar" style="--rc:${r.c};--rs:${r.s}"><i></i>${r.nome}</span><span class="lj-kind">${it.lenda ? 'Avatar lendário' : t.tipo}</span>${it.grupo ? `<span class="lj-grp">${GRUPO[it.grupo] || ''}</span>` : ''}${pd?.tipo ? `<span class="lj-grp">Poder de ${PTIPO[pd.tipo]}</span>` : ''}</div>
        <h2 class="lj-name">${esc(it.nome)}</h2>
        ${it.frase ? `<p class="lj-frase">${esc(it.frase)}</p>` : nota ? `<p class="lj-frase">${nota}</p>` : ''}
        ${pd ? `<div class="lj-power" style="--c1:${it.cores[0]};--c2:${it.cores[1]}"><span class="lj-pw-ico">${svg(pd.ico)}</span><div><small class="lj-pw-onde">Nas lições</small><b>${esc(pd.nome)}</b><p>${esc(pd.desc)}</p>
          <span class="lj-chips">${it.dur ? `<i>${svg('timer')}${it.dur} s de poder</i>` : `<i>${svg('bolt')}age na hora</i>`}<i>${svg('refresh')}recarrega em ${it.recarga} s</i></span></div></div>` : ''}
        ${it.match ? `<div class="lj-power lj-match"><span class="lj-pw-ico">${svg(it.match.ico)}</span><div><small class="lj-pw-onde">No Overclock Match</small><b>${esc(it.match.nome)}</b><p>${esc(it.match.desc)}</p>
          <span class="lj-chips"><i class="lj-mcarga">${svg('refresh')}carrega com ${it.match.carga} ${(it.match.pecas || []).map((t) => `<img src="assets/jogos/combo/p${t}.webp" alt="${MPECA[t]}" title="${MPECA[t]}">`).join('')}</i><i>${svg('bolt')}${MTIPO[it.match.tipo] || ''}</i></span></div></div>` : ''}
        <dl class="lj-specs">
          <div><dt>Raridade</dt><dd style="color:${r.c}">${r.nome}</dd></div>
          <div><dt>Tipo</dt><dd>${pd?.tipo ? PTIPO[pd.tipo] : { avatares: 'Avatar', parabens: 'Parabéns', poderes: 'Poder' }[it.cat] || t.nome}</dd></div>
          <div><dt>Situação</dt><dd class="${st !== 'buy' || (it.qtd && H.quantos(it.id)) ? 'ok' : ''}">${situ}</dd></div>
        </dl>
        ${pr ? `<button class="lj-par${pr.lenda ? ' ouro' : ''}" type="button" data-par="${pr.id}"><span class="lj-par-av${avBg(pr)}">${H.avatarSVG(pr)}</span><span><small>${pr.lenda ? 'Versão lendária' : 'Versão normal'}</small><b>${esc(pr.nome)}</b></span>${priceTag(pr.preco)}</button>` : ''}
        ${pd ? '<p class="lj-note">Equipe e use o poder nas lições de teclado: clique no cartão do personagem ou aperte <kbd>Ctrl</kbd> + <kbd>Enter</kbd>.</p>' : ''}
        <div class="lj-act">${action}</div>`;
    };
    const eqSlot = (t, k) => {
      const it = H.equipped(t.slot);
      const art = !it ? (t.slot === 'avatar' ? H.avatar(d.perfil, 'lj-eq-av') : `<span class="lj-eq-none">${t.slot === 'parabens' ? 'Aa' : '—'}</span>`)
        : t.slot === 'personagem' ? `<span class="lj-eq-char" style="--c1:${it.cores[0]};--c2:${it.cores[1]}"><img src="${it.img}" alt="" draggable="false"></span>`
          : t.slot === 'avatar' ? H.avatar(d.perfil, 'lj-eq-av') : `<span class="lj-eq-pb" style="--f1:${it.fundo[0]};--f2:${it.fundo[1]}"><b class="hcpb hcpb-${it.estilo}">${letters('Aa')}</b></span>`;
      const nome = it ? it.nome : t.slot === 'personagem' ? 'Nenhum' : t.slot === 'avatar' ? 'Sua foto' : 'Padrão';
      return `<button class="lj-eq-slot" type="button" data-tab="${k}" data-slot="${t.slot}"><span class="lj-eq-art">${art}</span><span class="lj-eq-txt"><small>${t.slot === 'personagem' ? 'Personagem' : t.slot === 'avatar' ? 'Avatar' : 'Parabéns'}</small><b>${esc(nome)}</b></span></button>`;
    };

    /* ---------- vitrine (aba Início) ---------- */
    const tabOf = (cat) => TABS.findIndex((t) => t.cat === cat);
    const NEW = '<b class="ljh-new">Novo</b>';
    const badge = (ico, a, b) => `<span class="ljh-badge" style="--a:${a};--b:${b}">${svg(ico)}</span>`;
    function homeHTML() {
      const V = VITRINE, hero = V.hero.ids.map(H.find).filter(Boolean), nv = H.find(V.hero.novo) || hero[0];
      const dz = H.find(V.destaque), dp = dz && H.PODERES[dz.poder];
      const pws = V.poderes.map(H.find).filter(Boolean);
      const avs = H.ALL.filter((x) => x.cat === 'avatares' && x.lenda && !x.oculto).slice(0, V.avatares);
      const pb = H.find(V.parabens);
      const nPers = doCat('personagens').length, nAv = doCat('avatares').length;
      const mid = Math.floor(hero.length / 2);
      return `
        <button class="ljh-hero ljh-c" type="button" data-go="${tabOf('personagens')}" data-id="${nv?.id || ''}" style="--i:0">
          <span class="ljh-hero-bg"><i></i><i></i><i></i><span class="ljh-rays"></span><span class="ljh-ring" style="--n:${hero.length * 2}">${[...hero, ...hero.slice(2), ...hero.slice(0, 2)].map((it, k) => `<em style="--k:${k};--c1:${it.cores[0]};--c2:${it.cores[1]}"><b>${svg(H.PODERES[it.poder]?.ico)}</b></em>`).join('')}</span><span class="ljh-ring r2" style="--n:${hero.length * 2}">${[...hero.slice(1), hero[0], ...hero.slice(3), ...hero.slice(0, 3)].map((it, k) => `<em style="--k:${k};--c1:${it.cores[0]};--c2:${it.cores[1]}"><b>${svg(H.PODERES[it.poder]?.ico)}</b></em>`).join('')}</span></span>
          <span class="ljh-hero-txt">
            <span class="ljh-hero-top"><span class="ljh-globe">${svg('star')}</span><span><b class="ljh-hero-t">${V.hero.t}</b><small>${V.hero.d}</small></span></span>
            <span class="ljh-hero-tag">${svg('bolt')}<span><small>${V.hero.tag}</small><b>${nPers} personagens na loja</b></span></span>
          </span>
          <span class="ljh-hero-chars" aria-hidden="true">${hero.map((it, k) => `<img class="ljh-hc" src="${it.img}" alt="" draggable="false" decoding="async" style="--k:${k};--d:${Math.abs(k - mid)};--x:${((k + .5) / hero.length * 100).toFixed(1)}%">`).join('')}</span>
          <span class="ljh-go"><i>${svg('bag')}</i>Ver personagens</span>
        </button>

        <div class="ljh-grid">
          ${dz ? `<div class="ljh-cell ljh-big">
            <button class="ljh-card ljh-c" type="button" data-go="${tabOf('personagens')}" data-id="${dz.id}" style="--i:1;--c1:${dz.cores[0]};--c2:${dz.cores[1]}">
              <span class="ljh-bg ljh-bg-spot"><i></i><i></i></span>
              <img class="ljh-spot" src="${dz.img}" alt="" draggable="false" decoding="async">
              ${badge(dp?.ico || 'bolt', '#f472b6', '#db2777')}
              <span class="ljh-label pink"><b>${esc(dz.nome)}</b><small>${esc(dp?.nome || '')}</small></span>
            </button>
            <p class="ljh-cap">Personagem em destaque: ${esc((dp?.desc || '').replace(/\.$/, '').toLowerCase())}</p>
          </div>` : ''}
          <div class="ljh-cell ljh-pw">
            <button class="ljh-card ljh-c" type="button" data-go="${tabOf('poderes')}" data-id="${pws[0]?.id || ''}" style="--i:2">
              <span class="ljh-bg ljh-bg-pw"></span>
              <span class="ljh-pws">${pws.map((it, k) => `<img src="${it.img}" alt="" draggable="false" decoding="async" style="--k:${k}">`).join('')}</span>
              ${NEW}${badge('bolt', '#fdba74', '#f97316')}
              <span class="ljh-label orange"><b>Novos poderes</b><small>${pws.map((x) => x.nome).join(', ')}</small></span>
            </button>
            <p class="ljh-cap">Poderes para usar no jogo Overclock Match</p>
          </div>
          <div class="ljh-cell ljh-av">
            <button class="ljh-card ljh-c" type="button" data-go="${tabOf('avatares')}" data-id="${avs[0]?.id || ''}" data-f="lenda" style="--i:3">
              <span class="ljh-bg ljh-bg-av"></span>
              <span class="ljh-avs">${avs.map((it, k) => `<span class="ljh-avi" style="--k:${k}">${H.avatarSVG(it)}</span>`).join('')}</span>
              ${NEW}${badge('smile', '#4ade80', '#16a34a')}
              <span class="ljh-label green"><b>Avatares de Ouro</b><small>${nAv} avatares para a sua foto</small></span>
            </button>
            <p class="ljh-cap">Versões lendárias, só para quem junta bastante moeda</p>
          </div>
          ${pb ? `<div class="ljh-cell ljh-pb">
            <button class="ljh-card ljh-c" type="button" data-go="${tabOf('parabens')}" data-id="${pb.id}" style="--i:4;--f1:${pb.fundo[0]};--f2:${pb.fundo[1]}">
              <span class="ljh-bg ljh-bg-pb"></span>
              <b class="ljh-word hcpb hcpb-${pb.estilo}">${letters(WORD)}</b>
              ${badge('party', '#fda4af', '#e11d48')}
              <span class="ljh-label pink m"><b>Parabéns</b></span>
            </button>
            <p class="ljh-cap">Estilos para o “Parabéns!” das lições</p>
          </div>` : ''}
          <div class="ljh-cell ljh-cash">
            <button class="ljh-card ljh-c" type="button" data-go="${tabOf('personagens')}" style="--i:5">
              <span class="ljh-bg ljh-bg-cash"><i></i><i></i><i></i><i></i><i></i><i></i></span>
              <span class="ljh-money"><img src="${COIN}" alt="" draggable="false"><b class="ljh-cash-n">0,00</b></span>
              ${badge('bag', '#c4b5fd', '#7c3aed')}
              <span class="ljh-label purple m"><b>Seu saldo</b></span>
            </button>
            <p class="ljh-cap">Seu Saldo HC para gastar na loja</p>
          </div>
        </div>`;
    }

    view.innerHTML = `
    <section class="lj${reduce ? ' still' : ''}" aria-label="Loja de itens da Plataforma de Informática">
      <div class="lj-deco" aria-hidden="true"><i></i><i></i><i></i></div>
      <header class="lj-head">
        <a class="lj-back" href="#informatica">${svg('back')}Voltar</a>
        <div class="lj-head-t"><h1 class="lj-title">Loja de itens</h1><p class="lj-sub">Personagens com poderes, avatares e estilos para a Plataforma de Informática</p></div>
        <div class="lj-col" aria-label="Sua coleção"><span class="lj-col-ico">${svg('bag')}</span><span class="lj-col-t"><small>Sua coleção</small><b></b><span class="lj-col-bar"><i></i></span></span></div>
        <div class="lj-wallet" role="status" aria-label="Saldo HC">
          <span class="lj-coin" aria-hidden="true"><i class="lj-coin-glow"></i><img src="${COIN}" alt="" draggable="false"></span>
          <span class="lj-wal-txt"><small>Saldo HC</small><b class="lj-cash">0,00</b></span>
          <span class="lj-wal-tip" aria-live="assertive"></span>
        </div>
      </header>
      <nav class="lj-tabs ap-pills" role="tablist" aria-label="Tipos de item"><span class="ap-pill-ind lj-tab-pill" aria-hidden="true"></span>
        <button class="lj-tab ap-pill" type="button" role="tab" data-tab="-1" aria-selected="false" style="--a:${HOME_TAB.a};--b:${HOME_TAB.b}"><i>${svg('home')}</i><span>Início</span></button>
        ${TABS.map((t, k) => `<button class="lj-tab ap-pill" type="button" role="tab" data-tab="${k}" aria-selected="false" style="--a:${t.a};--b:${t.b}"><i>${svg(t.ico)}</i><span>${t.nome}</span><small>${doCat(t.cat).length}</small></button>`).join('')}
      </nav>

      <div class="lj-home" aria-label="Novidades da loja">${homeHTML()}</div>

      <div class="lj-main">
        <aside class="lj-show">
          <div class="lj-card">
            <div class="lj-stage" aria-hidden="true"><span class="lj-stage-bg"></span><div class="lj-stage-in"></div><div class="lj-fx"></div></div>
            <div class="lj-info" aria-live="polite"></div>
          </div>
          <div class="lj-eq" aria-label="Equipados"><p class="lj-eq-t">Equipados agora</p><div class="lj-eq-row"></div></div>
        </aside>
        <div class="lj-shelf">
          <div class="lj-tools">
            <div class="lj-filt" role="group" aria-label="Filtrar avatares" hidden>${FILTROS.map((f) => `<button type="button" data-f="${f.k}"${f.k === 'lenda' ? ' class="lenda"' : ''}>${f.nome}</button>`).join('')}</div>
            <div class="lj-filt" data-cat="personagens" role="group" aria-label="Filtrar personagens pelo tipo de poder" hidden>${FILTROS_P.map((f) => `<button type="button" data-fp="${f.k}"${f.k === 'lenda' ? ' class="lenda"' : ''}>${f.nome}</button>`).join('')}</div>
            <span class="lj-count"></span>
            <label class="lj-sort">${svg('refresh')}<select aria-label="Ordenar itens">${ORDENS.map((o) => `<option value="${o.k}"${o.k === ordem ? ' selected' : ''}>${o.nome}</option>`).join('')}</select></label>
          </div>
          <div class="lj-grid" role="listbox" aria-label="Itens"></div>
        </div>
      </div>

      <p class="lj-hint"><span class="lj-hint-home"><kbd>1</kbd>–<kbd>5</kbd> trocar de aba · <kbd>Esc</kbd> voltar</span><span class="lj-hint-shop"><kbd>←</kbd><kbd>→</kbd> escolher · <kbd>Enter</kbd> comprar ou equipar · <kbd>Esc</kbd> voltar</span></p>
      <div class="lj-modal" hidden></div>
    </section>`;

    const stage = view.querySelector('.lj');
    const $ = (s) => stage.querySelector(s);
    const alive = () => id === run && stage.isConnected;
    const grid = $('.lj-grid'), info = $('.lj-info'), stIn = $('.lj-stage-in'), fx = $('.lj-fx'), cashEl = $('.lj-cash'), wallet = $('.lj-wallet'), modal = $('.lj-modal');
    const replay = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    const homeCash = $('.ljh-cash-n');
    const cur = () => (tab < 0 ? null : H.find(sel[TABS[tab].cat]));

    /* ---------- saldo: conta até o valor (subindo na entrada, descendo ao gastar) ---------- */
    let cashRaf = 0;
    function cashTo(to, ms = 1100) {
      cancelAnimationFrame(cashRaf);
      const from = shown; shown = to;
      if (reduce || from === to) { cashEl.textContent = fmt(to); if (homeCash) homeCash.textContent = cashEl.textContent; return; }
      const t0 = performance.now();
      const step = (t) => {
        if (!alive()) return;
        const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3;
        cashEl.textContent = fmt(from + (to - from) * e); if (homeCash) homeCash.textContent = cashEl.textContent;
        if (k < 1) cashRaf = requestAnimationFrame(step);
      };
      cashRaf = requestAnimationFrame(step);
    }

    /* ---------- desenha ---------- */
    function paintTabs() {
      // o botão Início é o primeiro da barra: a aba k fica no botão k + 1
      stage.querySelectorAll('.lj-tab').forEach((b, k) => { b.classList.toggle('on', k === tab + 1); b.setAttribute('aria-selected', k === tab + 1); });
      const b = stage.querySelectorAll('.lj-tab')[tab + 1], pill = $('.lj-tab-pill'), cor = tab < 0 ? HOME_TAB : TABS[tab];
      if (b) { pill.style.width = `${b.offsetWidth}px`; pill.style.transform = `translateX(${b.offsetLeft}px)`; pill.style.setProperty('--a', cor.a); pill.style.setProperty('--b', cor.b); }
      // no celular as abas não cabem: a barra rola para o lado e a aba escolhida vem para o meio
      const nav = $('.lj-tabs');
      if (b && nav && nav.scrollWidth > nav.clientWidth + 2) nav.scrollTo({ left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    }
    function paintGrid(anim) {
      const t = TABS[tab]; if (!t) return;
      grid.className = `lj-grid g-${t.cat}${anim ? ' enter' : ''}`;
      const fl = $('.lj-filt:not([data-cat])'); fl.hidden = t.cat !== 'avatares';
      const fp = $('.lj-filt[data-cat="personagens"]'); fp.hidden = t.cat !== 'personagens';
      fp.querySelectorAll('[data-fp]').forEach((b) => { b.classList.toggle('on', b.dataset.fp === filtroP); b.setAttribute('aria-pressed', b.dataset.fp === filtroP); });
      fl.querySelectorAll('[data-f]').forEach((b) => { b.classList.toggle('on', b.dataset.f === filtro); b.setAttribute('aria-pressed', b.dataset.f === filtro); });
      const n = items(t.cat).length; $('.lj-count').textContent = `${n} ${n === 1 ? 'item' : 'itens'}`;
      grid.innerHTML = items(t.cat).map(tile).join('');
      grid.querySelectorAll('.lj-tile').forEach((b) => {
        b.addEventListener('click', () => pick(b.dataset.id, true));
        b.addEventListener('dblclick', () => primary());
      });
      markSel();
    }
    function markSel() {
      if (tab < 0) return;
      grid.querySelectorAll('.lj-tile').forEach((b) => { const on = b.dataset.id === sel[TABS[tab].cat]; b.classList.toggle('sel', on); b.setAttribute('aria-selected', on); });
    }
    function paintShow(anim) {
      const it = cur(); if (!it) return;
      stIn.innerHTML = stageHTML(it);
      info.innerHTML = infoHTML(it);
      const r = RAR[rar(it)], card = $('.lj-card');
      card.className = `lj-card r-${rar(it)} k-${it.cat}`; card.style.setProperty('--rc', r.c); card.style.setProperty('--rs', r.s);
      info.querySelector('[data-par]')?.addEventListener('click', (e) => pick(e.currentTarget.dataset.par));
      paintCol();
      if (anim) { replay(stIn, 'swap'); replay(info, 'swap'); }
      info.querySelector('[data-act]')?.addEventListener('click', primary);
    }
    function paintCol() {
      const c = colecao(); $('.lj-col-t b').textContent = `${c.tem} de ${c.total}`;
      $('.lj-col-bar i').style.width = `${Math.round((c.tem / Math.max(1, c.total)) * 100)}%`;
    }
    function paintEq(popSlot) {
      $('.lj-eq-row').innerHTML = TABS.map((t, k) => (t.slot ? eqSlot(t, k) : '')).join('');
      stage.querySelectorAll('.lj-eq-slot').forEach((b) => {
        b.addEventListener('click', () => { const k = +b.dataset.tab, it = H.equipped(b.dataset.slot); setTab(k); if (it) pick(it.id); });
        if (popSlot && b.dataset.slot === popSlot) replay(b, 'pop');
      });
    }
    function refreshTile(itId) {
      const b = grid.querySelector(`.lj-tile[data-id="${itId}"]`); if (!b) return;
      const it = H.find(itId);
      b.querySelector('.lj-tile-foot').innerHTML = tileFoot(it);
      replay(b.querySelector('.lj-tile-foot'), 'pop');
    }
    function setTab(k) {
      if (k === tab && (k < 0 || grid.children.length)) return;
      tab = k; stage.classList.toggle('home', k < 0);
      if (k < 0) { paintTabs(); replay($('.lj-home'), 'enter'); return; }
      mem('hc:lj:tab', TABS[k].cat);
      paintTabs(); paintGrid(true); paintShow(true);
      stage.classList.remove('main-in'); void stage.offsetWidth; stage.classList.add('main-in');
    }
    /* cartão da vitrine: abre a aba dele já com o item escolhido */
    function openCard(b) {
      const k = +b.dataset.go; if (!(k >= 0)) return;
      if (b.dataset.f && TABS[k].cat === 'avatares') { filtro = b.dataset.f; mem('hc:lj:filtro', filtro); }
      if (b.dataset.id && TABS[k].cat === 'personagens') { filtroP = 'todos'; mem('hc:lj:filtroP', filtroP); }
      if (b.dataset.id && H.find(b.dataset.id)) { sel[TABS[k].cat] = b.dataset.id; mem('hc:lj:sel:' + TABS[k].cat, b.dataset.id); }
      grid.innerHTML = ''; setTab(k);
      grid.querySelector('.lj-tile.sel')?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
    function pick(itId, fromTap) {
      const cat = TABS[tab].cat;
      if (sel[cat] === itId) return;
      sel[cat] = itId; mem('hc:lj:sel:' + cat, itId);
      markSel(); paintShow(true);
      if (matchMedia('(max-width: 860px)').matches && fromTap) $('.lj-stage').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); // celular: sobe até a vitrine (onde fica o botão)
      else grid.querySelector('.lj-tile.sel')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }

    /* ---------- ação principal: comprar, equipar ou tirar ---------- */
    function primary() {
      const it = cur(); if (!it || !modal.hidden) return;
      const st = status(it);
      if (st === 'buy') return askBuy(it);
      if (st === 'own') return doEquip(it);
      H.equip(it.slot, null);
      paintShow(false); refreshTile(it.id); paintEq(it.slot);
      if (it.slot === 'avatar') replay($('.lj-eq'), 'flash');
    }
    function noMoney(it) {
      const falta = Math.max(0.01, it.preco - C.get().saldo);
      const btn = info.querySelector('.lj-btn');
      replay(btn, 'shake'); replay(wallet, 'low');
      const tip = $('.lj-wal-tip');
      tip.innerHTML = `Saldo insuficiente: faltam <b>${fmt(falta)}</b> moedas`;
      replay(tip, 'show'); clearTimeout(tip._t); tip._t = setTimeout(() => tip.classList.remove('show'), 3200);
    }
    function askBuy(it) {
      const saldo = C.get().saldo;
      if (saldo < it.preco) return noMoney(it);
      const t = TABS.find((x) => x.cat === it.cat);
      modal.innerHTML = `
        <div class="lj-m-back" data-m="no"></div>
        <div class="lj-mbox" role="dialog" aria-modal="true" aria-labelledby="lj-m-t">
          <span class="lj-m-art k-${it.cat}" style="--c1:${it.cores?.[0] || '#93c5fd'};--c2:${it.cores?.[1] || '#2563eb'}">${tileArt(it)}</span>
          <h3 id="lj-m-t">Comprar ${esc(it.nome)}?</h3>
          <p class="lj-m-sub">${t.tipo}${it.poder ? ` · ${esc(H.PODERES[it.poder].nome)}` : ''}${it.qtd ? ` · você tem ${H.quantos(it.id)} → ${H.quantos(it.id) + 1}` : ''}</p>
          <dl class="lj-m-calc">
            <dt>Seu saldo</dt><dd>${fmt(saldo)}</dd>
            <dt>Preço</dt><dd class="neg">− ${fmt(it.preco)}</dd>
            <dt class="tot">Saldo depois</dt><dd class="tot">${fmt(saldo - it.preco)}</dd>
          </dl>
          <div class="lj-m-acts"><button class="lj-mb no" type="button" data-m="no">Cancelar</button><button class="lj-mb ok" type="button" data-m="ok">Comprar <span><img src="${COIN}" alt="" draggable="false">${fmt(it.preco)}</span></button></div>
        </div>`;
      modal.hidden = false; replay(modal, 'open');
      modal.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.m === 'ok' ? it : null)));
      modal.querySelector('.lj-mb.ok').focus({ preventScroll: true });
    }
    function closeModal(buyIt) {
      if (modal.hidden) return;
      modal.classList.remove('open'); modal.classList.add('close');
      setTimeout(() => { if (!alive()) return; modal.hidden = true; modal.classList.remove('close'); modal.innerHTML = ''; }, reduce ? 0 : 220);
      if (buyIt) doBuy(buyIt);
    }
    function doBuy(it) {
      const before = C.get().saldo, r = H.buy(it.id);
      if (!r.ok) return r.motivo === 'saldo' ? noMoney(it) : toast('Não foi possível comprar agora.');
      // moedas saem da carteira e voam até o item; o saldo desce contando
      flyCoins(); cashTo(C.get().saldo, 1300);
      const minus = document.createElement('span'); minus.className = 'lj-minus'; minus.textContent = `− ${fmt(before - C.get().saldo)}`;
      wallet.append(minus); setTimeout(() => minus.remove(), 1800);
      replay(wallet, 'spend');
      setTimeout(() => {
        if (!alive()) return;
        burst('buy', it.qtd ? '+1!' : 'Novo!');
        paintShow(false); refreshTile(it.id);
        info.querySelector('.lj-btn')?.focus({ preventScroll: true });
      }, reduce ? 0 : 700);
    }
    function doEquip(it) {
      if (!H.equip(it.slot, it.id)) return;
      // o item que estava equipado neste espaço volta a "No inventário"
      grid.querySelectorAll('.lj-tile').forEach((b) => { if (b.dataset.id !== it.id) b.querySelector('.lj-tile-foot').innerHTML = tileFoot(H.find(b.dataset.id)); });
      burst('equip', 'Equipado!');
      paintShow(false); refreshTile(it.id); paintEq(it.slot);
    }

    /* ---------- efeitos ---------- */
    function burst(kind, word) {
      if (reduce) return;
      fx.className = 'lj-fx';
      fx.innerHTML = `<i class="lj-fx-flash"></i><i class="lj-fx-ring"></i><i class="lj-fx-ring r2"></i>${Array.from({ length: 14 }, (_, k) => `<i class="lj-fx-spark" style="--a:${k * (360 / 14)}deg;--d:${(k % 3) * 60}ms"></i>`).join('')}<b class="lj-fx-word">${word}</b>`;
      void fx.offsetWidth; fx.classList.add('go', kind);
      replay(stIn, 'hop');
      clearTimeout(fx._t); fx._t = setTimeout(() => { if (alive()) { fx.className = 'lj-fx'; fx.innerHTML = ''; } }, 1800);
    }
    function flyCoins() {
      if (reduce) return;
      const a = wallet.querySelector('.lj-coin').getBoundingClientRect(), b = $('.lj-stage').getBoundingClientRect();
      const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
      for (let k = 0; k < 12; k++) {
        const c = document.createElement('img');
        c.src = `assets/moeda/p${(k % 12) + 1}.webp`; c.alt = ''; c.className = 'lj-fly';
        stage.append(c);
        const x1 = b.left + b.width * (.3 + Math.random() * .4), y1 = b.top + b.height * (.35 + Math.random() * .3);
        const mx = (x0 + x1) / 2 + (Math.random() - .5) * 160, my = Math.min(y0, y1) - 90 - Math.random() * 120;
        const sr = stage.getBoundingClientRect(), ox = sr.left, oy = sr.top;
        c.animate([
          { transform: `translate(${x0 - ox}px, ${y0 - oy}px) scale(.4) rotate(0deg)`, opacity: 0 },
          { transform: `translate(${x0 - ox}px, ${y0 - oy}px) scale(1) rotate(30deg)`, opacity: 1, offset: .12 },
          { transform: `translate(${mx - ox}px, ${my - oy}px) scale(1.15) rotate(200deg)`, opacity: 1, offset: .55 },
          { transform: `translate(${x1 - ox}px, ${y1 - oy}px) scale(.35) rotate(400deg)`, opacity: 0 },
        ], { duration: 820 + k * 40, delay: k * 55, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' }).onfinish = () => c.remove();
      }
    }

    /* ---------- eventos ---------- */
    stage.querySelectorAll('.lj-tab').forEach((b) => b.addEventListener('click', () => setTab(+b.dataset.tab)));
    stage.querySelectorAll('.ljh-c').forEach((b) => b.addEventListener('click', () => openCard(b)));
    $('.lj-sort select').addEventListener('change', (e) => { ordem = e.target.value; mem('hc:lj:ordem', ordem); grid.scrollTop = 0; paintGrid(true); });
    stage.querySelectorAll('.lj-filt [data-f]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.f === filtro) return;
      filtro = b.dataset.f; mem('hc:lj:filtro', filtro); grid.scrollTop = 0; paintGrid(true);
    }));
    stage.querySelectorAll('.lj-filt [data-fp]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.fp === filtroP) return;
      filtroP = b.dataset.fp; mem('hc:lj:filtroP', filtroP); grid.scrollTop = 0; paintGrid(true);
    }));
    const onKey = (e) => {
      if (!alive()) return document.removeEventListener('keydown', onKey);
      if (e.target.closest?.('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!modal.hidden) {
        if (e.key === 'Escape') { e.preventDefault(); closeModal(null); }
        return; // dentro da confirmação, Enter aperta o botão focado
      }
      if (/^[1-5]$/.test(e.key)) { e.preventDefault(); return setTab(+e.key - 2); }
      if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); return tab < 0 ? (location.hash = '#informatica') : setTab(-1); }
      if (tab < 0) return; // na vitrine, Tab/Enter andam pelos cartões
      const list = items(TABS[tab].cat); if (!list.length) return;
      const at = list.findIndex((x) => x.id === sel[TABS[tab].cat]);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(list[(at + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length].id); }
      else if (e.key === 'Enter' && !e.target.closest?.('a, button:not(.lj-tile)')) { e.preventDefault(); primary(); }
    };
    document.addEventListener('keydown', onKey);
    const onResize = () => { if (!alive()) return removeEventListener('resize', onResize); paintTabs(); };
    addEventListener('resize', onResize);

    /* ---------- entrada ---------- */
    stage.classList.add('home');
    paintEq(); paintCol(); paintTabs();
    if (reduce) { stage.classList.add('in'); cashTo(C.get().saldo); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!alive()) return;
      stage.classList.add('in'); paintTabs();
      setTimeout(() => { if (alive()) { cashTo(C.get().saldo, 1200); stage.classList.add('go'); } }, 450);
      setTimeout(() => { if (alive()) stage.classList.add('settled'); }, 1100);
    }));
  }

  window.HC_loja_tela = { render };
})();
