/* =========================================================
   BIBLIOTECA DE CONFERÊNCIAS (HC_conferir) — validar pronto para os roteiros do Modo Guiado
   Em vez de programar a verificação de cada passo, o roteiro escreve:

     const C = HC_conferir;
     { id: 'titulo-negrito', validar: C.negrito(C.titulo) }
     { id: 'titulo-grande',  validar: C.tamanho(C.titulo, 26) }
     { id: 'imagens',        validar: C.imagens(3, { legenda: 5 }) }
     { id: 'lista',          validar: C.lista(3) }
     { id: 'tudo',           validar: C.todos(C.negrito(C.titulo), C.cor(C.titulo)) }

   Cada conferência é uma função validar(ctx, guia) normal (true = feito · texto = dica calma · false = espera)
   e ainda carrega:
     .falta(ctx) → o que falta, em português ("o título ainda não está em negrito"), mostrado no modo de teste
     .elogio     → elogio que mostra o que o aluno aprendeu ("Isso! Você usou negrito para destacar o título.")
                   (o motor usa quando o passo não tem "ok" próprio)
     .perde      → frase para o aviso de desfazer ("o título perdeu o negrito"), usada se o passo pedir perde: true

   Onde conferir (o "onde" de cada função):
     C.titulo · C.bloco(n, 'nome') · C.ultimo('bulletList' | 'table' | 'figura' | 'paragraph')
     C.depois('Curiosidades', 'o parágrafo de Curiosidades') → primeiro parágrafo com texto depois daquela linha
     ou uma função (ctx, blocos) => bloco. Sem "onde": o documento inteiro.

   Lê o documento do HC Texto por padrão (ctx.ed.analisar()). Outras atividades (planilha, Windows…)
   podem trocar a leitura com C.leitor = (ctx) => [...] ou criar conferências novas com C.nova(...).
   ========================================================= */
(() => {
  if (window.HC_conferir) return;

  const norm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const palavras = (t) => norm(t).split(' ').filter(Boolean).length;
  const CORES = { amarelo: '#fef08a', verde: '#bbf7d0', azul: '#bfdbfe', rosa: '#fbcfe8', laranja: '#fed7aa' };
  const ALINHA = { left: 'à esquerda', center: 'centralizado', right: 'à direita', justify: 'justificado' };

  const C = {
    norm, palavras,
    leitor: (ctx) => ctx.ed.analisar(),
  };
  const blocos = (ctx) => { try { return C.leitor(ctx) || []; } catch { return []; } };

  /* ---------- onde ---------- */
  function onde(fn, nome) { fn.nome = nome; return fn; }
  C.bloco = (n, nome) => onde((ctx, bs) => bs[n] || null, nome || `a linha ${n + 1}`);
  C.titulo = C.bloco(0, 'o título');
  C.ultimo = (tipo, nome) => onde((ctx, bs) => { for (let k = bs.length - 1; k >= 0; k--) if (bs[k].tipo === tipo) return bs[k]; return null; },
    nome || ({ bulletList: 'a lista', table: 'a tabela', figura: 'a imagem', paragraph: 'o parágrafo' }[tipo] || tipo));
  C.linha = (texto, nome) => onde((ctx, bs) => bs.find((b) => b.tipo === 'paragraph' && norm(b.texto) === norm(texto)) || null, nome || `a linha "${texto}"`);
  C.depois = (texto, nome) => onde((ctx, bs) => {
    const n = bs.findIndex((b) => b.tipo === 'paragraph' && norm(b.texto) === norm(texto));
    if (n < 0) return null;
    for (let m = n + 1; m < bs.length; m++) {
      const b = bs[m];
      if (b.tipo !== 'paragraph') return null;
      if (b.texto) return b;
    }
    return null;
  }, nome || `o texto depois de "${texto}"`);
  const pega = (o, ctx, bs) => (typeof o === 'function' ? o(ctx, bs) : typeof o === 'number' ? bs[o] : null);
  const nomeDe = (o, pad = 'o texto') => (o && o.nome) || pad;

  /* ---------- fábrica: toda conferência passa por aqui ---------- */
  /* teste(ctx, blocos) → true | { quase: 'dica' } | 'o que falta' */
  C.nova = (teste, { elogio = '', perde = '' } = {}) => {
    const rodar = (ctx) => { try { return teste(ctx, blocos(ctx)); } catch (e) { return 'não deu para conferir (' + e.message + ')'; } };
    const v = (ctx) => { const r = rodar(ctx); return r === true ? true : r && r.quase ? r.quase : false; };
    v.falta = (ctx) => { const r = rodar(ctx); return r === true ? '' : r && r.quase ? r.quase : String(r || 'ainda não está feito'); };
    v.elogio = elogio; v.perde = perde;
    return v;
  };
  /* junta uma conferência pronta com coisas próprias: C.com(C.negrito(C.titulo), { elogio: '...' }) */
  C.com = (v, extra = {}) => { const n = C.nova((ctx) => { const r = v(ctx); return r === true ? true : typeof r === 'string' ? { quase: r } : v.falta?.(ctx) || false; }, { elogio: v.elogio, perde: v.perde, ...extra }); return n; };
  /* validar próprio, mas com falta/elogio: C.feito((ctx) => ..., 'falta isso', 'elogio') */
  C.feito = (fn, falta, elogio, perde) => C.nova((ctx) => { const r = fn(ctx); return r === true ? true : typeof r === 'string' ? { quase: r } : falta || false; }, { elogio, perde });

  /* ---------- texto ---------- */
  C.texto = (o, { min = 3, comeca, igual } = {}) => C.nova((ctx, bs) => {
    const b = pega(o, ctx, bs), n = nomeDe(o);
    if (!b || !b.texto) return `falta escrever ${n}`;
    if (igual && norm(b.texto) !== norm(igual)) return `${n} precisa ser "${igual}"`;
    if (comeca && !comeca.test(b.texto)) return `${n} não começa do jeito pedido`;
    if (b.texto.length < min) return `${n} está curto demais`;
    return true;
  }, { elogio: `Isso! Você escreveu ${nomeDe(o)}.`, perde: `${nomeDe(o)} se apagou` });

  C.textoMinimo = (nPal, o) => C.nova((ctx, bs) => {
    const alvo = o ? [pega(o, ctx, bs)].filter(Boolean) : bs;
    const tem = alvo.reduce((a, b) => a + palavras(b.texto), 0);
    if (tem >= nPal) return true;
    return tem > nPal / 2 ? { quase: `Quase! Escreva mais um pouco (${tem} de ${nPal} palavras).` } : `faltam palavras: ${tem} de ${nPal}`;
  }, { elogio: 'Muito bem! Você escreveu um texto completo.', perde: 'o texto ficou curto' });

  /* ---------- formatação ---------- */
  C.negrito = (o = C.titulo) => C.nova((ctx, bs) => { const b = pega(o, ctx, bs); return !b ? `falta ${nomeDe(o)}` : b.negrito || `${nomeDe(o)} ainda não está em negrito`; },
    { elogio: `Isso! Você usou negrito para destacar ${nomeDe(o)}.`, perde: `${nomeDe(o)} perdeu o negrito` });
  C.italico = (o = C.titulo) => C.nova((ctx, bs) => { const b = pega(o, ctx, bs); return !b ? `falta ${nomeDe(o)}` : b.italico || `${nomeDe(o)} ainda não está em itálico`; },
    { elogio: `Isso! ${cap(nomeDe(o))} ficou em itálico.`, perde: `${nomeDe(o)} perdeu o itálico` });
  /* cor: sem cor = qualquer cor que não seja preto */
  C.cor = (o = C.titulo, cor) => C.nova((ctx, bs) => {
    const b = pega(o, ctx, bs); if (!b) return `falta ${nomeDe(o)}`;
    if (cor) return b.cores.includes(String(cor).toLowerCase()) || (b.colorido ? { quase: 'Quase! Escolha a cor pedida.' } : `${nomeDe(o)} ainda não está na cor pedida`);
    return b.colorido || `${nomeDe(o)} ainda está preto`;
  }, { elogio: `Ficou lindo! Você deu cor ${aoA(nomeDe(o))}.`, perde: `${nomeDe(o)} perdeu a cor` });
  C.tamanho = (o = C.titulo, min = 20) => C.nova((ctx, bs) => {
    const b = pega(o, ctx, bs); if (!b) return `falta ${nomeDe(o)}`;
    if (b.tamMin >= min) return true;
    return b.tamMax > 12 && b.tamMax < min ? { quase: `Ainda está pequeno. Escolha ${min} ou maior.` } : `${nomeDe(o)} está menor que ${min}`;
  }, { elogio: `Isso! Você aumentou ${nomeDe(o)} para ele chamar atenção.`, perde: `${nomeDe(o)} voltou a ficar pequeno` });
  C.menorQue = (o, outro) => C.nova((ctx, bs) => { const a = pega(o, ctx, bs), b = pega(outro, ctx, bs); return !a || !b ? `falta ${!a ? nomeDe(o) : nomeDe(outro)}` : a.tamMax < b.tamMin || `${nomeDe(o)} precisa ficar menor que ${nomeDe(outro)}`; },
    { elogio: `Certinho! ${cap(nomeDe(o))} ficou menor que ${nomeDe(outro)}.`, perde: `${nomeDe(o)} cresceu de novo` });
  C.alinhado = (o = C.titulo, como = 'center') => C.nova((ctx, bs) => { const b = pega(o, ctx, bs); return !b ? `falta ${nomeDe(o)}` : b.alinhar === como || `${nomeDe(o)} não está ${ALINHA[como] || como}`; },
    { elogio: como === 'center' ? `Isso! ${cap(nomeDe(o))} ficou no meio da folha.` : `Isso! ${cap(nomeDe(o))} ficou ${ALINHA[como] || como}.`, perde: `${nomeDe(o)} saiu do lugar` });
  /* marca-texto: cor 'amarelo' (ou hex); sem "onde" vale qualquer parte do documento */
  C.realce = (cor = 'amarelo', o) => C.nova((ctx, bs) => {
    const hex = (CORES[cor] || cor).toLowerCase();
    const alvo = o ? [pega(o, ctx, bs)].filter(Boolean) : bs;
    if (alvo.some((b) => (b.realces || []).includes(hex))) return true;
    return alvo.some((b) => (b.realces || []).length) ? { quase: `Quase! Use o ${cor}.` } : 'nada foi marcado com o marca-texto';
  }, { elogio: 'Isso! Você usou o marca-texto para destacar a parte mais importante.', perde: 'o marca-texto sumiu' });

  /* ---------- imagens, listas e tabelas ---------- */
  /* opções: legenda (mín. de letras), italico (legenda em itálico), credito, mudouTamanho */
  C.imagens = (n = 1, { legenda = 0, italico = false, credito = false } = {}) => C.nova((ctx, bs) => {
    const fs = bs.filter((b) => b.tipo === 'figura');
    const boas = fs.filter((f) => (!legenda || f.legenda.length >= legenda) && (!italico || f.italicoLegenda) && (!credito || f.credito));
    if (boas.length >= n) return true;
    if (fs.length < n) return `faltam imagens: ${fs.length} de ${n}`;
    return italico ? `falta legenda em itálico: ${boas.length} de ${n}` : `falta legenda: ${boas.length} de ${n}`;
  }, { elogio: italico ? 'Isso! A legenda em itálico mostra que é uma explicação da imagem.' : legenda ? 'Muito bem! A legenda explica o que a imagem mostra.' : 'Boa! A imagem ajuda a entender o texto.', perde: italico ? 'a legenda perdeu o itálico' : legenda ? 'uma legenda se apagou' : 'uma imagem sumiu' });
  C.imagemRedimensionada = (padrao = 60) => C.nova((ctx, bs) => bs.some((b) => b.tipo === 'figura' && b.largura !== padrao) || 'nenhuma imagem mudou de tamanho',
    { elogio: 'Isso! Você ajustou o tamanho da imagem.', perde: 'a imagem voltou ao tamanho de antes' });
  C.lista = (minItens = 1, o = C.ultimo('bulletList')) => C.nova((ctx, bs) => {
    const l = pega(o, ctx, bs); if (!l) return 'falta a lista com marcadores';
    return (l.itens || 0) >= minItens || (l.itens ? { quase: minItens - l.itens === 1 ? 'Quase! Falta 1 item na lista.' : `Quase! Faltam ${minItens - l.itens} itens na lista.` } : 'a lista está vazia');
  }, { elogio: 'Isso! A lista deixa as ideias organizadas, uma em cada linha.', perde: 'a lista se desfez' });
  C.tabela = ({ cabecalho, preenchidas = 0 } = {}, o = C.ultimo('table')) => C.nova((ctx, bs) => {
    const t = pega(o, ctx, bs); if (!t) return 'falta a tabela';
    if (cabecalho && cabecalho.some((c, k) => norm(t.cabecalho[k]) !== norm(c))) return `o cabeçalho precisa ser: ${cabecalho.join(' | ')}`;
    if ((t.preenchidas || 0) < preenchidas) return `faltam linhas preenchidas: ${t.preenchidas || 0} de ${preenchidas}`;
    return true;
  }, { elogio: preenchidas ? 'Muito bem! A tabela organiza as informações em linhas e colunas.' : cabecalho ? 'Isso! O cabeçalho diz o que vai em cada coluna.' : 'Boa! Você criou uma tabela.', perde: 'a tabela mudou' });

  /* ---------- fora da folha ---------- */
  /* qualquer campo de texto: C.campo('.hc-nome', /^pesquisa\s+\S{2,}/i, 'o nome do arquivo') */
  C.campo = (sel, regra, nome = 'o campo') => C.nova(() => {
    const v = String(document.querySelector(sel)?.value || '').trim();
    if (!v) return `${nome} está vazio`;
    return (regra instanceof RegExp ? regra.test(v) : typeof regra === 'function' ? regra(v) : v.length >= (regra || 1)) || `${nome} não está como pedido`;
  }, { elogio: `Isso! Você preencheu ${nome}.` });
  C.existe = (sel, nome = 'o item') => C.nova(() => !!document.querySelector(sel) || `falta aparecer ${nome}`, { elogio: 'Isso!' });

  /* ---------- combinar ---------- */
  C.todos = (...vs) => C.nova((ctx) => {
    for (const v of vs) { const r = v(ctx); if (r !== true) return typeof r === 'string' ? { quase: r } : (v.falta?.(ctx) || false); }
    return true;
  }, { elogio: vs.map((v) => v.elogio).filter(Boolean).pop() || '', perde: vs.map((v) => v.perde).filter(Boolean)[0] || '' });
  C.algum = (...vs) => C.nova((ctx) => {
    if (vs.some((v) => v(ctx) === true)) return true;
    return vs.map((v) => v.falta?.(ctx)).filter(Boolean).join(' ou ') || false;
  }, { elogio: vs[0]?.elogio || '' });

  /* "a" + artigo: ao título, à linha */
  function aoA(t) { return /^o /.test(t) ? 'a' + t : /^a /.test(t) ? 'à' + t.slice(1) : 'a ' + t; }
  function cap(t) { return t ? t[0].toUpperCase() + t.slice(1) : t; }

  window.HC_conferir = C;
})();
