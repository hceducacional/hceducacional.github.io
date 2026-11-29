/* =========================================================
   PLATAFORMA DE INFORMÁTICA — Minijogos livres (treino)
   Seção "Minijogos" na tela do curso, logo abaixo das Disciplinas.
   Cada minijogo do acervo (MJ-01 a MJ-11) tem 10 níveis: a cada nível
   aumenta a quantidade (meta) e a variedade de teclas ou de palavras.
   Vencer um nível libera o próximo. Roda no motor das lições (licao.js)
   em modo de treino: não mexe no XP nem no progresso das lições.
   O nível mais alto liberado de cada jogo fica na conta do aluno
   (tabela informatica_progresso, linha "treino-minijogos") e neste aparelho.
   ========================================================= */
(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MAX = 10;

  /* teclas de cada nível (jogos de letras): começa só na base (F J D K), entra uma fileira de cada vez
     e as teclas mais difíceis (Q, Z, X, Ç…) ficam para os últimos níveis */
  const TECLAS = [
    'fjdk', 'fjdksl', 'asdfjkl', 'asdfghjkl', 'asdfghjklei',
    'asdfghjkleiru', 'asdfghjkleiruowty', 'asdfghjkleiruowtycnmv', 'abcdefghijklmnopqrstuvwxyz', 'abcdefghijklmnopqrstuvwxyzç',
].map((t) => [...t]);

  /* palavras (jogos de palavras): cada nível usa uma faixa de tamanho, das curtas às longas */
  const PALAVRAS = ('sol lua mar rio luz cor paz voz mel pao fio som dia uva ovo rei boi lei mes ano '
    + 'casa bola gato pato vida flor mesa sala fala dado nave roda cama fogo vela lago mapa tela rede chip site nota onda bolo doce neve '
    + 'nuvem terra livro festa fruta prato verde campo piano areia praia folha pedra porta mouse texto letra disco senha pasta tempo mundo sonho amigo plano chuva barco carta noite '
    + 'janela escola jardim caneta viagem banana cidade animal musica codigo brilho praça cabeça espaço começo laço força onça '
    + 'teclado planeta cadeira estrela sorriso foguete arquivo monitor desenho caderno galaxia amizade alegria palavra mochila ciencia '
    + 'internet programa borracha aventura planilha teclados pergunta resposta lanterna cachorro montanha floresta universo '
    + 'bicicleta navegador digitacao professor borboleta horizonte '
    + 'computador impressora biblioteca tecnologia informatica aprendizado conhecimento apresentacao').split(' ');
  const FAIXA = [[3, 4], [3, 5], [4, 5], [4, 6], [5, 6], [5, 7], [6, 8], [6, 9], [7, 10], [7, 12]];
  // palavras com Ç só a partir do nível 8 (é uma tecla difícil para quem está começando)
  const palavrasDo = (n) => { const [a, b] = FAIXA[n - 1]; return PALAVRAS.filter((w) => w.length >= a && w.length <= b && (n >= 8 || !w.includes('ç'))); };
  /* ritmo do jogo no treino: o tempo corre a 55% no nível 1 e sobe aos poucos até 82% no nível 10 */
  const ritmoDo = (n) => +(.55 + .03 * (n - 1)).toFixed(2);
  /* moedas do Saldo HC por nível vencido (só na primeira vez que o nível é vencido) */
  const MOEDAS = 25.96;

  const sorteia = (arr, k) => arr.slice().sort(() => Math.random() - .5).slice(0, k);
  const ALFA = [...'abcdefghijklmnopqrstuvwxyzç'];

  /* os 11 minijogos: tipo no motor, cor do card, texto para o aluno e como cada nível cresce */
  const JOGOS = [
    { cod: 'MJ-01', tipo: 'hacker', nome: 'Varredura Hacker', c: '37, 99, 235', txt: 'Tecle a tecla que acende antes que o tempo dela acabe.',
      nivel: (n) => ({ meta: 10 + 5 * n, velocidade: +(1.6 + (n - 1) * .18).toFixed(2) }), teclas: (n) => sorteia(TECLAS[n - 1], [4, 5, 6, 6, 7, 7, 8, 8, 8, 8][n - 1]) },
    { cod: 'MJ-02', tipo: 'fila', nome: 'Fila de Ancoragem', c: '8, 145, 178', txt: 'Ancore cada contêiner antes que ele bata na doca.',
      nivel: (n) => ({ meta: 15 + 5 * n }), teclas: (n) => sorteia(TECLAS[n - 1], [3, 4, 4, 5, 5, 6, 6, 6, 6, 6][n - 1]) },
    { cod: 'MJ-03', tipo: 'corrida', nome: 'Corrida das Teclas', c: '124, 58, 237', txt: 'Quando um vírus entrar na faixa verde, tecle a letra dele.',
      nivel: (n) => ({ meta: 10 + 5 * n }), teclas: (n) => TECLAS[n - 1] },
    { cod: 'MJ-04', tipo: 'estrelas', nome: 'Palavras das Estrelas', c: '67, 56, 202', txt: 'Digite a palavra de cada estrela antes que o anel acabe.', palavras: true,
      nivel: (n) => ({ meta: 7 + 3 * n, palavras: palavrasDo(n) }), teclas: () => ALFA },
    { cod: 'MJ-05', tipo: 'nave', nome: 'Patrulha das Palavras', c: '30, 58, 138', txt: 'Digite a palavra do asteroide antes que ele bata na nave.', palavras: true,
      nivel: (n) => ({ meta: 9 + 3 * n, palavras: palavrasDo(n) }), teclas: () => ALFA },
    { cod: 'MJ-06', tipo: 'gp', nome: 'Grande Prêmio das Teclas', c: '147, 51, 234', txt: 'Digite a frase para o seu robô correr e vencer os rivais.', palavras: true,
      nivel: (n) => ({ ppm: 12 + 2 * n }), teclas: () => [...'abcdefghijklmnopqrstuvwxyzç .,-'] },
    { cod: 'MJ-07', tipo: 'baloes', nome: 'Travessia dos Balões', c: '192, 38, 211', txt: 'Tecle a letra do balão que brilha antes de cair nas nuvens.',
      nivel: (n) => ({ meta: 15 + 5 * n }), teclas: (n) => TECLAS[n - 1] },
    { cod: 'MJ-08', tipo: 'duelo', nome: 'Duelo no Penhasco', c: '15, 118, 110', txt: 'Cada letra certa arremessa um orbe. Derrube o monstro!', palavras: true,
      nivel: (n) => ({ meta: 3 + n, palavras: palavrasDo(n) }), teclas: () => ALFA },
    { cod: 'MJ-09', tipo: 'resgate', nome: 'Resgate das Teclinhas', c: '109, 40, 217', txt: 'Salve cada teclinha antes que a nave-vírus a puxe.',
      nivel: (n) => ({ meta: 10 + 5 * n }), teclas: (n) => TECLAS[n - 1] },
    { cod: 'MJ-10', tipo: 'saltos', nome: 'Saltos na Rede', c: '29, 78, 216', txt: 'Digite a palavra do obstáculo para o robô pular por cima.', palavras: true,
      nivel: (n) => ({ meta: 6 + 2 * n, palavras: palavrasDo(n) }), teclas: () => ALFA },
    { cod: 'MJ-11', tipo: 'mouse', nome: 'Missão Mouse', c: '3, 105, 161', txt: 'Clique, arraste e use o botão direito antes que o anel acabe.',
      nivel: (n) => ({ meta: 7 + 3 * n }), teclas: () => [...'asdfjklç'] },
  ];
  const jogo = (cod) => JOGOS.find((j) => j.cod === cod);

  /* ---------- progresso: o nível mais alto liberado de cada jogo ---------- */
  const ID = 'treino-minijogos';
  const uid = () => (typeof auth !== 'undefined' && auth?.user?.id) || 'anon';
  const lsKey = () => `hc:info:${uid()}:${ID}`;
  let prog = null;
  const local = () => { try { return JSON.parse(localStorage.getItem(lsKey()) || '{}') || {}; } catch { return {}; } };
  const junta = (a = {}, b = {}) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) if (/^MJ-\d+$/.test(k)) o[k] = Math.max(o[k] || 1, Math.min(MAX + 1, +v || 1)); return o; };
  async function carregar() {
    prog = junta({}, local());
    if (uid() === 'anon' || typeof sb === 'undefined' || !sb) return prog;
    try {
      const res = await Promise.race([
        sb.from('informatica_progresso').select('dados').eq('user_id', auth.user.id).eq('licao', ID).maybeSingle(),
        new Promise((ok) => setTimeout(() => ok({ data: null }), 2500)),
      ]);
      prog = junta(prog, res?.data?.dados || {});
      try { localStorage.setItem(lsKey(), JSON.stringify(prog)); } catch {}
    } catch {}
    return prog;
  }
  /* nível liberado (1 a 10); 11 = todos vencidos */
  const liberado = (cod) => Math.min(MAX + 1, (prog || local())[cod] || 1);
  function vencer(cod, n) {
    const novo = liberado(cod) <= n; // primeira vez que vence este nível
    let ganho = 0;
    if (novo && window.HC_cash) { window.HC_cash.add(MOEDAS, `treino-${cod}-${n}`); ganho = MOEDAS; }
    prog = junta(prog || local(), { [cod]: n + 1 });
    try { localStorage.setItem(lsKey(), JSON.stringify(prog)); } catch {}
    if (uid() === 'anon' || typeof sb === 'undefined' || !sb) return ganho;
    sb.from('informatica_progresso').upsert({ user_id: auth.user.id, licao: ID, dados: { ...prog, savedAt: Date.now() }, updated_at: new Date().toISOString() })
      .then(({ error }) => { if (error) console.info('Treino salvo só neste aparelho:', error.message); });
    return ganho;
  }

  /* ---------- seção na tela do curso ---------- */
  const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>';
  const ARROW = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  function cardHTML(j, i) {
    const lib = liberado(j.cod), zerou = lib > MAX, n = Math.min(lib, MAX), feitos = lib - 1;
    const art = window.HC_acervo?.prev?.(j.cod) || '';
    return `
      <article class="pf-lesson pf-modcard pf-ccard pf-mjcard" style="--i:${i};--tint:${j.c}" data-mj="${j.cod}" tabindex="0" role="button" aria-label="${esc(j.nome)}: jogar o nível ${n}">
        <div class="pf-lesson-img pf-mj-img"><span class="av-tile-art">${art}</span></div>
        <div class="pf-lesson-app">
          <div class="pf-lesson-text">
            <span class="pf-lesson-tag">Minijogo · ${zerou ? 'Todos os níveis vencidos' : `Nível ${n} de ${MAX}`}</span>
            <h3>${esc(j.nome)}</h3>
            <p>${esc(j.txt)}</p>
            <div class="pf-mj-lvls" aria-label="${feitos} de ${MAX} níveis vencidos">${Array.from({ length: MAX }, (_, k) => `<i class="${k < feitos ? 'on' : k === feitos ? 'cur' : ''}"></i>`).join('')}</div>
          </div>
          <div class="pf-lesson-bar">
            <span class="pf-lesson-av pf-mj-num">${zerou ? '★' : String(n).padStart(2, '0')}</span>
            <span class="pf-lesson-who"><strong>${zerou ? 'Minijogo zerado' : `Nível ${n}`}</strong><small>${feitos} de ${MAX} vencidos</small></span>
            <span class="pf-lesson-go">${PLAY}${zerou ? 'De novo' : 'Jogar'}</span>
          </div>
        </div>
      </article>`;
  }
  const sectionHTML = () => `
      <div class="pf-mods-head">
        <h2 class="pf-st-title">Minijogos <span>Cada nível vencido rende moedas e libera um mais difícil</span></h2>
        <div class="ap-paddles pf-mod-paddles">
          <button class="ap-paddle" data-jdir="-1" aria-label="Minijogos anteriores">${ARROW('m15 18-6-6 6-6')}</button>
          <button class="ap-paddle" data-jdir="1" aria-label="Próximos minijogos">${ARROW('m9 18 6-6-6-6')}</button>
        </div>
      </div>
      <div class="pf-mod-row pf-cont-row pf-mj-row" id="pf-mj-row">${JOGOS.map(cardHTML).join('')}</div>`;

  /* desenha a seção dentro de <section id="pf-mjs"> (a plataforma chama depois de montar a tela) */
  async function section(box, onRow) {
    if (!box) return;
    if (!prog) box.innerHTML = sectionHTML(); // já mostra com o que tem no aparelho
    await carregar();
    if (!box.isConnected) return;
    box.innerHTML = sectionHTML();
    const row = box.querySelector('#pf-mj-row');
    const abre = (c) => {
      if (!(window.HC_isComputer?.() ?? true)) return typeof toast === 'function' && toast('Os minijogos são feitos no computador, com o teclado.');
      location.hash = `#informatica/minijogo-${c.dataset.mj}`;
    };
    box.querySelectorAll('[data-mj]').forEach((c) => {
      c.addEventListener('click', () => abre(c));
      c.addEventListener('keydown', (e) => { if (e.target !== c) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abre(c); } });
    });
    box.querySelectorAll('[data-jdir]').forEach((b) => b.addEventListener('click', () => row.scrollBy({ left: +b.dataset.jdir * row.clientWidth * .8, behavior: 'smooth' })));
    const paddles = () => { const [p, n] = box.querySelectorAll('[data-jdir]'); if (!p) return; p.disabled = row.scrollLeft < 4; n.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4; };
    row.addEventListener('scroll', paddles, { passive: true }); paddles();
    onRow?.(row);
  }

  /* ---------- um nível: monta uma "lição" de um nível só e abre no motor ---------- */
  async function lesson(cod, pedido) {
    const j = jogo(cod); if (!j) return null;
    await carregar();
    const lib = Math.min(liberado(cod), MAX);
    const n = Math.max(1, Math.min(pedido || lib, lib)); // não deixa pular para um nível ainda trancado
    const lv = { tipo: j.tipo, titulo: `Minijogo: ${j.nome} · nível ${n}`, dica: j.txt, ...j.nivel(n) };
    const L = { id: `treino-${cod}-${n}`, numero: '00', titulo: `${j.nome} · Nível ${String(n).padStart(2, '0')}`, teclas: j.teclas(n), intro: '', cards: [], niveis: [lv] };
    // veio direto do nível anterior (depois das moedas): o minijogo começa sozinho
    let seguir = false;
    try { seguir = sessionStorage.getItem('hc-treino-seguir') === `${cod}-${n}`; sessionStorage.removeItem('hc-treino-seguir'); } catch {}
    const meta = {
      tint: j.c,
      teste: {
        treino: true, seguir, ritmo: ritmoDo(n), cod, nome: j.nome, nivel: n, max: MAX, feitos: liberado(cod) - 1, palavras: !!j.palavras,
        voltar: '#informatica/cursos', proximo: `#informatica/minijogo-${cod}-${n + 1}`,
        vencer: () => vencer(cod, n), // devolve as moedas ganhas
      },
    };
    return { L, meta, n };
  }

  window.HC_treino = { section, lesson, JOGOS, MAX };
})();
