/* =========================================================
   PAINEL "PESQUISAR" (substitui o Google dentro do site)
   Aba Textos: busca na Wikipédia em português, lê o artigo no painel
     (sem poder copiar) e "Anotar esta fonte" guarda nome + link.
   Aba Imagens: busca no Wikimedia Commons; a imagem é arrastada (ou clicada)
     para a folha e leva junto o crédito (autor, licença, link).
   APIs públicas, sem chave, com CORS (origin=*).
   data-guia: aba-textos · aba-imagens · busca · buscar · resultado · voltar · anotar · imagem · minhas-fontes
   Uso:
     const p = HC_pesquisar.criar(caixa, { busca, fontes, aoMudarFontes, aoEscolherImagem });
     p.aba('imagens'), p.buscar('texto'), p.fontes(), p.textosLidos()
   ========================================================= */
(() => {
  if (window.HC_pesquisar) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* texto puro de um HTML de fora (DOMParser não carrega imagens nem roda nada) */
  const semTags = (h) => (new DOMParser().parseFromString(String(h || ''), 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
  const SVG = (d, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    lupa: SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    texto: SVG('<path d="M4 7V4h16v3M9 20h6M12 4v16"/>'),
    imagem: SVG('<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>'),
    voltar: SVG('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    anotar: SVG('<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>'),
    ok: SVG('<path d="M20 6 9 17l-5-5"/>', 2.6),
    x: SVG('<path d="M18 6 6 18M6 6l12 12"/>', 2.4),
    link: SVG('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
    mao: SVG('<path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>'),
  };
  const WIKI = 'https://pt.wikipedia.org/w/api.php';
  const COMMONS = 'https://commons.wikimedia.org/w/api.php';
  const qs = (o) => Object.entries({ format: 'json', origin: '*', ...o }).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  async function pega(base, params, ms = 12000) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
    try {
      const r = await fetch(`${base}?${qs(params)}`, { signal: ac.signal });
      if (!r.ok) throw new Error('http ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }

  /* ---------- imagens: mais variadas e mais ligadas ao tema ----------
     1) as fotos dos artigos da Wikipédia sobre o tema (são as mais certeiras);
     2) a busca do Commons com o nome do artigo em inglês (quase tudo no Commons é descrito em inglês);
     3) a busca do Commons com as palavras do aluno.
     Tudo continua vindo da Wikimedia (licença livre e com crédito do autor). */
  const RUIM = /(logo|icon|ícone|icone|flag|bandeira|symbol|símbolo|simbolo|commons-|wikipedia|wiki[a-z]*-logo|disambig|question.?book|ambox|padlock|crystal|nuvola|gnome|portal|signature|assinatura|map[_ ]|locator|mapa[_ ]|stub|edit-|emblem|coat[_ ]of[_ ]arms|brasão|brasao|seal[_ ]of)/i;
  const ehFoto = (t) => /\.(jpe?g|png|webp|tiff?)$/i.test(t) && !RUIM.test(t);
  function paraImagem(p) {
    const ii = p.imageinfo?.[0]; if (!ii?.thumburl) return null;
    if ((ii.width || 999) < 220 || (ii.height || 999) < 160) return null;
    const m = ii.extmetadata || {};
    const autor = semTags(m.Artist?.value) || 'Autor desconhecido';
    const lic = semTags(m.LicenseShortName?.value) || '';
    const titulo = semTags(m.ObjectName?.value) || p.title.replace(/^(Arquivo|Ficheiro|File):/, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ');
    return { chave: p.title.replace(/^(Arquivo|Ficheiro|File):/, ''), src: ii.thumburl, titulo, autor, credito: `${autor}${lic ? ', ' + lic : ''}, via Wikimedia Commons`, link: ii.descriptionurl };
  }
  const II = { prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: 640, iiextmetadatafilter: 'Artist|LicenseShortName|ObjectName' };
  const doCommons = (q, lim = 18) => pega(COMMONS, { action: 'query', generator: 'search', gsrsearch: `${q} filetype:bitmap`, gsrnamespace: 6, gsrlimit: lim, ...II })
    .then((j) => Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index)).catch(() => []);
  async function imagensDe(q) {
    /* os artigos sobre o tema (e o nome deles em inglês) */
    const art = await pega(WIKI, { action: 'query', generator: 'search', gsrsearch: q, gsrlimit: 3, prop: 'langlinks', lllang: 'en', lllimit: 3 })
      .then((j) => Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index)).catch(() => []);
    /* só os artigos que têm a ver com as palavras do aluno (o 1º sempre entra) */
    const sem = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const palavras = sem(q).split(/\W+/).filter((w) => w.length >= 4);
    const titulos = art.filter((p, i) => i === 0 || palavras.some((w) => sem(p.title).includes(w))).map((p) => p.title);
    const ingles = art[0]?.langlinks?.[0]?.['*'];
    const [doArtigo, emIngles, doAluno] = await Promise.all([
      titulos.length ? pega(WIKI, { action: 'query', generator: 'images', titles: titulos.join('|'), gimlimit: 60, ...II })
        .then((j) => Object.values(j.query?.pages || {}).filter((p) => ehFoto(p.title))).catch(() => []) : [],
      ingles && ingles.toLowerCase() !== q.toLowerCase() ? doCommons(ingles, 16) : [],
      doCommons(q, 16),
    ]);
    /* intercala as três listas (começando pelas fotos dos artigos) e tira as repetidas */
    const listas = [doArtigo, emIngles, doAluno].map((l) => l.map(paraImagem).filter((x) => x && !RUIM.test(x.chave)));
    /* no máximo 2 fotos parecidas (mesmo começo de nome, como as fotos de um mesmo evento) */
    const out = [], visto = new Set(), serie = new Map();
    const serieDe = (x) => sem(x.chave).replace(/[^a-z]/g, '').slice(0, 18);
    const poe = (x) => {
      if (!x || visto.has(x.chave)) return; const k = serieDe(x);
      if ((serie.get(k) || 0) >= 2) return;
      visto.add(x.chave); serie.set(k, (serie.get(k) || 0) + 1); out.push(x);
    };
    /* as dos artigos e em inglês primeiro; as da busca do aluno completam */
    for (let k = 0; out.length < 30 && (k < listas[0].length || k < listas[1].length); k++) { poe(listas[0][k]); poe(listas[1][k]); }
    for (const x of listas[2]) { if (out.length >= 30) break; poe(x); }
    return out;
  }

  function criar(caixa, o = {}) {
    let aba = 'textos', fontes = [...(o.fontes || [])], artigo = null, ultimaBusca = { textos: '', imagens: '' }, req = 0;
    const lidos = new Map(); // título → texto do artigo (para conferir se o aluno copiou)
    caixa.innerHTML = `
      <div class="hp">
        <div class="hp-abas" role="tablist">
          <button type="button" role="tab" data-aba="textos" data-guia="aba-textos" aria-selected="true">${IC.texto}<span>Textos</span></button>
          <button type="button" role="tab" data-aba="imagens" data-guia="aba-imagens" aria-selected="false">${IC.imagem}<span>Imagens</span></button>
        </div>
        <form class="hp-busca" role="search">
          <input type="search" data-guia="busca" placeholder="Pesquisar na Wikipédia" aria-label="Pesquisar" autocomplete="off" spellcheck="false">
          <button type="submit" data-guia="buscar" aria-label="Buscar">${IC.lupa}</button>
        </form>
        <div class="hp-corpo" aria-live="polite"></div>
        <div class="hp-fontes" data-guia="minhas-fontes"></div>
      </div>`;
    const raiz = caixa.querySelector('.hp'), corpo = raiz.querySelector('.hp-corpo'), inp = raiz.querySelector('[data-guia="busca"]'), fontesEl = raiz.querySelector('.hp-fontes');
    inp.value = o.busca || '';

    /* ---------- abas (cada aba guarda o que estava aberto) ---------- */
    const guardado = { textos: '', imagens: '' };
    let listaTextos = '';
    function mudaAba(a, primeira) {
      if (!primeira) guardado[aba] = corpo.innerHTML;
      aba = a;
      raiz.querySelectorAll('[data-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.aba === a)));
      raiz.dataset.aba = a;
      inp.placeholder = a === 'textos' ? 'Pesquisar na Wikipédia' : 'Pesquisar imagens';
      if (inp.value.trim() && ultimaBusca[a] !== inp.value.trim() && !primeira) buscar();
      else if (guardado[a]) corpo.innerHTML = guardado[a];
      else vazio();
    }
    raiz.querySelector('.hp-abas').addEventListener('click', (e) => { const b = e.target.closest('[data-aba]'); if (b && b.dataset.aba !== aba) mudaAba(b.dataset.aba); });
    function vazio() {
      corpo.innerHTML = `<div class="hp-vazio">${aba === 'textos' ? IC.texto : IC.imagem}<p>${aba === 'textos' ? 'Digite as <b>palavras-chave</b> do seu tema e aperte Enter.' : 'Busque imagens do seu tema e <b>arraste</b> para a folha.'}</p></div>`;
    }
    const carregando = () => { corpo.innerHTML = `<div class="hp-load">${'<i></i>'.repeat(4)}</div>`; };
    const erro = (msg) => { corpo.innerHTML = `<div class="hp-vazio hp-erro"><p>${msg}</p><button type="button" class="hp-tentar">Tentar de novo</button></div>`; corpo.querySelector('.hp-tentar').onclick = () => buscar(); };

    raiz.querySelector('.hp-busca').addEventListener('submit', (e) => { e.preventDefault(); buscar(); });
    async function buscar(texto) {
      if (texto != null) inp.value = texto;
      const q = inp.value.trim();
      if (!q) { inp.focus(); return; }
      ultimaBusca[aba] = q; artigo = aba === 'textos' ? null : artigo;
      const n = ++req; carregando();
      try {
        if (aba === 'textos') {
          const j = await pega(WIKI, { action: 'query', list: 'search', srsearch: q, srlimit: 10, srprop: 'snippet', utf8: 1 });
          if (n !== req) return;
          const rs = j.query?.search || [];
          if (!rs.length) return erro(`Nada encontrado para “${esc(q)}”. Tente outras palavras-chave.`);
          corpo.innerHTML = `<p class="hp-cont">${rs.length} resultados na Wikipédia</p>
            <ul class="hp-res">${rs.map((r, i) => `<li><button type="button" class="hp-r" data-guia="${i === 0 ? 'resultado' : 'resultado-' + (i + 1)}" data-t="${esc(r.title)}">
              <b>${esc(r.title)}</b><span>${esc(semTags(r.snippet))}…</span>${fontes.some((f) => f.titulo === r.title) ? `<em>${IC.ok}Anotada</em>` : ''}</button></li>`).join('')}</ul>`;
        } else {
          const ps = await imagensDe(q);
          if (n !== req) return;
          if (!ps.length) return erro(`Nenhuma imagem para “${esc(q)}”. Tente outras palavras.`);
          corpo.innerHTML = `<p class="hp-cont">Arraste uma imagem para a folha ${IC.mao}</p>
            <div class="hp-imgs">${ps.map((x, i) => {
              const d = { src: x.src, titulo: x.titulo, credito: x.credito, link: x.link };
              return `<button type="button" class="hp-img" draggable="true" data-guia="${i === 0 ? 'imagem' : 'imagem-' + (i + 1)}" data-img="${esc(JSON.stringify(d))}" title="${esc(x.titulo)} — ${esc(x.autor)}">
                <img src="${esc(x.src)}" alt="${esc(x.titulo)}" loading="lazy" decoding="async" draggable="false"></button>`;
            }).join('')}</div>`;
        }
        if (aba === 'textos') listaTextos = corpo.innerHTML;
        o.aoCarregar?.();
      } catch (e) {
        if (n === req) erro('Não consegui buscar agora. Verifique a internet e tente de novo.');
      }
    }

    /* ---------- abrir um artigo ---------- */
    corpo.addEventListener('click', (e) => {
      const r = e.target.closest('.hp-r'); if (r) return abreArtigo(r.dataset.t);
      if (e.target.closest('[data-guia="voltar"]')) { artigo = null; if (listaTextos) corpo.innerHTML = listaTextos; else if (inp.value.trim()) buscar(); else vazio(); return; }
      if (e.target.closest('[data-guia="anotar"]')) return anotar();
      const im = e.target.closest('.hp-img'); if (im) o.aoEscolherImagem?.(JSON.parse(im.dataset.img));
    });
    async function abreArtigo(titulo) {
      const n = ++req; carregando();
      try {
        const j = await pega(WIKI, { action: 'query', prop: 'extracts|info|pageimages', titles: titulo, redirects: 1, explaintext: 1, exsectionformat: 'wiki', inprop: 'url', pithumbsize: 480 });
        if (n !== req) return;
        const p = Object.values(j.query?.pages || {})[0];
        if (!p || p.missing !== undefined) return erro('Não consegui abrir este artigo.');
        artigo = { titulo: p.title, url: p.fullurl || `https://pt.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`, texto: p.extract || '', img: p.thumbnail?.source || '' };
        lidos.set(artigo.titulo, artigo.texto);
        mostraArtigo(artigo, true);
        o.aoCarregar?.();
      } catch { if (n === req) erro('Não consegui abrir o artigo. Verifique a internet.'); }
    }
    function mostraArtigo(a, rolar) {
      const linhas = a.texto.slice(0, 16000).split('\n').map((l) => l.trim()).filter(Boolean);
      const corpoTxt = linhas.map((l) => {
        const h = /^(=+)\s*(.+?)\s*=+$/.exec(l);
        return h ? `<h4>${esc(h[2])}</h4>` : `<p>${esc(l)}</p>`;
      }).join('');
      const anotada = fontes.some((f) => f.url === a.url);
      corpo.innerHTML = `
        <div class="hp-art">
          <div class="hp-art-top">
            <button type="button" class="hp-voltar" data-guia="voltar">${IC.voltar}<span>Resultados</span></button>
            <button type="button" class="hp-anotar${anotada ? ' on' : ''}" data-guia="anotar">${anotada ? IC.ok : IC.anotar}<span>${anotada ? 'Fonte anotada' : 'Anotar esta fonte'}</span></button>
          </div>
          <article class="hp-ler" aria-label="Artigo: ${esc(a.titulo)}">
            <h3>${esc(a.titulo)}</h3>
            ${a.img ? `<img src="${esc(a.img)}" alt="" draggable="false" loading="lazy">` : ''}
            ${corpoTxt}
            <p class="hp-ler-fonte">Fonte: Wikipédia, a enciclopédia livre.</p>
          </article>
        </div>`;
      if (rolar) corpo.scrollTop = 0;
    }
    /* resumir é diferente de copiar: o texto do painel não pode ser copiado */
    const nega = (e) => { if (e.target.closest?.('.hp-ler, .hp-r')) { e.preventDefault(); } };
    ['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart'].forEach((t) => corpo.addEventListener(t, (e) => {
      if (t === 'dragstart' && e.target.closest?.('.hp-img')) return;
      nega(e);
      if (t === 'copy' && e.target.closest?.('.hp-ler')) o.aoTentarCopiar?.();
    }));

    /* ---------- fontes anotadas ---------- */
    function anotar() {
      if (!artigo) return;
      if (fontes.some((f) => f.url === artigo.url)) return;
      fontes.push({ titulo: artigo.titulo, url: artigo.url });
      mostraArtigo(artigo, false); pintaFontes(true);
      o.aoMudarFontes?.(fontes.slice());
    }
    function pintaFontes(nova) {
      const meta = o.metaFontes || 3;
      fontesEl.innerHTML = `
        <div class="hp-f-top"><b>Minhas fontes</b><span class="${fontes.length >= meta ? 'ok' : ''}">${Math.min(fontes.length, 99)}/${meta}</span></div>
        ${fontes.length ? `<ul>${fontes.map((f, i) => `<li${nova && i === fontes.length - 1 ? ' class="nova"' : ''}>${IC.link}<a href="${esc(f.url)}" data-abre="${i}" title="Abrir aqui para ler de novo">${esc(f.titulo)}</a><button type="button" data-tira="${i}" aria-label="Tirar ${esc(f.titulo)}">${IC.x}</button></li>`).join('')}</ul>`
          : '<p>Abra um artigo e toque em <b>Anotar esta fonte</b>.</p>'}
        ${fontes.length && o.aoInserirFontes ? `<button type="button" class="hp-inserir" data-guia="inserir-fontes">${IC.anotar}<span>Inserir minhas fontes no documento</span></button>` : ''}`;
    }
    fontesEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-guia="inserir-fontes"]')) return o.aoInserirFontes?.(fontes.slice());
      /* clicar numa fonte anotada abre o texto aqui mesmo no painel (não abre outra aba do navegador) */
      const l = e.target.closest('[data-abre]');
      if (l) { e.preventDefault(); const f = fontes[+l.dataset.abre]; if (!f) return; if (aba !== 'textos') mudaAba('textos'); abreArtigo(f.titulo); return; }
      const b = e.target.closest('[data-tira]'); if (!b) return;
      fontes.splice(+b.dataset.tira, 1); pintaFontes(); o.aoMudarFontes?.(fontes.slice());
      if (artigo && aba === 'textos' && corpo.querySelector('.hp-art')) mostraArtigo(artigo, false);
    });
    pintaFontes();

    /* ---------- arrastar imagem ---------- */
    corpo.addEventListener('dragstart', (e) => {
      const im = e.target.closest?.('.hp-img'); if (!im) return;
      e.dataTransfer.setData('application/x-hc-img', im.dataset.img);
      e.dataTransfer.effectAllowed = 'copy';
      const img = im.querySelector('img'); if (img) e.dataTransfer.setDragImage(img, img.width / 2, img.height / 2);
      im.classList.add('arrastando');
    });
    corpo.addEventListener('dragend', (e) => e.target.closest?.('.hp-img')?.classList.remove('arrastando'));

    mudaAba('textos', true);
    return {
      raiz,
      aba: (a) => { if (a !== aba) mudaAba(a); },
      buscar,
      setBusca: (t) => { inp.value = t; },
      fontes: () => fontes.slice(),
      /* depois de recarregar a página, busca de novo o texto das fontes anotadas (para conferir cópia) */
      relerFontes: async () => {
        for (const f of fontes) {
          if (lidos.has(f.titulo)) continue;
          try {
            const j = await pega(WIKI, { action: 'query', prop: 'extracts', titles: f.titulo, redirects: 1, explaintext: 1 });
            const p = Object.values(j.query?.pages || {})[0];
            if (p?.extract) lidos.set(f.titulo, p.extract);
          } catch {}
        }
        return lidos;
      },
      textosLidos: () => lidos,
    };
  }

  window.HC_pesquisar = { criar };
})();
