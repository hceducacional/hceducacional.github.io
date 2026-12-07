/* =========================================================
   HC TEXTO — o editor de texto da plataforma (TipTap)
   Nome do arquivo, barra de ferramentas (ícones Lucide) e a folha branca.
   Cada controle tem um data-guia fixo para o cursor-guia encontrar:
     nome-arquivo · fonte · tamanho · negrito · italico · sublinhado · cor (cor-<nome>)
     realce (realce-<nome>, realce-nenhum) · alinhar-esquerda/centro/direita/justificar
     lista · lista-numerada · tabela · linha-mais · linha-menos · coluna-mais · coluna-menos · tabela-excluir · imagem · desfazer · refazer
     folha (a área de escrever) · figura · alca (alça de redimensionar) · legenda
   Uso:
     const ed = await HC_texto.criar(caixa, { conteudo, nome, aoMudar, aoColarGrande, aoPedirImagem });
     ed.editor (TipTap), ed.json(), ed.nome(), ed.inserirImagem({ src, titulo, credito, link }), ed.destruir()
   O TipTap (curso/vendor/tiptap.js) só é baixado quando o editor abre.
   ========================================================= */
(() => {
  if (window.HC_texto) return;

  /* ---------- imagens coladas de fora (Google, outro site, arquivo do computador) ----------
     Ficam só neste aparelho (IndexedDB do navegador), nunca vão para o servidor do site.
     No documento entra só a marca "hcimg:<id>"; a imagem aparece daqui, entra no PDF/Word daqui
     e é apagada quando a atividade é finalizada (ou recomeçada). */
  const HC_imgLocal = window.HC_imgLocal || (() => {
    let dbP = null;
    const db = () => (dbP ||= new Promise((ok, erro) => {
      const r = indexedDB.open('hc-imagens-coladas', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('img');
      r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
    }));
    const tx = async (modo, f) => { const d = await db(); return new Promise((ok, erro) => { const t = d.transaction('img', modo); const r = f(t.objectStore('img')); t.oncomplete = () => ok(r?.result); t.onerror = () => erro(t.error); }); };
    const urls = new Map();
    const ehLocal = (src) => typeof src === 'string' && src.startsWith('hcimg:');
    return {
      ehLocal,
      async guardar(blob) {
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
        await tx('readwrite', (os) => os.put(blob, id));
        return `hcimg:${id}`;
      },
      async blob(src) { return ehLocal(src) ? (await tx('readonly', (os) => os.get(src.slice(6)))) || null : null; },
      async url(src) {
        if (urls.has(src)) return urls.get(src);
        const b = await this.blob(src); if (!b) return '';
        const u = URL.createObjectURL(b); urls.set(src, u); return u;
      },
      async apagar(srcs) { for (const s of srcs.filter(ehLocal)) { try { await tx('readwrite', (os) => os.delete(s.slice(6))); } catch {} const u = urls.get(s); if (u) URL.revokeObjectURL(u); urls.delete(s); } },
      /* as marcas hcimg: que um documento (JSON do editor) usa */
      doDoc(doc) { const out = []; const anda = (n) => { if (n?.type === 'figura' && ehLocal(n.attrs?.src)) out.push(n.attrs.src); (n?.content || []).forEach(anda); }; anda(doc); return out; },
    };
  })();
  window.HC_imgLocal = HC_imgLocal;
  /* imagem colada: no máximo 1600 px, em JPEG (fica leve no aparelho e no PDF/Word) */
  async function preparaColada(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/jpeg', 0.88));
  }
  const SVG = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  /* ícones Lucide (ISC) */
  const IC = {
    doc: SVG('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>'),
    bold: SVG('<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>', 2.4),
    italic: SVG('<path d="M19 4h-9M14 20H5M15 4 9 20"/>'),
    underline: SVG('<path d="M6 4v6a6 6 0 0 0 12 0V4M4 20h16"/>'),
    color: SVG('<path d="m6 16 6-12 6 12M8 12h8"/>'),
    mark: SVG('<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>'),
    left: SVG('<path d="M15 12H3M17 18H3M21 6H3"/>'),
    center: SVG('<path d="M17 12H7M19 18H5M21 6H3"/>'),
    right: SVG('<path d="M21 12H9M21 18H7M21 6H3"/>'),
    justify: SVG('<path d="M3 12h18M3 18h18M3 6h18"/>'),
    list: SVG('<path d="M3 12h.01M3 18h.01M3 6h.01M8 12h13M8 18h13M8 6h13"/>', 2.2),
    ordered: SVG('<path d="M10 12h11M10 18h11M10 6h11M4 10h2M4 6h1v4M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>'),
    table: SVG('<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18"/>'),
    image: SVG('<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>'),
    undo: SVG('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    redo: SVG('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
    plus: SVG('<path d="M5 12h14M12 5v14"/>', 2.4),
    minus: SVG('<path d="M5 12h14"/>', 2.4),
    trash: SVG('<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
    down: SVG('<path d="m6 9 6 6 6-6"/>', 2.4),
    check: SVG('<path d="M20 6 9 17l-5-5"/>', 2.6),
  };
  const FONTES = ['Arial', 'Verdana', 'Trebuchet MS', 'Georgia', 'Times New Roman', 'Courier New', 'Comic Sans MS'];
  const TAMANHOS = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 48];
  const CORES = [['preto', '#000000'], ['vermelho', '#dc2626'], ['laranja', '#ea580c'], ['amarelo', '#ca8a04'], ['verde', '#16a34a'], ['turquesa', '#0891b2'],
    ['azul', '#2563eb'], ['roxo', '#7c3aed'], ['rosa', '#db2777'], ['marrom', '#92400e'], ['cinza', '#64748b'], ['azul-escuro', '#1e3a8a']];
  const REALCES = [['amarelo', '#fef08a'], ['verde', '#bbf7d0'], ['azul', '#bfdbfe'], ['rosa', '#fbcfe8'], ['laranja', '#fed7aa']];
  const TAM_PADRAO = 12;

  let TT = null;
  const carregarTipTap = () => TT ||= import(new URL(`curso/vendor/tiptap.js?v=${window.HC_V || ''}`, location.href).href).catch((e) => { TT = null; throw e; });

  /* ---------- extensões próprias ---------- */
  function extensoes(T) {
    const { Extension, Node } = T;
    /* tamanho da letra em pt, guardado no textStyle */
    const TamanhoFonte = Extension.create({
      name: 'tamanhoFonte',
      addGlobalAttributes() {
        return [{ types: ['textStyle'], attributes: { fontSize: {
          default: null,
          parseHTML: (el) => el.style.fontSize || null,
          renderHTML: (a) => (a.fontSize ? { style: `font-size:${a.fontSize}` } : {}),
        } } }];
      },
      addCommands() {
        return {
          setFontSize: (s) => ({ chain }) => chain().setMark('textStyle', { fontSize: s }).run(),
          unsetFontSize: () => ({ chain }) => chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
        };
      },
    });

    /* imagem com legenda embaixo e alças nos cantos para redimensionar */
    const Figura = Node.create({
      name: 'figura', group: 'block', content: 'inline*', draggable: false, /* arrastável impedia selecionar o texto da legenda */ isolating: true, defining: true,
      addAttributes() {
        return { src: { default: null }, largura: { default: 60 }, titulo: { default: '' }, credito: { default: '' }, link: { default: '' } };
      },
      parseHTML() {
        return [{ tag: 'figure[data-hc-fig]', contentElement: 'figcaption', getAttrs: (el) => ({
          src: el.querySelector('img')?.getAttribute('src'), largura: +el.dataset.largura || 60,
          titulo: el.dataset.titulo || '', credito: el.dataset.credito || '', link: el.dataset.link || '' }) }];
      },
      renderHTML({ node }) {
        const a = node.attrs;
        return ['figure', { 'data-hc-fig': '', 'data-largura': a.largura, 'data-titulo': a.titulo, 'data-credito': a.credito, 'data-link': a.link, style: `width:${a.largura}%` },
          ['img', { src: a.src, alt: a.titulo }], ['figcaption', 0]];
      },
      addNodeView() {
        return ({ node, getPos, editor }) => {
          let atual = node;
          const dom = document.createElement('figure');
          dom.className = 'hc-fig'; dom.dataset.guia = 'figura';
          const box = document.createElement('div'); box.className = 'hc-fig-img'; box.contentEditable = 'false';
          const img = document.createElement('img'); img.draggable = false; img.alt = node.attrs.titulo || '';
          box.append(img);
          for (const c of ['nw', 'ne', 'sw', 'se']) { const h = document.createElement('span'); h.className = 'hc-alca'; h.dataset.c = c; h.dataset.guia = c === 'se' ? 'alca' : `alca-${c}`; box.append(h); }
          const cap = document.createElement('figcaption'); cap.className = 'hc-fig-cap'; cap.dataset.guia = 'legenda';
          dom.append(box, cap);
          const pinta = () => {
            const src = atual.attrs.src || '';
            if (HC_imgLocal.ehLocal(src)) {
              if (img.dataset.src !== src) { img.dataset.src = src; img.removeAttribute('src'); HC_imgLocal.url(src).then((u) => { if (img.dataset.src === src) { if (u) img.src = u; else dom.classList.add('sem-img'); } }); }
            } else { img.dataset.src = src; img.src = src; }
            dom.style.width = `${atual.attrs.largura}%`;
            cap.classList.toggle('vazia', atual.content.size === 0);
          };
          pinta();
          /* alças: arrasta e a largura muda junto; grava ao soltar */
          box.addEventListener('pointerdown', (e) => {
            const h = e.target.closest('.hc-alca'); if (!h || !editor.isEditable) return;
            e.preventDefault(); e.stopPropagation();
            const pe = dom.parentElement, cs = getComputedStyle(pe);
            const pagina = (pe.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) || 1, w0 = dom.offsetWidth, x0 = e.clientX;
            const lado = h.dataset.c.endsWith('e') ? 1 : -1;
            let pct = atual.attrs.largura;
            dom.classList.add('mexendo'); h.setPointerCapture(e.pointerId);
            const mv = (ev) => { pct = Math.round(Math.max(15, Math.min(100, ((w0 + (ev.clientX - x0) * lado * 2) / pagina) * 100))); dom.style.width = `${pct}%`; };
            const up = () => {
              h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
              dom.classList.remove('mexendo');
              const p = typeof getPos === 'function' ? getPos() : null;
              if (p != null && pct !== atual.attrs.largura) editor.view.dispatch(editor.state.tr.setNodeMarkup(p, undefined, { ...atual.attrs, largura: pct }));
            };
            h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
          });
          /* clicar na imagem seleciona a figura (mostra as alças) */
          img.addEventListener('mousedown', (e) => {
            e.preventDefault();
            const p = getPos(); if (p == null) return;
            editor.view.dispatch(editor.state.tr.setSelection(T.NodeSelection.create(editor.state.doc, p)));
            editor.view.focus();
          });
          return {
            dom, contentDOM: cap,
            update: (n) => { if (n.type !== atual.type) return false; atual = n; pinta(); return true; },
            selectNode: () => dom.classList.add('sel'),
            deselectNode: () => dom.classList.remove('sel'),
            stopEvent: (e) => !!(e.target instanceof Element && e.target.closest('.hc-alca')),
            ignoreMutation: (m) => m.type !== 'selection' && !cap.contains(m.target),
          };
        };
      },
    });
    return { TamanhoFonte, Figura };
  }

  /* ---------- a barra de ferramentas ---------- */
  const bt = (guia, ic, titulo, extra = '') => `<button type="button" class="hc-b" data-guia="${guia}" title="${titulo}" aria-label="${titulo}" ${extra}>${ic}</button>`;
  const barraHTML = () => `
    <div class="hc-g">
      ${bt('desfazer', IC.undo, 'Desfazer (Ctrl+Z)')}${bt('refazer', IC.redo, 'Refazer (Ctrl+Y)')}
    </div>
    <div class="hc-g">
      <label class="hc-sel hc-sel-fonte" title="Fonte"><select data-guia="fonte" aria-label="Fonte">${FONTES.map((f) => `<option value="${f}" style="font-family:'${f}'">${f}</option>`).join('')}</select>${IC.down}</label>
      <label class="hc-sel hc-sel-tam" title="Tamanho da letra"><select data-guia="tamanho" aria-label="Tamanho da letra">${TAMANHOS.map((t) => `<option value="${t}">${t}</option>`).join('')}</select>${IC.down}</label>
    </div>
    <div class="hc-g">
      ${bt('negrito', IC.bold, 'Negrito (Ctrl+B)')}${bt('italico', IC.italic, 'Itálico (Ctrl+I)')}${bt('sublinhado', IC.underline, 'Sublinhado (Ctrl+U)')}
      <span class="hc-pop-w">${bt('cor', `${IC.color}<i class="hc-cor-barra"></i>`, 'Cor do texto', 'aria-haspopup="true"')}
        <span class="hc-pop" data-pop="cor" role="menu"><span class="hc-minhas"></span><b>Cor do texto</b><span class="hc-pal">${CORES.map(([n, c]) => `<button type="button" data-guia="cor-${n}" data-cor="${c}" title="${n}" style="--c:${c}"></button>`).join('')}</span></span></span>
      <span class="hc-pop-w">${bt('realce', `${IC.mark}<i class="hc-realce-barra"></i>`, 'Realce (marca-texto)', 'aria-haspopup="true"')}
        <span class="hc-pop" data-pop="realce" role="menu"><b>Marca-texto</b><span class="hc-pal">${REALCES.map(([n, c]) => `<button type="button" data-guia="realce-${n}" data-realce="${c}" title="${n}" style="--c:${c}"></button>`).join('')}</span>
        <button type="button" class="hc-pop-sem" data-guia="realce-nenhum" data-realce="">Sem realce</button></span></span>
    </div>
    <div class="hc-g">
      ${bt('alinhar-esquerda', IC.left, 'Alinhar à esquerda')}${bt('alinhar-centro', IC.center, 'Centralizar')}${bt('alinhar-direita', IC.right, 'Alinhar à direita')}${bt('alinhar-justificar', IC.justify, 'Justificar')}
    </div>
    <div class="hc-g">
      ${bt('lista', IC.list, 'Lista com marcadores')}${bt('lista-numerada', IC.ordered, 'Lista numerada')}${bt('tabela', IC.table, 'Inserir tabela')}${bt('imagem', IC.image, 'Inserir imagem')}
    </div>
    <div class="hc-g hc-g-tab">
      <button type="button" class="hc-b hc-bt" data-guia="linha-mais" title="Adicionar linha">${IC.plus}<span>Linha</span></button>
      <button type="button" class="hc-b hc-bt" data-guia="linha-menos" title="Remover linha">${IC.minus}<span>Linha</span></button>
      <button type="button" class="hc-b hc-bt" data-guia="coluna-mais" title="Adicionar coluna">${IC.plus}<span>Coluna</span></button>
      <button type="button" class="hc-b hc-bt" data-guia="coluna-menos" title="Remover coluna">${IC.minus}<span>Coluna</span></button>
      ${bt('tabela-excluir', IC.trash, 'Excluir tabela')}
    </div>`;

  /* ---------- leitura do documento (o roteiro usa para conferir cada passo) ----------
     Cada bloco: { tipo, texto, pos, alinhar, tamMin, tamMax, negrito, italico, cores[], realces[], fontes[],
                   itens (lista e lista numerada), linhas/colunas/cabecalho/celulas/preenchidas (tabela), legenda/italicoLegenda/largura (figura) } */
  const PRETO = /^(#000(000)?|black|rgb\(0, ?0, ?0\))$/i;
  function corrida(no) {
    const r = { tamMin: Infinity, tamMax: 0, negrito: true, italico: true, cores: new Set(), realces: new Set(), fontes: new Set(), temTexto: false };
    no.descendants((n) => {
      if (!n.isText || !n.text.trim()) return;
      r.temTexto = true;
      const ts = n.marks.find((m) => m.type.name === 'textStyle')?.attrs || {};
      const tam = parseFloat(ts.fontSize) || TAM_PADRAO;
      r.tamMin = Math.min(r.tamMin, tam); r.tamMax = Math.max(r.tamMax, tam);
      if (!n.marks.some((m) => m.type.name === 'bold')) r.negrito = false;
      if (!n.marks.some((m) => m.type.name === 'italic')) r.italico = false;
      r.cores.add(ts.color && !PRETO.test(ts.color) ? ts.color.toLowerCase() : 'preto');
      r.fontes.add(ts.fontFamily || 'Arial');
      const h = n.marks.find((m) => m.type.name === 'highlight');
      if (h) r.realces.add(String(h.attrs.color || '#fef08a').toLowerCase());
    });
    if (!r.temTexto) { r.tamMin = r.tamMax = TAM_PADRAO; r.negrito = r.italico = false; }
    return { ...r, cores: [...r.cores], realces: [...r.realces], fontes: [...r.fontes] };
  }
  function analisar(ed) {
    const blocos = [];
    ed.state.doc.forEach((n, pos) => {
      const b = { tipo: n.type.name, no: n, pos, texto: n.textContent.trim(), alinhar: n.attrs.textAlign || 'left', ...corrida(n) };
      b.colorido = b.temTexto && !b.cores.includes('preto');
      if (b.tipo === 'bulletList' || b.tipo === 'orderedList') b.itens = [...Array(n.childCount)].map((_, i) => n.child(i).textContent.trim()).filter(Boolean).length;
      if (b.tipo === 'table') {
        b.linhas = n.childCount; b.colunas = n.firstChild?.childCount || 0;
        b.cabecalho = n.firstChild ? [...Array(n.firstChild.childCount)].map((_, i) => n.firstChild.child(i).textContent.trim()) : [];
        b.celulas = [...Array(n.childCount)].map((_, i) => { const l = n.child(i); return [...Array(l.childCount)].map((__, j) => l.child(j).textContent.trim()); });
        b.preenchidas = [...Array(Math.max(0, n.childCount - 1))].filter((_, i) => { const l = n.child(i + 1); return [...Array(l.childCount)].every((__, j) => l.child(j).textContent.trim()); }).length;
      }
      if (b.tipo === 'figura') { b.legenda = n.textContent.trim(); b.italicoLegenda = b.temTexto && b.italico; b.largura = n.attrs.largura; b.credito = n.attrs.credito; }
      blocos.push(b);
    });
    return blocos;
  }

  /* ---------- criar o editor ---------- */
  async function criar(caixa, o = {}) {
    caixa.innerHTML = `
      <div class="hc-ed">
        <div class="hc-top">
          <span class="hc-top-ic">${IC.doc}</span>
          <div class="hc-top-nome"><small>HC Texto</small><input class="hc-nome" data-guia="nome-arquivo" aria-label="Nome do arquivo" spellcheck="false" autocomplete="off" maxlength="80"></div>
          <span class="hc-salvo" aria-live="polite"></span>
        </div>
        <div class="hc-tb" role="toolbar" aria-label="Ferramentas">${barraHTML()}</div>
        <div class="hc-mesa"><div class="hc-folha-w"><p class="hc-carregando">Abrindo o HC Texto…</p></div></div>
      </div>`;
    const raiz = caixa.querySelector('.hc-ed'), tb = raiz.querySelector('.hc-tb'), nomeIn = raiz.querySelector('.hc-nome'), salvoEl = raiz.querySelector('.hc-salvo');
    const folhaW = raiz.querySelector('.hc-folha-w');
    nomeIn.value = o.nome || 'Documento sem título';
    const T = await carregarTipTap();
    if (!caixa.isConnected) return null;
    folhaW.textContent = '';
    const { TamanhoFonte, Figura } = extensoes(T);

    let mudouT = 0;
    const editor = new T.Editor({
      element: folhaW,
      extensions: [
        T.StarterKit.configure({ heading: false, codeBlock: false, code: false, blockquote: false, horizontalRule: false, strike: false, dropcursor: { color: '#3b82f6', width: 3 } }),
        T.TextStyle, T.Color, T.FontFamily, TamanhoFonte, T.Underline,
        T.Highlight.configure({ multicolor: true }),
        T.TextAlign.configure({ types: ['paragraph'], alignments: ['left', 'center', 'right', 'justify'] }),
        T.Table.configure({ resizable: false }), T.TableRow, T.TableHeader, T.TableCell,
        T.Placeholder.configure({ placeholder: ({ node }) => (node.type.name === 'paragraph' ? 'Comece a escrever aqui…' : '') , showOnlyCurrent: true }),
        Figura,
      ],
      content: o.conteudo || '<p></p>',
      editorProps: {
        attributes: { class: 'hc-folha', 'data-guia': 'folha', spellcheck: 'false', 'aria-label': 'Folha do documento' },
        /* imagem arrastada do painel Pesquisar, ou um arquivo de imagem arrastado do computador */
        handleDrop(view, ev) {
          const raw = ev.dataTransfer?.getData('application/x-hc-img');
          const arqs = [...(ev.dataTransfer?.files || [])].filter((f) => f.type.startsWith('image/'));
          if (!raw && arqs.length) {
            ev.preventDefault();
            const p = view.posAtCoords({ left: ev.clientX, top: ev.clientY });
            colarImagens(arqs, p ? p.pos : null);
            return true;
          }
          if (!raw) return false;
          ev.preventDefault();
          let d; try { d = JSON.parse(raw); } catch { return true; }
          const p = view.posAtCoords({ left: ev.clientX, top: ev.clientY });
          inserirImagem(d, p ? p.pos : null);
          return true;
        },
        handlePaste(view, ev) {
          /* imagem copiada de outro lugar ("Copiar imagem" no Google, print da tela...) */
          const arqs = [...(ev.clipboardData?.items || [])].filter((it) => it.kind === 'file' && it.type.startsWith('image/')).map((it) => it.getAsFile()).filter(Boolean);
          if (arqs.length) { ev.preventDefault(); colarImagens(arqs); return true; }
          const html = ev.clipboardData?.getData('text/html') || '';
          if (/<img\b/i.test(html) && !(ev.clipboardData?.getData('text/plain') || '').trim()) {
            ev.preventDefault();
            o.aoAviso?.('Para trazer uma imagem de outro site, clique nela com o botão direito, escolha “Copiar imagem” e cole aqui.');
            return true;
          }
          const t = ev.clipboardData?.getData('text/plain') || '';
          if (t.trim().length >= 150) setTimeout(() => o.aoColarGrande?.(t), 50);
          return false;
        },
      },
      onUpdate: () => { clearTimeout(mudouT); mudouT = setTimeout(avisa, 250); pintaBarra(); },
      onSelectionUpdate: () => pintaBarra(),
    });
    const ed = editor;
    /* a última seleção do aluno: se ela sumir sem ele clicar ou digitar no texto (o navegador às vezes
       desfaz a seleção quando o mouse sai da folha), os botões de formatar usam essa seleção guardada */
    let guardada = null;
    const esquece = () => { guardada = null; };
    ed.view.dom.addEventListener('mousedown', esquece, true);
    ed.view.dom.addEventListener('keydown', (e) => { if (!/^(Control|Meta|Shift|Alt)$/.test(e.key)) esquece(); }, true);
    ed.on('transaction', ({ transaction: tr }) => {
      const s = ed.state.selection;
      if (!s.empty) guardada = { from: s.from, to: s.to, t: Date.now() };
      else if (tr.docChanged) guardada = null;
    });
    const recupera = () => {
      const s = ed.state.selection;
      if (!s.empty || !guardada || Date.now() - guardada.t > 120000 || guardada.to > ed.state.doc.content.size) return;
      try { ed.commands.setTextSelection({ from: guardada.from, to: guardada.to }); } catch {}
    };
    const FORMATA = /^(negrito|italico|sublinhado|alinhar-|lista|cor-|minha-cor-|realce-)/;
    /* drop de dado próprio: o navegador só solta se o dragover for aceito */
    ed.view.dom.addEventListener('dragover', (e) => { const ts = e.dataTransfer?.types || []; if (ts.includes('application/x-hc-img') || ts.includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });

    function avisa() { o.aoMudar?.(api); }
    nomeIn.addEventListener('input', () => { clearTimeout(mudouT); mudouT = setTimeout(avisa, 250); });
    nomeIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ed.commands.focus('start'); } });
    nomeIn.addEventListener('blur', () => { if (!nomeIn.value.trim()) { nomeIn.value = 'Documento sem título'; avisa(); } });

    /* ---------- ações da barra ---------- */
    const fechaPops = () => tb.querySelectorAll('.hc-pop-w.on').forEach((w) => w.classList.remove('on'));
    tb.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // não perde a seleção do texto
    tb.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const g = b.dataset.guia;
      if (FORMATA.test(g || '')) recupera();
      const c = ed.chain().focus();
      if (b.dataset.cor) { c.setColor(b.dataset.cor).run(); fechaPops(); return; }
      if ('realce' in b.dataset) { (b.dataset.realce ? c.setHighlight({ color: b.dataset.realce }) : c.unsetHighlight()).run(); fechaPops(); return; }
      switch (g) {
        case 'desfazer': c.undo().run(); break;
        case 'refazer': c.redo().run(); break;
        case 'negrito': c.toggleBold().run(); break;
        case 'italico': c.toggleItalic().run(); break;
        case 'sublinhado': c.toggleUnderline().run(); break;
        case 'alinhar-esquerda': c.setTextAlign('left').run(); break;
        case 'alinhar-centro': c.setTextAlign('center').run(); break;
        case 'alinhar-direita': c.setTextAlign('right').run(); break;
        case 'alinhar-justificar': c.setTextAlign('justify').run(); break;
        case 'lista': c.toggleBulletList().run(); break;
        case 'lista-numerada': c.toggleOrderedList().run(); break;
        case 'tabela': c.insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run(); break;
        case 'linha-mais': c.addRowAfter().run(); break;
        case 'linha-menos': c.deleteRow().run(); break;
        case 'coluna-mais': c.addColumnAfter().run(); break;
        case 'coluna-menos': c.deleteColumn().run(); break;
        case 'tabela-excluir': c.deleteTable().run(); break;
        case 'imagem': o.aoPedirImagem?.(); break;
        case 'cor': case 'realce': {
          const w = b.closest('.hc-pop-w'), abre = !w.classList.contains('on');
          fechaPops(); w.classList.toggle('on', abre);
          break;
        }
      }
    });
    document.addEventListener('pointerdown', fora, true);
    function fora(e) { if (!e.target.closest?.('.hc-pop-w')) fechaPops(); }
    tb.querySelector('[data-guia="fonte"]').addEventListener('change', (e) => { recupera(); ed.chain().focus().setFontFamily(e.target.value).run(); });
    tb.querySelector('[data-guia="tamanho"]').addEventListener('change', (e) => { recupera(); ed.chain().focus().setFontSize(`${e.target.value}pt`).run(); });

    /* estado dos botões conforme o texto onde o cursor está */
    let pb = 0;
    function pintaBarra() {
      if (pb) return;
      pb = requestAnimationFrame(() => {
        pb = 0;
        const on = (g, v) => tb.querySelector(`[data-guia="${g}"]`)?.classList.toggle('on', !!v);
        on('negrito', ed.isActive('bold')); on('italico', ed.isActive('italic')); on('sublinhado', ed.isActive('underline'));
        for (const a of ['left', 'center', 'right', 'justify']) on(`alinhar-${{ left: 'esquerda', center: 'centro', right: 'direita', justify: 'justificar' }[a]}`, ed.isActive({ textAlign: a }));
        on('lista', ed.isActive('bulletList')); on('lista-numerada', ed.isActive('orderedList'));
        const ts = ed.getAttributes('textStyle');
        tb.querySelector('[data-guia="fonte"]').value = ts.fontFamily && FONTES.includes(ts.fontFamily) ? ts.fontFamily : 'Arial';
        const tam = parseInt(ts.fontSize, 10) || TAM_PADRAO;
        const sel = tb.querySelector('[data-guia="tamanho"]');
        if (![...sel.options].some((x) => +x.value === tam)) sel.insertAdjacentHTML('beforeend', `<option value="${tam}">${tam}</option>`);
        sel.value = tam;
        tb.querySelector('.hc-cor-barra').style.background = ts.color || '#000';
        tb.querySelector('.hc-realce-barra').style.background = ed.getAttributes('highlight').color || 'transparent';
        raiz.classList.toggle('em-tabela', ed.isActive('table'));
        tb.querySelectorAll('[data-guia="desfazer"]').forEach((b) => { b.disabled = !ed.can().undo(); });
        tb.querySelectorAll('[data-guia="refazer"]').forEach((b) => { b.disabled = !ed.can().redo(); });
      });
    }
    pintaBarra();

    /* imagens coladas ou arrastadas do computador: ficam só neste aparelho */
    async function colarImagens(arqs, pos) {
      for (const f of arqs.slice(0, 3)) {
        try {
          const src = await HC_imgLocal.guardar(await preparaColada(f));
          inserirImagem({ src, titulo: '', credito: 'Imagem da internet, colada pelo aluno', link: '' }, pos);
          pos = null;
        } catch (e) { console.error('HC texto: colar imagem', e); o.aoAviso?.('Não consegui colar essa imagem. Tente outra.'); }
      }
    }

    /* imagem (vinda do painel Pesquisar): entra depois do bloco onde caiu, com legenda vazia */
    function inserirImagem(d, pos) {
      const st = ed.state;
      let p = pos;
      if (p == null) p = st.selection.$to.pos;
      const $p = st.doc.resolve(Math.min(p, st.doc.content.size));
      const depois = $p.depth >= 1 ? $p.after(1) : $p.pos;
      const conteudo = [{ type: 'figura', attrs: { src: d.src, largura: 60, titulo: d.titulo || '', credito: d.credito || '', link: d.link || '' } }];
      if (depois >= st.doc.content.size) conteudo.push({ type: 'paragraph' });
      ed.chain().insertContentAt(depois, conteudo).run();
      /* cursor dentro da legenda, para escrever a frase */
      const fig = ed.state.doc.nodeAt(depois);
      if (fig?.type.name === 'figura') ed.chain().focus().setTextSelection(depois + 1).run();
      o.aoInserirImagem?.(d);
    }

    /* as cores escolhidas na mini-aula aparecem primeiro na paleta */
    function setMinhasCores(cores) {
      const box = tb.querySelector('.hc-minhas');
      box.innerHTML = cores?.length ? `<b>Suas cores</b><span class="hc-pal">${cores.map((c, i) => `<button type="button" data-guia="minha-cor-${i + 1}" data-cor="${c}" title="Sua cor ${i + 1}" style="--c:${c}"></button>`).join('')}</span>` : '';
    }
    setMinhasCores(o.minhasCores);

    /* "Inserir minhas fontes": lista depois do "Fontes:" (ou no fim), com as fontes e os créditos das imagens */
    function inserirFontes(fontes) {
      const st = ed.state;
      const imgs = [];
      st.doc.descendants((n) => { if (n.type.name === 'figura' && (n.attrs.credito || n.attrs.link)) imgs.push(n.attrs); });
      const legivel = (u) => { try { return decodeURI(u || ''); } catch { return u || ''; } };
      const itens = [
        ...fontes.map((f) => `${f.titulo} (Wikipédia): ${legivel(f.url)}`),
        ...imgs.map((a, i) => `Imagem ${i + 1}${a.titulo ? ' – ' + a.titulo : ''}: ${a.credito}${a.link ? ' – ' + legivel(a.link) : ''}`),
      ];
      if (!itens.length) return false;
      let depois = st.doc.content.size;
      st.doc.forEach((n, pos) => { if (/^\s*fontes\s*:?\s*$/i.test(n.textContent)) depois = pos + n.nodeSize; });
      const lista = { type: 'bulletList', content: itens.map((t) => ({ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: t, marks: [{ type: 'textStyle', attrs: { fontSize: '10pt' } }] }] }] })) };
      ed.chain().insertContentAt(depois, lista).focus().run();
      return true;
    }

    const api = {
      editor: ed, raiz, folha: ed.view.dom,
      setMinhasCores, inserirFontes,
      analisar: () => analisar(ed),
      json: () => ed.getJSON(),
      html: () => ed.getHTML(),
      nome: () => nomeIn.value.trim() || 'Documento sem título',
      setNome: (v) => { nomeIn.value = v; },
      inserirImagem,
      salvo: (txt) => { salvoEl.textContent = txt || ''; salvoEl.classList.toggle('on', !!txt); },
      destruir: () => { document.removeEventListener('pointerdown', fora, true); ed.destroy(); },
    };
    return api;
  }

  window.HC_texto = { criar, analisar, carregarTipTap, CORES, REALCES, FONTES, TAMANHOS, TAM_PADRAO };
})();
