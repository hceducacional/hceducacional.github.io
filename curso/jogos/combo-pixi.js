/* =========================================================
   JC-01 "Overclock Match" — desenho do tabuleiro em PixiJS (WebGL)

   Só a parte visual do tabuleiro mora aqui: casas, vírus, blocos, saídas dos arquivos,
   as peças e as animações delas (troca, queda com quique, explosões com partículas,
   brilho dos especiais e dos poderes). As regras continuam em combo-motor.js e tudo o
   que é do jogo (fases, loja, moedas, poderes, salvamento) continua em combo.js, que
   chama este desenhista pela mesma "interface" do desenho antigo em HTML.

   Se o aparelho não tiver WebGL, ou a biblioteca não carregar, combo.js volta sozinho
   para o desenho antigo em HTML/CSS: o jogo nunca deixa de abrir.

   Qualidade (localStorage "cd-qualidade"): "auto" (padrão), "alta" ou "baixa".
   No automático o jogo começa em alta e alivia os efeitos (menos partículas, imagem em 1×) se o aparelho
   for fraco ou a animação ficar abaixo de 30 quadros/s; isso vale só nesta visita e nunca trava os quadros.
   Baixa (escolhida pelo jogador) = efeitos aliviados e 30 quadros/s estáveis.

   Todas as medidas internas usam U = 100 unidades por casa; o tamanho real da casa
   só muda a escala da camada principal.
   ========================================================= */
(() => {
  const U = 100;
  const URL_PIXI = 'curso/jogos/vendor/pixi.min.js?v=8.23.0';
  // o site não permite "eval" (Content-Security-Policy); este módulo oficial do Pixi troca o eval por código pronto
  const URL_SEM_EVAL = 'curso/jogos/vendor/pixi-unsafe-eval.min.js?v=8.23.0';
  const QK = 'cd-qualidade', QK_AUTO = 'cd-qualidade-auto2'; // o automático fica guardado só nesta visita (sessionStorage)

  /* ---------- qualidade ---------- */
  const lerQ = () => { try { const q = localStorage.getItem(QK); return q === 'alta' || q === 'baixa' ? q : 'auto'; } catch { return 'auto'; } };
  let autoBaixa = false; try { localStorage.removeItem('cd-qualidade-auto'); autoBaixa = sessionStorage.getItem(QK_AUTO) === '1'; } catch {}
  const fraco = () => (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const baixa = () => { const q = lerQ(); return q === 'baixa' || (q === 'auto' && (autoBaixa || fraco())); };
  /* quadros por segundo do tabuleiro (para não esquentar o celular): 60 enquanto algo se mexe de verdade
     (peças caindo, efeitos, partículas) e 30 quando está parado esperando a jogada, só com as peças "respirando";
     em telas de 90/120 Hz também fica no máximo em 60. Na qualidade Baixa: 30 e 20. */
  const fpsDe = (ativo) => (lerQ() === 'baixa' ? (ativo ? 30 : 20) : (ativo ? 60 : 30));
  // resolução: Alta usa até 2x; o automático usa até 1,5x (quase igual na tela do celular e bem mais leve)
  const resolucao = () => (baixa() ? 1 : Math.min(lerQ() === 'alta' ? 2 : 1.5, window.devicePixelRatio || 1));
  const ouvintes = new Set();
  function setQualidade(q) {
    try { localStorage.setItem(QK, q); if (q !== 'auto') sessionStorage.removeItem(QK_AUTO); } catch {}
    if (q !== 'auto') autoBaixa = false;
    ouvintes.forEach((f) => f());
  }

  /* ---------- carregar a biblioteca e preparar tudo (uma vez só) ---------- */
  const temWebGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };
  let preparo = null, app = null, TX = null;
  const script = (src) => new Promise((ok) => {
    const s = document.createElement('script'); s.src = src; s.async = false;
    s.onload = () => ok(true); s.onerror = () => ok(false);
    document.head.appendChild(s);
  });
  let comScript = null;
  function carregaScript() {
    comScript ||= (async () => (window.PIXI?.Application || await script(URL_PIXI)) && await script(URL_SEM_EVAL) && !!window.PIXI?.Application)();
    return comScript;
  }
  const imgDe = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const svgUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  /* opts: { pecas: [url…], arq: '<path…>', nuvem: '<path…>' } */
  function preparar(opts) {
    if (preparo) return preparo;
    preparo = (async () => {
      if (!temWebGL() || !(await carregaScript())) return false;
      const P = window.PIXI;
      const a = new P.Application();
      await a.init({ backgroundAlpha: 0, antialias: !baixa(), resolution: resolucao(), autoDensity: true, preference: 'webgl', width: 8, height: 8, powerPreference: 'default', hello: false });
      a.ticker.stop();
      const imgs = await Promise.all(opts.pecas.map((u) => imgDe(u)));
      const svgImg = async (d, cor, w) => imgDe(svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`));
      const [arqI, nuvemI] = await Promise.all([svgImg(opts.arq, '#7c2d12', 2.8), svgImg(opts.nuvem, '#ffffff', 2.6)]);
      TX = criaTexturas(P, imgs, arqI, nuvemI);
      app = a;
      return true;
    })().catch((e) => { console.warn('Overclock: sem PixiJS, usando o desenho em HTML', e); return false; });
    return preparo;
  }
  const pronto = () => !!(app && TX);

  /* ---------- texturas feitas na hora (canvas 2D) ---------- */
  function criaTexturas(P, imgs, arqI, nuvemI) {
    const tela = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return P.Texture.from(c); };
    const glow = tela(128, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); });
    const dot = tela(32, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); });
    const spark = tela(64, (g, n) => {
      const c = n / 2; g.fillStyle = '#fff'; g.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? n * .1 : n * .48; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
      g.closePath(); g.shadowColor = '#fff'; g.shadowBlur = 6; g.fill();
    });
    const pecas = imgs.map((im) => P.Texture.from(im));
    const arq = tela(128, (g, n) => {
      const c = n / 2, r = n * .44, gr = g.createRadialGradient(c * .8, c * .7, 4, c, c, r);
      gr.addColorStop(0, '#fef3c7'); gr.addColorStop(.45, '#fde68a'); gr.addColorStop(1, '#f59e0b');
      g.fillStyle = gr; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill();
      g.lineWidth = n * .045; g.strokeStyle = '#fff'; g.stroke();
      g.drawImage(arqI, n * .2, n * .2, n * .6, n * .6);
    });
    const nuvem = tela(128, (g, n) => {
      const c = n / 2, r = n * .44;
      let fill;
      if (g.createConicGradient) { fill = g.createConicGradient(0, c, c); ['#f43f5e', '#f59e0b', '#22c55e', '#06b6d4', '#8b5cf6', '#f43f5e'].forEach((k, i) => fill.addColorStop(i / 5, k)); }
      else { fill = g.createLinearGradient(0, 0, n, n); fill.addColorStop(0, '#f43f5e'); fill.addColorStop(.5, '#22c55e'); fill.addColorStop(1, '#8b5cf6'); }
      g.fillStyle = fill; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill();
      const hi = g.createRadialGradient(n * .32, n * .24, 0, n * .32, n * .24, n * .4); hi.addColorStop(0, 'rgba(255,255,255,.75)'); hi.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = hi; g.fill();
      g.lineWidth = n * .04; g.strokeStyle = '#fff'; g.stroke();
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 4; g.shadowOffsetY = 2;
      g.drawImage(nuvemI, n * .18, n * .18, n * .64, n * .64);
    });
    /* tecla: uma por (peça, letra), feitas quando aparecem pela primeira vez */
    const teclas = new Map();
    const tecla = (t, letra, cor) => {
      const k = `${t}|${letra}`; if (teclas.has(k)) return teclas.get(k);
      const tx = tela(160, (g, n) => {
        const m = n * .06, w = n - m * 2, rr = w * .22;
        const caminho = () => { g.beginPath(); g.roundRect ? g.roundRect(m, m, w, w, rr) : g.rect(m, m, w, w); };
        g.save(); g.shadowColor = cor; g.shadowBlur = n * .08; caminho();
        const bg = g.createLinearGradient(0, m, 0, m + w); bg.addColorStop(0, '#2a2350'); bg.addColorStop(.7, '#120d2b'); g.fillStyle = bg; g.fill(); g.restore();
        caminho(); g.lineWidth = n * .028; g.strokeStyle = cor; g.stroke();
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(m + rr * .6, m + w - n * .05, w - rr * 1.2, n * .03);
        const fs = letra.length > 2 ? .25 : letra.length > 1 ? .34 : .5;
        g.font = `900 ${Math.round(n * fs)}px system-ui, -apple-system, "Segoe UI", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.shadowColor = cor; g.shadowBlur = n * .09; g.fillStyle = '#fff';
        g.fillText(letra, n / 2, n * .46); g.fillText(letra, n / 2, n * .46);
        g.shadowBlur = 0; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowOffsetY = 2;
        const im = imgs[t]; if (im) g.drawImage(im, n * .58, n * .58, n * .4, n * .4);
      });
      teclas.set(k, tx); return tx;
    };
    return { glow, dot, spark, pecas, arq, nuvem, tecla };
  }

  /* ---------- curvas de animação ---------- */
  const E = {
    lin: (k) => k,
    inQ: (k) => k * k,
    cai: (k) => k ** 1.45, // queda: acelera sem demorar a sair do lugar
    outQ: (k) => 1 - (1 - k) * (1 - k),
    outC: (k) => 1 - (1 - k) ** 3,
    inOutC: (k) => (k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
    outBack: (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; },
    outBackS: (k) => { const c1 = .9, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; },
    inBack: (k) => 2.70158 * k ** 3 - 1.70158 * k ** 2,
  };
  const hex = (c) => (typeof c === 'number' ? c : parseInt(String(c).replace('#', '').slice(0, 6), 16) || 0xffffff);
  const mistura = (a, b, k) => { const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255, br = b >> 16, bg = (b >> 8) & 255, bb = b & 255; return (Math.round(ar + (br - ar) * k) << 16) | (Math.round(ag + (bg - ag) * k) << 8) | Math.round(ab + (bb - ab) * k); };
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* =========================================================
     criar(opts): monta o tabuleiro dentro de opts.board (a div .cd-board) e devolve o desenhista.
     opts: { board, M, lv, zc: "r, g, b", cores: [#hex…], teclaDe: (id) => letra }
     ========================================================= */
  function criar(o) {
    if (!pronto()) return null;
    const P = window.PIXI, { M, lv } = o;
    const R = app.renderer, palco = app.stage;
    palco.removeChildren().forEach((c) => c.destroy({ children: true }));
    const raiz = new P.Container(); palco.addChild(raiz);
    const camCasas = new P.Container(), camBlocos = new P.Container(), camBrilho = new P.Container(), camPecas = new P.Container(), camFx = new P.Container();
    camPecas.sortableChildren = true;
    raiz.addChild(camCasas, camBlocos, camBrilho, camPecas, camFx);
    o.board.textContent = '';
    o.board.appendChild(app.canvas);
    app.canvas.className = 'cd-gl';
    let cell = 40, vivo = true, tempo = 0, rew = false, poder = null;

    /* ---------- tweens e laços ---------- */
    const tweens = [];
    const pega = (ob, k) => (k === 's' || k === 'sx' ? ob.scale.x : k === 'sy' ? ob.scale.y : ob[k]);
    const poe = (ob, k, v) => { if (k === 's') ob.scale.set(v); else if (k === 'sx') ob.scale.x = v; else if (k === 'sy') ob.scale.y = v; else ob[k] = v; };
    function tw(ob, para, ms, ease = E.outC, delay = 0) {
      for (const t of tweens) if (t.ob === ob) for (const k in para) delete t.para[k]; // a animação nova manda
      return new Promise((ok) => tweens.push({ ob, para: { ...para }, de: null, ms: Math.max(1, ms), ease, delay, t: 0, ok }));
    }
    const laços = new Set(); // funções chamadas a cada quadro: (dt, tempo) => false para sair
    const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

    /* ---------- casas, vírus, blocos e saídas ---------- */
    const zc = String(o.zc || '124, 58, 237').split(',').map((x) => +x || 0), ZC = (zc[0] << 16) | (zc[1] << 8) | zc[2];
    const COR_A = mistura(0x08061a, ZC, .14), COR_B = mistura(0x0d0a24, ZC, .24);
    const casas = new Map(), blocos = new Map(), saidas = [];
    const key = (r, c) => `${r}-${c}`;
    function desenhaCasa(g, r, c) {
      const ce = M.cell[r][c]; g.clear();
      if (ce.virus) {
        const v2 = ce.virus > 1;
        // vírus em laranja escuro: é a única cor que nenhuma peça usa (vermelho, roxo, verde, rosa, índigo, ciano);
        // fundo escuro para as peças por cima saltarem, borda laranja acesa para a casa infectada se destacar
        g.rect(0, 0, U, U).fill(v2 ? 0x3d1204 : 0x6b2208);
        g.circle(U * .3, U * .3, U * .3).fill({ color: v2 ? 0xea580c : 0xfb923c, alpha: v2 ? .3 : .28 });
        g.circle(U * .75, U * .72, U * .26).fill({ color: v2 ? 0xc2410c : 0xf97316, alpha: .3 });
        g.rect(v2 ? 2 : 1.5, v2 ? 2 : 1.5, U - (v2 ? 4 : 3), U - (v2 ? 4 : 3)).stroke({ width: v2 ? 4 : 3, color: v2 ? 0xf97316 : 0xfdba74, alpha: v2 ? 1 : .8 });
        g.circle(U * .82, U * .82, U * .1).fill({ color: 0xea580c, alpha: .95 }); g.circle(U * .82, U * .82, U * .045).fill(0xffedd5);
      } else {
        g.rect(0, 0, U, U).fill((r + c) % 2 ? COR_B : COR_A);
        g.rect(.5, .5, U - 1, U - 1).stroke({ width: 1, color: 0xffffff, alpha: .05 });
      }
    }
    function desenhaBloco(k, b, w) {
      const g = k.g; g.clear();
      const m = 7, s = U - m * 2, rr = s * .22;
      if (w) { // worm
        g.roundRect(m, m, s, s, s * .38).fill(0x16a34a);
        g.circle(U * .38, U * .36, s * .36).fill({ color: 0x86efac, alpha: .55 });
        for (let i = 1; i < 4; i++) g.rect(m + (s / 4) * i - 1.5, m + 4, 3, s - 8).fill({ color: 0x052e16, alpha: .22 });
        g.roundRect(m, m, s, s, s * .38).stroke({ width: 3, color: 0xffffff, alpha: .3 });
        g.circle(U * .68, U * .32, s * .13).fill(0xecfccb); g.circle(U * .7, U * .32, s * .065).fill(0x052e16);
        if (!k.t) { k.t = new P.Text({ text: '</>', style: { fontFamily: 'ui-monospace, monospace', fontWeight: '900', fontSize: 22, fill: 0x052e16 } }); k.t.anchor.set(.5); k.t.alpha = .8; k.t.position.set(U / 2, U * .74); k.addChild(k.t); }
        return;
      }
      if (k.t) { k.t.destroy(); k.t = null; }
      g.roundRect(m, m, s, s, rr).fill(b > 1 ? 0x45435e : 0x6b6a88);
      g.roundRect(m, m + s * .55, s, s * .45, rr).fill({ color: 0x000000, alpha: .18 });
      for (let i = 1; i < 3; i++) g.rect(m + 4, m + (s / 3) * i, s - 8, 2).fill({ color: 0x000000, alpha: .25 });
      g.moveTo(m + 3, m + 4).lineTo(U - m - 4, U - m - 3).stroke({ width: 3, color: b > 1 ? 0xf87171 : 0xfde047, alpha: .85 });
      if (b > 1) g.moveTo(U - m - 3, m + 4).lineTo(m + 4, U - m - 3).stroke({ width: 3, color: 0xf87171, alpha: .9 });
      g.roundRect(m, m, s, s, rr).stroke({ width: b > 1 ? 3 : 2, color: b > 1 ? 0xa8a29e : 0xffffff, alpha: b > 1 ? 1 : .35 });
    }
    function blocoNovo(r, c, b, w) {
      const k = new P.Container(); k.g = new P.Graphics(); k.addChild(k.g);
      k.pivot.set(U / 2, U / 2); k.position.set((c + .5) * U, (r + .5) * U);
      k.b = b; k.w = w; desenhaBloco(k, b, w); camBlocos.addChild(k); blocos.set(key(r, c), k);
      return k;
    }
    function fundo() {
      camCasas.removeChildren().forEach((x) => x.destroy()); camBlocos.removeChildren().forEach((x) => x.destroy({ children: true }));
      casas.clear(); blocos.clear(); saidas.length = 0;
      for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) {
        const ce = M.cell[r][c]; if (ce.hole) continue;
        const g = new P.Graphics(); g.pivot.set(U / 2, U / 2); g.position.set((c + .5) * U, (r + .5) * U); desenhaCasa(g, r, c);
        camCasas.addChild(g); casas.set(key(r, c), g);
        if (ce.block) blocoNovo(r, c, ce.block, !!ce.worm);
      }
      if (lv.obj.arquivos) for (let c = 0; c < M.C; c++) {
        let r = M.R - 1; while (r >= 0 && M.cell[r][c].hole) r--; if (r < 0) continue;
        const g = new P.Graphics();
        g.poly([-11, 0, 11, 0, 0, 11]).fill(0xfde047);
        const h = new P.Sprite(TX.glow); h.anchor.set(.5); h.tint = 0xfde047; h.blendMode = 'add'; h.width = h.height = 40; h.alpha = .7; h.position.set(0, 4);
        const k = new P.Container(); k.addChild(h, g); k.position.set((c + .5) * U, (r + 1) * U - 14); k.by = k.y;
        camBlocos.addChild(k); saidas.push(k);
      }
    }
    /* as peças e as setas "respiram" (marcado como suave: não precisa de 60 quadros/s) */
    const respira = (dt, t) => { if (baixa()) return true; saidas.forEach((k, i) => { k.y = k.by + Math.sin(t / 160 + i * .6) * 3; }); blocos.forEach((k) => { if (k.w && !k.hack) { const q = Math.sin(t / 255 + k.x * .01); k.scale.set(1 + q * .05, 1 - q * .05); } }); return true; };
    respira.suave = true; laços.add(respira);

    /* ---------- partículas ---------- */
    const pool = [], vivas = [];
    const maxP = () => (baixa() ? 140 : 520);
    function particula(tex, x, y, cor, { v = 400, vida = 520, tam = 16, g = 900, ang = rnd(0, Math.PI * 2), giro = 0, arrasto = 2.2 } = {}) {
      if (vivas.length >= maxP()) return;
      const s = pool.pop() || new P.Sprite(); s.texture = tex; s.anchor.set(.5); s.blendMode = 'add';
      s.tint = cor; s.position.set(x, y); s.alpha = 1; s.rotation = rnd(0, 6.28);
      const k = tam / tex.width; s.scale.set(k); s.visible = true;
      camFx.addChild(s);
      vivas.push({ s, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, vida, t: 0, g, giro, k0: k, arrasto });
    }
    const movePart = (dt) => {
      const sec = dt / 1000;
      for (let i = vivas.length - 1; i >= 0; i--) {
        const p = vivas[i]; p.t += dt;
        if (p.t >= p.vida) { camFx.removeChild(p.s); pool.push(p.s); vivas.splice(i, 1); continue; }
        const f = Math.max(0, 1 - p.arrasto * sec); p.vx *= f; p.vy = p.vy * f + p.g * sec;
        p.s.x += p.vx * sec; p.s.y += p.vy * sec; p.s.rotation += p.giro * sec;
        const k = p.t / p.vida; p.s.alpha = k < .6 ? 1 : 1 - (k - .6) / .4; p.s.scale.set(p.k0 * (1 - k * .55));
      }
      return true;
    };
    movePart.suave = true; laços.add(movePart); // as partículas contam pelo vivas.length
    function anel(x, y, cor, raio = U, ms = 420, largura = 10) {
      if (baixa()) return;
      const g = new P.Graphics(); g.circle(0, 0, 50).stroke({ width: largura, color: cor }); g.position.set(x, y); g.blendMode = 'add'; g.scale.set(.2); camFx.addChild(g);
      tw(g, { s: raio / 50, alpha: 0 }, ms, E.outC).then(() => g.destroy());
    }
    function clarao(x, y, cor, tam = U * 1.6, ms = 380) {
      const s = new P.Sprite(TX.glow); s.anchor.set(.5); s.tint = cor; s.blendMode = 'add'; s.position.set(x, y);
      s.width = s.height = tam * .4; camFx.addChild(s);
      const k = tam / TX.glow.width;
      tw(s, { s: k }, ms * .45, E.outC); tw(s, { alpha: 0 }, ms, E.inQ).then(() => s.destroy());
    }
    /* explosão de uma peça: pontos na cor dela, faíscas brancas, um clarão e (em alta) a onda de choque */
    function explode(x, y, cor, n = 8, forca = 1) {
      const q = baixa() ? .4 : 1, N = Math.max(2, Math.round(n * q));
      for (let i = 0; i < N; i++) particula(TX.dot, x, y, cor, { v: rnd(220, 620) * forca, vida: rnd(380, 640), tam: rnd(10, 22), g: 700 });
      for (let i = 0; i < Math.ceil(N / 3); i++) particula(TX.spark, x, y, 0xffffff, { v: rnd(160, 420) * forca, vida: rnd(300, 520), tam: rnd(18, 30), g: 300, giro: rnd(-8, 8) });
      clarao(x, y, cor, U * 1.5 * forca);
      anel(x, y, cor, U * .75 * forca, 380, 8);
    }
    const centro = (r, c) => [(c + .5) * U, (r + .5) * U];

    /* ---------- peças ---------- */
    const views = new Map();
    const ESP_COR = { h: 0xffffff, v: 0xffffff, b: 0xfbbf24, c: 0xffffff, k: null };
    function peca(p, r, c) {
      const cor = hex(o.cores[p.t] || '#fde047');
      const k = new P.Container(); k.position.set(...centro(r, c)); k.zIndex = p.t === 'f' ? 3 : 2;
      const corpo = new P.Container(); k.addChild(corpo);
      const osc = new P.Container(); corpo.addChild(osc);
      const tamanho = U * .86;
      let tex, deco = null, halo = null;
      if (p.t === 'f') tex = TX.arq;
      else if (p.s === 'c') tex = TX.nuvem;
      else if (p.s === 'k') tex = TX.tecla(p.t, o.teclaDe(p.id), o.cores[p.t] || '#22d3ee');
      else tex = TX.pecas[p.t];
      const cHalo = p.s === 'k' ? cor : p.t === 'f' ? 0xfde047 : ESP_COR[p.s];
      if (cHalo != null && p.s || p.t === 'f') {
        halo = new P.Sprite(TX.glow); halo.anchor.set(.5); halo.tint = cHalo ?? 0xffffff; halo.blendMode = 'add';
        halo.width = halo.height = U * (p.s === 'b' ? 1.9 : 1.7); halo.alpha = p.t === 'f' ? .55 : .8; halo.k0 = halo.scale.x;
        osc.addChild(halo);
      }
      const selFundo = new P.Graphics(); selFundo.roundRect(-tamanho / 2, -tamanho / 2, tamanho, tamanho, tamanho * .22).fill({ color: 0xffffff, alpha: .22 }); selFundo.visible = false; osc.addChild(selFundo);
      if (p.s === 'h' || p.s === 'v' || p.s === 'b') { // moldura dos especiais
        const f = new P.Graphics(), m = tamanho / 2, rr = tamanho * (p.s === 'b' ? .3 : .24);
        f.roundRect(-m, -m, tamanho, tamanho, rr).fill({ color: p.s === 'b' ? 0xfde047 : 0xffffff, alpha: p.s === 'b' ? .28 : .2 });
        if (p.s === 'b') f.roundRect(-m - 2, -m - 2, tamanho + 4, tamanho + 4, rr + 2).stroke({ width: 4, color: 0xf59e0b });
        f.roundRect(-m, -m, tamanho, tamanho, rr).stroke({ width: 3, color: 0xffffff, alpha: .9 });
        osc.addChild(f);
      }
      const corpoS = new P.Sprite(tex); corpoS.anchor.set(.5);
      const lado = p.t === 'f' || p.s === 'c' || p.s === 'k' ? tamanho : U * .84;
      corpoS.width = corpoS.height = lado; osc.addChild(corpoS);
      const luz = new P.Sprite(tex); luz.anchor.set(.5); luz.width = luz.height = lado; luz.blendMode = 'add'; luz.alpha = 0; osc.addChild(luz);
      if (p.s === 'h' || p.s === 'v') { deco = new P.Container(); deco.blendMode = 'add'; for (let i = 0; i < 3; i++) { const f = new P.Sprite(P.Texture.WHITE); f.anchor.set(.5); if (p.s === 'h') { f.width = U * .8; f.height = 4; } else { f.width = 4; f.height = U * .8; } deco.addChild(f); } osc.addChild(deco); }
      if (p.s === 'b') { deco = new P.Container(); for (let i = 0; i < 12; i++) { const d = new P.Sprite(TX.dot); d.anchor.set(.5); d.width = d.height = 9; const a = (i / 12) * Math.PI * 2; d.position.set(Math.cos(a) * U * .5, Math.sin(a) * U * .5); deco.addChild(d); } osc.addChild(deco); }
      if (p.t === 'f') k.zIndex = 3;
      camPecas.addChild(k);

      const fxs = new Set(); let sel = false, dica = false, fase = Math.random() * 6;
      const v = {
        id: p.id, k, r, c, cor,
        /* deslocamentos */
        seq: 0,
        mover(r2, c2, ms = 170, ease = E.outC) { v.seq++; v.r = r2; v.c = c2; const [x, y] = centro(r2, c2); return tw(k, { x, y }, ms, ease); },
        troca(r2, c2) { k.zIndex = 6; tw(corpo, { s: 1.08 }, 70, E.outQ).then(() => tw(corpo, { s: 1 }, 110, E.outBackS)); return v.mover(r2, c2, 160, E.outC); },
        volta(r2, c2) { v.mover(r2, c2, 190, E.outBackS); balança(); },
        fimTroca() { k.zIndex = p.t === 'f' ? 3 : 2; },
        /* queda: acelera como se caísse, achata ao bater, dá um pulinho e assenta */
        async queda(r2, c2, ms) {
          const s = ++v.seq; v.r = r2; v.c = c2; const [x, y] = centro(r2, c2);
          await tw(k, { x, y }, ms, E.cai);
          if (!vivo || k.destroyed || s !== v.seq) return;
          tw(corpo, { sx: 1.1, sy: .88 }, 55, E.outQ).then(() => tw(corpo, { sx: 1, sy: 1 }, 170, E.outBackS));
          if (baixa()) return;
          await tw(k, { y: y - U * .07 }, 75, E.outQ);
          if (!k.destroyed && s === v.seq) await tw(k, { y }, 85, E.inQ);
        },
        embaralha(r2, c2) { tw(corpo, { rotation: corpo.rotation + Math.PI * 2 * (Math.random() < .5 ? -1 : 1) }, 520, E.inOutC).then(() => { corpo.rotation = 0; }); tw(corpo, { s: .7 }, 200, E.outQ).then(() => tw(corpo, { s: 1 }, 300, E.outBack)); return v.mover(r2, c2, 520, E.outBack); },
        /* aparecer e sumir */
        nasce() {
          corpo.scale.set(0); tw(corpo, { s: 1 }, 440, E.outBack);
          luz.alpha = .9; tw(luz, { alpha: 0 }, 500, E.outQ);
          const [x, y] = [k.x, k.y]; anel(x, y, p.s ? 0xffffff : cor, U * .9, 460, 7);
          for (let i = 0; i < (baixa() ? 3 : 9); i++) particula(TX.spark, x, y, p.s === 'b' ? 0xfbbf24 : 0xffffff, { v: rnd(140, 320), vida: 420, tam: rnd(14, 24), g: 0 });
        },
        sai(i = 0) {
          views.delete(p.id); k.zIndex = 4; const atraso = Math.min(i * 4, 70);
          setTimeout(() => {
            if (k.destroyed) return;
            explode(k.x, k.y, cor, p.s ? 14 : 7, p.s ? 1.25 : 1);
            luz.alpha = 1; tw(luz, { alpha: 0 }, 220);
            tw(corpo, { s: 1.15 }, 60, E.outQ).then(() => tw(corpo, { s: 0, alpha: 0 }, 150, E.inQ)).then(() => v.remove());
          }, atraso);
        },
        saiu() { views.delete(p.id); explode(k.x, k.y, 0xfde047, 10); tw(k, { y: k.y + U * .6 }, 500, E.inQ); tw(corpo, { s: .3, alpha: 0 }, 500, E.inQ).then(() => v.remove()); },
        comida() { views.delete(p.id); tw(corpo, { s: 0, alpha: 0 }, 350, E.inQ).then(() => v.remove()); },
        esconde() { corpo.alpha = 0; },
        ativa() { tw(corpo, { s: 1.28 }, 200, E.outQ); tw(luz, { alpha: .85 }, 200); },
        /* estados */
        sel(on) { sel = on; selFundo.visible = on; liga(); if (!on) osc.scale.set(1); },
        dica(on) { dica = on; liga(); if (!on) { osc.rotation = 0; osc.scale.set(1); } },
        fx(nome, on = true) {
          if (!on) { fxs.delete(nome); corpoS.tint = 0xffffff; luz.alpha = 0; osc.scale.set(1); osc.rotation = 0; osc.x = 0; osc.y = 0; liga(); return; }
          if (nome === 'abduz') { k.zIndex = 7; tw(corpo, { rotation: 3.5, s: .15, alpha: 0 }, 450, E.inQ); tw(k, { y: -U * .5 }, 450, E.inQ); luz.alpha = .8; return; }
          if (nome === 'onda') { tw(osc, { y: -U * .22 }, 200, E.outQ).then(() => tw(osc, { y: 0 }, 260, E.outBack)); tw(luz, { alpha: .5 }, 200).then(() => tw(luz, { alpha: .2 }, 300)); corpoS.tint = 0xcffafe; return; }
          if (nome === 'pixel') { corpo.scale.set(.25); tw(corpo, { s: 1 }, 480, (x) => Math.ceil(x * 4) / 4); return; }
          if (nome === 'ouro') { corpoS.tint = 0xffd34d; tw(luz, { alpha: .45 }, 250); explode(k.x, k.y, 0xfde047, 6, .7); return; }
          fxs.add(nome); liga();
        },
        remove() { views.delete(p.id); laços.delete(anima); if (!k.destroyed) k.destroy({ children: true }); },
      };
      function balança() { const t0 = tempo; const f = (dt, t) => { if (k.destroyed) return false; const q = (t - t0) / 260; if (q >= 1) { osc.x = 0; return false; } osc.x = Math.sin(q * Math.PI * 4) * 6 * (1 - q); return true; }; laços.add(f); }
      /* o laço da peça: brilho dos especiais, seleção, dica e efeitos das habilidades */
      const temBrilho = !!(p.s || p.t === 'f');
      function anima(dt, t) {
        if (k.destroyed) return false;
        const lento = baixa() || calmo();
        if (halo && !lento) { const q = Math.sin(t / 260 + fase); halo.alpha = (p.t === 'f' ? .45 : .72) + q * .28; halo.scale.set(halo.k0 * (1 + q * .1)); }
        if (deco && !lento) {
          if (p.s === 'b') deco.rotation = t / 1300;
          else { // varredura: faixas de luz correndo na direção do raio
            const m = U * .4, o2 = (t / 9) % 30;
            deco.children.forEach((f, i) => { const d = -m + i * 30 + o2; const a = Math.max(0, 1 - Math.abs(d) / m); f.alpha = .45 * a; if (p.s === 'h') f.y = d; else f.x = d; });
          }
        }
        if (p.s === 'c' && !lento) corpoS.rotation = t / 900;
        let s = 1, rot = 0, lz = 0, tint = 0xffffff, jx = 0;
        if (sel) { s *= 1.1 + Math.sin(t / 180) * .03; }
        if (dica) { const q = (t % 900) / 900; s *= 1 + Math.sin(q * Math.PI) * .08; rot = Math.sin(q * Math.PI * 2) * .14; }
        if (fxs.has('fonte')) { s *= 1.06 + Math.sin(t / 80) * .06; lz = .35; }
        if (fxs.has('beat')) { s *= 1.11 + Math.sin(t / 48) * .11; lz = .3; }
        if (fxs.has('brilha')) lz = .4 + Math.abs(Math.sin(t / 70)) * .5;
        if (fxs.has('infect')) { tint = Math.floor(t / 80) % 2 ? 0xff8080 : 0xffffff; lz = .25; jx = Math.floor(t / 80) % 2 ? 2 : -2; }
        if (fxs.has('hack')) { tint = Math.floor(t / 100) % 2 ? 0x86efac : 0xffffff; jx = Math.floor(t / 100) % 2 ? 3 : -3; }
        if (rew) jx += Math.floor(t / 110) % 2 ? 4 : -4;
        if (sel || dica || fxs.size || rew) { osc.scale.set(s); osc.rotation = rot; osc.x = jx; if (fxs.size) { corpoS.tint = tint; luz.alpha = lz; } }
        anima.suave = !(fxs.size || rew); // brilho, seleção e dica são suaves; efeitos rápidos pedem 60 quadros/s
        return true;
      }
      function liga() { if (temBrilho || sel || dica || fxs.size || rew) laços.add(anima); else laços.delete(anima); }
      v.anima = anima; v.liga = liga;
      liga();
      views.set(p.id, v);
      return v;
    }

    /* ---------- raios dos especiais ---------- */
    function feixe(dir, idx) {
      const L = (dir === 'h' ? M.C : M.R) * U, pos = (idx + .5) * U;
      const g = new P.Container(); g.blendMode = 'add';
      const brilho = new P.Sprite(TX.glow); brilho.anchor.set(.5); brilho.width = L * 1.3; brilho.height = U * 1.3; brilho.tint = 0x7dd3fc;
      const nucleo = new P.Graphics(); nucleo.roundRect(-L / 2, -7, L, 14, 7).fill(0xffffff);
      g.addChild(brilho, nucleo);
      if (dir === 'h') g.position.set(L / 2, pos); else { g.position.set(pos, L / 2); g.rotation = Math.PI / 2; }
      g.scale.set(.3, 0); camFx.addChild(g);
      tw(g, { sx: 1 }, 220, E.outC); tw(g, { sy: 1 }, 120, E.outQ).then(() => tw(g, { sy: 0, alpha: 0 }, 480, E.inQ)).then(() => g.destroy({ children: true }));
      const N = baixa() ? 6 : 18;
      for (let i = 0; i < N; i++) { const q = rnd(0, L); const [x, y] = dir === 'h' ? [q, pos] : [pos, q]; particula(TX.spark, x, y, 0xe0f2fe, { v: rnd(80, 260), ang: dir === 'h' ? (Math.random() < .5 ? -1 : 1) * Math.PI / 2 + rnd(-.4, .4) : rnd(-.4, .4) + (Math.random() < .5 ? 0 : Math.PI), vida: rnd(300, 520), tam: rnd(14, 26), g: 0 }); }
    }
    function bomba(r, c, raio = 1) {
      const [x, y] = centro(r, c), alcance = U * (raio + .8);
      clarao(x, y, 0xfbbf24, alcance * 2.6, 520);
      anel(x, y, 0xfde047, alcance * 1.1, 480, 16); anel(x, y, 0xffffff, alcance * .8, 360, 8);
      for (let i = 0; i < (baixa() ? 10 : 30); i++) particula(i % 3 ? TX.dot : TX.spark, x, y, i % 2 ? 0xfb923c : 0xfde047, { v: rnd(300, 900), vida: rnd(420, 760), tam: rnd(14, 30), g: 900, giro: rnd(-6, 6) });
    }
    function zap(b, duplo) {
      const [x0, y0] = centro(b.r, b.c), g = new P.Graphics(); g.blendMode = 'add';
      const linha = (x, y) => { const mx = (x0 + x) / 2 + rnd(-18, 18), my = (y0 + y) / 2 + rnd(-18, 18); g.moveTo(x0, y0).lineTo(mx, my).lineTo(x, y); };
      b.cells.forEach(([r, c]) => linha(...centro(r, c)));
      g.stroke({ width: 10, color: 0x67e8f9, alpha: .35 });
      b.cells.forEach(([r, c]) => linha(...centro(r, c)));
      g.stroke({ width: 3, color: 0xffffff, alpha: .95 });
      camFx.addChild(g); tw(g, { alpha: 0 }, 700, E.inQ).then(() => g.destroy());
      clarao(x0, y0, 0xffffff, U * (duplo ? 5 : 2.6), 600);
      anel(x0, y0, 0xc4b5fd, U * (duplo ? 4 : 2), 560, 12);
      if (!baixa()) b.cells.forEach(([r, c], i) => { if (i % 2) return; const [x, y] = centro(r, c); clarao(x, y, 0x67e8f9, U * .9, 420); });
    }

    /* ---------- desenhista (mesma interface do desenho em HTML) ---------- */
    let tamW = 0, tamH = 0;
    const B = {
      pixi: true,
      medir(c) {
        cell = c; const w = c * M.C, h = c * M.R;
        if (w !== tamW || h !== tamH || R.resolution !== resolucao()) { tamW = w; tamH = h; R.resize(w, h, resolucao()); }
        raiz.scale.set(c / U);
      },
      fundo,
      peca: (p, r, c) => peca(p, r, c),
      get: (id) => views.get(id),
      tira(id) { const v = views.get(id); views.delete(id); return v; },
      todas: () => [...views.values()],
      preparaQueda() {},
      virus(r, c, nv) { const g = casas.get(key(r, c)); if (!g) return; desenhaCasa(g, r, c); const [x, y] = centro(r, c); explode(x, y, 0xfdba74, 6, .8); if (!nv) { g.scale.set(.85); tw(g, { s: 1 }, 320, E.outBack); } },
      bloco(r, c, b, w) {
        const k = blocos.get(key(r, c)), [x, y] = centro(r, c);
        explode(x, y, w ? 0x4ade80 : 0xfdba74, w ? 10 : 8, .9);
        if (!k) return;
        if (!b) { blocos.delete(key(r, c)); tw(k, { s: 1.15 }, 80, E.outQ).then(() => tw(k, { s: 0, alpha: 0 }, 220, E.inBack)).then(() => k.destroy({ children: true })); return; }
        k.b = b; k.w = w; desenhaBloco(k, b, w);
        const x0 = k.x; let n = 0; const f = () => { if (k.destroyed) return false; n++; k.x = x0 + (n > 16 ? 0 : Math.sin(n * 1.3) * 5); return n <= 16; }; laços.add(f);
      },
      blocoNasce(r, c) { const k = blocoNovo(r, c, 1, true); k.scale.set(0); tw(k, { s: 1 }, 450, E.outBack); },
      blocoFx(r, c, nome) {
        const k = blocos.get(key(r, c)); if (!k || nome !== 'hack') return;
        k.hack = true; const g = new P.Graphics(); g.roundRect(6, 6, U - 12, U - 12, 18).stroke({ width: 5, color: 0x4ade80 }); g.blendMode = 'add'; k.addChild(g);
        const x0 = k.x; laços.add((dt, t) => { if (k.destroyed) return false; g.alpha = Math.floor(t / 125) % 2 ? 1 : .4; k.x = x0 + (Math.floor(t / 125) % 2 ? 2 : -2); return true; });
      },
      faisca(r, c, cor, n = 8) { const [x, y] = centro(r, c); explode(x, y, hex(cor), n, .8); },
      impacto(r, c, cor) { const [x, y] = centro(r, c); clarao(x, y, hex(cor), U * 3, 600); anel(x, y, hex(cor), U * 1.6, 520, 12); explode(x, y, hex(cor), 14, 1.2); },
      raio(b) {
        if (b.k === 'h') feixe('h', b.r);
        else if (b.k === 'v') feixe('v', b.c);
        else if (b.k === 'b') bomba(b.r, b.c, b.raio || 1);
        else if (b.k === 'c' || b.k === 'cc') zap(b, b.k === 'cc');
      },
      /* entrada: as casas aparecem em onda e as peças caem de cima com quique */
      intro(on) {
        if (!on) return;
        camCasas.children.forEach((g) => { const r = Math.round(g.y / U - .5), c = Math.round(g.x / U - .5); g.alpha = 0; const y = g.y; g.y = y + 14; tw(g, { alpha: 1, y }, 420, E.outBack, 300 + (r + c) * 26); });
        camBlocos.children.forEach((g) => { const y = g.y; g.alpha = 0; g.y = y + 14; tw(g, { alpha: 1, y }, 420, E.outBack, 450); });
        views.forEach((v) => {
          const y = v.k.y; v.k.y = y - U * (M.R + 3); v.k.alpha = 0;
          const dl = 700 + (M.R - 1 - v.r) * 45 + v.c * 14;
          tw(v.k, { alpha: 1 }, 120, E.lin, dl);
          setTimeout(() => { if (!v.k.destroyed) v.queda(v.r, v.c, 420); }, dl);
        });
      },
      rew(on) { rew = on; views.forEach((v) => v.liga()); if (!on) views.forEach((v) => { v.k.children[0].children[0].x = 0; }); },
      /* modo de um poder (Caneta ou Pulso): uma luz na cor dele passa pelas peças, como um scanner */
      poderModo(cor) {
        if (poder) { poder.destroy(); poder = null; }
        if (!cor) return;
        poder = new P.Sprite(TX.glow); poder.anchor.set(.5); poder.blendMode = 'add'; poder.tint = hex(cor); poder.alpha = .35;
        poder.width = U * 2.2; poder.height = M.R * U * 1.6; camBrilho.addChild(poder);
        const p = poder; laços.add((dt, t) => { if (p.destroyed) return false; p.x = ((Math.sin(t / 700) + 1) / 2) * M.C * U; p.y = M.R * U / 2; return true; });
      },
      qualidade() { app.ticker.maxFPS = fpsDe(true); B.medir(cell); },
      destroy() {
        vivo = false; ouvintes.delete(B.qualidade); app.ticker.remove(passo); app.ticker.stop();
        tweens.length = 0; laços.clear();
        palco.removeChildren().forEach((c) => c.destroy({ children: true }));
        pool.forEach((s) => s.destroy()); pool.length = 0; vivas.length = 0; views.clear();
        app.canvas.remove();
      },
    };
    ouvintes.add(B.qualidade);

    /* ---------- o relógio: tweens, laços e medição de quadros por segundo (para o automático) ---------- */
    let janela = 0, quadros = 0, lentas = 0;
    function passo(tk) {
      const dt = Math.min(64, tk.deltaMS); tempo += dt;
      for (let i = tweens.length - 1; i >= 0; i--) {
        const t = tweens[i];
        if (t.ob.destroyed) { tweens.splice(i, 1); t.ok(); continue; }
        if (t.delay > 0) { t.delay -= dt; if (t.delay > 0) continue; }
        if (!t.de) { t.de = {}; for (const k in t.para) t.de[k] = pega(t.ob, k); }
        t.t += dt; const q = Math.min(1, t.t / t.ms), e = t.ease(q);
        for (const k in t.para) poe(t.ob, k, t.de[k] + (t.para[k] - t.de[k]) * e);
        if (q >= 1) { tweens.splice(i, 1); t.ok(); }
      }
      laços.forEach((f) => { if (f(dt, tempo) === false) laços.delete(f); });
      let ativo = tweens.length > 0 || vivas.length > 0;
      if (!ativo) for (const f of laços) if (!f.suave) { ativo = true; break; }
      const quer = fpsDe(ativo); if (app.ticker.maxFPS !== quer) app.ticker.maxFPS = quer;
      // automático: 3 janelas seguidas de 2 s abaixo de 30 quadros/s passam para a qualidade baixa.
      // Travadas isoladas (um quadro de mais de 200 ms: troca de aba, carregamento) não contam.
      if (ativo && lerQ() === 'auto' && !autoBaixa && !document.hidden && tk.deltaMS < 200) { // só mede com algo se mexendo (parado fica em 30 de propósito)
        janela += tk.deltaMS; quadros++;
        if (janela >= 2000) {
          const fps = (quadros * 1000) / janela; janela = 0; quadros = 0;
          if (tempo > 4000 && fps < 30) { if (++lentas >= 3) { autoBaixa = true; try { sessionStorage.setItem(QK_AUTO, '1'); } catch {} ouvintes.forEach((f) => f()); } } else lentas = 0;
        }
      }
    }
    app.ticker.add(passo); app.ticker.maxFPS = fpsDe(true); app.ticker.start();
    return B;
  }

  window.HC_comboPixi = { preparar, pronto, criar, qualidade: lerQ, setQualidade, baixa, ouvir: (f) => { ouvintes.add(f); return () => ouvintes.delete(f); } };
})();
