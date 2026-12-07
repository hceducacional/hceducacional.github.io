/* =========================================================
   ATIVIDADES PRÁTICAS — MODO GUIADO
   A atividade toda dentro do site (sem Google Docs): editor HC Texto
   (curso/hctexto/hctexto.js) + painel Pesquisar (curso/hctexto/pesquisar.js),
   com o cursor-guia (curso/guia/guia.js) mostrando cada passo.
   Mesmo visual das atividades práticas (curso/praticas.css).
   Abre em #informatica/pratica-<código>-guiado, com a senha do professor.

   Progresso salvo a cada alteração: neste aparelho (localStorage) na hora e
   na conta do aluno (informatica_progresso, linha "pratica-<código>-guiado")
   1,5 s depois. Volta no mesmo passo, com o mesmo texto.
   ========================================================= */
(() => {
  const U = window.HC_praticas.util;
  const { esc, fmt, I, MOEDA } = U;
  /* qual roteiro cada atividade usa no Modo Guiado */
  /* checklist ao lado do editor: cada item é marcado pelo passo do roteiro que tem "marca" */
  const CHECK_AP01 = [
    ['tema', 'Escolhi o tema'], ['fontes', 'Pesquisei em 3 fontes'], ['titulo', 'Título chamativo'],
    ['subs', '3 subtítulos coloridos'], ['palavras', 'Resumo com as minhas palavras'], ['imgs', '3 imagens com legenda'],
    ['realce', 'Marca-texto amarelo'], ['lista', 'Lista e tabela'], ['fontesFim', 'Fontes no final'],
  ];
  const CHECK_AP02 = [
    ['s1', 'Lista de compras'], ['s2', 'Bilhete'], ['s3', 'Aviso'], ['s4', 'Carta formal'], ['s5', 'Convite'],
    ['s6', 'E-mail'], ['s7', 'Tabela de preços'], ['s8', 'Telefones úteis'], ['s9', 'Horário de estudos'], ['s10', 'Receita'],
    ['s11', 'Passo a passo'], ['s12', 'Poema'], ['s13', 'Notícia'], ['s14', 'Currículo'], ['s15', 'Relatório'],
  ];
  /* qual roteiro cada atividade usa no Modo Guiado (pesquisar: false esconde o painel Pesquisar) */
  const ROTEIROS = {
    'AP-01': { arquivo: 'curso/roteiros/ap01-guiado.js', id: 'ap01-guiado', check: CHECK_AP01 },
    'AP-02': { arquivo: 'curso/roteiros/ap02-guiado.js', id: 'ap02-guiado', check: CHECK_AP02, pesquisar: false },
  };
  const ARQUIVOS = ['curso/guia/telas.css', 'curso/guia/telas.js', 'curso/guia/conferir.js', 'curso/hctexto/hctexto.css', 'curso/hctexto/hctexto.js', 'curso/hctexto/pesquisar.css', 'curso/hctexto/pesquisar.js'];

  /* ---------- progresso ---------- */
  const linha = (cod) => `pratica-${cod}-guiado`;
  const chave = (cod) => `hc:info:${U.uid()}:${linha(cod)}`;
  const online = () => U.uid() !== 'anon' && typeof sb !== 'undefined' && sb;
  const local = (cod) => { try { return JSON.parse(localStorage.getItem(chave(cod)) || 'null'); } catch { return null; } };
  async function carregar(cod) {
    const a = local(cod);
    let b = null;
    if (online()) {
      try {
        const { data } = await sb.from('informatica_progresso').select('dados').eq('user_id', auth.user.id).eq('licao', linha(cod)).maybeSingle();
        b = data?.dados || null;
      } catch {}
    }
    return ((+b?.savedAt || 0) > (+a?.savedAt || 0) ? b : a) || {};
  }
  const timers = {};
  function salvar(cod, st, aviso) {
    st.savedAt = Date.now();
    try { localStorage.setItem(chave(cod), JSON.stringify(st)); } catch {}
    if (!online()) { aviso?.('Salvo neste computador'); return; }
    clearTimeout(timers[cod]);
    timers[cod] = setTimeout(() => {
      sb.from('informatica_progresso').upsert({ user_id: auth.user.id, licao: linha(cod), dados: st, updated_at: new Date().toISOString() })
        .then(({ error }) => aviso?.(error ? 'Salvo neste computador' : 'Tudo salvo'), () => aviso?.('Salvo neste computador'));
    }, 1500);
  }

  const OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

  /* senha do professor para liberar as moedas no fim */
  function pedeSenha() {
    return new Promise((ok) => {
      const el = document.createElement('div');
      el.className = 'pg-senha'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      el.innerHTML = `
        <form class="pg-senha-card" autocomplete="off">
          <span class="pg-senha-ic"><img src="${MOEDA}" alt="" draggable="false"></span>
          <h3>Conferência do professor</h3>
          <p>Professor: confira o trabalho e digite a senha para liberar as moedas.</p>
          <input type="password" placeholder="Senha do professor" aria-label="Senha do professor" autocomplete="off">
          <span class="pg-senha-msg" aria-live="polite"></span>
          <div class="pg-senha-b"><button type="button" data-x>Cancelar</button><button type="submit">Liberar moedas</button></div>
        </form>`;
      document.body.append(el);
      requestAnimationFrame(() => el.classList.add('in'));
      const f = el.querySelector('form'), inp = f.querySelector('input'), msg = f.querySelector('.pg-senha-msg');
      const fecha = (v) => { el.classList.remove('in'); setTimeout(() => el.remove(), 250); ok(v); };
      setTimeout(() => inp.focus(), 200);
      el.querySelector('[data-x]').addEventListener('click', () => fecha(false));
      el.addEventListener('pointerdown', (e) => { if (e.target === el) fecha(false); });
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!inp.value) { msg.textContent = 'Digite a senha.'; return inp.focus(); }
        if ((await U.sha(inp.value.trim())) !== U.SENHA) {
          msg.textContent = 'Senha incorreta.'; inp.value = ''; inp.focus();
          f.classList.remove('err'); void f.offsetWidth; f.classList.add('err');
          return;
        }
        fecha(true);
      });
    });
  }

  let guia = null, ed = null;

  /* atividade finalizada (o professor liberou as moedas): o documento sai da conta e do aparelho,
     fica só o resumo do que o aluno fez. Quem quiser o arquivo baixa o PDF/Word antes. */
  function finaliza(cod, st, doc) {
    const locais = window.HC_imgLocal?.doDoc(doc) || [];
    st.liberado = true; st.finalizada = true; st.concluida = st.concluida || Date.now();
    st.resumo = { nome: st.nome || 'Documento', tema: st.tema || '', marcas: Object.values(st.marcas || {}).filter(Boolean).length };
    if (guia) st.relatorio = guia.relatorio();
    for (const k of ['doc', 'fontes', 'busca', 'prep', 'paleta', 'releu', 'chamado', 'chamadoEm']) delete st[k];
    salvar(cod, st);
    window.HC_imgLocal?.apagar(locais);
  }
  async function recomeca(view, cod, load, doc) {
    clearTimeout(timers[cod]);
    if (doc) window.HC_imgLocal?.apagar(window.HC_imgLocal.doDoc(doc));
    /* grava um progresso vazio (mais novo que o antigo) aqui e na conta */
    const vazio = { savedAt: Date.now() };
    try { localStorage.setItem(chave(cod), JSON.stringify(vazio)); } catch {}
    if (online()) { try { await sb.from('informatica_progresso').upsert({ user_id: auth.user.id, licao: linha(cod), dados: vazio, updated_at: new Date().toISOString() }); } catch {} }
    open(view, cod, load);
  }
  /* versão positiva do relatório, para o aluno */
  function pontoForte(rel) {
    if (!rel) return '';
    const it = [];
    if (rel.forte) it.push(`<li><b>Seu ponto forte</b><span>${esc(rel.forte)}</span></li>`);
    if (rel.seqMax >= 3) it.push(`<li><b>Melhor sequência</b><span>${rel.seqMax} passos seguidos sem ajuda</span></li>`);
    if (rel.bonus) it.push(`<li><b>Bônus de sequência</b><span>+${fmt(rel.bonus)} moedas</span></li>`);
    return it.length ? `<ul class="pg-forte">${it.join('')}</ul>` : '';
  }
  const moedasCom = (a, st) => fmt((+a.moedas || 0) + (+st.metricas?.bonus || 0));

  /* reabrir depois de finalizada: só o resultado */
  function resultado(view, cod, load, a, st) {
    const CHECK = ROTEIROS[cod]?.check || CHECK_AP01;
    const lista = window.HC_loja?.CATALOGO?.personagens || [];
    const p = lista.find((x) => x.id === st.instrutor);
    const r = st.resumo || {};
    const data = st.concluida ? new Date(st.concluida).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : '';
    document.body.classList.add('pa-on', 'pg-imersivo');
    view.innerHTML = `
      <div class="pa pg pg-final" style="--tint:${a.c}">
        <div class="pg-fundo" aria-hidden="true"><i></i><i></i><i></i></div>
        <header class="pa-top">
          <a class="pa-back" href="#informatica/cursos">${I.back}<span>Atividades práticas</span></a>
          <div class="pa-top-t"><small>Atividade prática · Modo guiado</small><b>${esc(a.curto || a.titulo)}</b></div>
        </header>
        <section class="pg-res">
          ${p ? `<div class="pg-res-fig" style="--a:${p.cores?.[0] || '#7dd3fc'};--b:${p.cores?.[1] || '#2563eb'}"><img src="${esc(p.img)}" alt="" draggable="false"></div>` : ''}
          <div class="pg-res-tx">
            <span class="pg-res-selo">${OK}</span>
            <small>Atividade concluída${data ? ` em ${esc(data)}` : ''}</small>
            <h2>${esc(r.nome || a.titulo)}</h2>
            ${r.tema ? `<p class="pg-res-tema">Tema: <b>${esc(r.tema)}</b></p>` : ''}
            <ul class="pg-res-num">
              <li><img src="${MOEDA}" alt="" draggable="false"><b>${moedasCom(a, st)}</b><span>Moedas HC recebidas</span></li>
              <li><i>${OK}</i><b>${r.marcas || CHECK.length} de ${CHECK.length}</b><span>itens do checklist</span></li>
            </ul>
            ${pontoForte(st.relatorio)}
            <p class="pg-res-nota">${p ? `${esc(p.nome)} foi o seu instrutor. ` : ''}O documento não fica guardado no site depois de concluído: se você baixou o PDF ou o Word, ele está na pasta Downloads.</p>
            <div class="pg-res-b"><button type="button" class="pg-res-banco">Ver no Banco HC</button><button type="button" class="pg-res-denovo">${I.redo}<span>Fazer de novo</span></button></div>
          </div>
        </section>
      </div>`;
    view.querySelector('.pg-res-banco').onclick = () => U.irBanco({ ...a, moedas: (+a.moedas || 0) + (+st.metricas?.bonus || 0) }, load);
    view.querySelector('.pg-res-denovo').onclick = () => { if (confirm('Começar a atividade de novo, do zero? As moedas desta vez já foram recebidas.')) recomeca(view, cod, load); };
    const hash = location.hash;
    const sair = () => { if (location.hash === hash) return; document.body.classList.remove('pa-on', 'pg-imersivo'); removeEventListener('hashchange', sair); };
    addEventListener('hashchange', sair);
  }

  async function open(view, cod, load) {
    const a = U.ativ(cod), R = ROTEIROS[cod];
    if (!a || !R) { location.hash = '#informatica/cursos'; return; }
    const CHECK = R.check;
    const hash = location.hash;
    const avisaPronto = () => window.HC_intro?.end(); /* tira a abertura com o logo (se ela estiver na tela) */
    const lib = U.liberar(view, a);
    if (view.querySelector('.pa-lock')) avisaPronto(); /* pede a senha do professor: a tela de carregamento sai para mostrar */
    if (!(await lib)) return;
    let st;
    try { [st] = await Promise.all([carregar(cod), ...ARQUIVOS.map(load), Promise.all([load('curso/guia/conferir.js'), load('curso/guia/telas.js')]).then(() => load(R.arquivo)), window.HC_loja ? null : load('curso/loja-itens.js').catch(() => {})]); }
    catch { avisaPronto(); view.innerHTML = '<div class="wrap"><p class="me-loading">Não foi possível abrir a atividade. Verifique a internet e tente de novo.</p></div>'; return; }
    if (!view.isConnected || location.hash !== hash) return;
    guia?.parar(); guia = null; ed?.destruir(); ed = null;
    window.scrollTo(0, 0);
    /* já finalizada: só o resultado (progresso antigo com as moedas liberadas também é finalizado agora) */
    if (st.liberado) {
      if (!st.finalizada) finaliza(cod, st, st.doc);
      resultado(view, cod, load, a, st); avisaPronto(); return;
    }
    document.body.classList.add('pa-on', 'pg-imersivo');

    view.innerHTML = `
      <div class="pa pg" style="--tint:${a.c}">
        <div class="pg-fundo" aria-hidden="true"><i></i><i></i><i></i></div>
        <header class="pa-top">
          <a class="pa-back" href="#informatica/cursos">${I.back}<span>Atividades práticas</span></a>
          <div class="pa-top-t"><small>Atividade prática · Modo guiado</small><b>${esc(a.curto || a.titulo)}</b></div>
          <button type="button" class="pg-reset" data-reset title="Apagar tudo e começar de novo">${I.redo}<span>Recomeçar</span></button>
          <span class="pa-top-coin" title="${fmt(a.moedas)} moedas HC pela conclusão"><img src="${MOEDA}" alt="" draggable="false">${fmt(a.moedas)}</span>
        </header>
        <div class="pg-barra"></div>
        <div class="pg-aulawrap">
          <aside class="pg-instrutor"><div class="pg-inst-fig" aria-hidden="true"></div><div class="pg-inst-fala"></div></aside>
          <section class="pg-aula" id="pg-aula" aria-live="polite"></section>
        </div>
        <div class="pg-grid">
          <main class="pg-ed" id="pg-editor"></main>
          <aside class="pg-lado">
            <div class="pg-lado-instrutor"></div>
            <section class="pg-card pg-check" aria-label="Checklist">
              <header><b>Checklist</b><span class="pg-check-n"></span></header>
              <ul>${CHECK.map(([k, t]) => `<li data-k="${k}"><i>${OK}</i><span>${t}</span></li>`).join('')}</ul>
            </section>
            <section class="pg-card pg-pesq" id="pg-pesq" aria-label="Pesquisar"${R.pesquisar === false ? ' style="display:none"' : ''}></section>
          </aside>
        </div>
        <div class="pg-reli-w"><button type="button" class="pg-reli">${OK}<span>Terminei de reler</span></button></div>
        <button type="button" class="pg-volta-fim">${I.back}<span>Voltar para a conclusão</span></button>
      </div>`;
    const $ = (s) => view.querySelector(s);
    st.marcas = st.marcas || {};
    const pintaCheck = (nova) => {
      let n = 0;
      view.querySelectorAll('.pg-check li').forEach((li) => {
        const on = !!st.marcas[li.dataset.k]; if (on) n++;
        li.classList.toggle('on', on);
        if (li.dataset.k === nova) { li.classList.remove('novo'); void li.offsetWidth; li.classList.add('novo'); }
      });
      $('.pg-check-n').textContent = `${n} de ${CHECK.length}`;
      $('.pg-check').classList.toggle('tudo', n === CHECK.length);
    };
    pintaCheck();

    const grava = () => {
      if (!ed || st.finalizada) return;
      st.nome = ed.nome(); st.doc = ed.json(); st.fontes = painel.fontes();
      salvar(cod, st, (t) => ed?.salvo(t));
    };
    /* painel Pesquisar */
    const painel = HC_pesquisar.criar($('#pg-pesq'), {
      busca: st.busca || '',
      fontes: st.fontes || [],
      metaFontes: 3,
      aoMudarFontes: () => { grava(); guia?.checar(); },
      aoEscolherImagem: (d) => { ed?.inserirImagem(d); },
      aoCarregar: () => { st.busca = painel.raiz.querySelector('[data-guia="busca"]').value; guia?.checar(); },
      aoTentarCopiar: () => guia?.dizer('Aqui não dá para copiar. Leia, entenda e escreva com as suas palavras!', 'dica'),
      aoInserirFontes: (fs) => {
        if (!ed) return;
        if (fs.length < 3) { guia?.dizer('Anote 3 fontes primeiro.', 'dica'); return; }
        ed.inserirFontes(fs); guia?.checar();
      },
    });
    /* depois de recarregar, busca de novo o texto das fontes anotadas (para conferir cópia) */
    if ((st.fontes || []).length) painel.relerFontes();
    /* editor HC Texto */
    ed = await HC_texto.criar($('#pg-editor'), {
      conteudo: st.doc || '<p></p>',
      nome: st.nome,
      minhasCores: st.paleta?.cores,
      aoMudar: () => { grava(); guia?.checar(); },
      aoAviso: (t) => guia?.dizer(t, 'dica'),
      aoColarGrande: () => guia?.dizer('Escreva com as suas palavras! Resumir é diferente de copiar.', 'dica'),
      aoPedirImagem: () => { painel.aba('imagens'); painel.raiz.querySelector('[data-guia="busca"]').focus(); },
      aoInserirImagem: () => guia?.checar(),
    });
    if (!ed || !view.isConnected || location.hash !== hash) return;

    $('[data-reset]').addEventListener('click', async () => {
      if (!confirm('Apagar o documento e começar a atividade do zero?')) return;
      const doc = ed?.json();
      guia?.parar(); guia = null; ed?.destruir(); ed = null;
      removeEventListener('hashchange', sair);
      recomeca(view, cod, load, doc);
    });

    /* mini-aulas: cada passo com "tela" mostra a tela animada no lugar do editor */
    const raizPg = $('.pg'), aulaBox = $('#pg-aula');
    const aula = { ok: false };
    const valor = (k, v) => {
      st[k] = v;
      if (k === 'tema') { st.busca = v; painel.setBusca(v); }
      if (k === 'paleta') ed?.setMinhasCores(v?.cores);
      grava();
    };
    /* botões da tela de conclusão */
    const acaoFim = async (qual, b) => {
      if (qual === 'ver-documento') { raizPg.classList.remove('modo-aula'); raizPg.classList.add('vendo-doc'); window.scrollTo(0, 0); return; }
      if (qual === 'baixar-pdf' || qual === 'baixar-word') {
        if (!ed || b.classList.contains('carregando')) return;
        const txt = b.querySelector('span'), antes = txt.textContent;
        b.classList.add('carregando'); txt.textContent = 'Preparando…';
        try {
          await load('curso/hctexto/exportar.js');
          await window.HC_exportar[qual === 'baixar-pdf' ? 'pdf' : 'word'](ed.json(), ed.nome(), { fontes: painel.fontes() });
          typeof toast === 'function' && toast('Arquivo baixado! Veja na pasta Downloads.');
        } catch (e) {
          console.error('HC exportar:', e);
          typeof toast === 'function' && toast('Não foi possível baixar. Verifique a internet e tente de novo.');
        } finally { b.classList.remove('carregando'); txt.textContent = antes; }
        return;
      }
      if (qual === 'liberar-moedas') {
        if (!st.liberado && !(await pedeSenha())) return;
        st.nome = ed?.nome() || st.nome;
        const doc = ed?.json();
        finaliza(cod, st, doc);
        guia?.checar();
        b.querySelector('span').textContent = 'Moedas liberadas! Ir ao Banco HC';
        U.irBanco({ ...a, moedas: (+a.moedas || 0) + (+st.metricas?.bonus || 0) }, load);
      }
    };
    $('.pg-volta-fim').addEventListener('click', () => { raizPg.classList.remove('vendo-doc'); raizPg.classList.add('modo-aula'); window.scrollTo(0, 0); });
    $('.pg-reli').addEventListener('click', () => { st.releu = true; grava(); guia?.checar(); });
    const antes = (P) => {
      const temTela = !!P.tela;
      raizPg.classList.toggle('modo-aula', temTela);
      raizPg.classList.remove('vendo-doc');
      raizPg.dataset.passo = P.id;
      ed?.folha.classList.toggle('mostrar-alcas', !!P.alcas);
      aula.ok = false;
      if (!temTela) { aulaBox.textContent = ''; return; }
      const tela = P.tela.tipo === 'temas' ? { ...P.tela, atual: st.tema }
        : P.tela.tipo === 'fim' ? { ...P.tela, liberado: st.liberado, relatorio: guia?.relatorio(), moedas: moedasCom(a, st), bonus: +st.metricas?.bonus || 0 }
        : P.tela;
      HC_telas.mostrar(aulaBox, tela, {
        pronto: () => { aula.ok = true; guia?.checar(); },
        dica: (t) => guia?.dizer(t, 'dica'),
        erro: (t) => (guia?.erro ? guia.erro(t) : guia?.dizer(t, 'dica')),
        valor,
        acao: acaoFim,
      });
      window.scrollTo(0, 0);
    };

    /* instrutor: um personagem da Loja sorteado (fica o mesmo até recomeçar) */
    const lista = window.HC_loja?.CATALOGO?.personagens || [];
    let instrutor = lista.find((p) => p.id === st.instrutor);
    if (!instrutor && lista.length) { instrutor = lista[Math.floor(Math.random() * lista.length)]; st.instrutor = instrutor.id; }
    /* enquadramento do rosto no balão: [posição do topo %, largura %, centro horizontal % (opcional)] para quem tem o rosto mais abaixo na foto */
    const ROSTO = { 'p-diretor': [6, 250], 'p-nova': [-50, 250, 30], 'p-kai-lenda': [-8, 250], 'p-renan': [-30, 230] };
    if (instrutor) instrutor = { ...instrutor, rosto: ROSTO[instrutor.id] };
    /* widget do instrutor nas mini-aulas: o personagem inteiro, com o nome, e a fala logo abaixo */
    if (instrutor) {
      const RAR = { raro: 'Raro', epico: 'Épico', lenda: 'Lendário' };
      const fig = $('.pg-inst-fig');
      fig.style.setProperty('--a', instrutor.cores?.[0] || '#7dd3fc'); fig.style.setProperty('--b', instrutor.cores?.[1] || '#2563eb');
      fig.innerHTML = `<i class="pg-inst-luz"></i><img src="${instrutor.img}" alt="" draggable="false">
        <div class="pg-inst-id"><small>Seu instrutor${RAR[instrutor.raridade] ? ` · ${RAR[instrutor.raridade]}` : ''}</small><b></b></div>`;
      fig.querySelector('b').textContent = instrutor.nome;
    }
    const humorFig = (m, pose) => {
      const fig = $('.pg-inst-fig'); if (!fig) return;
      fig.dataset.humor = m;
      const img = fig.querySelector('img'); if (img && pose && img.getAttribute('src') !== pose) img.src = pose;
    };
    const ultimaVez = +st.savedAt || 0;
    /* o guia: retoma de onde parou */
    guia = HC_guia.iniciar({
      roteiro: R.id,
      ctx: { ed, painel, st, aula, aluno: U.nome().split(/\s+/).slice(0, 2).join(' ') || 'Aluno' },
      antes,
      barraEm: $('.pg-barra'),
      cor: '#3b82f6',
      logo: 'assets/icons/logo-hc.webp',
      instrutor,
      margemTopo: 12,
      rolagem: () => $('.hc-mesa'), /* a folha rola sozinha: o cursor acompanha */
      /* o instrutor fica num lugar só dele: num widget ao lado da tela nas mini-aulas (em cima dela, em tela estreita) e no alto da coluna da direita no editor
         (em tela estreita, a coluna vai para baixo do editor: aí o balão flutua perto do passo) */
      balaoEm: (P) => (P.tela ? $('.pg-inst-fala') : innerWidth > 1100 ? $('.pg-lado-instrutor') : null),
      nomeAluno: U.nome().split(/\s+/).slice(0, 2).join(' ') || 'Aluno',
      inicio: st.passo,
      chamado: st.chamado,
      chamadoEm: st.chamadoEm,
      metricas: st.metricas,
      ultimaVez,
      teste: typeof isAdmin === 'function' && isAdmin(),
      bonusPorSequencia: 10, bonusMax: 100,
      aoHumor: humorFig,
      aoMudar: (g) => { st.passo = g.passo; st.chamado = g.chamado; st.chamadoEm = g.chamadoEm; st.metricas = g.metricas; st.relatorio = g.relatorio; grava(); },
      aoMarcar: (k) => { if (st.marcas[k]) return; st.marcas[k] = true; pintaCheck(k); grava(); },
      aoTerminar: () => {},
    });
    avisaPronto();
    const sair = () => {
      if (location.hash === hash) return;
      guia?.parar(); guia = null; ed?.destruir(); ed = null;
      document.body.classList.remove('pa-on', 'pg-imersivo');
      removeEventListener('hashchange', sair);
    };
    addEventListener('hashchange', sair);
  }

  window.HC_guiado = { open };
})();
