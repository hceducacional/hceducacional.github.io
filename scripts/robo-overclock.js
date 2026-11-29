/* Robô de calibragem do Overclock Match (JC-01). Uso: node scripts/robo-overclock.js <fase inicial> <fase final> [partidas] [jogadas,a,testar]
   Mostra a vitória do robô, a mediana de pontos brutos (teto = 0,92 × mediana) e as jogadas que sobram. */
const J = require('path').join(__dirname, '../curso/jogos/');
const Mo = require(J + 'combo-motor.js'), { FASES } = require(J + 'combo-fases.js');
const clone = (x) => JSON.parse(JSON.stringify(x));
function snap(M) { return { cell: clone(M.cell), pc: clone(M.pc), st: clone(M.st) }; }
function rest(M, S) { for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) { Object.assign(M.cell[r][c], S.cell[r][c]); M.pc[r][c] = S.pc[r][c] ? clone(S.pc[r][c]) : null; } Object.assign(M.st, clone(S.st)); }
function estado(M) { const q = M.contar(); return { ...q, arq: M.st.arqColetado }; }
function joga(lv0, movOverride) {
  const lv = clone(lv0); if (movOverride) lv.mov = movOverride;
  const M = Mo.criar(lv), O = Mo.objetivo(clone(lv), M), o = lv.obj;
  let raw = 0, mov = lv.mov, venceu = 0, maxW = M.contar().worms;
  const pts13 = () => 0;
  while (mov > 0) {
    const js = M.jogadas(); if (!js.length) { M.embaralhar(); continue; }
    const S = snap(M), e0 = estado(M);
    let best = null, bs = -1e9;
    for (const [a, b] of js) {
      const res = Mo.jogarDireto(M, a, b); if (!res) { rest(M, S); continue; }
      const e1 = estado(M); let sc = res.pts;
      const col = {}, esp = {}; res.evs.forEach((ev) => { for (const [t, n] of Object.entries(ev.col || {})) col[t] = (col[t] || 0) + n; for (const [k, n] of Object.entries(ev.esp || {})) esp[k] = (esp[k] || 0) + n; });
      if (o.virus) sc += 300 * (e0.virus - e1.virus);
      if (o.blocos) sc += 300 * (e0.blocos - e1.blocos);
      if (o.worms) sc += 700 * (e0.worms - e1.worms);
      if (o.arquivos) sc += 2500 * (e1.arq - e0.arq);
      if (o.coletar) for (const t in o.coletar) sc += 60 * (col[t] || 0);
      if (o.esp) sc += 600 * ((esp.h || 0) + (esp.v || 0) + (esp.b || 0) + (esp.c || 0));
      sc += Math.random() * 30;
      if (sc > bs) { bs = sc; best = [a, b]; }
      rest(M, S);
    }
    if (!best) { M.embaralhar(); continue; }
    const res = Mo.jogarDireto(M, best[0], best[1]); O.soma ? res.evs.forEach(O.soma) : 0;
    raw += res.pts; mov--; maxW = Math.max(maxW, M.contar().worms);
    if (!O.soPontos && O.completo(0)) { venceu = 1; break; }
  }
  if (O.soPontos) venceu = 1; // ponto: depende do teto
  // overclock: jogadas que sobraram viram varreduras (300 + o que limpar)
  for (let k = 0; k < mov; k++) { const c = M.turbo(); if (!c) break; raw += 300; raw += M.dispara(c[0], c[1], 1).pts; for (;;) { while (M.queda()); if (!M.baixar().length) break; } let ev, m = 2; while ((ev = M.passo(null, m++))) { raw += ev.pts; while (M.queda()); M.baixar(); } }
  return { raw, venceu, sobra: mov, maxW };
}
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
const [ini, fim, N = 12, movs] = process.argv.slice(2).map((x, i) => i < 3 ? +x : x);
for (let n = ini; n <= fim; n++) {
  const lv = FASES[n - 1], tent = movs ? movs.split(',').map(Number) : [lv.mov];
  for (const mv of tent) {
    const rs = Array.from({ length: N }, () => joga(lv, mv));
    console.log(`fase ${n} mov ${mv} | vence ${Math.round(100 * rs.filter((x) => x.venceu).length / N)}% | raw mediana ${med(rs.map((x) => x.raw))} | sobra med ${med(rs.map((x) => x.sobra))} | worms max ${med(rs.map((x) => x.maxW))} | teto atual ${lv.teto}`);
  }
}
