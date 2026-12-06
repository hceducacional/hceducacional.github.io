/* =========================================================
   ROTEIRO — AP-01 Pesquisa e Resumo (Modo Guiado)
   Parte 1: mini-aulas (páginas 1 e 2 do material impresso), cada uma uma tela.
   Parte 2: as 8 etapas da atividade no editor HC Texto (página 3), cada passo
            conferido lendo o documento (ctx.ed.analisar()).
   ctx.ed = editor HC Texto · ctx.painel = painel Pesquisar · ctx.aula = a tela da mini-aula
   ========================================================= */
(() => {
  /* ajudantes */
  const AULA = (c) => !!c.aula.ok;
  /* biblioteca de conferências prontas (curso/guia/conferir.js) */
  const C = window.HC_conferir;
  /* telas prontas: pergunta rápida, ligar colunas e ordenar (curso/guia/telas.js) */
  const T = window.HC_telas;

  /* ---------- mini-aulas ---------- */
  const AULAS = [
    {
      id: 'aula-importancia', etapa: 'Mini-aula',
      alvo: '[data-guia="aula-seguir"]', acao: 'livre',
      mensagem: 'Olá! Antes de começar, vamos ver por que pesquisar bem é importante.',
      demonstracao: [{ mover: '.tl-item:nth-child(1)' }, { mover: '.tl-item:nth-child(2)' }, { mover: '.tl-item:nth-child(3)' }, { mover: '[data-guia="aula-seguir"]' }],
      tela: {
        tipo: 'ideia', kicker: 'Mini-aula 1 de 6', titulo: 'A importância de saber pesquisar',
        texto: 'A gente pesquisa o tempo todo, para tudo.',
        itens: [
          { icone: 'escola', t: 'Na escola', d: 'Para fazer trabalhos e estudar para as provas.', cor: '#2563eb' },
          { icone: 'trabalho', t: 'No trabalho', d: 'Para resolver problemas e aprender coisas novas.', cor: '#7c3aed' },
          { icone: 'casa', t: 'No dia a dia', d: 'Para achar uma receita, um endereço, uma notícia.', cor: '#db2777' },
          { icone: 'raio', t: 'Mais rápido', d: 'Quem pesquisa bem acha a resposta mais rápido.', cor: '#ea580c' },
          { icone: 'escudo', t: 'Mais certo', d: 'E sabe separar o que é certo do que é errado.', cor: '#059669' },
        ],
        botao: 'Entendi! Próximo',
      },
      validar: AULA,
    },
    {
      id: 'aula-confiavel', etapa: 'Mini-aula',
      alvo: '.tl-monte', acao: 'arrastar', balao: 'acima',
      mensagem: 'Arraste cada cartão: o site é confiável ou é melhor desconfiar?',
      /* demonstra com o primeiro cartão que ainda está no monte */
      demonstracao: async (d) => {
        const c = document.querySelector('.tl-monte .tl-cartao'); if (!c) return;
        await d.arrastar(c, `[data-guia="caixa-${c.dataset.c}"]`);
      },
      tela: {
        tipo: 'cartoes', kicker: 'Mini-aula 2 de 6', titulo: 'Como reconhecer um site confiável',
        texto: 'Nem tudo o que está na internet é verdade. Veja os sinais.',
        caixas: [{ id: 'ok', t: 'Confiável' }, { id: 'no', t: 'Desconfie' }],
        cartoes: [
          { t: 'Site de escola ou do governo (.gov.br)', c: 'ok', porque: 'Quase! Sites de escolas e do governo (.gov.br) costumam ser confiáveis.' },
          { t: 'Muitas propagandas piscando na tela', c: 'no', porque: 'Quase! Muita propaganda é sinal para desconfiar.' },
          { t: 'Enciclopédia, como a Wikipédia', c: 'ok', porque: 'Quase! Enciclopédias são boas fontes para começar.' },
          { t: 'Título exagerado: “VOCÊ NÃO VAI ACREDITAR!!!”', c: 'no', porque: 'Quase! Título exagerado é sinal de que a notícia pode ser falsa.' },
          { t: 'A mesma informação aparece em mais de um site', c: 'ok', porque: 'Quase! Se vários sites dizem o mesmo, a informação é mais confiável.' },
          { t: 'Texto com autor e data', c: 'ok', porque: 'Quase! Saber quem escreveu e quando ajuda a confiar no texto.' },
        ],
      },
      validar: AULA,
      ok: 'Isso! Agora você sabe reconhecer um site confiável.',
    },
    {
      id: 'aula-palavras', etapa: 'Mini-aula',
      alvo: '.tl-opcoes', acao: 'escolher_opcao',
      mensagem: 'Qual destas buscas é a melhor? Clique nela.',
      demonstracao: [{ mover: '[data-guia~="opcao-1"]' }, { esperar: 400 }, { mover: '[data-guia~="opcao-2"]' }],
      tela: {
        tipo: 'escolha', kicker: 'Mini-aula 3 de 6', titulo: 'Palavras-chave',
        texto: 'Na busca, use só as <b>palavras mais importantes</b>. Frases longas atrapalham.',
        pergunta: 'Qual busca é melhor?', busca: true,
        opcoes: [
          { t: 'eu queria saber tudo sobre os lençóis maranhenses por favor', porque: 'Quase! Frase longa atrapalha. Use só as palavras-chave.' },
          { t: 'lençóis maranhenses curiosidades', certo: true, porque: '<b>Isso!</b> Poucas palavras, só as importantes: o buscador entende melhor.' },
        ],
      },
      validar: AULA,
      ok: 'Perfeito!',
    },
    {
      id: 'aula-resumir', etapa: 'Mini-aula',
      alvo: '[data-guia="aula-seguir"]', acao: 'livre',
      mensagem: 'Resumir não é copiar! Veja os 3 passos.',
      demonstracao: [{ mover: '.tl-fluxo-p:nth-of-type(1)' }, { mover: '.tl-fluxo-p:nth-of-type(2)' }, { mover: '.tl-fluxo-p:nth-of-type(3)' }, { mover: '[data-guia="aula-seguir"]' }],
      tela: {
        tipo: 'ideia', kicker: 'Mini-aula 4 de 6', titulo: 'Resumir é diferente de copiar',
        texto: 'Copiar e colar não é resumir. Resumir é contar o mais importante <b>com as suas palavras</b>.',
        passos: [
          { icone: 'livro', t: 'Ler', cor: '#2563eb' },
          { icone: 'ideia', t: 'Entender', cor: '#7c3aed' },
          { icone: 'lapis', t: 'Escrever com as suas palavras', cor: '#059669' },
        ],
        destaque: '<b>Dica:</b> leia o texto, feche e tente contar para alguém o que aprendeu. Isso é o seu resumo!',
      },
      validar: AULA,
    },
    {
      id: 'aula-partes', etapa: 'Mini-aula',
      alvo: '.tl-folha', acao: 'livre', balao: 'abaixo',
      mensagem: 'Veja como um documento bem organizado é montado, de cima para baixo.',
      demonstracao: async (d) => {
        for (let k = 0; k < 5; k++) { await d.esperar(k ? 250 : 700); await d.mover(`.tl-legendas li[data-parte="${k}"]`, 0.25, 0.5); }
        await d.mover('[data-guia="aula-seguir"]');
      },
      tela: {
        tipo: 'montagem', kicker: 'Mini-aula 5 de 6', titulo: 'As partes de um documento bem organizado',
        partes: [
          { tipo: 'titulo', nome: 'Título', d: 'Grande, colorido e centralizado.', cor: '#2563eb' },
          { tipo: 'subtitulo', nome: 'Subtítulo', d: 'Médio e colorido.', cor: '#7c3aed' },
          { tipo: 'texto', nome: 'Texto', d: 'Tamanho 12 e justificado.', cor: '#475569' },
          { tipo: 'imagem', nome: 'Imagem com legenda', d: 'Uma frase curta embaixo da imagem.', cor: '#db2777' },
          { tipo: 'fontes', nome: 'Fontes', d: 'No final: de onde veio a informação.', cor: '#ea580c' },
        ],
      },
      validar: AULA,
    },
    {
      id: 'aula-cores', etapa: 'Mini-aula',
      alvo: '.tl-paletas', acao: 'escolher_opcao', balao: 'abaixo',
      mensagem: 'Escolha 2 ou 3 cores que combinem com o seu tema.',
      demonstracao: [{ mover: '[data-guia="paleta-1"]' }, { mover: '[data-guia="paleta-2"]' }, { mover: '.tl-previa' }],
      tela: {
        tipo: 'cores', kicker: 'Mini-aula 6 de 6 · Dica', titulo: 'Escolha as suas cores',
        texto: 'Escolha <b>2 ou 3 cores</b> que combinem com o tema e use <b>sempre as mesmas</b> nos títulos.',
        paletas: [
          { nome: 'Natureza', d: 'Plantas, animais, parques', cores: ['#15803d', '#0891b2', '#ca8a04'] },
          { nome: 'Oceano', d: 'Água, praia, céu', cores: ['#1d4ed8', '#0891b2', '#0f766e'] },
          { nome: 'Festa', d: 'Cultura, música, alegria', cores: ['#db2777', '#ea580c', '#7c3aed'] },
          { nome: 'Espaço', d: 'Planetas, tecnologia', cores: ['#1e3a8a', '#7c3aed', '#0891b2'] },
        ],
      },
      validar: AULA,
      ok: 'Ótima escolha! Agora vamos para a atividade.',
    },
  ];

  /* ---------- etapa 1: o tema ---------- */
  const TEMA = [{
    id: 'tema', etapa: 1, marca: 'tema',
    alvo: '.tl-temas-g', acao: 'escolher_opcao', balao: 'abaixo',
    mensagem: 'Escolha o tema da sua pesquisa. Pode ser um destes ou outro de que você goste.',
    demonstracao: [{ mover: '[data-guia="tema-1"]' }, { mover: '[data-guia="tema-2"]' }, { mover: '[data-guia="tema-outro"]' }],
    tela: {
      tipo: 'temas', kicker: 'Etapa 1 de 8', titulo: 'Escolha o seu tema',
      texto: 'Sobre o que você quer pesquisar? Escolha um tema que você ache legal.',
      temas: [
        { t: 'Lençóis Maranhenses', icone: 'sol', c: ['#fbbf24', '#ea580c'] },
        { t: 'Bumba meu boi', icone: 'musica', c: ['#f472b6', '#be185d'] },
        { t: 'Sistema Solar', icone: 'planeta', c: ['#818cf8', '#3730a3'] },
        { t: 'Onça-pintada', icone: 'pata', c: ['#facc15', '#a16207'] },
        { t: 'Inteligência artificial', icone: 'robo', c: ['#22d3ee', '#0e7490'] },
        { t: 'Jogo eletrônico', icone: 'jogo', c: ['#a78bfa', '#6d28d9'] },
      ],
    },
    validar: AULA,
    ok: 'Ótimo tema! Agora vamos pesquisar.',
  }];

  /* ---------- etapa 2: pesquisar em 3 fontes ---------- */
  const nFontes = (c) => c.painel.fontes().length;
  const FONTES = [
    {
      id: 'buscar', etapa: 2,
      entrar: (c) => { c.painel.aba('textos'); const b = c.painel.raiz.querySelector('[data-guia="busca"]'); if (!b.value.trim() && c.st.tema) c.painel.setBusca(c.st.tema); },
      alvo: '[data-guia="buscar"]', acao: 'clicar',
      mensagem: 'O seu tema já está escrito na busca. Clique na lupa para pesquisar.',
      validar: (c) => !!c.painel.raiz.querySelector('.hp-r, .hp-ler') || nFontes(c) > 0,
    },
    {
      id: 'abrir', etapa: 2,
      alvo: '[data-guia="resultado"]', acao: 'clicar',
      mensagem: 'Clique no primeiro resultado para ler o texto.',
      validar: (c) => !!c.painel.raiz.querySelector('.hp-ler') || nFontes(c) > 0,
    },
    {
      id: 'anotar', etapa: 2,
      alvo: '[data-guia="anotar"]', acao: 'clicar',
      mensagem: 'Leia com atenção. Depois clique em “Anotar esta fonte”.',
      validar: (c) => nFontes(c) > 0,
    },
    {
      id: 'mais-fontes', etapa: 2, marca: 'fontes',
      alvo: (c) => c.painel.raiz.querySelector('[data-guia="voltar"]') || c.painel.raiz.querySelector('.hp-res'), acao: 'livre',
      mensagem: 'Muito bem! Agora volte, abra outros 2 resultados, leia e anote também. São 3 fontes ao todo.',
      validar: (c) => nFontes(c) >= 3,
      ok: 'Três fontes anotadas! Pesquisa feita.',
    },
  ];

  /* ---------- etapa 3: nome do arquivo ---------- */
  const NOME = [{
    id: 'nome', etapa: 3,
    alvo: '[data-guia="nome-arquivo"]', acao: 'digitar',
    mensagem: 'Clique no nome do arquivo e escreva “Pesquisa” + o seu nome.',
    demonstracao: async (d, c) => d.digitar('[data-guia="nome-arquivo"]', `Pesquisa ${c.aluno.split(' ')[0]}`),
    validar: (c) => /^pesquisa\s+\S{2,}/i.test(c.ed.nome().trim()),
    erros: [{ quando: '[data-guia="nome-arquivo"]', se: (c) => { const v = c.ed.nome(); return v.length >= 8 && !/^pesquisa/i.test(v) && v !== 'Documento sem título'; }, mensagem: 'Quase! Comece com a palavra “Pesquisa”.' }],
  }];

  /* ---------- leitura do documento ---------- */
  const B = (c) => c.ed.analisar();
  const norm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const dom = (c, b) => (b ? c.ed.editor.view.nodeDOM(b.pos) : null);
  const sel = (c) => c.ed.editor.state.selection;
  const SUBS = ['O que é?', 'Curiosidades', 'Por que é importante?'];
  const subIdx = (c, k, bs = B(c)) => bs.findIndex((b, n) => n > 0 && b.tipo === 'paragraph' && norm(b.texto) === norm(SUBS[k]));
  const subDe = (c, k) => { const bs = B(c), n = subIdx(c, k, bs); return n < 0 ? null : bs[n]; };
  /* o parágrafo de cada parte: o primeiro parágrafo com texto depois do subtítulo, antes da próxima parte */
  const parDe = (c, k) => {
    const bs = B(c), n = subIdx(c, k, bs); if (n < 0) return null;
    for (let m = n + 1; m < bs.length; m++) {
      const b = bs[m];
      if (SUBS.some((s) => norm(s) === norm(b.texto)) || /^fontes$/.test(norm(b.texto)) || b.tipo === 'bulletList' || b.tipo === 'table') return null;
      if (b.tipo === 'paragraph' && b.texto) return b;
    }
    return null;
  };
  const PAR = (k) => Object.assign((c) => parDe(c, k), { nome: 'o parágrafo' });
  const figs = (c) => B(c).filter((b) => b.tipo === 'figura');
  const cursorEm = (c, b) => { const s = sel(c); return !!b && s.from > b.pos && s.from < b.pos + b.no.nodeSize; };
  const semSel = (msg) => ({ quando: '.hc-tb', se: (c, api, e) => sel(c).empty && !e.target.closest('[data-guia="desfazer"],[data-guia="refazer"]'), mensagem: msg || 'Quase! Primeiro selecione o texto: segure o botão do mouse e arraste por cima dele.' });

  /* cópia: compara pedaços de 6 palavras com os textos lidos no painel */
  const pedacos = (t) => { const w = norm(t).split(' ').filter(Boolean), s = new Set(); for (let k = 0; k + 6 <= w.length; k++) s.add(w.slice(k, k + 6).join(' ')); return s; };
  let fonteP = new Set(), fonteN = -1;
  const copiado = (c, texto) => {
    const lidos = c.painel.textosLidos();
    if (lidos.size !== fonteN) { fonteN = lidos.size; fonteP = new Set(); lidos.forEach((t) => pedacos(t).forEach((x) => fonteP.add(x))); }
    const s = pedacos(texto); if (s.size < 4) return false;
    let n = 0; s.forEach((x) => { if (fonteP.has(x)) n++; });
    return n / s.size >= 0.35;
  };

  /* prepara uma linha em branco, sem formatação, e põe o cursor nela (só uma vez por passo) */
  const linhaNova = (id, onde) => (c) => {
    c.st.prep = c.st.prep || {};
    const e = c.ed.editor;
    if (c.st.prep[id]) return;
    c.st.prep[id] = true;
    const d = e.state.doc;
    let pos = onde ? onde(c) : d.content.size;
    if (pos == null) pos = d.content.size;
    const prox = d.resolve(Math.min(pos, d.content.size)).nodeAfter;
    if (prox && prox.type.name === 'paragraph' && !prox.textContent.trim()) {
      e.chain().setTextSelection(pos + 1).setTextAlign('left').focus().scrollIntoView().run();
    } else {
      e.chain().insertContentAt(pos, { type: 'paragraph' }).setTextSelection(pos + 1).focus().scrollIntoView().run();
    }
  };
  const fimDe = (b) => b.pos + b.no.nodeSize;
  const linhaDoCursor = (c) => { const $f = sel(c).$from; return $f.depth ? c.ed.editor.view.nodeDOM($f.before(1)) : null; };

  /* ---------- etapa 4: título ---------- */
  const TITULO = [
    {
      id: 'titulo', etapa: 4,
      entrar: (c) => { if (!c.ed.editor.state.doc.textContent.trim()) c.ed.editor.commands.focus('start'); },
      alvo: (c) => dom(c, B(c)[0]), acao: 'digitar',
      mensagem: 'Clique na primeira linha da folha e escreva o título: o nome do seu tema.',
      demonstracao: async (d, c) => d.digitar(dom(c, B(c)[0]), c.st.tema || 'Lençóis Maranhenses'),
      validar: (c) => { const b = B(c)[0]; return !!b && b.tipo === 'paragraph' && b.texto.length >= 3; },
    },
    {
      id: 'titulo-selecionar', etapa: 4,
      alvo: (c) => dom(c, B(c)[0]), acao: 'selecionar',
      mensagem: 'Selecione o título: segure o botão do mouse e arraste por cima dele.',
      validar: (c) => { const s = sel(c), b = B(c)[0]; return !s.empty && s.from <= b.pos + 2 && s.to >= fimDe(b) - 2; },
    },
    {
      id: 'titulo-tamanho', etapa: 4,
      alvo: '[data-guia="tamanho"]', acao: 'clicar',
      mensagem: 'Com o título selecionado, escolha o tamanho da letra: 26 ou maior.',
      validar: C.tamanho(C.titulo, 26), perde: true,
      erros: [semSel('Quase! Primeiro selecione o título.')],
    },
    {
      id: 'titulo-negrito', etapa: 4,
      alvo: '[data-guia="negrito"]', acao: 'clicar',
      mensagem: 'Agora clique no B para deixar o título em negrito.',
      validar: C.negrito(C.titulo), perde: true,
      erros: [semSel('Quase! Primeiro selecione o título.')],
    },
    {
      id: 'titulo-cor', etapa: 4,
      alvo: '[data-guia="cor"]', acao: 'clicar',
      mensagem: 'Clique no A colorido e escolha uma das suas cores.',
      demonstracao: [{ clicar: '[data-guia="cor"]' }, { mover: '.hc-pop[data-pop="cor"] button' }],
      validar: C.cor(C.titulo), perde: true,
      erros: [semSel('Quase! Primeiro selecione o título.')],
    },
    {
      id: 'titulo-centro', etapa: 4,
      alvo: '[data-guia="alinhar-centro"]', acao: 'clicar',
      mensagem: 'Para terminar o título, clique em Centralizar.',
      validar: C.alinhado(C.titulo, 'center'), perde: true,
      erros: [{ quando: '[data-guia^="alinhar"]', se: (c) => !cursorEm(c, B(c)[0]), mensagem: 'Quase! Primeiro clique no título.' }],
    },
    {
      id: 'autor', etapa: 4,
      entrar: (c) => { const b = B(c); if (!b[1]) c.ed.editor.chain().focus().setTextSelection(fimDe(b[0]) - 1).run(); },
      alvo: (c) => dom(c, B(c)[1]) || dom(c, B(c)[0]), acao: 'digitar', balao: 'abaixo',
      mensagem: 'Clique no fim do título, aperte Enter e escreva na linha de baixo: “por:” e o seu nome.',
      demonstracao: async (d, c) => d.digitar(dom(c, B(c)[1]) || dom(c, B(c)[0]), `por: ${c.aluno}`),
      validar: (c) => { const b = B(c)[1]; return !!b && b.tipo === 'paragraph' && /^por\s*:?\s*\S{2,}/i.test(b.texto); },
    },
    {
      id: 'autor-menor', etapa: 4, marca: 'titulo',
      alvo: '[data-guia="tamanho"]', acao: 'clicar',
      mensagem: 'Selecione a linha do seu nome e escolha um tamanho menor que o do título (14, por exemplo).',
      demonstracao: async (d, c) => { await d.selecionar(dom(c, B(c)[1])); await d.clicar('[data-guia="tamanho"]'); },
      validar: C.menorQue(C.bloco(1, 'a linha do seu nome'), C.titulo), perde: true,
      erros: [semSel('Quase! Primeiro selecione a linha do seu nome.')],
      ok: 'Que título bonito!',
    },
    T.passo({
      id: 'titulo-ligar', etapa: 4,
      mensagem: 'Antes de seguir, ligue cada botão que você usou ao que ele faz.',
      tela: {
        tipo: 'ligar', kicker: 'Revisão rápida', titulo: 'O que cada botão faz?',
        texto: 'Você usou estes botões no seu título. Toque num botão e depois no que ele faz.',
        pares: [
          { a: 'Negrito (B)', b: 'Deixa a letra mais grossa' },
          { a: 'Cor da letra (A)', b: 'Pinta as letras' },
          { a: 'Centralizar', b: 'Põe o texto no meio da linha' },
          { a: 'Tamanho', b: 'Deixa a letra maior ou menor' },
        ],
        explica: 'Isso! Agora você conhece as ferramentas de um bom título.',
      },
      ok: 'Mandou bem! Você sabe o que cada botão faz.',
    }),
  ];

  /* ---------- etapa 5: resumo em 3 partes ---------- */
  const RESUMO = [];
  SUBS.forEach((S, k) => {
    const antesDela = (c) => { if (k === 0) { const b = B(c)[1] || B(c)[0]; return fimDe(b); } return null; };
    RESUMO.push(
      {
        id: `sub-${k}`, etapa: 5,
        entrar: linhaNova(`sub-${k}`, k === 0 ? antesDela : null),
        alvo: (c) => dom(c, subDe(c, k)) || linhaDoCursor(c) || '[data-guia="folha"]',
        acao: 'digitar', balao: 'abaixo',
        mensagem: k === 0 ? `Já deixei uma linha pronta. Escreva o primeiro subtítulo: “${S}”` : `Escreva o próximo subtítulo: “${S}”`,
        exemplo: S,
        validar: (c) => !!subDe(c, k),
      },
      {
        id: `sub-${k}-formatar`, etapa: 5, marca: k === 2 ? 'subs' : undefined,
        alvo: (c) => dom(c, subDe(c, k)), acao: 'livre', balao: 'abaixo',
        mensagem: `Selecione “${S}”, clique no B e escolha uma das suas cores. Tamanho 16 fica ótimo.`,
        demonstracao: async (d, c) => { await d.selecionar(dom(c, subDe(c, k))); await d.clicar('[data-guia="negrito"]'); await d.clicar('[data-guia="cor"]'); await d.mover('.hc-pop[data-pop="cor"] button'); },
        validar: (c) => {
          const b = subDe(c, k); if (!b) return false;
          if (b.negrito && b.colorido) return b.tamMax >= 14 ? true : 'Falta só aumentar: escolha o tamanho 16.';
          if (b.negrito) return 'Falta a cor: clique no A e escolha uma das suas cores.';
          if (b.colorido) return 'Falta o negrito: clique no B.';
          return false;
        },
        erros: [semSel('Quase! Primeiro selecione o subtítulo.')],
      },
      {
        id: `par-${k}`, etapa: 5,
        entrar: linhaNova(`par-${k}`, (c) => { const b = subDe(c, k); return b ? fimDe(b) : null; }),
        alvo: (c) => dom(c, parDe(c, k)) || linhaDoCursor(c), acao: 'digitar', esperarDigitar: 4000, balao: 'acima',
        mensagem: k === 0
          ? 'Agora escreva, com as suas palavras, o que é o seu tema. Pelo menos 3 linhas. Pode olhar as suas fontes, mas não copie!'
          : `Escreva um parágrafo com as suas palavras sobre “${S}”. Pelo menos 3 linhas.`,
        exemplo: 'Escreva aqui com as suas palavras…',
        validar: (c) => {
          const p = parDe(c, k); if (!p) return false;
          if (p.texto.length >= 60 && copiado(c, p.texto)) return 'Parece cópia do texto da Wikipédia. Escreva com as suas palavras!';
          return p.texto.length >= 150;
        },
      },
      {
        id: `par-${k}-justificar`, etapa: 5, marca: k === 2 ? 'palavras' : undefined,
        alvo: '[data-guia="alinhar-justificar"]', acao: k === 2 ? 'procurar' : 'clicar',
        mensagem: k === 2
          ? 'Agora sem o cursor-guia: clique no parágrafo e procure sozinho o botão Justificar.'
          : 'Com o cursor no parágrafo, clique em Justificar: o texto fica alinhado dos dois lados.',
        /* na 3ª vez o aluno procura sozinho (o cursor só ajuda se ele travar) */
        ...(k === 2 ? { regiao: '[data-guia="alinhar-centro"]', erraEm: '.hc-tb', dica: 'Fica na barra de cima, junto dos outros botões de alinhar. As linhas do desenho têm todas o mesmo tamanho.' } : {}),
        validar: C.alinhado(PAR(k), 'justify'), perde: true,
        erros: [{ quando: '[data-guia^="alinhar"]', se: (c) => !cursorEm(c, parDe(c, k)), mensagem: 'Quase! Primeiro clique dentro do parágrafo.' }],
      },
    );
  });

  /* ---------- etapa 6: 3 imagens com legenda ---------- */
  const IMAGENS = [];
  const LUGAR = ['embaixo do parágrafo “O que é?”', 'perto de “Curiosidades”', 'perto de “Por que é importante?”'];
  for (let k = 0; k < 3; k++) {
    const semLegenda = (c) => figs(c).find((f) => f.legenda.length < 5);
    IMAGENS.push(
      {
        id: `img-${k}`, etapa: 6,
        entrar: (c) => { c.painel.aba('imagens'); if (!c.painel.raiz.querySelector('.hp-img, .hp-load')) c.painel.buscar(c.painel.raiz.querySelector('[data-guia="busca"]').value || c.st.tema || 'Brasil'); },
        alvo: (c) => c.painel.raiz.querySelector(`[data-guia="imagem-${k + 1}"]`) || c.painel.raiz.querySelector('[data-guia="imagem"]'),
        destino: (c) => dom(c, parDe(c, k)) || '[data-guia="folha"]', acao: 'arrastar',
        mensagem: k === 0 ? `Na aba Imagens, escolha uma foto e arraste para a folha, ${LUGAR[k]}.` : `Agora arraste outra imagem, ${LUGAR[k]}.`,
        validar: C.imagens(k + 1),
      },
      {
        id: `legenda-${k}`, etapa: 6,
        alvo: (c) => { const f = semLegenda(c) || figs(c)[k]; return f ? dom(c, f)?.querySelector('[data-guia="legenda"]') : null; },
        acao: 'digitar', balao: 'abaixo',
        mensagem: 'Escreva a legenda embaixo da imagem: uma frase curta dizendo o que aparece nela.',
        exemplo: 'Dunas de areia branca e lagoas azuis.',
        validar: C.imagens(k + 1, { legenda: 5 }),
      },
    );
    if (k === 0) IMAGENS.push({
      id: 'img-tamanho', etapa: 6, alcas: true,
      alvo: '[data-guia="alca"]', acao: 'livre',
      mensagem: 'Puxe a bolinha do canto da imagem para deixar do tamanho que você achar melhor.',
      demonstracao: [{ mover: '[data-guia="alca"]' }, { esperar: 300 }, { mover: '[data-guia="figura"]', ax: 0.35, ay: 0.6 }],
      validar: C.imagemRedimensionada(60),
    });
    IMAGENS.push({
      id: `italico-${k}`, etapa: 6, marca: k === 2 ? 'imgs' : undefined,
      alvo: '[data-guia="italico"]', acao: k === 2 ? 'procurar' : 'clicar',
      mensagem: k === 2 ? 'Última legenda! Selecione e procure sozinho o botão do itálico.' : 'Selecione a legenda e clique no I para deixar em itálico.',
      ...(k === 2 ? { regiao: '[data-guia="negrito"]', erraEm: '.hc-tb', dica: 'Fica na barra de cima, ao lado do B. É uma letra I inclinada.' } : {}),
      demonstracao: k === 2 ? undefined : async (d, c) => { const f = figs(c).find((x) => x.legenda && !x.italicoLegenda); if (f) await d.selecionar(dom(c, f)?.querySelector('[data-guia="legenda"]')); await d.clicar('[data-guia="italico"]'); },
      validar: C.imagens(k + 1, { legenda: 5, italico: true }), perde: true,
      erros: [semSel('Quase! Primeiro selecione a legenda.')],
    });
  }

  IMAGENS.push(T.passo({
    id: 'imagens-ordem', etapa: 6,
    mensagem: 'Para fechar a etapa: ponha na ordem o que você fez para cada imagem.',
    tela: {
      tipo: 'ordenar', kicker: 'Revisão rápida', titulo: 'Qual é a ordem?',
      texto: 'Toque nos passos na ordem em que você fez.',
      itens: ['Procurar a imagem na aba Imagens', 'Arrastar a imagem para a folha', 'Escrever a legenda', 'Deixar a legenda em itálico'],
      dicas: ['Primeiro é preciso achar a imagem.', 'Achou a imagem. E agora, como ela vai para o trabalho?', 'A imagem já está na folha. O que vai embaixo dela?', 'Falta só arrumar a letra da legenda.'],
      explica: 'Isso! Imagem, legenda e itálico: assim fica com cara de trabalho caprichado.',
    },
    ok: 'Perfeito! Você sabe colocar imagens num trabalho.',
  }));

  /* ---------- etapa 7: destaque e organização ---------- */
  const ultimo = (c, tipo) => { const bs = B(c).filter((b) => b.tipo === tipo); return bs[bs.length - 1] || null; };
  const ORGANIZA = [
    {
      id: 'realce-selecionar', etapa: 7,
      alvo: (c) => dom(c, parDe(c, 0) || parDe(c, 1)), acao: 'selecionar',
      mensagem: 'Selecione uma frase importante de um dos seus parágrafos.',
      validar: (c) => { const s = sel(c); if (s.empty || s.to - s.from < 8) return false; const p = s.$from.parent; return p.type.name === 'paragraph' && s.$from.index(0) > 1; },
    },
    {
      id: 'realce', etapa: 7, marca: 'realce',
      alvo: '[data-guia="realce"]', acao: 'clicar',
      mensagem: 'Clique no marca-texto e escolha o amarelo.',
      demonstracao: [{ clicar: '[data-guia="realce"]' }, { mover: '[data-guia="realce-amarelo"]' }],
      validar: C.realce('amarelo'), perde: true,
      erros: [semSel('Quase! Primeiro selecione a frase.')],
    },
    T.passo({
      id: 'realce-pergunta', etapa: 7,
      mensagem: 'Uma pergunta rápida, para ver se ficou claro.',
      tela: {
        tipo: 'pergunta', p: 'Para que serve o marca-texto?',
        opcoes: ['Para apagar uma frase', 'Para destacar a parte mais importante', 'Para mudar o tipo de letra'], certa: 1,
        dicas: ['Não! Para apagar usamos a tecla ⌫. O marca-texto não tira nada do texto.', null, 'Quase! Quem muda o tipo de letra é a caixa de fonte. O marca-texto pinta o fundo.'],
        explica: 'Isso! Ele pinta o fundo da frase para chamar a atenção de quem lê.',
      },
      ok: 'Isso! Agora você sabe quando usar o marca-texto.',
    }),
    {
      id: 'lista', etapa: 7,
      entrar: linhaNova('lista'),
      alvo: '[data-guia="lista"]', acao: 'clicar',
      mensagem: 'Vamos fazer uma lista de curiosidades. Deixei uma linha pronta no final: clique no botão de lista.',
      validar: C.lista(0),
    },
    {
      id: 'lista-itens', etapa: 7,
      alvo: (c) => dom(c, ultimo(c, 'bulletList')), acao: 'digitar', esperarDigitar: 2500, balao: 'abaixo',
      mensagem: 'Escreva 3 curiosidades curtas. Aperte Enter depois de cada uma.',
      exemplo: 'Tem lagoas de água da chuva',
      validar: C.lista(3), perde: true,
    },
    {
      id: 'tabela', etapa: 7,
      entrar: linhaNova('tabela'),
      alvo: '[data-guia="tabela"]', acao: 'clicar',
      mensagem: 'Agora uma tabela de palavras difíceis. Clique no botão de tabela.',
      validar: C.tabela(),
    },
    {
      id: 'tabela-cabecalho', etapa: 7,
      alvo: (c) => dom(c, ultimo(c, 'table'))?.querySelector('tr'), acao: 'digitar', balao: 'abaixo',
      mensagem: 'Na primeira linha da tabela, escreva “Palavra” e, ao lado, “Significado”.',
      exemplo: 'Palavra',
      validar: C.tabela({ cabecalho: ['Palavra', 'Significado'] }),
    },
    {
      id: 'tabela-linhas', etapa: 7, marca: 'lista',
      alvo: (c) => dom(c, ultimo(c, 'table')), acao: 'digitar', esperarDigitar: 2500, balao: 'abaixo',
      mensagem: 'Preencha 2 palavras difíceis do seu texto e o que elas significam. Precisa de mais linhas? Use “+ Linha”.',
      exemplo: 'Duna',
      validar: C.tabela({ preenchidas: 2 }), perde: true,
    },
  ];

  /* ---------- etapa 8: fontes, revisão e conclusão ---------- */
  const fontesIdx = (c, bs = B(c)) => bs.findIndex((b) => b.tipo === 'paragraph' && /^fontes$/.test(norm(b.texto)));
  const FINAL = [
    {
      id: 'fontes-titulo', etapa: 8,
      /* sempre a última linha da folha (o cursor pode estar em outro lugar quando o aluno volta à atividade) */
      entrar: (c) => {
        linhaNova('fontes')(c);
        const e = c.ed.editor, d = e.state.doc, ult = d.lastChild;
        const noFim = sel(c).$from.depth && sel(c).$from.before(1) === d.content.size - ult.nodeSize;
        if (ult.type.name === 'paragraph' && !noFim) e.chain().setTextSelection(d.content.size - 1).focus().scrollIntoView().run();
      },
      alvo: (c) => { const e = c.ed.editor, d = e.state.doc, ult = d.lastChild;
        return (ult?.type.name === 'paragraph' ? e.view.nodeDOM(d.content.size - ult.nodeSize) : null) || linhaDoCursor(c) || '[data-guia="folha"]'; },
      acao: 'digitar', balao: 'abaixo',
      mensagem: 'Na última linha, escreva “Fontes:”.',
      exemplo: 'Fontes:',
      validar: (c) => fontesIdx(c) >= 0,
    },
    {
      id: 'fontes-inserir', etapa: 8, marca: 'fontesFim',
      entrar: (c) => c.painel.aba('textos'),
      alvo: '[data-guia="inserir-fontes"]', acao: 'clicar',
      mensagem: 'No painel Pesquisar, clique em “Inserir minhas fontes no documento”.',
      validar: (c) => { const bs = B(c), n = fontesIdx(c, bs); return n >= 0 && bs.slice(n + 1).some((b) => b.tipo === 'bulletList' && b.itens >= 3); },
      ok: 'Fontes no lugar certo!',
    },
    T.passo({
      id: 'fontes-pergunta', etapa: 8,
      mensagem: 'Uma última pergunta rápida.',
      tela: {
        tipo: 'pergunta', p: 'Por que colocamos as fontes no fim do trabalho?',
        opcoes: ['Para o trabalho ficar mais comprido', 'Para mostrar de onde veio a informação', 'Para enfeitar a última página'], certa: 1,
        dicas: ['Não é isso! O tamanho do trabalho não importa aqui.', null, 'Quase! As fontes não são enfeite: elas têm uma função importante.'],
        explica: 'Isso! Assim quem lê pode conferir, e você mostra que pesquisou em lugares de confiança.',
      },
      ok: 'Muito bem! Quem cita as fontes faz um trabalho honesto.',
    }),
    {
      id: 'reler', etapa: 8,
      alvo: '.pg-reli', acao: 'clicar', balao: 'acima',
      mensagem: 'Por último, releia o seu trabalho do começo ao fim e corrija o que precisar. Terminou? Clique em “Terminei de reler”.',
      validar: (c) => !!c.st.releu,
    },
    {
      id: 'concluir', etapa: 8,
      alvo: '[data-guia="liberar-moedas"]', acao: 'livre',
      mensagem: 'Você conseguiu! Agora chame o professor para conferir o seu trabalho.',
      demonstracao: [],
      tela: {
        tipo: 'fim', kicker: 'Atividade concluída', titulo: 'Parabéns! A sua pesquisa ficou pronta!',
        texto: 'Você pesquisou, resumiu com as suas palavras e organizou tudo como um trabalho de verdade.',
        moedas: '1.000',
      },
      validar: (c) => !!c.st.liberado,
    },
  ];

  HC_guia.roteiro('ap01-guiado', {
    titulo: 'Pesquisa e Resumo',
    etapas: ['Escolha o seu tema', 'Pesquise em 3 fontes', 'Dê nome ao documento', 'Faça um título chamativo', 'Escreva o resumo em 3 partes', 'Coloque 3 imagens com legenda', 'Destaque e organize', 'Finalize com as fontes'],
    passos: [...AULAS, ...TEMA, ...FONTES, ...NOME, ...TITULO, ...RESUMO, ...IMAGENS, ...ORGANIZA, ...FINAL],
    /* cartão "Etapa concluída" entre uma etapa e outra: o que o aluno aprendeu */
    resumos: {
      'Mini-aula': { titulo: 'Mini-aulas concluídas!', aprendeu: 'por que pesquisar bem, como achar sites confiáveis, palavras-chave e a diferença entre resumir e copiar' },
      1: { titulo: 'Tema escolhido!', aprendeu: 'a escolher um tema para a sua pesquisa' },
      2: { titulo: 'Pesquisa feita!', aprendeu: 'a buscar, ler com atenção e anotar 3 fontes' },
      3: { titulo: 'Documento com nome!', aprendeu: 'a dar um nome ao arquivo para achar ele depois' },
      4: { titulo: 'Que título bonito!', aprendeu: 'tamanho da letra, negrito, cor e centralizar' },
      5: { titulo: 'Resumo escrito!', aprendeu: 'subtítulos, escrever com as suas palavras e justificar o texto' },
      6: { titulo: 'Imagens no lugar!', aprendeu: 'arrastar imagens, mudar o tamanho, escrever legendas e usar o itálico' },
      7: { titulo: 'Trabalho organizado!', aprendeu: 'marca-texto, lista com marcadores e tabela' },
    },
    /* pergunta rápida no cartão: confere se entendeu, e não só clicou
       (a etapa 4 já tem o "ligar colunas", a 6 o "ordenar" e a 7 a pergunta do marca-texto: aqui vão outros pontos) */
    perguntas: {
      'Mini-aula': { p: 'Qual destes sites costuma ser mais confiável?', opcoes: ['Um blog sem autor e cheio de anúncios', 'Um site do governo ou de uma universidade', 'Uma postagem com título em letras maiúsculas'], certa: 1,
        explica: 'Isso! Sites do governo (.gov.br) e de universidades dizem quem escreveu e de onde tiraram a informação.', dica: 'Quase! Pense em qual deles diz quem escreveu e de onde veio a informação.' },
      2: { p: 'Por que pesquisamos em 3 fontes, e não só em 1?', opcoes: ['Para o trabalho ficar mais comprido', 'Para comparar e conferir se a informação está certa', 'Porque é mais rápido'], certa: 1,
        explica: 'Isso! Quando várias fontes dizem a mesma coisa, a chance de estar certo é bem maior.', dica: 'Quase! Pense: e se uma das fontes estiver errada?' },
      3: { p: 'Por que é bom dar um nome ao arquivo?', opcoes: ['Para achar o arquivo depois com facilidade', 'Para o arquivo ficar mais bonito', 'Não faz diferença nenhuma'], certa: 0,
        explica: 'Isso! Um arquivo chamado “Documento sem título” se perde fácil no meio dos outros.', dica: 'Quase! Imagine procurar o seu trabalho no meio de 20 arquivos.' },
      4: { p: 'Como o título deve ficar, comparado com o resto do texto?', opcoes: ['Do mesmo tamanho do texto', 'Maior e mais chamativo', 'Menor, para não atrapalhar'], certa: 1,
        explica: 'Isso! O título é a primeira coisa que o leitor vê: ele precisa se destacar.', dica: 'Quase! Pense no que chama a atenção primeiro numa folha.' },
      5: { p: 'O que é fazer um resumo?', opcoes: ['Copiar o texto da internet', 'Contar com as suas palavras o que você entendeu', 'Escrever só o título'], certa: 1,
        explica: 'Isso! Resumir é ler, entender e explicar do seu jeito. Copiar não vale!', dica: 'Quase! Lembre da mini-aula: resumir é diferente de copiar.' },
      6: { p: 'Para que serve a legenda de uma imagem?', opcoes: ['Para enfeitar a imagem', 'Para explicar o que aparece na imagem', 'Para deixar a imagem maior'], certa: 1,
        explica: 'Isso! A legenda conta para o leitor o que ele está vendo.', dica: 'Quase! Pense no que você escreveu embaixo de cada imagem.' },
      7: { p: 'Quando é melhor usar uma tabela?', opcoes: ['Para escrever um parágrafo longo', 'Para organizar informações em linhas e colunas', 'Para colocar uma foto'], certa: 1,
        explica: 'Isso! Na sua tabela, cada palavra ficou ao lado do significado dela.', dica: 'Quase! Lembre da tabela de palavras difíceis que você fez.' },
    },
    /* "Seu ponto forte" e "onde ajudar" no relatório */
    areas: { 1: 'escolha do tema', 2: 'pesquisa', 3: 'organização de arquivos', 4: 'formatação', 5: 'escrita', 6: 'imagens', 7: 'organização do texto', 8: 'revisão' },
  });
})();
