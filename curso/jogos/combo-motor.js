/* =========================================================
   JOGOS PARA CELULAR — JC-01 "Overclock Match": motor do tabuleiro (sem tela)
   Regras do jogo de combinar 3 peças, separadas da parte visual para poderem
   ser testadas sozinhas (também roda no Node, para calibrar as fases).

   Tabuleiro: linhas × colunas. Cada casa pode ser:
     buraco (não existe), ter vírus por baixo (1 ou 2 camadas) ou ter um bloco
     corrompido (1 ou 2 camadas, ocupa a casa e não deixa a peça cair por ele).
   Peças: t = 0..5 (as peças de informática) ou 'f' (arquivo para baixar).
   Especiais (s): 'h' varredura horizontal (limpa a linha), 'v' vertical (a coluna),
                  'b' sobrecarga (explode 3×3), 'c' nuvem (some com todas de um tipo),
                  'k' tecla (quadrado 2×2 de iguais): ao disparar, salta até um alvo do
                      objetivo da fase (vírus, bloco, peça a coletar, caminho do arquivo) e explode só aquela casa.
   Worm (desde a fase 26, letra w no mapa): praga que ocupa a casa como um bloco e quebra do mesmo jeito
   (combinação ao lado ou especial). Se uma jogada inteira passa sem destruir nenhum worm, um deles se
   copia para uma casa vizinha, no lugar de uma peça comum (espalhar()).
   ========================================================= */
(function (root) {
  const PONTO = 60; // cada peça que some
  const BONUS_ESP = { h: 120, v: 120, b: 200, c: 300, k: 150 };
  const PONTO_WORM = 150;

  function criar(lv, rnd = Math.random) {
    const mapa = lv.mapa, R = mapa.length, C = mapa[0].length, K = lv.cores;
    const cell = [], pc = [];
    let uid = 1;
    const novo = (t, s = null) => ({ id: uid++, t, s });
    const st = { R, C, K, cell, pc, arqTotal: lv.obj.arquivos || 0, arqSaiu: 0, arqColetado: 0, arqMax: lv.arqTela || 2, wormHit: false, wormCopias: 0 };

    for (let r = 0; r < R; r++) {
      cell.push([]); pc.push([]);
      for (let c = 0; c < C; c++) {
        const ch = mapa[r][c];
        cell[r].push({ hole: ch === '#', virus: ch === 'v' ? 1 : ch === 'V' ? 2 : 0, block: ch === 'b' || ch === 'w' ? 1 : ch === 'B' ? 2 : 0, worm: ch === 'w' ? 1 : 0 });
        pc[r].push(null);
      }
    }
    const dentro = (r, c) => r >= 0 && r < R && c >= 0 && c < C;
    const jogavel = (r, c) => dentro(r, c) && !cell[r][c].hole && !cell[r][c].block;
    const cor = (p) => p && typeof p.t === 'number';
    const combina = (p) => cor(p) && p.s !== 'c';

    /* ---------- enchimento inicial: sem trincas prontas ---------- */
    function sorteiaSem(r, c) {
      const proib = new Set();
      if (c >= 2 && combina(pc[r][c - 1]) && combina(pc[r][c - 2]) && pc[r][c - 1].t === pc[r][c - 2].t) proib.add(pc[r][c - 1].t);
      if (r >= 2 && combina(pc[r - 1][c]) && combina(pc[r - 2][c]) && pc[r - 1][c].t === pc[r - 2][c].t) proib.add(pc[r - 1][c].t);
      if (r >= 1 && c >= 1) { const a = pc[r - 1][c], b = pc[r][c - 1], d = pc[r - 1][c - 1]; if (combina(a) && combina(b) && combina(d) && a.t === b.t && a.t === d.t) proib.add(a.t); }
      const ok = []; for (let t = 0; t < K; t++) if (!proib.has(t)) ok.push(t);
      return ok[Math.floor(rnd() * ok.length)];
    }
    function encher() {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (!jogavel(r, c)) continue;
        if (mapa[r][c] === 'f') { pc[r][c] = novo('f'); st.arqSaiu++; continue; }
        pc[r][c] = novo(sorteiaSem(r, c));
      }
      if (!temJogada()) embaralhar();
    }

    /* ---------- trincas ---------- */
    function grupos() {
      const runs = [];
      for (let r = 0; r < R; r++) {
        let c = 0;
        while (c < C) {
          const p = pc[r][c]; if (!combina(p)) { c++; continue; }
          let e = c + 1; while (e < C && combina(pc[r][e]) && pc[r][e].t === p.t) e++;
          if (e - c >= 3) runs.push({ h: true, t: p.t, cells: Array.from({ length: e - c }, (_, i) => [r, c + i]) });
          c = e;
        }
      }
      for (let c = 0; c < C; c++) {
        let r = 0;
        while (r < R) {
          const p = pc[r][c]; if (!combina(p)) { r++; continue; }
          let e = r + 1; while (e < R && combina(pc[e][c]) && pc[e][c].t === p.t) e++;
          if (e - r >= 3) runs.push({ h: false, t: p.t, cells: Array.from({ length: e - r }, (_, i) => [r + i, c]) });
          r = e;
        }
      }
      if (!runs.length) return [];
      // junta as sequências que dividem casas (formatos em L e T)
      const pai = runs.map((_, i) => i), acha = (i) => (pai[i] === i ? i : (pai[i] = acha(pai[i])));
      const dono = new Map();
      runs.forEach((run, i) => run.cells.forEach(([r, c]) => { const k = r * C + c; if (dono.has(k)) pai[acha(i)] = acha(dono.get(k)); else dono.set(k, i); }));
      const gs = new Map();
      runs.forEach((run, i) => { const g = acha(i); if (!gs.has(g)) gs.set(g, { t: run.t, runs: [], cells: new Map() }); const G = gs.get(g); G.runs.push(run); run.cells.forEach(([r, c]) => G.cells.set(r * C + c, [r, c])); });
      return [...gs.values()];
    }
    /* quadrados 2×2 de peças iguais (viram a tecla). Quadrados encostados da mesma cor viram um grupo só */
    function quadrados() {
      const qs = [];
      for (let r = 0; r + 1 < R; r++) for (let c = 0; c + 1 < C; c++) {
        const p = pc[r][c]; if (!combina(p)) continue;
        const cs = [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]];
        if (!cs.every(([y, x]) => combina(pc[y][x]) && pc[y][x].t === p.t)) continue;
        const ks = cs.map(([y, x]) => y * C + x), q = qs.find((g) => g.t === p.t && ks.some((k) => g.cells.has(k)));
        if (q) cs.forEach(([y, x], i) => q.cells.set(ks[i], [y, x]));
        else qs.push({ t: p.t, runs: [], quad: true, cells: new Map(cs.map(([y, x], i) => [ks[i], [y, x]])) });
      }
      return qs;
    }
    function gruposComQuadrados() {
      const gs = grupos();
      for (const q of quadrados()) {
        const g = gs.find((x) => x.t === q.t && [...q.cells.keys()].some((k) => x.cells.has(k)));
        if (g) { if (!g.quad && !especialDo(g)) { g.quad = true; q.cells.forEach((v, k) => g.cells.set(k, v)); } } // trinca + quadrado: vira tecla
        else gs.push(q);
      }
      return gs;
    }
    function especialDo(g) {
      if (!g.runs.length) return g.quad ? 'k' : null;
      const max = Math.max(...g.runs.map((x) => x.cells.length));
      const temH = g.runs.some((x) => x.h), temV = g.runs.some((x) => !x.h);
      if (max >= 5) return 'c';
      if (temH && temV) return 'b';
      if (max === 4) return g.runs.find((x) => x.cells.length === 4).h ? 'v' : 'h';
      return g.quad ? 'k' : null;
    }
    function lugarDo(g, troca) {
      if (troca) for (const [r, c] of troca) if (g.cells.has(r * C + c)) return [r, c];
      if (!g.runs.length) return [...g.cells.values()][0];
      if (g.runs.length > 1) { // cruzamento do L/T
        const cont = new Map(); g.runs.forEach((x) => x.cells.forEach(([r, c]) => { const k = r * C + c; cont.set(k, (cont.get(k) || 0) + 1); }));
        for (const [k, n] of cont) if (n > 1) return g.cells.get(k);
      }
      const longa = g.runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
      return longa.cells[Math.floor((longa.cells.length - 1) / 2)];
    }

    /* ---------- limpar casas (com reação em cadeia dos especiais) ---------- */
    const evNovo = () => ({ clears: [], beams: [], created: [], virus: [], blocks: [], pts: 0, col: {}, esp: {} });
    function area(s, r, c, extra) {
      const out = [];
      if (s === 'h') for (let x = 0; x < C; x++) out.push([r, x]);
      else if (s === 'v') for (let y = 0; y < R; y++) out.push([y, c]);
      else if (s === 'b') { const n = extra || 1; for (let y = r - n; y <= r + n; y++) for (let x = c - n; x <= c + n; x++) if (dentro(y, x)) out.push([y, x]); }
      return out;
    }
    /* alvo da tecla: uma casa que ajuda no objetivo da fase (nunca as que já estão sumindo) */
    function alvoTecla(r0, c0, visto) {
      const o = lv.obj || {}, livre = (y, x) => !visto.has(y * C + x) && !(y === r0 && x === c0);
      const opc = [];
      const add = (cond) => { for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (!cell[y][x].hole && livre(y, x) && cond(y, x)) opc.push([y, x]); return opc.length; };
      if (o.worms && add((y, x) => cell[y][x].worm > 0)) {}
      else if (o.virus && add((y, x) => cell[y][x].virus > 0)) {}
      else if (o.blocos && add((y, x) => cell[y][x].block > 0 && !cell[y][x].worm)) {}
      else if (o.arquivos && add((y, x) => { if (!combina(pc[y][x])) return false; for (let k = y - 1; k >= 0; k--) if (pc[k][x]?.t === 'f') return true; return false; })) {}
      else if (o.coletar && add((y, x) => combina(pc[y][x]) && o.coletar[pc[y][x].t] != null)) {}
      else add((y, x) => combina(pc[y][x]));
      return opc.length ? opc[Math.floor(rnd() * opc.length)] : null;
    }
    function coresNaMesa() { const s = new Set(); for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (combina(pc[r][c])) s.add(pc[r][c].t); return [...s]; }
    function processa(fila, ev, mult, bloqueios = new Set()) {
      const visto = new Set();
      while (fila.length) {
        const [r, c, porMatch] = fila.shift(); const k = r * C + c;
        if (visto.has(k) || !dentro(r, c)) continue; visto.add(k);
        const ce = cell[r][c];
        if (ce.hole) continue;
        if (ce.block) { bloqueios.add(k); continue; }
        const p = pc[r][c]; if (!p || p.t === 'f') continue;
        pc[r][c] = null;
        ev.clears.push({ r, c, id: p.id, t: p.t, s: p.s });
        if (!porMatch) ev.pts += PONTO * mult;
        if (cor(p)) ev.col[p.t] = (ev.col[p.t] || 0) + 1;
        if (ce.virus) { ce.virus--; ev.virus.push({ r, c, v: ce.virus }); ev.pts += 100; }
        if (p.s) {
          let alvo;
          if (p.s === 'k') { const to = alvoTecla(r, c, visto); alvo = to ? [to] : []; ev.beams.push({ k: 'k', r, c, to, t: p.t, id: p.id, cells: alvo }); alvo.forEach(([y, x]) => fila.push([y, x, false])); continue; }
          if (p.s === 'c') { const cs = coresNaMesa(); const t = p.alvo ?? cs[Math.floor(rnd() * cs.length)]; alvo = []; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (combina(pc[y][x]) && pc[y][x].t === t) alvo.push([y, x]); }
          else alvo = area(p.s, r, c, p.raio);
          ev.beams.push({ k: p.s, r, c, cells: alvo, raio: p.raio });
          alvo.forEach(([y, x]) => fila.push([y, x, false]));
        }
      }
      for (const k of bloqueios) {
        const r = Math.floor(k / C), c = k % C, ce = cell[r][c];
        if (!ce.block) continue;
        const w = !!ce.worm;
        ce.block--;
        if (w && !ce.block) { ce.worm = 0; st.wormHit = true; }
        ev.blocks.push({ r, c, b: ce.block, w }); ev.pts += w ? PONTO_WORM : 100;
      }
    }

    /* um passo de combinação: acha os grupos, limpa, cria os especiais. null se não há trinca */
    function passo(troca, mult = 1) {
      const gs = gruposComQuadrados(); if (!gs.length) return null;
      const ev = evNovo(), fila = [], bloqueios = new Set(), criar = [];
      for (const g of gs) {
        const s = especialDo(g);
        let lugar = null;
        if (s) { lugar = lugarDo(g, troca); criar.push({ r: lugar[0], c: lugar[1], t: g.t, s }); ev.esp[s] = (ev.esp[s] || 0) + 1; ev.pts += BONUS_ESP[s]; }
        ev.pts += PONTO * g.cells.size * mult;
        for (const [r, c] of g.cells.values()) {
          fila.push([r, c, true]);
          for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const y = r + dy, x = c + dx; if (dentro(y, x) && cell[y][x].block) bloqueios.add(y * C + x); }
        }
      }
      processa(fila, ev, mult, bloqueios);
      for (const n of criar) { const p = novo(n.t, n.s); pc[n.r][n.c] = p; ev.created.push({ r: n.r, c: n.c, id: p.id, t: p.t, s: p.s }); }
      return ev;
    }

    /* ---------- troca ---------- */
    const vizinhos = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
    function podeTrocar(a, b) { return vizinhos(a, b) && jogavel(...a) && jogavel(...b) && pc[a[0]][a[1]] && pc[b[0]][b[1]]; }
    function trocar(a, b) { const p = pc[a[0]][a[1]]; pc[a[0]][a[1]] = pc[b[0]][b[1]]; pc[b[0]][b[1]] = p; }
    /* troca com especiais que reagem na hora (nuvem com qualquer peça, ou dois especiais) */
    function combo(a, b) {
      const pa = pc[a[0]][a[1]], pb = pc[b[0]][b[1]];
      if (pa.t === 'f' || pb.t === 'f') return null;
      const temC = pa.s === 'c' || pb.s === 'c';
      if (!temC && !(pa.s && pb.s)) return null;
      const ev = evNovo(), [r, c] = b;
      const tira = (p, y, x) => { pc[y][x] = null; ev.clears.push({ r: y, c: x, id: p.id, t: p.t, s: p.s }); if (cell[y][x].virus) { cell[y][x].virus--; ev.virus.push({ r: y, c: x, v: cell[y][x].virus }); } };
      tira(pa, a[0], a[1]); tira(pb, b[0], b[1]);
      let fila = [];
      if (pa.s === 'c' && pb.s === 'c') {
        ev.beams.push({ k: 'cc', r, c, cells: [] });
        for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) fila.push([y, x, false]);
        ev.pts += 3000;
      } else if (temC) {
        const out = pa.s === 'c' ? pb : pa, nuvem = pa.s === 'c' ? a : b;
        const alvo = []; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (combina(pc[y][x]) && pc[y][x].t === out.t) alvo.push([y, x]);
        if (out.s === 'h' || out.s === 'v' || out.s === 'b') alvo.forEach(([y, x]) => { pc[y][x].s = out.s === 'b' ? 'b' : rnd() < .5 ? 'h' : 'v'; });
        ev.beams.push({ k: 'c', r: nuvem[0], c: nuvem[1], cells: alvo });
        fila = alvo.map(([y, x]) => [y, x, false]);
        if (out.s && out.s !== 'k') { const k = out.s === 'b' ? 'b' : out.s; ev.beams.push({ k, r, c, cells: area(k, r, c) }); }
        ev.pts += out.s ? 1500 : 600;
      } else {
        const s1 = pa.s, s2 = pb.s, lin = (x) => x === 'h' || x === 'v';
        let cells = [];
        if (lin(s1) && lin(s2)) { cells = [...area('h', r, c), ...area('v', r, c)]; ev.beams.push({ k: 'h', r, c, cells: area('h', r, c) }, { k: 'v', r, c, cells: area('v', r, c) }); }
        else if (s1 === 'b' && s2 === 'b') { cells = area('b', r, c, 2); ev.beams.push({ k: 'b', r, c, cells, raio: 2 }); }
        else { for (let d = -1; d <= 1; d++) { if (dentro(r + d, 0)) { cells.push(...area('h', r + d, c)); ev.beams.push({ k: 'h', r: r + d, c, cells: area('h', r + d, c) }); } if (dentro(0, c + d)) { cells.push(...area('v', r, c + d)); ev.beams.push({ k: 'v', r, c: c + d, cells: area('v', r, c + d) }); } } }
        fila = cells.map(([y, x]) => [y, x, false]);
        ev.pts += 800;
      }
      processa(fila, ev, 1);
      return ev;
    }

    /* ---------- queda das peças (um passo por vez, para a animação) ---------- */
    function abastecida(r, c) { // a casa recebe peça vinda de cima pela própria coluna?
      let y = r - 1;
      while (y >= 0) { const ce = cell[y][c]; if (ce.block) return false; if (!ce.hole && pc[y][c]) return true; y--; }
      return true; // chegou ao topo: nasce peça nova
    }
    function sorteiaNova() {
      if (st.arqSaiu < st.arqTotal) {
        let naMesa = 0; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (pc[r][c]?.t === 'f') naMesa++;
        if (naMesa < st.arqMax && rnd() < (naMesa ? .12 : .45)) { st.arqSaiu++; return novo('f'); }
      }
      return novo(Math.floor(rnd() * K));
    }
    function queda() {
      const moves = [], spawns = [], mexeu = new Set();
      for (let r = R - 1; r >= 0; r--) for (let c = 0; c < C; c++) {
        if (!jogavel(r, c) || pc[r][c]) continue;
        let y = r - 1; while (y >= 0 && cell[y][c].hole) y--;
        if (y < 0) { const p = sorteiaNova(); pc[r][c] = p; mexeu.add(p.id); spawns.push({ r, c, id: p.id, t: p.t, s: p.s }); continue; }
        const ce = cell[y][c], p = pc[y][c];
        if (!ce.block && p && !mexeu.has(p.id)) { pc[y][c] = null; pc[r][c] = p; mexeu.add(p.id); moves.push({ id: p.id, de: [y, c], para: [r, c] }); continue; }
        if (!ce.block && !p) continue; // a casa de cima ainda vai receber; espera
        if (abastecida(r, c)) continue;
        // coluna travada por um bloco: escorrega na diagonal
        const lados = rnd() < .5 ? [-1, 1] : [1, -1];
        for (const d of lados) {
          const x = c + d, yy = r - 1;
          if (!jogavel(yy, x)) continue;
          const q = pc[yy][x]; if (!q || mexeu.has(q.id)) continue;
          if (jogavel(r, x) && !pc[r][x]) continue; // ela vai cair reto
          pc[yy][x] = null; pc[r][c] = q; mexeu.add(q.id); moves.push({ id: q.id, de: [yy, x], para: [r, c] }); break;
        }
      }
      return moves.length || spawns.length ? { moves, spawns } : null;
    }

    /* arquivos que chegaram embaixo (saída da coluna) são baixados */
    function baixar() {
      const out = [];
      for (let c = 0; c < C; c++) {
        let r = R - 1; while (r >= 0 && cell[r][c].hole) r--;
        if (r < 0 || cell[r][c].block) continue;
        const p = pc[r][c];
        if (p?.t === 'f') { pc[r][c] = null; st.arqColetado++; out.push({ r, c, id: p.id }); }
      }
      return out;
    }

    /* ---------- jogadas possíveis / embaralhar ---------- */
    function trincaEm(r, c) {
      const p = pc[r][c]; if (!combina(p)) return false;
      const igual = (y, x) => dentro(y, x) && combina(pc[y][x]) && pc[y][x].t === p.t;
      let h = 1; for (let x = c - 1; igual(r, x); x--) h++; for (let x = c + 1; igual(r, x); x++) h++;
      if (h >= 3) return true;
      let v = 1; for (let y = r - 1; igual(y, c); y--) v++; for (let y = r + 1; igual(y, c); y++) v++;
      if (v >= 3) return true;
      for (const [dy, dx] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) if (igual(r + dy, c) && igual(r, c + dx) && igual(r + dy, c + dx)) return true; // quadrado 2×2
      return false;
    }
    function jogadas() {
      const out = [];
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dy, dx] of [[0, 1], [1, 0]]) {
        const a = [r, c], b = [r + dy, c + dx];
        if (!podeTrocar(a, b)) continue;
        const pa = pc[r][c], pb = pc[b[0]][b[1]];
        if (pa.t !== 'f' && pb.t !== 'f' && (pa.s === 'c' || pb.s === 'c' || (pa.s && pb.s))) { out.push([a, b]); continue; }
        trocar(a, b); const ok = trincaEm(...a) || trincaEm(...b); trocar(a, b);
        if (ok) out.push([a, b]);
      }
      return out;
    }
    const temJogada = () => jogadas().length > 0;
    function embaralhar() {
      const pos = [], ps = [];
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (jogavel(r, c) && pc[r][c] && pc[r][c].t !== 'f') { pos.push([r, c]); ps.push(pc[r][c]); }
      for (let n = 0; n < 200; n++) {
        for (let i = ps.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ps[i], ps[j]] = [ps[j], ps[i]]; }
        pos.forEach(([r, c], i) => { pc[r][c] = ps[i]; });
        if (!gruposComQuadrados().length && temJogada()) return true;
      }
      // não achou: troca os tipos até dar
      for (let n = 0; n < 200; n++) {
        pos.forEach(([r, c]) => { if (!pc[r][c].s) pc[r][c].t = sorteiaSem(r, c); });
        if (!gruposComQuadrados().length && temJogada()) return true;
      }
      return false;
    }

    /* turbo final: uma peça comum vira varredura e dispara (sobra de jogadas) */
    function turbo() {
      const ok = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (combina(pc[r][c]) && !pc[r][c].s) ok.push([r, c]);
      if (!ok.length) return null;
      const [r, c] = ok[Math.floor(rnd() * ok.length)];
      pc[r][c].s = rnd() < .5 ? 'h' : 'v';
      return [r, c];
    }
    function dispara(r, c, mult = 1) { const ev = evNovo(); processa([[r, c, false]], ev, mult); return ev; }
    /* pulso elétrico: descarga em cruz a partir da peça escolhida (linha e coluna inteiras) */
    function pulso(r, c) {
      if (!jogavel(r, c) || !pc[r][c]) return null;
      const ev = evNovo(), h = area('h', r, c), v = area('v', r, c);
      ev.beams.push({ k: 'h', r, c, cells: h }, { k: 'v', r, c, cells: v });
      processa([...h, ...v].map(([y, x]) => [y, x, false]), ev, 1);
      ev.pts += 400;
      return ev;
    }
    function martelo(r, c) { if (!jogavel(r, c) || !pc[r][c] || pc[r][c].t === 'f') return null; return dispara(r, c); }

    /* habilidades dos personagens: limpa uma lista de casas (com reação dos especiais e dano em blocos) */
    function limpa(cells, mult = 1) { const ev = evNovo(); processa(cells.map(([r, c]) => [r, c, false]), ev, mult); return ev; }
    /* troca o tipo e/ou o especial de peças comuns: [{ r, c, t?, s? }] → as que mudaram, com o id */
    function converte(lista) {
      const out = [];
      lista.forEach(({ r, c, t, s }) => { const p = pc[r]?.[c]; if (!combina(p)) return; if (t != null) p.t = t; if (s !== undefined) p.s = s; out.push({ r, c, id: p.id, t: p.t, s: p.s }); });
      return out;
    }
    /* peças comuns (sem especial) na mesa */
    const comuns = () => { const ok = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (combina(pc[r][c]) && !pc[r][c].s) ok.push([r, c]); return ok; };
    const contar = () => { let virus = 0, blocos = 0, worms = 0; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const ce = cell[r][c]; virus += ce.virus; if (ce.worm) worms++; else blocos += ce.block; } return { virus, blocos, worms }; };

    /* worm: chamado no fim de cada jogada do jogador. Se nenhum worm foi destruído nela, um worm sorteado
       se copia para uma casa vizinha que tenha uma peça comum (nunca especial nem arquivo).
       Devolve { de: [r, c], r, c, id } (id = a peça que foi engolida) ou null */
    function espalhar() {
      const hit = st.wormHit; st.wormHit = false;
      if (hit || !lv.obj.worms) return null;
      const opc = [];
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (!cell[r][c].worm) continue;
        for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const y = r + dy, x = c + dx;
          if (jogavel(y, x) && combina(pc[y][x]) && !pc[y][x].s) opc.push([r, c, y, x]);
        }
      }
      if (!opc.length) return null;
      const [r0, c0, y, x] = opc[Math.floor(rnd() * opc.length)], p = pc[y][x];
      pc[y][x] = null; cell[y][x].block = 1; cell[y][x].worm = 1; st.wormCopias++;
      if (!temJogada()) embaralhar();
      return { de: [r0, c0], r: y, c: x, id: p.id, t: p.t };
    }

    encher();
    return { st, R, C, cell, pc, jogavel, podeTrocar, trocar, combo, passo, queda, baixar, jogadas, temJogada, embaralhar, turbo, dispara, martelo, pulso, contar, espalhar, limpa, converte, comuns, area };
  }

  /* jogada inteira sem animação (robô de calibragem). Devolve os pontos brutos ou null se a troca não vale */
  function jogarDireto(M, a, b, rnd) {
    if (!M.podeTrocar(a, b)) return null;
    let total = 0, mult = 1;
    const soma = (ev) => { total += ev.pts; return ev; };
    const cascata = () => { for (;;) { while (M.queda()); if (!M.baixar().length) break; } };
    const evs = [];
    let ev = M.combo(a, b);
    if (ev) { evs.push(soma(ev)); cascata(); mult = 2; }
    else {
      M.trocar(a, b);
      ev = M.passo([a, b], mult);
      if (!ev) { M.trocar(a, b); return null; }
      evs.push(soma(ev)); cascata(); mult++;
    }
    let n = 0;
    while ((ev = M.passo(null, mult)) && n++ < 60) { evs.push(soma(ev)); cascata(); mult++; }
    M.espalhar();
    if (!M.temJogada()) M.embaralhar();
    return { pts: total, evs };
  }

  /* objetivo da fase: soma o que cada evento rendeu e diz quanto falta */
  function objetivo(lv, M) {
    const o = lv.obj, col = {}, esp = { listras: 0, sobrecarga: 0, nuvem: 0 };
    const soma = (ev) => {
      for (const [t, n] of Object.entries(ev.col || {})) col[t] = (col[t] || 0) + n;
      esp.listras += (ev.esp?.h || 0) + (ev.esp?.v || 0); esp.sobrecarga += ev.esp?.b || 0; esp.nuvem += ev.esp?.c || 0;
    };
    /* itens do objetivo: [{ k, alvo, feito }] */
    const itens = (pts13 = 0) => {
      const out = [], q = M.contar();
      if (o.pontos) out.push({ k: 'pontos', alvo: o.pontos, feito: Math.min(o.pontos, pts13) });
      if (o.coletar) for (const [t, n] of Object.entries(o.coletar)) out.push({ k: 'p' + t, t: +t, alvo: n, feito: Math.min(n, col[t] || 0) });
      if (o.esp) for (const [k, n] of Object.entries(o.esp)) out.push({ k, alvo: n, feito: Math.min(n, esp[k]) });
      if (o.virus) { lv._virus0 ??= q.virus; out.push({ k: 'virus', alvo: lv._virus0, feito: lv._virus0 - q.virus }); }
      if (o.blocos) { lv._blocos0 ??= q.blocos; out.push({ k: 'blocos', alvo: lv._blocos0, feito: lv._blocos0 - q.blocos }); }
      if (o.worms) { lv._wormsMax = Math.max(lv._wormsMax || 0, q.worms); out.push({ k: 'worms', alvo: lv._wormsMax, feito: lv._wormsMax - q.worms }); } // o alvo cresce se eles se copiarem
      if (o.arquivos) out.push({ k: 'arquivos', alvo: o.arquivos, feito: Math.min(o.arquivos, M.st.arqColetado) });
      return out;
    };
    const completo = (pts13) => itens(pts13).every((x) => x.feito >= x.alvo);
    const soPontos = !o.coletar && !o.esp && !o.virus && !o.blocos && !o.arquivos && !o.worms;
    return { soma, itens, completo, soPontos };
  }

  const api = { criar, jogarDireto, objetivo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HC_comboMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
