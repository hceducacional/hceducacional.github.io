/* =========================================================
   ROTEIRO — AP-02 Organizando Textos (Modo Guiado)
   Veio da folha impressa "atividade do aluno" (o aluno recebia o modelo no papel e tentava
   reproduzir). Agora são 15 tipos de texto, um de cada vez: o guia coloca na folha o texto
   "bagunçado" e o aluno organiza com as ferramentas do HC Texto, com perguntas, ligar
   colunas, ordenar e curiosidades no caminho.

   Cada texto entra na folha com um rótulo "TEXTO n DE 15 · NOME" (prepara(n)); os passos
   conferem só os blocos daquele texto (secao(blocos, n)).
   ctx.ed = editor HC Texto · ctx.aula = a tela da mini-aula
   ========================================================= */
(() => {
  const C = window.HC_conferir;
  const T = window.HC_telas;
  const AULA = (c) => !!c.aula.ok;
  const norm = C.norm;
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* ---------- os 15 textos, como chegam na folha (bagunçados) ---------- */
  const SEC = {
    1: { nome: 'Lista de compras', linhas: ['lista de compras do mês', 'arroz 5 kg', 'feijão 2 kg', 'leite 6 caixas', 'café 500 g', 'pão de forma', 'sabão em pó'] },
    2: { nome: 'Bilhete', linhas: ['Mãe, fui à casa da vovó levar o bolo que ela pediu. Volto antes do jantar. Deixei o feijão de molho. Beijos, Lucas. 14h30'] },
    3: { nome: 'Aviso', linhas: ['aviso importante', 'A partir de amanhã, o elevador de serviço estará em manutenção das 08h às 12h. Pedimos que utilizem as escadas ou o elevador social.', 'Agradecemos a compreensão de todos os condôminos.', 'A Administração'] },
    4: { nome: 'Carta formal', linhas: ['Prezado senhor diretor, gostaria de solicitar o cancelamento da minha assinatura da revista, pois não tenho recebido os exemplares conforme o combinado. Aguardo um retorno breve sobre o estorno do valor pago. São Paulo, 20 de outubro de 2023. Atenciosamente, João da Silva.'] },
    5: { nome: 'Convite', linhas: ['convite', 'Você está convidado para o aniversário de 10 anos da Ana Clara!', 'Data: 15 de março', 'Horário: 16h', 'Local: Rua das Flores, 120', 'Confirme sua presença até 10 de março.'] },
    6: { nome: 'E-mail', linhas: ['Para: equipe@empresa.com.br', 'Assunto: reunião adiada', 'Olá equipe, gostaria de avisar que a reunião foi adiada para amanhã. Nós precisamos finalizar o relatório antes de fazer a apresentação. Por favor, tragam suas anotações e não esqueçam de verificar os gráficos de vendas. O prazo final é na sexta-feira.'] },
    7: { nome: 'Tabela de preços', linhas: ['material escolar', 'Produto Preço', 'Caneta Azul R$ 2,50', 'Caderno Capa Dura R$ 15,90', 'Borracha Branca R$ 0,50', 'Mochila Escolar R$ 89,90'] },
    8: { nome: 'Telefones úteis', linhas: ['Telefones de emergência', 'Deixe esta lista perto do telefone. Em caso de emergência, mantenha a calma e ligue:'] },
    9: { nome: 'Horário de estudos', linhas: ['Meu horário de estudos'] },
    10: { nome: 'Receita', linhas: ['bolo de cenoura', 'Ingredientes:', '3 cenouras médias raspadas e picadas', '3 ovos', '1 xícara de óleo', '2 xícaras de açúcar', '2 xícaras de farinha de trigo', '1 colher de sopa de fermento em pó', '1 pitada de sal', 'Modo de preparo:', 'Bata no liquidificador as cenouras, os ovos e o óleo.', 'Despeje numa tigela e misture o açúcar e a farinha.', 'Junte o fermento e o sal e mexa devagar.', 'Asse em forno médio por 40 minutos.'] },
    11: { nome: 'Passo a passo', linhas: ['como desligar o computador', 'Clique em Desligar.', 'Salve os trabalhos que estão abertos.', 'Clique no botão Iniciar.', 'Feche todos os programas.', 'Dica: nunca desligue o computador puxando o fio da tomada.'] },
    12: { nome: 'Poema', linhas: ['O Teclado', 'No teclado eu aprendo / que cada letra tem lugar: / o A mora lá no canto / e o espaço é pra pausar. // O mouse corre na mesa, / clica aqui, clica acolá, / e a tela, toda acesa, / me ensina a navegar.'] },
    13: { nome: 'Notícia', linhas: ['projeto leva aulas de informática para escola do bairro', 'Alunos aprendem do zero, em aulas gratuitas aos sábados', 'Desde março, a escola municipal do bairro recebe aulas de informática aos sábados. O projeto já atendeu mais de 80 alunos, que aprenderam a digitar, pesquisar na internet e criar documentos. Segundo a coordenação, a procura cresceu tanto que novas turmas serão abertas no próximo semestre.'] },
    14: { nome: 'Currículo', linhas: ['maria oliveira', 'Objetivo', 'Trabalhar como auxiliar administrativa.', 'Formação', 'Ensino médio completo – Escola Estadual Dom Pedro II (2022)', 'Cursos', 'Informática básica – HC Instituto Educacional (2026)', 'Habilidades', 'Digitação, Word, Excel, internet, atendimento ao público'] },
    15: { nome: 'Relatório', linhas: ['Relatório anual de vendas', 'introdução', 'Este documento apresenta os resultados do ano de 2025. observamos um crescimento grande em todas as áreas da empresa, graças ao esforço de todos.', 'Resultados', 'O faturamento total foi de R$ 1.000.000,00, um aumento de 20% em relação ao ano anterior. os setores que mais venderam foram: eletrônicos, roupas e alimentos. A margem de lucro também subiu.', 'conclusão', 'Esperamos manter esse ritmo no próximo ano. a equipe está de parabéns pelo esforço e dedicação. novos investimentos serão feitos na área de marketing digital.'] },
  };

  /* ---------- leitura do documento ---------- */
  const B = (c) => c.ed.analisar();
  const dom = (c, b) => (b ? c.ed.editor.view.nodeDOM(b.pos) : null);
  const sel = (c) => c.ed.editor.state.selection;
  const fimDe = (b) => b.pos + b.no.nodeSize;
  const rot = (b) => { if (b.tipo !== 'paragraph') return 0; const m = norm(b.texto).match(/^texto (\d+) de 15\b/); return m ? +m[1] : 0; };
  /* os blocos do texto k (sem o rótulo); null se o texto ainda não está na folha */
  const secao = (bs, k) => {
    const i = bs.findIndex((b) => rot(b) === k); if (i < 0) return null;
    const out = []; for (let m = i + 1; m < bs.length && !rot(bs[m]); m++) out.push(bs[m]);
    return out;
  };
  const S = (c, k, bs) => secao(bs || B(c), k) || [];
  /* "onde": uma linha do texto k (pelo começo, sem acento e sem pontuação) ou o primeiro bloco de um tipo */
  const L = (k, re, nome) => Object.assign((c, bs) => S(c, k, bs).find((b) => b.tipo === 'paragraph' && re.test(norm(b.texto))) || null, { nome });
  const TP = (k, tipo, nome) => Object.assign((c, bs) => S(c, k, bs).find((b) => b.tipo === tipo) || null, { nome });
  const ehLista = (b) => b.tipo === 'bulletList' || b.tipo === 'orderedList';
  const itensDe = (b) => [...Array(b.no.childCount)].map((_, i) => norm(b.no.child(i).textContent)).filter(Boolean);
  /* todas as linhas do texto k, na ordem (os itens de lista entram um por um) */
  const linhas = (c, k) => S(c, k).flatMap((b) => (ehLista(b) ? itensDe(b) : b.tipo === 'paragraph' ? [norm(b.texto)] : []));
  /* o trecho que tem uma marca (negrito, sublinhado, marca-texto…) dentro do texto k */
  const comMarca = (b, marca, cor) => {
    const p = [];
    b.no.descendants((n) => { if (n.isText && n.marks.some((m) => m.type.name === marca && (!cor || String(m.attrs.color || '').toLowerCase() === cor))) p.push(n.text); });
    return norm(p.join(' '));
  };
  const temTrecho = (c, k, marca, txt, cor) => S(c, k).some((b) => comMarca(b, marca, cor).includes(norm(txt)));
  const inicioNegrito = (b) => { let r = null; b.no.descendants((n) => { if (r === null && n.isText && n.text.trim()) r = n.marks.some((m) => m.type.name === 'bold'); }); return !!r; };
  const paragrafos = (b) => { const p = []; b.no.descendants((n) => { if (n.type.name === 'paragraph') p.push(n); }); return p; };
  const cursorEm = (c, b) => { const s = sel(c); return !!b && s.from > b.pos && s.from < fimDe(b); };
  const semSel = (msg) => ({ quando: '.hc-tb', se: (c, api, e) => sel(c).empty && !e.target.closest('[data-guia="desfazer"],[data-guia="refazer"],[data-guia="tabela"],[data-guia^="linha"],[data-guia^="coluna"]'), mensagem: msg || 'Quase! Primeiro selecione o texto: segure o botão do mouse e arraste por cima dele.' });

  /* ---------- colocar o texto k na folha (uma vez; volta se o aluno desfizer) ---------- */
  const prepara = (k) => (c) => {
    const e = c.ed.editor;
    if (secao(B(c), k)) return;
    const s = SEC[k];
    const html = `<p><span style="font-size:10pt;color:#64748b"><strong>TEXTO ${k} DE 15 · ${esc(s.nome.toUpperCase())}</strong></span></p>${s.linhas.map((t) => `<p>${esc(t)}</p>`).join('')}<p></p>`;
    const d = e.state.doc, ult = d.lastChild;
    let from = d.content.size;
    if (!d.textContent.trim() && d.childCount === 1 && ult.type.name === 'paragraph') from = 0;
    else if (ult.type.name === 'paragraph' && !ult.textContent.trim()) from = d.content.size - ult.nodeSize;
    /* fora do histórico: o Ctrl+Z do aluno não apaga o texto que o guia trouxe */
    e.chain().command(({ tr }) => { tr.setMeta('addToHistory', false); return true; }).insertContentAt({ from, to: d.content.size }, html).run();
  };
  /* linha em branco no fim do texto k, com o cursor nela (para tabela e despedida) */
  const linhaNova = (k, id) => (c) => {
    prepara(k)(c);
    c.st.prep = c.st.prep || {};
    if (c.st.prep[id]) return;
    c.st.prep[id] = true;
    const e = c.ed.editor, sec = S(c, k), ult = sec[sec.length - 1];
    if (ult && ult.tipo === 'paragraph' && !ult.texto && !ult.no.childCount) { e.chain().setTextSelection(ult.pos + 1).setTextAlign('left').focus().scrollIntoView().run(); return; }
    const pos = ult ? fimDe(ult) : e.state.doc.content.size;
    e.chain().insertContentAt(pos, { type: 'paragraph' }).setTextSelection(pos + 1).focus().scrollIntoView().run();
  };
  /* põe o cursor dentro da tabela do texto k (os botões + Linha e + Coluna só aparecem com o cursor nela) */
  const naTabela = (k) => (c) => {
    prepara(k)(c);
    const e = c.ed.editor, t = TP(k, 'table')(c);
    if (t && !cursorEm(c, t)) e.chain().setTextSelection(t.pos + 4).focus().run();
  };

  /* ---------- conferência de formatação (diz o que falta, um item por vez) ---------- */
  const ALIN = { left: 'Alinhar à esquerda', center: 'Centralizar', right: 'Alinhar à direita', justify: 'Justificar' };
  const GUIA_AL = { left: 'alinhar-esquerda', center: 'alinhar-centro', right: 'alinhar-direita', justify: 'alinhar-justificar' };
  const NOME_COR = Object.fromEntries((window.HC_texto?.CORES || []).map(([n, h]) => [h, n.replace('-', ' ')]));
  const REGRAS = ['texto', 'fonte', 'tam', 'negrito', 'italico', 'cor', 'alinhar'];
  const faltas = (b, r) => {
    const f = [];
    if (r.texto && !r.texto.test(b.texto)) f.push(r.textoDica || 'corrija o texto');
    if (r.fonte && !b.fontes.some((x) => x !== 'Arial')) f.push('troque a fonte: abra a caixa onde está escrito Arial e escolha outra');
    if (r.tam && b.tamMin < r.tam) f.push(`escolha o tamanho ${r.tam} ou maior`);
    if (r.negrito && !b.negrito) f.push('clique no B (negrito)');
    if (r.italico && !b.italico) f.push('clique no I (itálico)');
    if (r.cor === true && !b.colorido) f.push('clique no A colorido e escolha uma cor');
    if (typeof r.cor === 'string' && !b.cores.includes(r.cor)) f.push(`clique no A colorido e escolha o ${NOME_COR[r.cor] || 'da cor pedida'}`);
    if (r.alinhar && b.alinhar !== r.alinhar) f.push(`clique em ${ALIN[r.alinhar]}`);
    return f;
  };
  const formato = (o, r) => C.nova((c, bs) => {
    const b = o(c, bs); if (!b) return `falta ${o.nome}`;
    const f = faltas(b, r), total = REGRAS.filter((k) => r[k]).length;
    if (!f.length) return true;
    return f.length < total ? { quase: `Quase! Falta ${f[0]}.` } : `${o.nome}: ${f.join(', ')}`;
  }, { elogio: r.elogio || '', perde: `${o.nome} perdeu a formatação` });
  /* várias linhas com a mesma regra (ex.: 3 linhas à direita) */
  const formatoTodos = (ondes, r, nomeGrupo) => C.nova((c, bs) => {
    const bl = ondes.map((o) => o(c, bs));
    const sem = ondes.filter((o, i) => !bl[i]);
    if (sem.length) return `falta ${sem[0].nome}`;
    const ruins = bl.map((b, i) => [ondes[i], faltas(b, r)]).filter(([, f]) => f.length);
    if (!ruins.length) return true;
    return ruins.length < bl.length ? { quase: `Quase! Falta ${ruins[0][0].nome}: ${ruins[0][1][0]}.` } : `${nomeGrupo} ainda não estão como pedido`;
  }, { elogio: r.elogio || '' });
  const botoesDe = (r) => [r.fonte && 'fonte', r.tam && 'tamanho', r.negrito && 'negrito', r.italico && 'italico', r.cor && 'cor', r.alinhar && GUIA_AL[r.alinhar]].filter(Boolean);
  /* passo pronto de formatar uma linha: o cursor mostra a seleção e os botões */
  const fmt = (p) => ({
    acao: 'livre', balao: 'abaixo',
    entrar: prepara(p.k),
    alvo: (c) => dom(c, p.onde(c)),
    demonstracao: async (d, c) => { const el = dom(c, p.onde(c)); if (el) await d.selecionar(el); for (const g of botoesDe(p.req)) await d.clicar(`[data-guia="${g}"]`); },
    validar: formato(p.onde, p.req),
    erros: [semSel(`Quase! Primeiro selecione ${p.onde.nome}.`)],
    ...p,
  });
  const fmtTodos = (p) => ({
    acao: 'livre', balao: 'abaixo',
    entrar: prepara(p.k),
    alvo: (c) => dom(c, p.ondes[0](c)),
    demonstracao: async (d, c) => { for (const o of p.ondes) { const el = dom(c, o(c)); if (el) await d.selecionar(el); } for (const g of botoesDe(p.req)) await d.clicar(`[data-guia="${g}"]`); },
    validar: formatoTodos(p.ondes, p.req, p.grupo || 'as linhas'),
    erros: [semSel('Quase! Primeiro selecione as linhas.')],
    ...p,
  });
  /* passo livre que confere uma função própria e ainda diz o que falta */
  const confere = (fn, elogio) => C.nova((c, bs) => fn(c, bs), { elogio });
  const MAIUSC = (letra) => ({ texto: new RegExp(`^${letra}`), textoDica: `trocar a primeira letra por ${letra} maiúsculo (apague a minúscula e digite segurando Shift)` });

  /* ========================= MINI-AULAS ========================= */
  const AULAS = [
    {
      id: 'aula-organizar', etapa: 'Mini-aula',
      alvo: '[data-guia="aula-seguir"]', acao: 'livre',
      mensagem: 'Olá! Hoje você vai organizar 15 tipos de texto diferentes. Primeiro, veja por que isso importa.',
      demonstracao: [{ mover: '.tl-item:nth-child(1)' }, { mover: '.tl-item:nth-child(3)' }, { mover: '.tl-item:nth-child(5)' }, { mover: '[data-guia="aula-seguir"]' }],
      tela: {
        tipo: 'ideia', kicker: 'Mini-aula 1 de 3', titulo: 'Cada texto tem o seu jeito de ser organizado',
        texto: 'Uma lista de compras, uma carta e uma receita não se escrevem do mesmo jeito. Organizar é deixar o texto <b>fácil de ler</b>.',
        itens: [
          { icone: 'lapis', t: 'Título', d: 'Mostra logo do que o texto fala.', cor: '#2563eb' },
          { icone: 'doc', t: 'Linhas separadas', d: 'Cada parte na sua linha, com Enter.', cor: '#7c3aed' },
          { icone: 'check', t: 'Listas', d: 'Itens um embaixo do outro.', cor: '#db2777' },
          { icone: 'tabela', t: 'Tabelas', d: 'Informações em linhas e colunas.', cor: '#ea580c' },
          { icone: 'raio', t: 'Destaques', d: 'Negrito, cor e marca-texto no que importa.', cor: '#059669' },
        ],
        destaque: '<b>Você sabia?</b> Os textos mais antigos que conhecemos, escritos há mais de 5 mil anos na Mesopotâmia, eram listas e tabelas de contas, como de grãos e de animais.',
        botao: 'Entendi! Próximo',
      },
      validar: AULA,
    },
    {
      id: 'aula-destacar', etapa: 'Mini-aula',
      alvo: '.tl-monte', acao: 'arrastar', balao: 'acima',
      mensagem: 'Arraste cada ferramenta: ela serve para destacar ou para organizar?',
      demonstracao: async (d) => {
        const c = document.querySelector('.tl-monte .tl-cartao'); if (!c) return;
        await d.arrastar(c, `[data-guia="caixa-${c.dataset.c}"]`);
      },
      tela: {
        tipo: 'cartoes', kicker: 'Mini-aula 2 de 3', titulo: 'Destacar ou organizar?',
        texto: 'Algumas ferramentas chamam a atenção. Outras arrumam o texto no lugar certo.',
        caixas: [{ id: 'dest', t: 'Destacar' }, { id: 'org', t: 'Organizar' }],
        cartoes: [
          { t: 'Negrito (B)', c: 'dest', porque: 'Quase! O negrito deixa a letra grossa para chamar a atenção: é de destacar.' },
          { t: 'Lista com marcadores', c: 'org', porque: 'Quase! A lista põe os itens um embaixo do outro: é de organizar.' },
          { t: 'Marca-texto', c: 'dest', porque: 'Quase! O marca-texto pinta o fundo para chamar a atenção: é de destacar.' },
          { t: 'Tabela', c: 'org', porque: 'Quase! A tabela arruma as informações em linhas e colunas: é de organizar.' },
          { t: 'Cor da letra', c: 'dest', porque: 'Quase! A cor chama a atenção: é de destacar.' },
          { t: 'Tecla Enter (nova linha)', c: 'org', porque: 'Quase! O Enter separa as partes do texto: é de organizar.' },
        ],
      },
      validar: AULA,
      ok: 'Isso! Agora você sabe para que serve cada ferramenta.',
    },
    {
      id: 'aula-selecionar', etapa: 'Mini-aula',
      alvo: '[data-guia="aula-seguir"]', acao: 'livre',
      mensagem: 'Uma regra de ouro antes de começar. Veja os 3 passos.',
      demonstracao: [{ mover: '.tl-fluxo-p:nth-of-type(1)' }, { mover: '.tl-fluxo-p:nth-of-type(2)' }, { mover: '.tl-fluxo-p:nth-of-type(3)' }, { mover: '[data-guia="aula-seguir"]' }],
      tela: {
        tipo: 'ideia', kicker: 'Mini-aula 3 de 3', titulo: 'Primeiro selecionar, depois formatar',
        texto: 'O computador só muda o texto que está <b>selecionado</b> (pintado de azul).',
        passos: [
          { icone: 'mao', t: 'Selecionar o texto', cor: '#2563eb' },
          { icone: 'raio', t: 'Clicar no botão', cor: '#7c3aed' },
          { icone: 'check', t: 'Conferir na folha', cor: '#059669' },
        ],
        destaque: '<b>Dica:</b> para separar um texto grudado, clique no lugar certo e aperte <b>Enter</b>. Para juntar de novo, use o <b>⌫</b>.',
      },
      validar: AULA,
      ok: 'Perfeito! Agora vamos para a folha.',
    },
  ];

  const NOME = [{
    id: 'nome', etapa: 1,
    alvo: '[data-guia="nome-arquivo"]', acao: 'digitar',
    mensagem: 'Clique no nome do arquivo e escreva “Textos” + o seu nome.',
    demonstracao: async (d, c) => d.digitar('[data-guia="nome-arquivo"]', `Textos ${c.aluno.split(' ')[0]}`),
    validar: (c) => /^textos\s+\S{2,}/i.test(c.ed.nome().trim()),
    erros: [{ quando: '[data-guia="nome-arquivo"]', se: (c) => { const v = c.ed.nome(); return v.length >= 7 && !/^textos/i.test(v) && v !== 'Documento sem título'; }, mensagem: 'Quase! Comece com a palavra “Textos”.' }],
  }];

  /* ========================= ETAPA 1: LISTAS E RECADOS ========================= */
  /* --- 1. Lista de compras --- */
  const t1Tit = L(1, /^lista de compras/, 'o título');
  const t1Itens = /^(arroz|feijao|leite|cafe|pao de forma|sabao)/;
  const LISTA_COMPRAS = [
    {
      id: 't1-maiuscula', etapa: 1, entrar: prepara(1),
      alvo: (c) => dom(c, t1Tit(c)), acao: 'livre', balao: 'abaixo',
      mensagem: 'Texto 1: uma lista de compras toda bagunçada! Primeiro, todo título começa com letra maiúscula. Troque o “l” de “lista” por “L”.',
      dica: 'Clique logo depois do l, apague com ⌫ e digite L segurando a tecla Shift.',
      demonstracao: [{ mover: (c) => dom(c, t1Tit(c)) }],
      validar: confere((c) => { const b = t1Tit(c); return !b ? 'falta o título' : /^L/.test(b.texto) || 'o título ainda começa com letra minúscula'; }, 'Isso! Título começa com letra maiúscula.'),
    },
    fmt({
      id: 't1-titulo', etapa: 1, k: 1, onde: t1Tit,
      req: { negrito: true, tam: 18, alinhar: 'center' },
      mensagem: 'Agora selecione o título e deixe em negrito, tamanho 18 e centralizado.',
      ok: 'Que título bem arrumado!',
    }),
    {
      id: 't1-lista', etapa: 1, entrar: prepara(1),
      alvo: '[data-guia="lista"]', acao: 'livre',
      mensagem: 'Selecione as 6 linhas, do arroz até o sabão em pó, e clique no botão Lista com marcadores.',
      demonstracao: async (d, c) => { for (const b of S(c, 1).filter((x) => t1Itens.test(norm(x.texto)))) await d.selecionar(dom(c, b)); await d.clicar('[data-guia="lista"]'); },
      validar: confere((c) => {
        const l = TP(1, 'bulletList')(c); if (!l) return 'falta a lista com marcadores';
        const it = itensDe(l);
        if (it.some((x) => /^lista de compras/.test(x))) return { quase: 'Quase! O título não faz parte da lista. Clique de novo no botão de lista e selecione só os produtos.' };
        return it.filter((x) => t1Itens.test(x)).length >= 6 || { quase: 'Quase! Ainda tem produto fora da lista: selecione do arroz até o sabão em pó.' };
      }, 'Isso! Cada produto ficou numa linha, com uma bolinha na frente.'),
      erros: [semSel('Quase! Primeiro selecione as 6 linhas dos produtos.')],
    },
    {
      id: 't1-mais', etapa: 1, entrar: prepara(1),
      alvo: (c) => dom(c, TP(1, 'bulletList')(c)), acao: 'digitar', esperarDigitar: 2500, balao: 'abaixo',
      mensagem: 'Clique no fim de “sabão em pó”, aperte Enter e escreva mais 2 coisas que você compraria. A bolinha aparece sozinha!',
      exemplo: 'macarrão',
      validar: confere((c) => { const l = TP(1, 'bulletList')(c); const n = l ? itensDe(l).length : 0; return n >= 8 || (n === 7 ? { quase: 'Falta só mais 1 item!' } : 'faltam itens'); }, 'Muito bem! A lista cresce sozinha quando você aperta Enter.'),
    },
    T.passo({
      id: 't1-pergunta', etapa: 1, marca: 's1',
      mensagem: 'Uma pergunta rápida sobre listas.',
      tela: {
        tipo: 'pergunta', kicker: 'Texto 1 · Pergunta rápida', p: 'Por que a lista de compras fica melhor com marcadores do que num parágrafo?',
        opcoes: ['Porque gasta mais papel', 'Porque cada item fica numa linha e é fácil de conferir no mercado', 'Porque o marcador deixa a letra maior'], certa: 1,
        dicas: ['Não é isso! Gastar papel não ajuda ninguém.', null, 'Quase! O marcador não muda o tamanho da letra.'],
        explica: 'Isso! No mercado, você bate o olho e confere item por item.',
      },
    }),
  ];

  /* --- 2. Bilhete --- */
  const t2 = (re, nome) => L(2, re, nome);
  const LINHAS_BILHETE = [[/^mae$/, '“Mãe,”'], [/^beijos$/, '“Beijos,”'], [/^lucas$/, '“Lucas.”'], [/^14h30$/, '“14h30”']];
  const BILHETE = [
    T.passo({
      id: 't2-ordem', etapa: 1,
      mensagem: 'Texto 2: o bilhete! Antes, ponha as partes dele na ordem.',
      tela: {
        tipo: 'ordenar', kicker: 'Texto 2 de 15 · Bilhete', titulo: 'As partes de um bilhete',
        texto: '<b>Curiosidade:</b> antes do celular, o bilhete na porta da geladeira era o “WhatsApp” da família! Toque nas partes na ordem.',
        itens: ['Para quem é (Mãe,)', 'O recado', 'A despedida (Beijos,)', 'Quem escreveu (Lucas)', 'A hora'],
        dicas: ['Primeiro a gente chama a pessoa.', 'Depois de chamar, vem a mensagem.', 'Terminou o recado? Hora de se despedir.', 'Quem escreveu assina embaixo da despedida.', 'Por último, a hora.'],
        explica: 'Isso! Chamar, contar, despedir e assinar.',
      },
    }),
    {
      id: 't2-vocativo', etapa: 1, entrar: prepara(2),
      alvo: (c) => dom(c, S(c, 2)[0]), acao: 'livre', balao: 'abaixo',
      mensagem: 'O bilhete veio todo grudado. Clique logo depois de “Mãe,” e aperte Enter: quem recebe fica sozinho na primeira linha.',
      dica: 'Clique bem depois da vírgula de “Mãe,” e aperte a tecla Enter.',
      demonstracao: [{ mover: (c) => dom(c, S(c, 2)[0]) }],
      validar: confere((c) => !!t2(/^mae$/)(c) || '“Mãe,” ainda não está sozinho na linha', 'Isso! Quem recebe o bilhete fica na primeira linha.'),
    },
    {
      id: 't2-separar', etapa: 1, entrar: prepara(2),
      alvo: (c) => dom(c, t2(/^fui a casa/)(c) || S(c, 2)[1]), acao: 'livre', balao: 'abaixo',
      mensagem: 'Agora faça o mesmo antes de “Beijos,”, antes de “Lucas.” e antes de “14h30”: cada um na sua linha.',
      demonstracao: [{ mover: (c) => dom(c, t2(/^fui a casa/)(c) || S(c, 2)[1]) }],
      validar: confere((c) => {
        const falta = LINHAS_BILHETE.slice(1).filter(([re]) => !t2(re)(c));
        return !falta.length || (falta.length < 3 ? { quase: `Quase! Falta separar ${falta[0][1]}.` } : 'faltam as linhas separadas');
      }, 'Muito bem! Cada parte do bilhete ficou na sua linha.'),
    },
    {
      id: 't2-direita', etapa: 1, marca: 's2', entrar: prepara(2),
      alvo: '[data-guia="alinhar-direita"]', acao: 'livre',
      mensagem: 'Para terminar: selecione as 3 últimas linhas (Beijos, Lucas e 14h30) e clique em Alinhar à direita.',
      demonstracao: async (d, c) => { for (const [re] of LINHAS_BILHETE.slice(1)) await d.selecionar(dom(c, t2(re)(c))); await d.clicar('[data-guia="alinhar-direita"]'); },
      validar: formatoTodos(LINHAS_BILHETE.slice(1).map(([re, n]) => t2(re, n)), { alinhar: 'right', elogio: 'Que bilhete caprichado! A despedida e a assinatura ficaram à direita.' }, 'as 3 últimas linhas'),
    },
  ];

  /* --- 3. Aviso --- */
  const t3Tit = L(3, /^aviso importante/, 'o título do aviso');
  const t3Corpo = [L(3, /^a partir de amanha/, 'o primeiro parágrafo'), L(3, /^agradecemos/, 'o agradecimento'), L(3, /^a administracao/, 'a assinatura')];
  const AVISO = [
    T.passo({
      id: 't3-gritar', etapa: 1,
      mensagem: 'Texto 3: um aviso de prédio. Mas primeiro, uma pergunta.',
      tela: {
        tipo: 'pergunta', kicker: 'Texto 3 de 15 · Aviso', p: 'Na internet, escrever TUDO EM LETRA MAIÚSCULA passa a ideia de quê?',
        opcoes: ['De que a pessoa está gritando', 'De que a pessoa está feliz', 'De que o texto é curto'], certa: 0,
        dicas: [null, 'Não é isso! Letra maiúscula não mostra alegria.', 'Quase! O tamanho do texto não muda nada.'],
        explica: 'Isso! Por isso a gente guarda as maiúsculas só para o que é muito importante, como o título de um aviso.',
      },
    }),
    {
      id: 't3-caps', etapa: 1, entrar: prepara(3),
      alvo: (c) => dom(c, t3Tit(c)), acao: 'livre', balao: 'abaixo',
      mensagem: 'Agora apague “aviso importante” e escreva de novo com o Caps Lock ligado: AVISO IMPORTANTE.',
      dica: 'A tecla Caps Lock fica do lado esquerdo do teclado. Aperte uma vez e todas as letras saem maiúsculas. Aperte de novo para desligar.',
      demonstracao: [{ mover: (c) => dom(c, t3Tit(c)) }],
      validar: confere((c) => { const b = t3Tit(c); if (!b) return 'falta o título do aviso'; return /^AVISO IMPORTANTE!?$/.test(b.texto.trim()) || (/[A-Z]{3}/.test(b.texto) ? { quase: 'Quase! Todas as letras precisam ser maiúsculas: AVISO IMPORTANTE.' } : 'o título ainda está em minúsculas'); }, 'Isso! Com o Caps Lock, todas as letras saem maiúsculas.'),
    },
    fmt({
      id: 't3-titulo', etapa: 1, k: 3, onde: t3Tit,
      req: { tam: 28, negrito: true, cor: '#dc2626', alinhar: 'center' },
      mensagem: 'Um aviso precisa chamar a atenção de longe! Deixe o título tamanho 28, negrito, vermelho e centralizado.',
      ok: 'Agora sim, dá para ver esse aviso do outro lado do corredor!',
    }),
    fmtTodos({
      id: 't3-centro', etapa: 1, k: 3, ondes: t3Corpo, grupo: 'as linhas do aviso',
      req: { alinhar: 'center' },
      mensagem: 'Selecione as 3 linhas de baixo do aviso e clique em Centralizar.',
      ok: 'Isso! Aviso com tudo no meio fica com cara de cartaz.',
    }),
    {
      id: 't3-realce', etapa: 1, marca: 's3', entrar: prepara(3),
      alvo: '[data-guia="realce"]', acao: 'livre',
      mensagem: 'O mais importante do aviso é o horário. Selecione “das 08h às 12h”, clique no marca-texto e escolha o amarelo.',
      demonstracao: async (d, c) => { await d.mover(dom(c, t3Corpo[0](c))); await d.clicar('[data-guia="realce"]'); },
      validar: confere((c) => temTrecho(c, 3, 'highlight', '08h') || 'o horário ainda não foi marcado', 'Isso! Quem passar pelo aviso vê o horário na hora.'),
      erros: [semSel('Quase! Primeiro selecione “das 08h às 12h”.')],
    },
  ];

  /* ========================= ETAPA 2: CARTAS E MENSAGENS ========================= */
  /* --- 4. Carta formal --- */
  const t4 = (re, nome) => L(4, re, nome);
  const t4Corpo = t4(/gostaria de solicitar/, 'o texto da carta');
  const t4Data = t4(/^sao paulo 20 de outubro de 2023$/, 'a data');
  const CARTA = [
    T.passo({
      id: 't4-ligar', etapa: 2,
      mensagem: 'Texto 4: uma carta formal. Ligue cada parte ao que ela é.',
      tela: {
        tipo: 'ligar', kicker: 'Texto 4 de 15 · Carta formal', titulo: 'As partes de uma carta',
        texto: 'Carta formal é a que mandamos para uma empresa, escola ou órgão público. Toque numa parte e depois no que ela é.',
        pares: [
          { a: 'São Paulo, 20 de outubro de 2023.', b: 'Local e data' },
          { a: 'Prezado senhor diretor,', b: 'Para quem é a carta' },
          { a: 'Gostaria de solicitar…', b: 'O assunto da carta' },
          { a: 'Atenciosamente,', b: 'A despedida educada' },
          { a: 'João da Silva', b: 'A assinatura' },
        ],
        explica: 'Isso! Na carta formal, o local e a data vêm no alto, à direita.',
      },
    }),
    {
      id: 't4-separar', etapa: 2, entrar: prepara(4),
      alvo: (c) => dom(c, t4Corpo(c) || S(c, 4)[0]), acao: 'livre', balao: 'abaixo',
      mensagem: 'A carta veio toda grudada. Aperte Enter depois de “Prezado senhor diretor,”, antes de “Atenciosamente,” e antes de “João da Silva.”',
      demonstracao: [{ mover: (c) => dom(c, t4Corpo(c) || S(c, 4)[0]) }],
      validar: confere((c) => {
        const f = [[/^prezado senhor diretor$/, '“Prezado senhor diretor,”'], [/^atenciosamente$/, '“Atenciosamente,”'], [/^joao da silva$/, '“João da Silva.”']].filter(([re]) => !t4(re)(c));
        return !f.length || (f.length < 3 ? { quase: `Quase! Falta deixar ${f[0][1]} sozinho na linha.` } : 'faltam as linhas separadas');
      }, 'Muito bem! Agora cada parte da carta tem a sua linha.'),
    },
    {
      id: 't4-aula-recortar', etapa: 2,
      alvo: '[data-guia="aula-seguir"]', acao: 'livre',
      mensagem: 'Falta mudar a data de lugar. Para isso existe o Recortar e Colar. Veja como é.',
      demonstracao: [{ mover: '.tl-fluxo-p:nth-of-type(1)' }, { mover: '.tl-fluxo-p:nth-of-type(2)' }, { mover: '.tl-fluxo-p:nth-of-type(3)' }, { mover: '.tl-fluxo-p:nth-of-type(4)' }, { mover: '[data-guia="aula-seguir"]' }],
      tela: {
        tipo: 'ideia', kicker: 'Texto 4 · Ferramenta nova', titulo: 'Recortar e colar',
        texto: 'Recortar tira o texto de um lugar. Colar põe ele em outro. É como mudar um móvel de lugar!',
        passos: [
          { icone: 'mao', t: 'Selecionar', cor: '#2563eb' },
          { icone: 'x', t: 'Ctrl + X (recortar)', cor: '#db2777' },
          { icone: 'seta', t: 'Clicar no lugar novo', cor: '#7c3aed' },
          { icone: 'check', t: 'Ctrl + V (colar)', cor: '#059669' },
        ],
        destaque: '<b>Dica:</b> segure a tecla <b>Ctrl</b> e aperte a outra letra. Errou? <b>Ctrl + Z</b> desfaz.',
      },
      validar: AULA,
    },
    {
      id: 't4-data', etapa: 2, entrar: prepara(4),
      alvo: (c) => dom(c, t4Corpo(c)), acao: 'livre', balao: 'abaixo',
      mensagem: 'Selecione “São Paulo, 20 de outubro de 2023.” e recorte com Ctrl+X. Clique no começo de “Prezado”, cole com Ctrl+V e aperte Enter.',
      dica: 'A data fica no fim do texto da carta. Depois de colar no começo de “Prezado”, aperte Enter para ela ficar sozinha na linha.',
      demonstracao: async (d, c) => { await d.mover(dom(c, t4Corpo(c))); await d.mover(dom(c, t4(/^prezado/)(c))); },
      validar: confere((c) => {
        const sec = S(c, 4), id = sec.findIndex((b) => /^sao paulo 20 de outubro de 2023$/.test(norm(b.texto))), ip = sec.findIndex((b) => /^prezado/.test(norm(b.texto)));
        if (t4Corpo(c) && /sao paulo/.test(norm(t4Corpo(c).texto))) return 'a data ainda está no meio da carta';
        /* recortou e ainda não colou: espera em silêncio */
        if (!sec.some((b) => /sao paulo 20 de outubro/.test(norm(b.texto)))) return 'a data foi recortada e ainda não foi colada';
        if (id < 0) return { quase: 'Quase! A data precisa ficar sozinha numa linha: aperte Enter depois dela.' };
        return id < ip || { quase: 'Quase! A data vai lá em cima, antes de “Prezado senhor diretor,”.' };
      }, 'Isso! Você recortou e colou a data no lugar certo.'),
    },
    {
      id: 't4-data-direita', etapa: 2, entrar: prepara(4),
      alvo: '[data-guia="alinhar-direita"]', acao: 'clicar',
      mensagem: 'Com o cursor na linha da data, clique em Alinhar à direita.',
      validar: C.alinhado(t4Data, 'right'),
      erros: [{ quando: '[data-guia^="alinhar"]', se: (c) => !cursorEm(c, t4Data(c)), mensagem: 'Quase! Primeiro clique na linha da data.' }],
    },
    {
      id: 't4-justificar', etapa: 2, marca: 's4', entrar: prepara(4),
      alvo: '[data-guia="alinhar-justificar"]', acao: 'procurar', regiao: '[data-guia="alinhar-centro"]', erraEm: '.hc-tb',
      dica: 'Fica junto dos outros botões de alinhar. No desenho dele, as linhas têm todas o mesmo tamanho.',
      mensagem: 'Agora sem o cursor-guia: clique no texto da carta e procure sozinho o botão Justificar.',
      validar: C.alinhado(t4Corpo, 'justify'),
      erros: [{ quando: '[data-guia^="alinhar"]', se: (c) => !cursorEm(c, t4Corpo(c)), mensagem: 'Quase! Primeiro clique dentro do texto da carta.' }],
      ok: 'Carta formal pronta, alinhada dos dois lados como as de verdade!',
    },
  ];

  /* --- 5. Convite --- */
  const t5Tit = L(5, /^convite$/, 'o título');
  const t5Linhas = [L(5, /^voce esta convidado/, 'a frase do convite'), L(5, /^data/, 'a data'), L(5, /^horario/, 'o horário'), L(5, /^local/, 'o local'), L(5, /^confirme/, 'o pedido de confirmação')];
  const CONVITE = [
    {
      id: 't5-cores', etapa: 2,
      alvo: '.tl-paletas', acao: 'escolher_opcao', balao: 'abaixo',
      mensagem: 'Texto 5: um convite de aniversário! Escolha as cores da festa.',
      demonstracao: [{ mover: '[data-guia="paleta-1"]' }, { mover: '[data-guia="paleta-2"]' }, { mover: '.tl-previa' }],
      tela: {
        tipo: 'cores', kicker: 'Texto 5 de 15 · Convite', titulo: 'As cores da festa',
        texto: 'Convite pode ser colorido e divertido! Escolha <b>uma paleta</b>: as cores dela aparecem no botão A da folha.',
        paletas: [
          { nome: 'Festa', d: 'Alegre e animada', cores: ['#db2777', '#ea580c', '#7c3aed'] },
          { nome: 'Fundo do mar', d: 'Azuis e verdes', cores: ['#1d4ed8', '#0891b2', '#0f766e'] },
          { nome: 'Doce', d: 'Rosa e roxo', cores: ['#be185d', '#9333ea', '#db2777'] },
          { nome: 'Super-herói', d: 'Forte e vibrante', cores: ['#dc2626', '#1e3a8a', '#ca8a04'] },
        ],
      },
      validar: AULA,
      ok: 'Ótima escolha! Vamos montar o convite.',
    },
    fmt({
      id: 't5-fonte', etapa: 2, k: 5, onde: t5Tit,
      req: { ...MAIUSC('C'), fonte: true, tam: 36 },
      mensagem: 'Ferramenta nova: a fonte, que é o desenho da letra. Troque o “c” por “C” maiúsculo, selecione “Convite”, escolha outra fonte (Comic Sans MS fica divertida) e o tamanho 36.',
      demonstracao: async (d, c) => { const el = dom(c, t5Tit(c)); if (el) await d.selecionar(el); await d.clicar('[data-guia="fonte"]'); await d.clicar('[data-guia="tamanho"]'); },
      ok: 'Que letra divertida! Cada fonte passa um clima diferente.',
    }),
    fmt({
      id: 't5-titulo-cor', etapa: 2, k: 5, onde: t5Tit,
      req: { cor: true, alinhar: 'center' },
      mensagem: 'Deixe “Convite” com uma das cores da festa e centralizado.',
    }),
    fmtTodos({
      id: 't5-centro', etapa: 2, k: 5, ondes: t5Linhas, grupo: 'as linhas do convite',
      req: { alinhar: 'center' },
      mensagem: 'Convite fica bonito com tudo no meio. Selecione as outras 5 linhas e clique em Centralizar.',
    }),
    {
      id: 't5-negrito', etapa: 2, entrar: prepara(5),
      alvo: '[data-guia="negrito"]', acao: 'livre',
      mensagem: 'Deixe em negrito só as palavras “Data:”, “Horário:” e “Local:”. Selecione uma de cada vez e clique no B.',
      demonstracao: async (d, c) => { await d.mover(dom(c, t5Linhas[1](c))); await d.clicar('[data-guia="negrito"]'); },
      validar: confere((c) => {
        const bs = t5Linhas.slice(1, 4).map((o) => o(c)); if (bs.some((b) => !b)) return 'falta uma das linhas';
        const n = bs.filter(inicioNegrito).length;
        return n === 3 || (n ? { quase: `Quase! Faltam ${3 - n} palavra${3 - n > 1 ? 's' : ''} em negrito.` } : 'nenhuma palavra em negrito ainda');
      }, 'Isso! O negrito em “Data”, “Horário” e “Local” ajuda o convidado a achar a informação.'),
      erros: [semSel('Quase! Primeiro selecione a palavra (por exemplo, “Data:”).')],
    },
    T.passo({
      id: 't5-pergunta', etapa: 2, marca: 's5',
      mensagem: 'Pergunta rápida sobre convites.',
      tela: {
        tipo: 'pergunta', kicker: 'Texto 5 · Pergunta rápida', p: 'O que não pode faltar num convite?',
        opcoes: ['A cor favorita do aniversariante', 'Data, horário e local', 'O preço do presente'], certa: 1,
        dicas: ['Que nada! A cor favorita é um detalhe.', null, 'Não! Convite não fala de preço de presente.'],
        explica: 'Isso! Sem data, horário e local, o convidado não chega na festa.',
      },
    }),
  ];

  /* --- 6. E-mail --- */
  const t6 = (re, nome) => L(6, re, nome);
  const t6Assunto = t6(/^assunto/, 'a linha do assunto');
  const t6Despede = t6(/^atenciosamente/, 'a despedida');
  const EMAIL = [
    T.passo({
      id: 't6-ligar', etapa: 2,
      mensagem: 'Texto 6: um e-mail de trabalho. Ligue cada campo ao que ele quer dizer.',
      tela: {
        tipo: 'ligar', kicker: 'Texto 6 de 15 · E-mail', titulo: 'Os campos do e-mail',
        texto: '<b>Curiosidade:</b> o primeiro e-mail com a @ foi enviado em 1971, por Ray Tomlinson. A @ separa o nome da pessoa do endereço do provedor.',
        pares: [
          { a: 'Para', b: 'Quem vai receber' },
          { a: 'Assunto', b: 'O tema, em poucas palavras' },
          { a: 'Anexo', b: 'Um arquivo que vai junto' },
          { a: 'CC', b: 'Uma cópia para outra pessoa' },
        ],
        explica: 'Isso! Um bom assunto ajuda a pessoa a saber do que se trata antes de abrir.',
      },
    }),
    {
      id: 't6-saudacao', etapa: 2, entrar: prepara(6),
      alvo: (c) => dom(c, t6(/^ola equipe/)(c)), acao: 'livre', balao: 'abaixo',
      mensagem: 'A saudação precisa de uma linha só para ela. Clique depois de “Olá equipe,” e aperte Enter.',
      demonstracao: [{ mover: (c) => dom(c, t6(/^ola equipe/)(c)) }],
      validar: confere((c) => !!t6(/^ola equipe$/)(c) || '“Olá equipe,” ainda não está sozinho na linha', 'Isso! A saudação fica sozinha, e a mensagem começa embaixo.'),
    },
    fmt({
      id: 't6-assunto', etapa: 2, k: 6, onde: t6Assunto,
      req: { negrito: true },
      mensagem: 'Selecione a linha do assunto e deixe em negrito.',
    }),
    {
      id: 't6-sublinhado', etapa: 2, entrar: prepara(6),
      alvo: '[data-guia="sublinhado"]', acao: 'livre',
      mensagem: 'Ferramenta nova: o sublinhado (U). Selecione a última frase, “O prazo final é na sexta-feira.”, e clique no U.',
      demonstracao: async (d, c) => { await d.mover(dom(c, t6(/gostaria de avisar/)(c))); await d.clicar('[data-guia="sublinhado"]'); },
      validar: confere((c) => temTrecho(c, 6, 'underline', 'prazo final') || 'o prazo ainda não está sublinhado', 'Isso! O sublinhado faz um risco embaixo e chama a atenção para o prazo.'),
      erros: [semSel('Quase! Primeiro selecione a frase do prazo.')],
    },
    {
      id: 't6-despedida', etapa: 2, marca: 's6',
      entrar: linhaNova(6, 't6-despedida'),
      alvo: (c) => dom(c, t6Despede(c)) || dom(c, S(c, 6).slice(-1)[0]), acao: 'digitar', esperarDigitar: 2500, balao: 'abaixo',
      mensagem: 'Todo e-mail termina com despedida e nome. Na linha que deixei pronta, escreva “Atenciosamente,”, aperte Enter e escreva o seu nome.',
      exemplo: 'Atenciosamente,',
      validar: confere((c) => {
        const sec = S(c, 6), i = sec.findIndex((b) => /^atenciosamente/.test(norm(b.texto)));
        if (i < 0) return 'falta a despedida';
        return sec.slice(i + 1).some((b) => b.tipo === 'paragraph' && b.texto.length >= 3) || { quase: 'Agora aperte Enter e escreva o seu nome embaixo.' };
      }, 'Pronto! E-mail com saudação, mensagem, despedida e nome.'),
    },
  ];

  /* ========================= ETAPA 3: TABELAS ========================= */
  /* --- 7. Tabela de preços --- */
  const t7Tit = L(7, /^material escolar/, 'o título');
  const t7Tab = TP(7, 'table', 'a tabela');
  const t7Velhas = /^(produto preco|caneta azul r|caderno capa dura r|borracha branca r|mochila escolar r)/;
  const tabelaCom = (k, cab, minLinhas, conteudo) => confere((c) => {
    const t = TP(k, 'table')(c); if (!t) return 'falta a tabela';
    if (cab && cab.some((x, i) => norm(t.cabecalho[i]) !== norm(x))) return t.cabecalho.some(Boolean) ? { quase: `Quase! O cabeçalho é: ${cab.join(' | ')}.` } : 'falta o cabeçalho';
    if (minLinhas) {
      const n = t.preenchidas || 0;
      if (n < minLinhas) return n ? { quase: `Faltam ${minLinhas - n} linha${minLinhas - n > 1 ? 's' : ''}. Acabou o espaço? Clique em “+ Linha”.` } : 'faltam as linhas';
    }
    return conteudo ? conteudo(t) : true;
  });
  const TAB_PRECOS = [
    {
      id: 't7-aula', etapa: 3,
      alvo: '[data-guia="aula-seguir"]', acao: 'livre',
      mensagem: 'Texto 7: tabelas! Veja quando vale a pena usar uma.',
      demonstracao: [{ mover: '.tl-item:nth-child(1)' }, { mover: '.tl-item:nth-child(2)' }, { mover: '.tl-item:nth-child(3)' }, { mover: '[data-guia="aula-seguir"]' }],
      tela: {
        tipo: 'ideia', kicker: 'Texto 7 de 15 · Tabela', titulo: 'Quando usar uma tabela?',
        texto: 'Quando cada informação tem <b>duas ou mais partes</b> que andam juntas.',
        itens: [
          { icone: 'trabalho', t: 'Preços', d: 'Produto e preço.', cor: '#2563eb' },
          { icone: 'escola', t: 'Horários', d: 'Dia, matéria e hora.', cor: '#7c3aed' },
          { icone: 'casa', t: 'Contatos', d: 'Nome e telefone.', cor: '#db2777' },
          { icone: 'livro', t: 'Notas', d: 'Matéria e nota.', cor: '#059669' },
        ],
        destaque: 'A primeira linha da tabela é o <b>cabeçalho</b>: ela diz o que vai em cada coluna.',
      },
      validar: AULA,
    },
    fmt({
      id: 't7-titulo', etapa: 3, k: 7, onde: t7Tit,
      req: { ...MAIUSC('M'), negrito: true, tam: 16, alinhar: 'center' },
      mensagem: 'Primeiro o título: troque o “m” por “M” maiúsculo e deixe em negrito, tamanho 16 e centralizado.',
    }),
    {
      id: 't7-tabela', etapa: 3,
      entrar: linhaNova(7, 't7-tabela'),
      alvo: '[data-guia="tabela"]', acao: 'clicar',
      mensagem: 'Os preços estão bagunçados, sem colunas. Deixei uma linha pronta no fim: clique no botão de tabela.',
      validar: confere((c) => !!t7Tab(c) || 'falta a tabela', 'Boa! A tabela já vem com o cabeçalho cinza.'),
    },
    {
      id: 't7-cabecalho', etapa: 3, entrar: naTabela(7),
      alvo: (c) => dom(c, t7Tab(c))?.querySelector('tr'), acao: 'digitar', balao: 'abaixo',
      mensagem: 'Na primeira linha, escreva “Produto”. Aperte a tecla Tab para pular para o lado e escreva “Preço”.',
      exemplo: 'Produto',
      validar: tabelaCom(7, ['Produto', 'Preço']),
      ok: 'Isso! A tecla Tab pula para a próxima célula.',
    },
    {
      id: 't7-linhas', etapa: 3, entrar: naTabela(7),
      alvo: (c) => dom(c, t7Tab(c)), acao: 'digitar', esperarDigitar: 3000, balao: 'abaixo',
      mensagem: 'Agora passe os 4 produtos e preços para a tabela. A tabela tem só 2 linhas livres: clique em “+ Linha” para ganhar mais.',
      exemplo: 'Caneta Azul',
      validar: tabelaCom(7, null, 4, (t) => {
        const tudo = norm(t.celulas.flat().join(' '));
        const f = ['caneta', 'caderno', 'borracha', 'mochila'].filter((x) => !tudo.includes(x));
        return !f.length || { quase: `Quase! Falta ${f[0]} na tabela.` };
      }),
      ok: 'Muito bem! Agora dá para comparar os preços num piscar de olhos.',
    },
    {
      id: 't7-apagar', etapa: 3, entrar: prepara(7),
      alvo: (c) => dom(c, S(c, 7).find((b) => t7Velhas.test(norm(b.texto)))), acao: 'livre', balao: 'abaixo',
      mensagem: 'A tabela já tem tudo, então as linhas bagunçadas de cima sobraram. Selecione de “Produto Preço” até “Mochila Escolar R$ 89,90” e apague com a tecla Delete.',
      demonstracao: async (d, c) => { for (const b of S(c, 7).filter((x) => t7Velhas.test(norm(x.texto)))) await d.selecionar(dom(c, b)); },
      validar: confere((c) => {
        const n = S(c, 7).filter((b) => b.tipo === 'paragraph' && t7Velhas.test(norm(b.texto))).length;
        if (!t7Tab(c)) return { quase: 'Opa, a tabela sumiu! Use Ctrl+Z para desfazer.' };
        return !n || (n < 5 ? { quase: `Quase! Ainda sobra${n > 1 ? 'm' : ''} ${n} linha${n > 1 ? 's' : ''} bagunçada${n > 1 ? 's' : ''}.` } : 'as linhas bagunçadas ainda estão lá');
      }, 'Isso! Texto organizado não tem informação repetida.'),
    },
    T.passo({
      id: 't7-pergunta', etapa: 3, marca: 's7',
      mensagem: 'Agora use a sua tabela para responder.',
      tela: {
        tipo: 'pergunta', kicker: 'Texto 7 · Leia a tabela', p: 'Olhando a sua tabela: qual é o produto mais caro?',
        opcoes: ['Caderno Capa Dura', 'Mochila Escolar', 'Caneta Azul'], certa: 1,
        dicas: ['Quase! O caderno custa R$ 15,90. Tem um mais caro.', null, 'Não! A caneta custa só R$ 2,50.'],
        explica: 'Isso! Na tabela, é só descer pela coluna Preço e comparar.',
      },
    }),
  ];

  /* --- 8. Telefones de emergência --- */
  const t8Tit = L(8, /^telefones de emergencia/, 'o título');
  const t8Tab = TP(8, 'table', 'a tabela');
  const NUMEROS = [[/polic/, '190', 'a Polícia', 'a Polícia é 190'], [/samu|ambul/, '192', 'o SAMU', 'o SAMU é 192'], [/bombeir/, '193', 'os Bombeiros', 'os Bombeiros são 193'], [/defesa/, '199', 'a Defesa Civil', 'a Defesa Civil é 199']];
  const TELEFONES = [
    T.passo({
      id: 't8-ligar', etapa: 3,
      mensagem: 'Texto 8: telefones de emergência. Você sabe qual número chama quem? Ligue as colunas.',
      tela: {
        tipo: 'ligar', kicker: 'Texto 8 de 15 · Telefones úteis', titulo: 'Quem atende em cada número?',
        texto: '<b>Curiosidade:</b> esses números são de graça. Dá para ligar até de celular sem crédito!',
        pares: [
          { a: 'Polícia Militar', b: '190' },
          { a: 'SAMU (ambulância)', b: '192' },
          { a: 'Bombeiros', b: '193' },
          { a: 'Defesa Civil', b: '199' },
        ],
        dica: 'Quase! Pense de novo: são todos parecidos, só muda o final.',
        explica: 'Isso! Guarde esses números: eles salvam vidas.',
      },
    }),
    fmt({
      id: 't8-titulo', etapa: 3, k: 8, onde: t8Tit,
      req: { negrito: true, tam: 20, cor: '#dc2626', alinhar: 'center' },
      mensagem: 'Deixe o título tamanho 20, negrito, vermelho e centralizado.',
    }),
    {
      id: 't8-tabela', etapa: 3,
      entrar: linhaNova(8, 't8-tabela'),
      alvo: '[data-guia="tabela"]', acao: 'clicar',
      mensagem: 'Deixei uma linha pronta no fim. Clique no botão de tabela.',
      validar: confere((c) => !!t8Tab(c) || 'falta a tabela'),
    },
    {
      id: 't8-preencher', etapa: 3, entrar: naTabela(8),
      alvo: (c) => dom(c, t8Tab(c)), acao: 'digitar', esperarDigitar: 3000, balao: 'abaixo',
      mensagem: 'Escreva o cabeçalho “Serviço” e “Telefone”. Depois preencha os 4 serviços com os números que você ligou agora há pouco. Use “+ Linha” para ganhar espaço.',
      exemplo: 'Serviço',
      validar: tabelaCom(8, ['Serviço', 'Telefone'], 4, (t) => {
        const linhasT = t.celulas.slice(1).map((l) => [norm(l[0]), norm(l.slice(1).join(' '))]);
        for (const [re, num, quem, frase] of NUMEROS) {
          const l = linhasT.find(([a]) => re.test(a));
          if (!l) return { quase: `Quase! Falta ${quem} na tabela.` };
          if (!l[1].includes(num)) return { quase: `Confira o número: ${frase}.` };
        }
        return true;
      }),
      ok: 'Perfeito! Uma tabela que pode salvar uma vida.',
    },
    {
      id: 't8-cabecalho', etapa: 3, marca: 's8', entrar: naTabela(8),
      alvo: (c) => dom(c, t8Tab(c))?.querySelector('tr'), acao: 'livre', balao: 'abaixo',
      mensagem: 'Para terminar, pinte o cabeçalho: selecione “Serviço” e “Telefone” e use o marca-texto ou a cor da letra.',
      demonstracao: async (d, c) => { const tr = dom(c, t8Tab(c))?.querySelector('tr'); if (tr) await d.selecionar(tr); await d.clicar('[data-guia="realce"]'); },
      validar: confere((c) => {
        const t = t8Tab(c); if (!t) return 'falta a tabela';
        let ok = false;
        t.no.firstChild.descendants((n) => { if (n.isText && n.marks.some((m) => m.type.name === 'highlight' || (m.type.name === 'textStyle' && m.attrs.color && !/^#0{3,6}$/.test(m.attrs.color)))) ok = true; });
        return ok || 'o cabeçalho ainda não foi pintado';
      }, 'Isso! O cabeçalho colorido separa o título das colunas dos dados.'),
      erros: [semSel('Quase! Primeiro selecione as palavras do cabeçalho.')],
    },
  ];

  /* --- 9. Horário de estudos (3 colunas) --- */
  const t9Tit = L(9, /^meu horario de estudos/, 'o título');
  const t9Tab = TP(9, 'table', 'a tabela');
  const HORARIO = [
    T.passo({
      id: 't9-ordenar', etapa: 3,
      mensagem: 'Texto 9: o seu horário de estudos. Antes, pense: qual é a ordem para montar uma tabela?',
      tela: {
        tipo: 'ordenar', kicker: 'Texto 9 de 15 · Horário', titulo: 'Como montar uma tabela',
        texto: 'Toque nos passos na ordem certa.',
        itens: ['Pensar em quais colunas a tabela precisa', 'Inserir a tabela', 'Escrever o cabeçalho', 'Preencher as linhas'],
        dicas: ['Antes de clicar em qualquer botão, é bom planejar.', 'Planejou? Agora a tabela precisa existir na folha.', 'A tabela está na folha. O que vai na primeira linha?', 'Por último, os dados.'],
        explica: 'Isso! Planejar primeiro evita refazer depois.',
      },
    }),
    fmt({
      id: 't9-titulo', etapa: 3, k: 9, onde: t9Tit,
      req: { negrito: true, tam: 18, cor: true, alinhar: 'center' },
      mensagem: 'Deixe o título negrito, tamanho 18, colorido e centralizado.',
    }),
    {
      id: 't9-tabela', etapa: 3,
      entrar: linhaNova(9, 't9-tabela'),
      alvo: '[data-guia="tabela"]', acao: 'clicar',
      mensagem: 'Clique no botão de tabela.',
      validar: confere((c) => !!t9Tab(c) || 'falta a tabela'),
    },
    {
      id: 't9-coluna', etapa: 3, entrar: naTabela(9),
      alvo: '[data-guia="coluna-mais"]', acao: 'clicar',
      mensagem: 'A tabela veio com 2 colunas, mas o horário precisa de 3: Dia, Matéria e Horário. Clique em “+ Coluna”.',
      validar: confere((c) => (t9Tab(c)?.colunas || 0) >= 3 || 'a tabela ainda tem 2 colunas', 'Isso! “+ Coluna” cria uma coluna nova ao lado.'),
    },
    {
      id: 't9-cabecalho', etapa: 3, entrar: naTabela(9),
      alvo: (c) => dom(c, t9Tab(c))?.querySelector('tr'), acao: 'digitar', balao: 'abaixo',
      mensagem: 'Escreva o cabeçalho: “Dia”, “Matéria” e “Horário”. Use a tecla Tab para pular de uma célula para a outra.',
      exemplo: 'Dia',
      validar: tabelaCom(9, ['Dia', 'Matéria', 'Horário']),
    },
    {
      id: 't9-linhas', etapa: 3, entrar: naTabela(9),
      alvo: (c) => dom(c, t9Tab(c)), acao: 'digitar', esperarDigitar: 3000, balao: 'abaixo',
      mensagem: 'Preencha 3 dias com o que você vai estudar e o horário. Por exemplo: Segunda · Informática · 14h. Use “+ Linha” se precisar.',
      exemplo: 'Segunda',
      validar: tabelaCom(9, null, 3),
      ok: 'Muito bem! Agora o seu horário está organizado.',
    },
    {
      id: 't9-centro', etapa: 3, marca: 's9', entrar: naTabela(9),
      alvo: '[data-guia="alinhar-centro"]', acao: 'livre',
      mensagem: 'Selecione a tabela inteira (arraste da primeira até a última célula) e clique em Centralizar.',
      demonstracao: async (d, c) => { const t = dom(c, t9Tab(c)); if (t) await d.selecionar(t); await d.clicar('[data-guia="alinhar-centro"]'); },
      validar: confere((c) => {
        const t = t9Tab(c); if (!t) return 'falta a tabela';
        const ps = paragrafos(t), n = ps.filter((p) => p.attrs.textAlign === 'center').length;
        return n === ps.length || (n ? { quase: 'Quase! Ainda tem célula fora do centro: selecione a tabela toda.' } : 'a tabela ainda não está centralizada');
      }, 'Isso! Tabela centralizada fica bem fácil de ler.'),
    },
  ];

  /* ========================= ETAPA 4: PASSO A PASSO E POEMA ========================= */
  /* --- 10. Receita --- */
  const t10Tit = L(10, /^bolo de cenoura/, 'o título');
  const t10Subs = [L(10, /^ingredientes$/, '“Ingredientes:”'), L(10, /^modo de preparo$/, '“Modo de preparo:”')];
  const t10Ingr = /^(3 cenouras|3 ovos|1 xicara de oleo|2 xicaras de acucar|2 xicaras de farinha|1 colher de sopa|1 pitada)/;
  const t10Prep = /^(bata no liquidificador|despeje numa tigela|junte o fermento|asse em forno)/;
  const RECEITA = [
    fmt({
      id: 't10-titulo', etapa: 4, k: 10, onde: t10Tit,
      req: { ...MAIUSC('B'), tam: 22, negrito: true, cor: true, alinhar: 'center' },
      mensagem: 'Texto 10: uma receita! Comece pelo título: “B” maiúsculo, tamanho 22, negrito, colorido e centralizado.',
      ok: 'Hum, já deu até fome!',
    }),
    fmtTodos({
      id: 't10-subs', etapa: 4, k: 10, ondes: t10Subs, grupo: 'os subtítulos',
      req: { negrito: true, cor: true },
      mensagem: 'A receita tem 2 partes. Deixe “Ingredientes:” e “Modo de preparo:” em negrito e coloridos.',
    }),
    {
      id: 't10-lista', etapa: 4, entrar: prepara(10),
      alvo: '[data-guia="lista"]', acao: 'livre',
      mensagem: 'Selecione os 7 ingredientes (das cenouras até a pitada de sal) e clique em Lista com marcadores.',
      demonstracao: async (d, c) => { for (const b of S(c, 10).filter((x) => t10Ingr.test(norm(x.texto)))) await d.selecionar(dom(c, b)); await d.clicar('[data-guia="lista"]'); },
      validar: confere((c) => {
        const l = S(c, 10).find((b) => b.tipo === 'bulletList'); if (!l) return 'falta a lista dos ingredientes';
        const it = itensDe(l);
        if (it.some((x) => /^(ingredientes|modo de preparo)$/.test(x))) return { quase: 'Quase! O subtítulo não entra na lista: selecione só os ingredientes.' };
        return it.filter((x) => t10Ingr.test(x)).length >= 7 || { quase: 'Quase! Ainda tem ingrediente fora da lista.' };
      }, 'Isso! Os ingredientes ficaram um embaixo do outro.'),
      erros: [semSel('Quase! Primeiro selecione as linhas dos ingredientes.')],
    },
    {
      id: 't10-numerada', etapa: 4, entrar: prepara(10),
      alvo: '[data-guia="lista-numerada"]', acao: 'livre',
      mensagem: 'Ferramenta nova: a lista numerada. Selecione as 4 frases do modo de preparo e clique no botão com 1, 2, 3.',
      demonstracao: async (d, c) => { for (const b of S(c, 10).filter((x) => t10Prep.test(norm(x.texto)))) await d.selecionar(dom(c, b)); await d.clicar('[data-guia="lista-numerada"]'); },
      validar: confere((c) => {
        const l = S(c, 10).find((b) => b.tipo === 'orderedList'); if (!l) return 'falta a lista numerada';
        return itensDe(l).filter((x) => t10Prep.test(x)).length >= 4 || { quase: 'Quase! Ainda tem passo do preparo fora da lista.' };
      }, 'Isso! Os passos ganharam números: 1, 2, 3, 4.'),
      erros: [semSel('Quase! Primeiro selecione as 4 frases do modo de preparo.')],
    },
    T.passo({
      id: 't10-pergunta', etapa: 4, marca: 's10',
      mensagem: 'Uma pergunta para pensar.',
      tela: {
        tipo: 'pergunta', kicker: 'Texto 10 · Pense comigo', p: 'Por que o modo de preparo usa números, e os ingredientes usam bolinhas?',
        opcoes: ['Porque números são mais bonitos', 'Porque no preparo a ordem importa: primeiro um passo, depois o outro', 'Porque a receita é de matemática'], certa: 1,
        dicas: ['Não é por beleza! Pense no que muda se trocar a ordem.', null, 'Haha, não! Pense no que acontece se você assar antes de bater.'],
        explica: 'Isso! A ordem dos ingredientes não importa. Já no preparo, se trocar a ordem, o bolo não dá certo!',
      },
    }),
  ];

  /* --- 11. Passo a passo --- */
  const t11Tit = L(11, /^como desligar o computador/, 'o título');
  const ORDEM11 = [/^salve/, /^feche/, /^clique no botao iniciar/, /^clique em desligar/];
  const ordem11 = (c) => { const ls = linhas(c, 11); return ORDEM11.map((re) => ls.findIndex((x) => re.test(x))); };
  const t11Dica = L(11, /^dica/, 'a dica');
  const PASSO_A_PASSO = [
    T.passo({
      id: 't11-ordenar', etapa: 4,
      mensagem: 'Texto 11: instruções. Qual é o jeito certo de desligar o computador? Ponha na ordem.',
      tela: {
        tipo: 'ordenar', kicker: 'Texto 11 de 15 · Passo a passo', titulo: 'Como desligar o computador',
        texto: 'Toque nos passos na ordem certa.',
        itens: ['Salvar os trabalhos abertos', 'Fechar os programas', 'Clicar no botão Iniciar', 'Clicar em Desligar'],
        dicas: ['Antes de tudo, para não perder nada…', 'Trabalho salvo. E os programas abertos?', 'Tudo fechado. Onde fica o menu para desligar?', 'Só falta o último clique.'],
        explica: 'Isso! Salvar antes de tudo, para não perder o trabalho.',
      },
    }),
    fmt({
      id: 't11-titulo', etapa: 4, k: 11, onde: t11Tit,
      req: { ...MAIUSC('C'), negrito: true, tam: 18, cor: true },
      mensagem: 'O título primeiro: “C” maiúsculo, negrito, tamanho 18 e colorido.',
    }),
    {
      id: 't11-reordenar', etapa: 4, entrar: prepara(11),
      alvo: (c) => dom(c, L(11, /^clique em desligar/)(c)), acao: 'livre', balao: 'abaixo',
      mensagem: 'Na folha, os passos estão fora de ordem! Use o Recortar (Ctrl+X) e o Colar (Ctrl+V) para deixar na ordem certa, como no jogo.',
      dica: 'Dica: “Clique em Desligar.” é o último. Selecione a linha, recorte com Ctrl+X, clique no começo da linha da Dica e cole com Ctrl+V.',
      demonstracao: [{ mover: (c) => dom(c, L(11, /^clique em desligar/)(c)) }, { mover: (c) => dom(c, t11Dica(c)) }],
      validar: confere((c) => {
        const o = ordem11(c);
        if (o.some((x) => x < 0)) return { quase: 'Opa, um dos passos sumiu! Use Ctrl+Z para desfazer.' };
        const certos = o.every((x, i) => !i || x > o[i - 1]);
        return certos || 'os passos ainda estão fora de ordem';
      }, 'Isso! Agora os passos estão na ordem certa.'),
    },
    {
      id: 't11-numerada', etapa: 4, entrar: prepara(11),
      alvo: '[data-guia="lista-numerada"]', acao: 'livre',
      mensagem: 'Selecione os 4 passos e transforme em lista numerada.',
      demonstracao: async (d, c) => { for (const re of ORDEM11) { const b = L(11, re)(c); if (b) await d.selecionar(dom(c, b)); } await d.clicar('[data-guia="lista-numerada"]'); },
      validar: confere((c) => {
        const l = S(c, 11).find((b) => b.tipo === 'orderedList'); if (!l) return 'falta a lista numerada';
        const it = itensDe(l), o = ORDEM11.map((re) => it.findIndex((x) => re.test(x)));
        if (o.some((x) => x < 0)) return { quase: 'Quase! Os 4 passos precisam estar dentro da lista.' };
        return o.every((x, i) => !i || x > o[i - 1]) || { quase: 'Quase! Os passos saíram da ordem.' };
      }, 'Isso! Agora quem lê sabe exatamente o que fazer primeiro.'),
      erros: [semSel('Quase! Primeiro selecione as linhas dos 4 passos.')],
    },
    {
      id: 't11-dica', etapa: 4, marca: 's11', entrar: prepara(11),
      alvo: (c) => dom(c, t11Dica(c)), acao: 'livre', balao: 'abaixo',
      mensagem: 'Por último, a dica: deixe em itálico e passe o marca-texto verde.',
      demonstracao: async (d, c) => { const el = dom(c, t11Dica(c)); if (el) await d.selecionar(el); await d.clicar('[data-guia="italico"]'); await d.clicar('[data-guia="realce"]'); },
      validar: confere((c) => {
        const b = t11Dica(c); if (!b) return 'falta a dica';
        const verde = temTrecho(c, 11, 'highlight', 'nunca desligue', '#bbf7d0');
        if (b.italico && verde) return true;
        if (b.italico) return { quase: 'Falta o marca-texto verde: clique no marca-texto e escolha o verde.' };
        if (verde) return { quase: 'Falta o itálico: clique no I.' };
        return 'a dica ainda não está destacada';
      }, 'Isso! Itálico com marca-texto deixa a dica bem visível.'),
      erros: [semSel('Quase! Primeiro selecione a linha da dica.')],
    },
  ];

  /* --- 12. Poema --- */
  const t12Tit = L(12, /^o teclado$/, 'o título');
  const versos = (c) => S(c, 12).filter((b) => b.tipo === 'paragraph' && b.texto && !/^o teclado$/.test(norm(b.texto)));
  const POEMA = [
    T.passo({
      id: 't12-ligar', etapa: 4,
      mensagem: 'Texto 12: um poema! Ligue cada palavra ao que ela quer dizer.',
      tela: {
        tipo: 'ligar', kicker: 'Texto 12 de 15 · Poema', titulo: 'As palavras do poema',
        texto: 'O poema tem um jeito próprio de ser organizado: em linhas curtas e grupos de linhas.',
        pares: [
          { a: 'Verso', b: 'Cada linha do poema' },
          { a: 'Estrofe', b: 'Um grupo de versos' },
          { a: 'Rima', b: 'Palavras que terminam com o mesmo som' },
          { a: 'Título', b: 'O nome do poema' },
        ],
        explica: 'Isso! Agora você vai separar os versos e as estrofes.',
      },
    }),
    {
      id: 't12-versos', etapa: 4, entrar: prepara(12),
      alvo: (c) => dom(c, versos(c)[0]), acao: 'livre', balao: 'abaixo',
      mensagem: 'O poema veio numa linha só. Cada “/” é o fim de um verso: apague a barra e aperte Enter no lugar. Onde tem “//”, aperte Enter duas vezes: a linha em branco separa as estrofes.',
      dica: 'Clique logo depois da barra, apague com ⌫ (e o espaço também) e aperte Enter.',
      demonstracao: [{ mover: (c) => dom(c, versos(c)[0]) }],
      validar: confere((c) => {
        const vs = versos(c), barras = vs.some((b) => b.texto.includes('/'));
        if (barras) return vs.length > 1 ? { quase: `Continue! Já são ${vs.length} versos. Ainda tem barra “/” no poema.` } : 'ainda tem barras no poema';
        if (vs.length < 8) return { quase: `Quase! Um poema com 2 estrofes de 4 versos tem 8 linhas. Agora são ${vs.length}.` };
        /* linha em branco entre "pausar" e "O mouse" */
        const sec = S(c, 12), a = sec.findIndex((b) => /pausar$/.test(norm(b.texto))), m = sec.findIndex((b) => /^o mouse/.test(norm(b.texto)));
        return (a >= 0 && m > a + 1 && sec.slice(a + 1, m).some((b) => b.tipo === 'paragraph' && !b.texto)) || { quase: 'Quase! Falta a linha em branco entre as estrofes: clique no fim de “pausar.” e aperte Enter.' };
      }, 'Lindo! 8 versos em 2 estrofes, do jeito que um poema é escrito.'),
    },
    fmt({
      id: 't12-titulo', etapa: 4, k: 12, onde: t12Tit,
      req: { negrito: true, tam: 18, cor: true, alinhar: 'center' },
      mensagem: 'Deixe o título negrito, tamanho 18, colorido e centralizado.',
    }),
    {
      id: 't12-centro', etapa: 4, entrar: prepara(12),
      alvo: (c) => dom(c, versos(c)[0]), acao: 'livre', balao: 'abaixo',
      mensagem: 'Selecione todos os versos, deixe em itálico e centralize.',
      demonstracao: async (d, c) => { for (const b of versos(c)) await d.selecionar(dom(c, b)); await d.clicar('[data-guia="italico"]'); await d.clicar('[data-guia="alinhar-centro"]'); },
      validar: confere((c) => {
        const vs = versos(c); if (!vs.length) return 'faltam os versos';
        const semIt = vs.filter((b) => !b.italico).length, semC = vs.filter((b) => b.alinhar !== 'center').length;
        if (!semIt && !semC) return true;
        if (semIt === vs.length && semC === vs.length) return 'os versos ainda não estão em itálico e centralizados';
        return { quase: semIt ? `Quase! Falta itálico em ${semIt} verso${semIt > 1 ? 's' : ''}.` : `Quase! Falta centralizar ${semC} verso${semC > 1 ? 's' : ''}.` };
      }, 'Que poema bonito na folha!'),
      erros: [semSel('Quase! Primeiro selecione os versos.')],
    },
    T.passo({
      id: 't12-pergunta', etapa: 4, marca: 's12',
      mensagem: 'Leia o poema de novo e responda.',
      tela: {
        tipo: 'pergunta', kicker: 'Texto 12 · Pergunta rápida', p: 'Qual destes pares de palavras rima no poema?',
        opcoes: ['teclado e mouse', 'mesa e acesa', 'canto e tela'], certa: 1,
        dicas: ['Não! “Teclado” e “mouse” terminam com sons bem diferentes.', null, 'Quase! Fale em voz alta: “canto”, “tela”… não terminam igual.'],
        explica: 'Isso! Mesa e acesa terminam com o mesmo som: “-esa”. Lugar e pausar também rimam!',
      },
    }),
  ];

  /* ========================= ETAPA 5: TEXTOS DE TRABALHO ========================= */
  /* --- 13. Notícia --- */
  const t13Man = L(13, /^projeto leva aulas/, 'a manchete');
  const t13Fina = L(13, /^alunos aprendem/, 'a linha fina');
  const t13Corpo = L(13, /^desde marco/, 'o texto da notícia');
  const NOTICIA = [
    T.passo({
      id: 't13-ligar', etapa: 5,
      mensagem: 'Texto 13: uma notícia de jornal. Ligue cada parte ao que ela é.',
      tela: {
        tipo: 'ligar', kicker: 'Texto 13 de 15 · Notícia', titulo: 'As partes da notícia',
        texto: 'Toque numa parte e depois no que ela é.',
        pares: [
          { a: 'Manchete', b: 'O título, em letra grande' },
          { a: 'Linha fina', b: 'A frase que resume, logo abaixo da manchete' },
          { a: 'Corpo', b: 'O texto que conta tudo com detalhes' },
          { a: 'Lide', b: 'O começo do texto: o quê, quem, quando e onde' },
        ],
        explica: 'Isso! Até quem só lê a manchete e a linha fina já entende a notícia.',
      },
    }),
    fmt({
      id: 't13-manchete', etapa: 5, k: 13, onde: t13Man,
      req: { ...MAIUSC('P'), tam: 24, negrito: true },
      mensagem: 'A manchete: troque o “p” por “P” maiúsculo, tamanho 24 e negrito.',
    }),
    fmt({
      id: 't13-fina', etapa: 5, k: 13, onde: t13Fina,
      req: { tam: 14, italico: true, cor: '#64748b' },
      mensagem: 'A linha fina: tamanho 14, itálico e na cor cinza.',
      ok: 'Isso! A linha fina fica mais discreta que a manchete.',
    }),
    {
      id: 't13-justificar', etapa: 5, entrar: prepara(13),
      alvo: '[data-guia="alinhar-justificar"]', acao: 'procurar', regiao: '[data-guia="alinhar-centro"]', erraEm: '.hc-tb',
      dica: 'É o mesmo botão que você usou na carta formal. As linhas do desenho têm todas o mesmo tamanho.',
      mensagem: 'Sem o cursor-guia: clique no texto da notícia e justifique, como nos jornais.',
      validar: C.alinhado(t13Corpo, 'justify'),
      erros: [{ quando: '[data-guia^="alinhar"]', se: (c) => !cursorEm(c, t13Corpo(c)), mensagem: 'Quase! Primeiro clique dentro do texto da notícia.' }],
    },
    T.passo({
      id: 't13-pergunta', etapa: 5, marca: 's13',
      mensagem: 'Leia a notícia com atenção e responda.',
      tela: {
        tipo: 'pergunta', kicker: 'Texto 13 · Leitura', p: 'Segundo a notícia, quantos alunos o projeto já atendeu?',
        opcoes: ['Mais de 18', 'Mais de 80', 'Mais de 800'], certa: 1,
        dicas: ['Quase! Leia de novo a segunda frase da notícia.', null, 'Não! Esse número é bem maior do que o da notícia.'],
        explica: 'Isso! Ler com atenção também faz parte de organizar textos.',
      },
    }),
  ];

  /* --- 14. Currículo --- */
  const t14Nome = L(14, /^maria oliveira$/, 'o nome');
  const t14Subs = [L(14, /^objetivo$/, '“Objetivo”'), L(14, /^formacao$/, '“Formação”'), L(14, /^cursos$/, '“Cursos”'), L(14, /^habilidades$/, '“Habilidades”')];
  const CURRICULO = [
    fmt({
      id: 't14-nome', etapa: 5, k: 14, onde: t14Nome,
      req: { texto: /^Maria Oliveira$/, textoDica: 'escrever o nome com as iniciais maiúsculas: “Maria Oliveira”', tam: 22, negrito: true, cor: true, alinhar: 'center' },
      mensagem: 'Texto 14: um currículo! Nome de pessoa começa com maiúscula: corrija para “Maria Oliveira”. Depois deixe tamanho 22, negrito, colorido e centralizado.',
      ok: 'Isso! O nome em destaque é a primeira coisa que o patrão vê.',
    }),
    fmtTodos({
      id: 't14-subs', etapa: 5, k: 14, ondes: t14Subs, grupo: 'os 4 subtítulos',
      req: { negrito: true, cor: true },
      mensagem: 'Deixe os 4 subtítulos (Objetivo, Formação, Cursos e Habilidades) em negrito e com a mesma cor.',
      validar: C.nova((c, bs) => {
        const bl = t14Subs.map((o) => o(c, bs)); if (bl.some((b) => !b)) return 'falta um subtítulo';
        const ok = bl.filter((b) => b.negrito && b.colorido).length;
        if (ok < 4) return ok ? { quase: `Quase! ${ok} de 4 subtítulos prontos.` } : 'os subtítulos ainda não estão prontos';
        const mesma = bl[0].cores.some((x) => bl.every((b) => b.cores.includes(x)));
        return mesma || { quase: 'Quase! Use a mesma cor nos 4 subtítulos: assim o currículo fica organizado.' };
      }, { elogio: 'Isso! Mesma cor em todos os subtítulos deixa o currículo profissional.' }),
    }),
    {
      id: 't14-lista', etapa: 5, entrar: prepara(14),
      alvo: (c) => dom(c, L(14, /^digitacao/)(c) || S(c, 14).find((b) => ehLista(b))), acao: 'livre', balao: 'abaixo',
      mensagem: 'As habilidades estão grudadas por vírgulas. Troque cada vírgula por Enter (uma habilidade por linha) e transforme as 5 linhas em lista com marcadores.',
      dica: 'Clique depois de cada vírgula, apague a vírgula e o espaço com ⌫ e aperte Enter. Depois selecione as 5 linhas e clique no botão de lista.',
      demonstracao: [{ mover: (c) => dom(c, L(14, /^digitacao/)(c)) }, { mover: '[data-guia="lista"]' }],
      validar: confere((c) => {
        const sec = S(c, 14), h = sec.findIndex((b) => /^habilidades$/.test(norm(b.texto)));
        const l = sec.slice(h + 1).find((b) => b.tipo === 'bulletList');
        if (!l) { const n = sec.slice(h + 1).filter((b) => b.tipo === 'paragraph' && b.texto).length; return n >= 5 ? { quase: 'Agora selecione as 5 linhas e clique no botão de lista.' } : n > 1 ? { quase: `Continue! Já são ${n} linhas de 5.` } : 'as habilidades ainda estão grudadas'; }
        const it = itensDe(l);
        if (it.length < 5) return { quase: `Quase! A lista tem ${it.length} habilidades. Falta separar as outras.` };
        return !l.texto.includes(',') || { quase: 'Quase! Ainda tem vírgula na lista: apague e aperte Enter.' };
      }, 'Isso! Cada habilidade numa linha, fácil de ler.'),
    },
    T.passo({
      id: 't14-pergunta', etapa: 5, marca: 's14',
      mensagem: 'Pergunta rápida sobre currículos.',
      tela: {
        tipo: 'pergunta', kicker: 'Texto 14 · Pergunta rápida', p: 'Num currículo, qual destas informações NÃO deve aparecer?',
        opcoes: ['Os cursos que você fez', 'A senha do seu banco', 'O seu objetivo profissional'], certa: 1,
        dicas: ['Os cursos ajudam muito a conseguir a vaga!', null, 'O objetivo mostra a vaga que você quer: ele deve aparecer.'],
        explica: 'Isso! Currículo leva só o que ajuda a conseguir a vaga. E senha não se passa para ninguém!',
      },
    }),
  ];

  /* --- 15. Relatório --- */
  const t15Tit = L(15, /^relatorio anual de vendas/, 'o título');
  const t15Subs = [L(15, /^introducao$/, '“Introdução”'), L(15, /^resultados$/, '“Resultados”'), L(15, /^conclusao$/, '“Conclusão”')];
  const t15Pars = [L(15, /^este documento/, 'o parágrafo da introdução'), L(15, /^o faturamento/, 'o parágrafo dos resultados'), L(15, /^esperamos/, 'o parágrafo da conclusão')];
  /* erros de minúscula: começo de linha e começo de frase depois de ponto */
  const errosMinuscula = (c) => S(c, 15).filter((b) => b.tipo === 'paragraph' && b.texto).reduce((n, b) => n + (/^[a-zà-ú]/.test(b.texto) ? 1 : 0) + (b.texto.match(/[.!?]\s+[a-zà-ú]/g) || []).length, 0);
  const RELATORIO = [
    {
      id: 't15-maiusculas', etapa: 5, entrar: prepara(15),
      alvo: (c) => dom(c, S(c, 15)[1]), acao: 'livre', balao: 'abaixo',
      mensagem: 'Último texto: um relatório com 6 erros! Todo começo de linha e toda frase depois do ponto final começam com letra maiúscula. Encontre e corrija os 6.',
      dica: 'Procure as palavras logo depois de cada ponto final e os subtítulos “introdução” e “conclusão”.',
      demonstracao: [{ mover: (c) => dom(c, S(c, 15)[1]) }, { mover: (c) => dom(c, t15Pars[0](c)) }],
      validar: confere((c) => { const n = errosMinuscula(c); return !n || (n < 6 ? { quase: `Muito bem! Falta${n > 1 ? 'm' : ''} ${n} erro${n > 1 ? 's' : ''}.` } : 'os 6 erros ainda estão no relatório'); }, 'Perfeito! Você revisou o texto como um profissional.'),
    },
    fmt({
      id: 't15-titulo', etapa: 5, k: 15, onde: t15Tit,
      req: { tam: 20, negrito: true, cor: true, alinhar: 'center' },
      mensagem: 'Agora o título: tamanho 20, negrito, colorido e centralizado.',
    }),
    fmtTodos({
      id: 't15-subs', etapa: 5, k: 15, ondes: t15Subs, grupo: 'os subtítulos',
      req: { negrito: true, cor: true },
      mensagem: 'Deixe os 3 subtítulos (Introdução, Resultados e Conclusão) em negrito e coloridos.',
    }),
    fmtTodos({
      id: 't15-justificar', etapa: 5, k: 15, ondes: t15Pars, grupo: 'os parágrafos',
      req: { alinhar: 'justify' },
      mensagem: 'Justifique os 3 parágrafos do relatório.',
      demonstracao: async (d, c) => { for (const o of t15Pars) { const el = dom(c, o(c)); if (el) await d.mover(el); } await d.clicar('[data-guia="alinhar-justificar"]'); },
      erros: [],
    }),
    {
      id: 't15-realce', etapa: 5, entrar: prepara(15),
      alvo: '[data-guia="realce"]', acao: 'livre',
      mensagem: 'O número mais importante do relatório é o aumento. Selecione “20%” e passe o marca-texto.',
      demonstracao: async (d, c) => { await d.mover(dom(c, t15Pars[1](c))); await d.clicar('[data-guia="realce"]'); },
      validar: confere((c) => temTrecho(c, 15, 'highlight', '20') || 'o 20% ainda não foi marcado', 'Isso! Quem ler o relatório vê o resultado na hora.'),
      erros: [semSel('Quase! Primeiro selecione “20%”.')],
    },
    T.passo({
      id: 't15-pergunta', etapa: 5, marca: 's15',
      mensagem: 'Última pergunta sobre os textos!',
      tela: {
        tipo: 'pergunta', kicker: 'Texto 15 · Pergunta rápida', p: 'Em qual parte do relatório estão os números das vendas?',
        opcoes: ['Introdução', 'Resultados', 'Conclusão'], certa: 1,
        dicas: ['Quase! A introdução só apresenta o assunto.', null, 'Quase! A conclusão fala do futuro. Os números vêm antes.'],
        explica: 'Isso! Cada subtítulo avisa o leitor do que vem a seguir.',
      },
    }),
  ];

  /* ========================= FINAL ========================= */
  const FINAL = [
    T.passo({
      id: 'final-ligar', etapa: 5,
      mensagem: 'Para fechar: ligue cada texto ao jeito certo de organizar.',
      tela: {
        tipo: 'ligar', kicker: 'Revisão final', titulo: 'Cada texto com a sua ferramenta',
        texto: 'Você organizou 15 textos. Vamos ver se ficou claro!',
        pares: [
          { a: 'Lista de compras', b: 'Lista com marcadores' },
          { a: 'Modo de preparo', b: 'Lista numerada' },
          { a: 'Preços dos produtos', b: 'Tabela' },
          { a: 'Título de um aviso', b: 'Letra grande e maiúscula' },
          { a: 'Data na carta formal', b: 'Alinhada à direita' },
        ],
        explica: 'Isso! Você sabe escolher a ferramenta certa para cada texto.',
      },
      ok: 'Mandou muito bem!',
    }),
    {
      id: 'reler', etapa: 5,
      alvo: '.pg-reli', acao: 'clicar', balao: 'acima',
      mensagem: 'Por último, role a folha e confira os 15 textos do começo ao fim. Terminou? Clique em “Terminei de reler”.',
      validar: (c) => !!c.st.releu,
    },
    {
      id: 'concluir', etapa: 5,
      alvo: '[data-guia="liberar-moedas"]', acao: 'livre',
      mensagem: 'Você conseguiu! Agora chame o professor para conferir os seus 15 textos.',
      demonstracao: [],
      tela: {
        tipo: 'fim', kicker: 'Atividade concluída', titulo: 'Parabéns! Os seus 15 textos estão organizados!',
        texto: 'Listas, cartas, tabelas, receita, poema, notícia, currículo e relatório: cada um do jeito certo.',
        moedas: '1.500',
      },
      validar: (c) => !!c.st.liberado,
    },
  ];

  HC_guia.roteiro('ap02-guiado', {
    titulo: 'Organizando Textos',
    etapas: ['Listas e recados', 'Cartas e mensagens', 'Tabelas', 'Passo a passo e poema', 'Textos de trabalho'],
    passos: [...AULAS, ...NOME, ...LISTA_COMPRAS, ...BILHETE, ...AVISO, ...CARTA, ...CONVITE, ...EMAIL, ...TAB_PRECOS, ...TELEFONES, ...HORARIO,
      ...RECEITA, ...PASSO_A_PASSO, ...POEMA, ...NOTICIA, ...CURRICULO, ...RELATORIO, ...FINAL],
    resumos: {
      'Mini-aula': { titulo: 'Mini-aulas concluídas!', aprendeu: 'por que organizar textos, a diferença entre destacar e organizar e a regra de ouro: selecionar antes de formatar' },
      1: { titulo: 'Listas e recados prontos!', aprendeu: 'letra maiúscula, lista com marcadores, separar linhas com Enter, Caps Lock e marca-texto' },
      2: { titulo: 'Cartas e mensagens prontas!', aprendeu: 'as partes da carta, recortar e colar, trocar a fonte, sublinhado e despedida' },
      3: { titulo: 'Tabelas prontas!', aprendeu: 'inserir tabela, cabeçalho, a tecla Tab, + Linha, + Coluna e centralizar a tabela' },
      4: { titulo: 'Passo a passo e poema prontos!', aprendeu: 'lista numerada, pôr passos em ordem, versos e estrofes' },
    },
    perguntas: {
      'Mini-aula': { p: 'O que é preciso fazer antes de clicar no Negrito?', opcoes: ['Selecionar o texto', 'Salvar o arquivo', 'Apertar Enter'], certa: 0,
        explica: 'Isso! O computador só formata o que está selecionado.', dica: 'Quase! Lembre da regra de ouro da mini-aula.' },
      1: { p: 'Para escrever uma palavra TODA em maiúsculas sem segurar o Shift, qual tecla ajuda?', opcoes: ['Caps Lock', 'Tab', 'Esc'], certa: 0,
        explica: 'Isso! Liga uma vez e todas as letras saem maiúsculas.', dica: 'Quase! Lembre do título do aviso.' },
      2: { p: 'Para mudar uma frase de lugar, usamos:', opcoes: ['Ctrl+X e depois Ctrl+V', 'Ctrl+B', 'Ctrl+Z'], certa: 0,
        explica: 'Isso! Recortar e colar, como você fez com a data da carta.', dica: 'Quase! Lembre de como você mudou a data da carta de lugar.' },
      3: { p: 'Acabou o espaço na tabela. O que fazer?', opcoes: ['Começar outra tabela', 'Usar “+ Linha” ou “+ Coluna”', 'Escrever fora da tabela'], certa: 1,
        explica: 'Isso! A tabela cresce do tamanho que você precisar.', dica: 'Quase! Lembre dos botões que aparecem com o cursor dentro da tabela.' },
      4: { p: 'Quando é melhor usar a lista numerada?', opcoes: ['Quando a ordem dos itens importa', 'Em qualquer lista', 'Só em poemas'], certa: 0,
        explica: 'Isso! Como no modo de preparo e no passo a passo.', dica: 'Quase! Pense na receita do bolo.' },
    },
    areas: { 1: 'listas e recados', 2: 'cartas e mensagens', 3: 'tabelas', 4: 'passo a passo', 5: 'revisão de textos' },
  });
})();
