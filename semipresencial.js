/* =========================================================
   SEMIPRESENCIAL — frequência e atividades dos cursos semipresenciais
   (só administradores). Os alunos são as matrículas da Secretaria
   marcadas como "Semipresencial"; usa os dados e as funções de secretaria.js.
   Banco: supabase/27-semipresencial.sql (tabelas semi_*).
   Endereços: #semipresencial (início) · /chamada[/AAAA-MM-DD] · /checkin ·
   /alunos · /atividades[/AAAA-MM-DD] · /relatorio[/AAAA-MM]
   ========================================================= */
const SEMI = { ready: false, aulas: [], pres: [], disc: [], ativ: [] };
const SEMI_NAV = [['', 'Início', 'grid', '#5a5a5e', '#1d1d1f'], ['chamada', 'Chamada', 'check', '#34c759', '#1f9d55'],
  ['checkin', 'Check-in', 'smartphone', '#4aa3ff', '#0a5fd7'], ['alunos', 'Alunos', 'users', '#ffb340', '#f08a00'],
  ['atividades', 'Atividades', 'link', '#ff6fa8', '#e0306f'], ['relatorio', 'Relatório', 'report', '#b18cff', '#7c4dff']];
const SEMI_CORES = {
  verde: ['#34c759', '#0b8a4a'], azul: ['#4aa3ff', '#0a5fd7'], roxo: ['#b18cff', '#6d3fe0'], rosa: ['#ff6fa8', '#d61f69'],
  laranja: ['#ffb340', '#ea6a00'], vermelho: ['#ff6b6b', '#c8102e'], turquesa: ['#2dd4bf', '#0d8277'], grafite: ['#6e6e73', '#1d1d1f'],
};
const semiF = { fac: '', curso: '', per: '', q: '' }; // filtros (os mesmos em todas as abas)

/* ---------- dados ---------- */
async function semiLoad(force) {
  await secLoad(force);
  if (!SEC.semiOk) { const e = new Error('semi'); e.semi = true; throw e; }
  const [a, p, d, t] = await Promise.all([
    secFetchAll('semi_aulas', '*', 'data'), secFetchAll('semi_presencas', 'data,matricula_id,presente,origem,registrado_em', 'data'),
    secFetchAll('semi_disciplinas', '*', 'ordem'), secFetchAll('semi_atividades', '*', 'data'),
  ]);
  Object.assign(SEMI, { aulas: a, pres: p, disc: d, ativ: t, ready: true });
}
const semiErr = (err) => (err?.semi || /semi_|semipresencial/i.test(String(err?.message || ''))
  ? 'O banco do Semipresencial ainda não foi criado. Rode o script supabase/27-semipresencial.sql no Supabase.' : secErr(err));

// matrículas do semipresencial (ativas = entram na chamada)
const semiMats = (todas = false) => SEC.mats.filter((m) => m.semipresencial && (todas || m.status === 'ativo'));
function semiInfo(m) {
  const a = secAluno(m.aluno_id), c = secCurso(m.curso_id), pp = secPeriodo(m);
  return { a, c, nome: a?.nome || 'Aluno', curso: c?.nome || 'Curso não informado', fac: secLNome(c?.faculdade_id), per: pp?.n || null, turma: m.turma || '' };
}
const semiSort = (list) => list.sort((x, y) => semiInfo(x).nome.localeCompare(semiInfo(y).nome, 'pt'));
const semiPres = (data, mid) => SEMI.pres.find((p) => p.data === data && p.matricula_id === mid);
const semiAula = (data) => SEMI.aulas.find((a) => a.data === data);
// dias de encontro: os registrados como aula e os que têm alguma presença
const semiDias = () => [...new Set([...SEMI.aulas.map((a) => a.data), ...SEMI.pres.map((p) => p.data)])].sort();
const semiDiasMes = (ym) => semiDias().filter((d) => d.startsWith(ym));
const semiDataLonga = (s) => { const [y, m, d] = s.split('-').map(Number); return `${DIAS[new Date(y, m - 1, d).getDay()]}, ${d} de ${MESES[m - 1]}`; };
const semiDiaTxt = (s) => `dia ${+s.slice(8, 10)} de ${MESES[+s.slice(5, 7) - 1]}`;
const semiAddDias = (s, n) => { const [y, m, d] = s.split('-').map(Number); const t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const semiAddMes = (ym, n) => { const [y, m] = ym.split('-').map(Number); const t = new Date(y, m - 1 + n, 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`; };
const semiValidDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
// frequência no mês: presenças ÷ encontros do mês
function semiFreq(m, dias) {
  const p = dias.filter((d) => semiPres(d, m.id)?.presente).length;
  return { p, total: dias.length, pct: dias.length ? Math.round((p / dias.length) * 100) : null };
}

/* ---------- filtros ---------- */
function semiFiltered(list) {
  const q = secFold(semiF.q.trim()), qd = q.replace(/\D/g, '');
  return list.filter((m) => {
    const i = semiInfo(m);
    if (semiF.fac && i.c?.faculdade_id !== semiF.fac) return false;
    if (semiF.curso && i.curso !== semiF.curso) return false;
    if (semiF.per && String(i.per) !== semiF.per) return false;
    if (q && !(secFold(i.nome).includes(q) || (qd.length >= 3 && i.a?.cpf?.includes(qd)))) return false;
    return true;
  });
}
function semiFilterBar(base) {
  const infos = base.map(semiInfo);
  const facIds = [...new Set(infos.map((i) => i.c?.faculdade_id).filter(Boolean))];
  const cursos = [...new Set(infos.map((i) => i.curso))].sort((a, b) => a.localeCompare(b, 'pt'));
  const pers = [...new Set(infos.map((i) => i.per).filter(Boolean))].sort((a, b) => a - b);
  return `
    <div class="sc-tools semi-tools">
      <label class="sc-search"><i data-icon="search"></i><input type="search" data-f="q" placeholder="Buscar por nome ou CPF" value="${esc(semiF.q)}" autocomplete="off"></label>
      <select data-f="fac" aria-label="Faculdade">${secOpts(facIds.map((id) => [id, secLNome(id)]), semiF.fac, 'Todas as faculdades')}</select>
      <select data-f="curso" aria-label="Curso">${secOpts(cursos, semiF.curso, 'Todos os cursos')}</select>
      <select data-f="per" aria-label="Período">${secOpts(pers.map((n) => [String(n), `${n}º período`]), semiF.per, 'Todos os períodos')}</select>
    </div>`;
}
function semiBindFilters(root, draw) {
  root.querySelectorAll('[data-f]').forEach((el) => el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => { semiF[el.dataset.f] = el.value; draw(); }));
}

/* ---------- moldura ---------- */
let semiSoft = false;
function semiShell(view, tab, title, sub, body, extra = '') {
  const head = `
      <div>
        <p class="page-kicker">Semipresencial</p>
        <h1 class="page-title">${title}</h1>
        ${sub ? `<p class="page-sub">${sub}</p>` : ''}
      </div>
      <div class="sc-head-act">${extra}</div>`;
  const shell = view.querySelector(':scope > .semi-shell');
  if (shell) {
    semiSoft = true;
    shell.querySelector('.sc-head').innerHTML = head;
    shell.querySelectorAll('.sc-nav [data-t]').forEach((a) => { const on = a.dataset.t === tab; a.classList.toggle('on', on); a.setAttribute('aria-selected', on); });
    const box = shell.querySelector('.sc-body');
    const changed = box.dataset.tab !== tab;
    box.dataset.tab = tab; box.innerHTML = body;
    paintIcons(shell.querySelector('.sc-head')); paintIcons(box);
    shell._moveInd?.();
    if (changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      [...box.children].slice(0, 6).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 480, delay: i * 60, easing: 'cubic-bezier(.28, .11, .32, 1)', fill: 'backwards' }));
    }
    return;
  }
  semiSoft = false;
  view.innerHTML = `
  <div class="wrap sc semi semi-shell">
    <header class="sc-head">${head}</header>
    <nav class="sc-nav ap-pills" role="tablist" aria-label="Seções do semipresencial">
      <span class="ap-pill-ind" aria-hidden="true"></span>
      ${SEMI_NAV.map(([r, t, ico, a, b]) => `<a href="#semipresencial${r ? '/' + r : ''}" data-t="${r}" role="tab" aria-selected="${tab === r}" class="ap-pill ${tab === r ? 'on' : ''}" style="--a:${a};--b:${b}"><i data-icon="${ico}"></i><span>${t}</span></a>`).join('')}
    </nav>
    <div class="sc-body" data-tab="${tab}">${body}</div>
  </div>`;
  paintIcons(view);
  const shellEl = view.querySelector('.semi-shell'), nav = shellEl.querySelector('.sc-nav'), ind = nav.querySelector('.ap-pill-ind');
  shellEl._moveInd = (instant) => {
    const on = nav.querySelector('.ap-pill.on'); if (!on) return;
    if (instant) ind.style.transition = 'none';
    ind.style.width = on.offsetWidth + 'px';
    ind.style.transform = `translateX(${on.offsetLeft}px)`;
    ind.style.setProperty('--a', on.style.getPropertyValue('--a'));
    ind.style.setProperty('--b', on.style.getPropertyValue('--b'));
    if (instant) { void ind.offsetWidth; ind.style.transition = ''; }
    if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2, behavior: instant ? 'auto' : 'smooth' });
  };
  shellEl._moveInd(true);
  new ResizeObserver(() => shellEl._moveInd(true)).observe(nav);
  document.fonts?.ready.then(() => shellEl._moveInd(true));
}

/* ---------- mini calendário do mês ---------- */
function semiCalendar(ym, sel, hrefDay) {
  const [y, m] = ym.split('-').map(Number), first = new Date(y, m - 1, 1).getDay(), n = new Date(y, m, 0).getDate();
  const dias = new Set(semiDiasMes(ym)), hoje = secToday();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push('<span></span>');
  for (let d = 1; d <= n; d++) {
    const s = `${ym}-${String(d).padStart(2, '0')}`;
    cells.push(`<a href="${hrefDay(s)}" class="semi-cal-d${dias.has(s) ? ' has' : ''}${s === hoje ? ' today' : ''}${s === sel ? ' sel' : ''}">${d}</a>`);
  }
  return `<div class="semi-cal">
    <div class="semi-cal-h">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => `<span>${x}</span>`).join('')}</div>
    <div class="semi-cal-g">${cells.join('')}</div>
  </div>`;
}

/* =========================================================
   INÍCIO
   ========================================================= */
let semiHomeMes = '';
function semiHome(view) {
  const hoje = secToday(), ym = semiHomeMes || hoje.slice(0, 7);
  const mats = semiMats(), dias = semiDiasMes(ym);
  const presMes = SEMI.pres.filter((p) => p.data.startsWith(ym) && p.presente).length;
  const hojeP = SEMI.pres.filter((p) => p.data === hoje && p.presente).length;
  const freqs = mats.map((m) => [m, semiFreq(m, dias)]);
  const media = dias.length && mats.length ? Math.round(freqs.reduce((s, [, f]) => s + f.pct, 0) / mats.length) : null;
  const rank = freqs.filter(([, f]) => f.p).sort((a, b) => b[1].p - a[1].p || semiInfo(a[0]).nome.localeCompare(semiInfo(b[0]).nome, 'pt')).slice(0, 10);
  const comFreq = freqs.filter(([, f]) => f.p).length;
  const ativHoje = SEMI.ativ.filter((a) => a.data === hoje && a.links.length).length;
  const now = new Date(), h = now.getHours();
  const hello = h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
  const first = (typeof meName === 'function' ? String(meName() || '') : '').trim().split(/\s+/)[0];
  const [y, m] = ym.split('-').map(Number);

  const body = `
    <div class="sw-grid">
      <section class="sw sw-hero">
        <span class="sw-hero-glow" aria-hidden="true"></span>
        <p class="sw-hero-hi">${hello}${first ? ', ' + esc(first) : ''}</p>
        <h2>${DIAS[now.getDay()]}, ${now.getDate()} de ${MESES[now.getMonth()]}</h2>
        <p class="sw-hero-sum">${semiAula(hoje) || hojeP ? `Hoje: ${hojeP} ${hojeP === 1 ? 'presença registrada' : 'presenças registradas'} de ${mats.length} alunos.` : 'Nenhuma chamada aberta hoje.'}${ativHoje ? ` ${ativHoje} ${ativHoje === 1 ? 'disciplina com atividades' : 'disciplinas com atividades'} para hoje.` : ''}</p>
        <div class="sw-hero-kpis">
          <a href="#semipresencial/alunos"><b>${mats.length}</b><span>alunos</span></a>
          <a href="#semipresencial/relatorio/${ym}"><b>${presMes}</b><span>presenças no mês</span></a>
          <a href="#semipresencial/chamada"><b>${dias.length}</b><span>${dias.length === 1 ? 'encontro' : 'encontros'} no mês</span></a>
        </div>
      </section>

      <section class="sw semi-sw-acts">
        <a class="semi-act" href="#semipresencial/chamada" style="--c:#1f9d55"><span class="sw-ico"><i data-icon="check"></i></span><b>Fazer a chamada</b><small>Presença e falta do dia</small></a>
        <a class="semi-act" href="#semipresencial/checkin" style="--c:#0a5fd7"><span class="sw-ico"><i data-icon="smartphone"></i></span><b>Check-in no tablet</b><small>O aluno digita o CPF</small></a>
        <a class="semi-act" href="#semipresencial/atividades" style="--c:#e0306f"><span class="sw-ico"><i data-icon="link"></i></span><b>Atividades do dia</b><small>Links prontos para o WhatsApp</small></a>
        <a class="semi-act" href="#semipresencial/relatorio/${ym}" style="--c:#7c4dff"><span class="sw-ico"><i data-icon="report"></i></span><b>Relatório do mês</b><small>Frequência de cada aluno</small></a>
      </section>

      <section class="sw semi-sw-cal" style="--c:#1f9d55">
        <header><span class="sw-ico"><i data-icon="calendar"></i></span><h2>${MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1)} ${y}</h2>
          <button type="button" class="sw-add" data-mes="-1" aria-label="Mês anterior"><i data-icon="left"></i></button>
          <button type="button" class="sw-add" data-mes="1" aria-label="Próximo mês"><i data-icon="right"></i></button></header>
        ${semiCalendar(ym, '', (s) => `#semipresencial/chamada/${s}`)}
        <p class="semi-cal-leg"><span class="has"></span>dia com chamada · toque num dia para abrir</p>
      </section>

      <section class="sw semi-sw-rank" style="--c:#f08a00">
        <header><span class="sw-ico"><i data-icon="trophy"></i></span><h2>Mais presentes no mês</h2></header>
        <div class="sw-body">${rank.length ? rank.map(([mm, f], i) => { const inf = semiInfo(mm); return `<a class="sw-row" href="#secretaria/aluno/${mm.aluno_id}">
          <span class="semi-rank-n${i < 3 ? ' top' : ''}">${i + 1}º</span><span class="sw-row-t"><b>${esc(inf.nome)}</b><small>${esc(inf.curso)}</small></span>
          <span class="sw-chip">${f.p} ${f.p === 1 ? 'presença' : 'presenças'}</span></a>`; }).join('')
          : '<div class="sw-empty"><i data-icon="trophy"></i><span>Nenhuma presença registrada neste mês.</span></div>'}</div>
      </section>

      <section class="sw semi-sw-perf" style="--c:#7c4dff">
        <header><span class="sw-ico"><i data-icon="report"></i></span><h2>Desempenho do mês</h2></header>
        <div class="semi-perf">
          <div><b>${media == null ? '—' : media + '%'}</b><span>assiduidade média</span><i style="--p:${(media || 0) / 100}"></i></div>
          <div><b>${comFreq}</b><span>${comFreq === 1 ? 'aluno com presença' : 'alunos com presença'}</span><i style="--p:${mats.length ? comFreq / mats.length : 0}"></i></div>
          <div><b>${dias.length}</b><span>${dias.length === 1 ? 'dia de encontro' : 'dias de encontro'}</span><i style="--p:${Math.min(1, dias.length / 8)}"></i></div>
        </div>
      </section>
    </div>
    ${!mats.length ? `<p class="semi-note"><i data-icon="alert"></i><span>Nenhum aluno no Semipresencial ainda. Vá em <a href="#semipresencial/alunos">Alunos</a> e adicione as matrículas da Secretaria.</span></p>` : ''}`;
  semiShell(view, '', 'Início', 'Frequência e atividades dos cursos semipresenciais.', body);
  view.querySelectorAll('[data-mes]').forEach((b) => b.addEventListener('click', () => { semiHomeMes = semiAddMes(ym, +b.dataset.mes); semiHome(view); }));
}

/* =========================================================
   CHAMADA
   ========================================================= */
async function semiEnsureAula(data) {
  if (semiAula(data)) return;
  const { data: row, error } = await sb.from('semi_aulas').upsert({ data }, { onConflict: 'data', ignoreDuplicates: true }).select().maybeSingle();
  if (error) throw error;
  if (!semiAula(data)) SEMI.aulas.push(row || { data, finalizada: false });
}
async function semiSetPres(data, mids, presente, origem = 'chamada') {
  if (!mids.length) return;
  await semiEnsureAula(data);
  const rows = mids.map((matricula_id) => ({ data, matricula_id, presente, origem, registrado_em: new Date().toISOString() }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await sb.from('semi_presencas').upsert(rows.slice(i, i + 500), { onConflict: 'data,matricula_id' });
    if (error) throw error;
  }
  rows.forEach((r) => { const ex = semiPres(data, r.matricula_id); if (ex) Object.assign(ex, r); else SEMI.pres.push(r); });
}
async function semiDelPres(data, mid) {
  const { error } = await sb.from('semi_presencas').delete().eq('data', data).eq('matricula_id', mid);
  if (error) throw error;
  SEMI.pres = SEMI.pres.filter((p) => !(p.data === data && p.matricula_id === mid));
}

function semiChamada(view, data) {
  const hoje = secToday();
  if (!semiValidDate(data)) data = hoje;
  const aula = semiAula(data);
  const dias = semiDias(), prev = [...dias].reverse().find((d) => d < data), next = dias.find((d) => d > data);
  const extra = `
    <div class="semi-datebar">
      <a class="sc-x" href="#semipresencial/chamada/${semiAddDias(data, -1)}" aria-label="Dia anterior"><i data-icon="left"></i></a>
      <label class="semi-date"><i data-icon="calendar"></i><input type="date" id="semi-d" value="${data}" aria-label="Data da chamada"></label>
      <a class="sc-x" href="#semipresencial/chamada/${semiAddDias(data, 1)}" aria-label="Próximo dia"><i data-icon="right"></i></a>
      ${data !== hoje ? `<a class="sc-mini" href="#semipresencial/chamada/${hoje}">Hoje</a>` : ''}
    </div>`;
  const body = `
    <div class="semi-sum" id="semi-sum"></div>
    ${semiFilterBar(semiMats())}
    <div class="semi-bulk">
      <button type="button" class="btn-soft" id="semi-all"><i data-icon="check"></i>Marcar todos presentes</button>
      <button type="button" class="btn-dark" id="semi-fin"><i data-icon="lock"></i>${aula?.finalizada ? 'Chamada finalizada' : 'Finalizar chamada'}</button>
      <button type="button" class="btn-soft sc-danger" id="semi-clear"><i data-icon="trash"></i>Limpar dia</button>
      <span class="semi-jump">${prev ? `<a href="#semipresencial/chamada/${prev}">‹ encontro de ${secDate(prev).slice(0, 5)}</a>` : ''}${next ? `<a href="#semipresencial/chamada/${next}">encontro de ${secDate(next).slice(0, 5)} ›</a>` : ''}</span>
    </div>
    <p class="sc-result" id="semi-count"></p>
    <div class="sc-list semi-list" id="semi-list"></div>`;
  semiShell(view, 'chamada', semiDataLonga(data), aula?.finalizada ? 'Chamada finalizada: quem não estava na folha recebeu falta. Ainda dá para corrigir aluno por aluno.'
    : 'Toque em Presente ou Falta. Ao finalizar, quem ficou sem marcação recebe falta.', body, extra);

  const all = semiSort(semiMats());
  const sum = () => {
    const pres = all.map((m) => semiPres(data, m.id));
    const p = pres.filter((x) => x?.presente).length, f = pres.filter((x) => x && !x.presente).length;
    $('#semi-sum').innerHTML = `
      <div style="--c:#1f9d55"><b>${p}</b><span>presentes</span></div>
      <div style="--c:#d70015"><b>${f}</b><span>faltas</span></div>
      <div style="--c:#86868b"><b>${all.length - p - f}</b><span>sem marcação</span></div>
      <div class="${semiAula(data)?.finalizada ? 'fin' : ''}" style="--c:#0a5fd7"><b><i data-icon="${semiAula(data)?.finalizada ? 'lock' : 'clock'}"></i></b><span>${semiAula(data)?.finalizada ? 'finalizada' : 'em aberto'}</span></div>`;
    paintIcons($('#semi-sum'));
  };
  const row = (m) => {
    const i = semiInfo(m), p = semiPres(data, m.id), st = p ? (p.presente ? 'p' : 'f') : '';
    return `<div class="sc-item semi-row ${st}" data-m="${m.id}">
      <span class="sc-av">${esc(initials(i.nome))}</span>
      <span class="sc-item-t"><b>${esc(i.nome)}</b><small>${[i.curso, i.per && i.per + 'º período', i.turma, i.fac].filter(Boolean).map(esc).join(' · ')}${p?.origem === 'checkin' ? ' · <em class="semi-ck">check-in</em>' : ''}</small></span>
      <span class="semi-pf" role="group" aria-label="Presença">
        <button type="button" data-v="p" class="${st === 'p' ? 'on' : ''}" aria-pressed="${st === 'p'}"><i data-icon="check"></i><span>Presente</span></button>
        <button type="button" data-v="f" class="${st === 'f' ? 'on' : ''}" aria-pressed="${st === 'f'}"><i data-icon="x"></i><span>Falta</span></button>
      </span></div>`;
  };
  const draw = () => {
    const list = semiFiltered(all);
    $('#semi-count').textContent = `${list.length} ${list.length === 1 ? 'aluno' : 'alunos'}${list.length !== all.length ? ` de ${all.length}` : ''}`;
    $('#semi-list').innerHTML = list.length ? list.map(row).join('')
      : `<div class="sc-none"><p>${all.length ? 'Nenhum aluno com esses filtros.' : 'Nenhum aluno no Semipresencial ainda.'}</p>${all.length ? '' : '<a class="btn-dark" href="#semipresencial/alunos">Adicionar alunos</a>'}</div>`;
    paintIcons($('#semi-list')); sum();
  };
  semiBindFilters(view, draw);
  $('#semi-d').addEventListener('change', (e) => { if (semiValidDate(e.target.value)) location.hash = `#semipresencial/chamada/${e.target.value}`; });
  $('#semi-list').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    const el = b.closest('[data-m]'), mid = el.dataset.m, cur = semiPres(data, mid), want = b.dataset.v === 'p';
    el.querySelectorAll('button').forEach((x) => { x.disabled = true; });
    try {
      if (cur && cur.presente === want) await semiDelPres(data, mid); // tocar de novo desmarca
      else await semiSetPres(data, [mid], want);
    } catch (err) { toast(semiErr(err)); }
    const m = SEC.mats.find((x) => x.id === mid);
    el.outerHTML = row(m); paintIcons($(`[data-m="${mid}"]`)); sum();
  });
  $('#semi-all').addEventListener('click', async () => {
    const ids = semiFiltered(all).filter((m) => !semiPres(data, m.id)?.presente).map((m) => m.id);
    if (!ids.length) return toast('Todos já estão presentes.');
    if (!(await confirmDialog({ title: `Marcar ${ids.length} ${ids.length === 1 ? 'aluno' : 'alunos'} como presentes?`, sub: 'Vale para a lista que está na tela (com os filtros aplicados).', ok: 'Marcar presentes', icon: 'check' }))) return;
    try { await semiSetPres(data, ids, true); toast('Presenças registradas.'); } catch (err) { toast(semiErr(err)); }
    draw();
  });
  $('#semi-fin').addEventListener('click', async () => {
    const sem = all.filter((m) => !semiPres(data, m.id)).map((m) => m.id);
    if (semiAula(data)?.finalizada && !sem.length) return toast('Esta chamada já foi finalizada.');
    if (!(await confirmDialog({ title: 'Finalizar a chamada?', sub: sem.length ? `${sem.length} ${sem.length === 1 ? 'aluno sem marcação recebe' : 'alunos sem marcação recebem'} falta. Depois ainda dá para corrigir um por um.` : 'Todos os alunos já estão marcados.', ok: 'Finalizar', icon: 'lock' }))) return;
    try {
      await semiSetPres(data, sem, false, 'automatica');
      await semiEnsureAula(data);
      const em = new Date().toISOString();
      const { error } = await sb.from('semi_aulas').update({ finalizada: true, finalizada_em: em }).eq('data', data); if (error) throw error;
      Object.assign(semiAula(data), { finalizada: true, finalizada_em: em });
      toast('Chamada finalizada.'); route();
    } catch (err) { toast(semiErr(err)); }
  });
  $('#semi-clear').addEventListener('click', async () => {
    const n = SEMI.pres.filter((p) => p.data === data).length;
    if (!n && !semiAula(data)) return toast('Não há nada registrado neste dia.');
    if (!(await confirmDialog({ title: 'Limpar este dia?', sub: `Apaga ${n} ${n === 1 ? 'registro' : 'registros'} de presença e falta de ${secDate(data)}. Não dá para desfazer.`, ok: 'Limpar dia' }))) return;
    try {
      const { error } = await sb.from('semi_presencas').delete().eq('data', data); if (error) throw error;
      const { error: e2 } = await sb.from('semi_aulas').delete().eq('data', data); if (e2) throw e2;
      SEMI.pres = SEMI.pres.filter((p) => p.data !== data); SEMI.aulas = SEMI.aulas.filter((a) => a.data !== data);
      toast('Dia limpo.'); route();
    } catch (err) { toast(semiErr(err)); }
  });
  draw();
}

/* =========================================================
   CHECK-IN (tablet do polo, logado num administrador)
   ========================================================= */
function semiCheckinPage(view) {
  const hoje = secToday();
  const regs = SEMI.pres.filter((p) => p.data === hoje && p.origem === 'checkin').sort((a, b) => (b.registrado_em || '').localeCompare(a.registrado_em || ''));
  const body = `
    <div class="semi-ck-grid">
      <section class="semi-ck-hero">
        <span class="sw-hero-glow" aria-hidden="true"></span>
        <span class="semi-ck-ico"><i data-icon="smartphone"></i></span>
        <h2>Modo tablet</h2>
        <p>A tela fica só com o teclado: o aluno digita o CPF e a presença de hoje é registrada. Nada mais do site fica à vista.</p>
        <button type="button" class="semi-ck-open" id="semi-kiosk"><i data-icon="smartphone"></i>Abrir o modo tablet</button>
        <small>Para sair, segure o botão “Sair” no canto da tela por 2 segundos.</small>
      </section>
      <section class="sw semi-ck-list" style="--c:#0a5fd7">
        <header><span class="sw-ico"><i data-icon="check"></i></span><h2>Check-ins de hoje</h2><b class="sw-n">${regs.length}</b></header>
        <div class="sw-body">${regs.length ? regs.map((p) => { const m = SEC.mats.find((x) => x.id === p.matricula_id), i = m && semiInfo(m);
          return `<div class="sw-row"><span class="sc-av">${esc(initials(i?.nome || '?'))}</span><span class="sw-row-t"><b>${esc(i?.nome || 'Aluno')}</b><small>${esc(i?.curso || '')}</small></span>
            <span class="sw-chip">${p.registrado_em ? new Date(p.registrado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''}</span></div>`; }).join('')
          : '<div class="sw-empty"><i data-icon="smartphone"></i><span>Ninguém fez check-in hoje ainda.</span></div>'}</div>
      </section>
    </div>`;
  semiShell(view, 'checkin', 'Check-in por CPF', 'Presença feita pelo próprio aluno, no tablet do polo.', body);
  $('#semi-kiosk').addEventListener('click', semiKiosk);
}

function semiKiosk() {
  if (document.querySelector('.sk')) return;
  const wrap = document.createElement('div');
  wrap.className = 'sk';
  wrap.innerHTML = `
    <button type="button" class="sk-exit" aria-label="Sair do modo tablet (segure)"><i class="sk-exit-ring"></i>Sair</button>
    <aside class="sk-side">
      <div class="sk-brand"><span class="sk-logo"><img src="assets/icons/logo-hc.webp" alt="" onerror="this.remove()"></span>
        <span><b>HC Instituto</b><small>Educacional</small></span></div>
      <div class="sk-clock"><b id="sk-hora"></b><span>${semiDataLonga(secToday())}</span></div>
      <ol class="sk-steps">
        <li><span>1</span><p>Digite o seu CPF</p></li>
        <li><span>2</span><p>Toque em <strong>Confirmar presença</strong></p></li>
        <li><span>3</span><p>Pronto, sua presença está registrada</p></li>
      </ol>
      <p class="sk-help">Dúvidas? Procure a secretaria do polo.</p>
    </aside>
    <main class="sk-in">
      <p class="sk-kicker">Semipresencial · Check-in</p>
      <h1>Registre sua presença</h1>
      <div class="sk-cpf" aria-live="polite"><small>CPF</small><span id="sk-cpf">000.000.000-00</span><em id="sk-hint">Digite os 11 números</em></div>
      <div class="sk-pad">
        ${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => `<button type="button" data-k="${n}">${n}</button>`).join('')}
        <button type="button" data-k="c" class="sk-fn sk-clear">Limpar</button>
        <button type="button" data-k="0">0</button>
        <button type="button" data-k="b" class="sk-fn" aria-label="Apagar"><i data-icon="left"></i></button>
      </div>
      <button type="button" class="sk-go" id="sk-go" disabled><i data-icon="check"></i>Confirmar presença</button>
    </main>
    <div class="sk-res" id="sk-res" hidden></div>`;
  document.body.appendChild(wrap);
  document.body.classList.add('modal-open', 'sk-on');
  paintIcons(wrap);
  try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) { /* sem tela cheia */ }
  let cpf = '', busy = false, timer = null;
  // o que já foi digitado fica branco; o resto do molde (000.000.000-00) fica apagado
  const fmt = (d) => { const molde = '000.000.000-00'; let k = 0, out = ''; for (const ch of molde) { if (ch === '0' && k < d.length) out += `<b>${d[k++]}</b>`; else out += ch; } return out; };
  const paint = () => {
    $('#sk-cpf').innerHTML = fmt(cpf);
    $('#sk-hint').textContent = cpf.length === 11 ? 'Agora toque em Confirmar presença' : cpf.length ? `Faltam ${11 - cpf.length} ${11 - cpf.length === 1 ? 'número' : 'números'}` : 'Digite os 11 números';
    wrap.querySelector('.sk-cpf').classList.toggle('full', cpf.length === 11);
    $('#sk-go').disabled = cpf.length !== 11;
  };
  const res = $('#sk-res');
  const show = (tone, icon, title, text, ms = 3500) => {
    res.className = `sk-res ${tone}`; res.hidden = false;
    res.innerHTML = `<span class="sk-res-ico"><i data-icon="${icon}"></i></span><h2>${esc(title)}</h2><p>${esc(text)}</p>`;
    paintIcons(res);
    clearTimeout(timer); timer = setTimeout(() => { res.hidden = true; cpf = ''; paint(); }, ms);
  };
  res.addEventListener('click', () => { clearTimeout(timer); res.hidden = true; cpf = ''; paint(); });
  const press = (k) => {
    if (busy || !res.hidden) return;
    if (k === 'c') cpf = ''; else if (k === 'b') cpf = cpf.slice(0, -1); else if (/\d/.test(k) && cpf.length < 11) cpf += k;
    paint();
  };
  const go = async () => {
    if (busy || cpf.length !== 11) return;
    busy = true; $('#sk-go').disabled = true;
    try {
      // busca no banco na hora (pega alunos cadastrados depois de abrir o tablet)
      const { data: al, error } = await sb.from('sec_alunos').select('id,nome').eq('cpf', cpf).maybeSingle(); if (error) throw error;
      if (!al) return show('bad', 'alert', 'CPF não encontrado', 'Confira os números e tente de novo. Se continuar, procure a secretaria.');
      const { data: ms, error: e2 } = await sb.from('sec_matriculas').select('id').eq('aluno_id', al.id).eq('semipresencial', true).eq('status', 'ativo'); if (e2) throw e2;
      const nome = al.nome.split(/\s+/)[0]; const Nome = nome[0].toUpperCase() + nome.slice(1).toLowerCase();
      if (!ms.length) return show('warn', 'alert', `Olá, ${Nome}!`, 'Você não está na lista do semipresencial. Procure a secretaria do polo.');
      const hoje = secToday(), ids = ms.map((x) => x.id);
      const { data: ja } = await sb.from('semi_presencas').select('matricula_id').eq('data', hoje).eq('presente', true).in('matricula_id', ids);
      if (ja && ja.length === ids.length) return show('ok', 'check', `${Nome}, você já está presente!`, 'Sua presença de hoje já tinha sido registrada.');
      await semiSetPres(hoje, ids.filter((id) => !ja?.some((x) => x.matricula_id === id)), true, 'checkin');
      show('ok', 'check', `Presença registrada, ${Nome}!`, 'Bom encontro hoje.');
    } catch (err) {
      console.error(err); show('bad', 'alert', 'Não deu certo', 'Verifique a internet do tablet e tente de novo.');
    } finally { busy = false; paint(); }
  };
  wrap.querySelector('.sk-pad').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
  $('#sk-go').addEventListener('click', go);
  const onKey = (e) => {
    if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('b'); else if (e.key === 'Escape') press('c'); else if (e.key === 'Enter') go();
    e.preventDefault();
  };
  document.addEventListener('keydown', onKey);
  // sair: segurar 2 segundos (evita o aluno sair sem querer e cair no site do administrador)
  const exit = wrap.querySelector('.sk-exit'); let hold = null;
  const start = (e) => { e.preventDefault(); exit.classList.add('hold'); hold = setTimeout(close, 2000); };
  const stop = () => { exit.classList.remove('hold'); clearTimeout(hold); };
  exit.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => exit.addEventListener(ev, stop));
  exit.addEventListener('contextmenu', (e) => e.preventDefault());
  function close() {
    clearTimeout(timer); document.removeEventListener('keydown', onKey); wrap.dispatchEvent(new Event('remove-clock'));
    document.body.classList.remove('modal-open', 'sk-on');
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* ok */ }
    wrap.remove(); route();
  }
  const hora = () => { const el = wrap.querySelector('#sk-hora'); if (el) el.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
  hora(); const relogio = setInterval(hora, 15000);
  wrap.addEventListener('remove-clock', () => clearInterval(relogio));
  paint();
}

/* =========================================================
   ALUNOS
   ========================================================= */
function semiAlunos(view) {
  const ym = secToday().slice(0, 7), dias = semiDiasMes(ym);
  const body = `
    ${semiFilterBar(semiMats())}
    <p class="sc-result" id="semi-count"></p>
    <div class="sc-list" id="semi-list"></div>`;
  semiShell(view, 'alunos', 'Alunos', 'Matrículas da Secretaria que fazem parte do semipresencial.', body,
    '<button type="button" class="btn-dark" id="semi-add"><i data-icon="userPlus"></i>Adicionar alunos</button>');
  const all = semiSort(semiMats());
  const draw = () => {
    const list = semiFiltered(all);
    $('#semi-count').textContent = `${list.length} ${list.length === 1 ? 'aluno' : 'alunos'} · frequência de ${MESES[+ym.slice(5) - 1]}`;
    $('#semi-list').innerHTML = list.length ? list.map((m) => {
      const i = semiInfo(m), f = semiFreq(m, dias);
      return `<div class="sc-item semi-al" data-m="${m.id}">
        <span class="sc-av">${esc(initials(i.nome))}</span>
        <a class="sc-item-t" href="#secretaria/aluno/${m.aluno_id}"><b>${esc(i.nome)}</b><small>${i.a?.cpf ? 'CPF ' + secCpfFmt(i.a.cpf) + ' · ' : ''}${[i.curso, i.per && i.per + 'º período', i.turma, i.fac].filter(Boolean).map(esc).join(' · ')}</small></a>
        <span class="semi-pct ${f.pct == null ? '' : f.pct >= 75 ? 'ok' : f.pct >= 50 ? 'warn' : 'bad'}">${f.pct == null ? '—' : f.pct + '%'}</span>
        <button type="button" class="sc-x sm" data-rm aria-label="Tirar do semipresencial"><i data-icon="x"></i></button></div>`;
    }).join('') : `<div class="sc-none"><p>${all.length ? 'Nenhum aluno com esses filtros.' : 'Nenhum aluno no Semipresencial ainda.'}</p>${all.length ? '' : '<button type="button" class="btn-dark" data-add2>Adicionar alunos</button>'}</div>`;
    paintIcons($('#semi-list'));
  };
  semiBindFilters(view, draw);
  $('#semi-list').addEventListener('click', async (e) => {
    if (e.target.closest('[data-add2]')) return semiAddSheet();
    const b = e.target.closest('[data-rm]'); if (!b) return;
    const m = SEC.mats.find((x) => x.id === b.closest('[data-m]').dataset.m), i = semiInfo(m);
    if (!(await confirmDialog({ title: `Tirar ${i.nome.split(' ')[0]} do semipresencial?`, sub: 'A matrícula continua na Secretaria e o histórico de presenças é mantido. Ela só deixa de aparecer na chamada.', ok: 'Tirar' }))) return;
    const { error } = await sb.from('sec_matriculas').update({ semipresencial: false }).eq('id', m.id);
    if (error) return toast(semiErr(error));
    m.semipresencial = false; toast('Aluno retirado do semipresencial.'); route();
  });
  $('#semi-add').addEventListener('click', semiAddSheet);
  draw();
}
function semiAddSheet() {
  const cand = SEC.mats.filter((m) => !m.semipresencial && m.status === 'ativo');
  const sel = new Set();
  const { form, close } = secSheet('Adicionar ao semipresencial', `
    <p class="sc-sheet-sub">Escolha as matrículas ativas da Secretaria. Quem não está lá precisa ser cadastrado primeiro na <a href="#secretaria/aluno/novo">Secretaria</a>.</p>
    <label class="sc-search"><i data-icon="search"></i><input type="search" name="q" placeholder="Buscar por nome, CPF ou curso" autocomplete="off"></label>
    <div class="semi-pick" id="semi-pick"></div>`, {
    wide: true, saveLabel: 'Adicionar',
    onSave: async (f, say) => {
      if (!sel.size) return say('Marque pelo menos um aluno.'), false;
      const ids = [...sel];
      for (let i = 0; i < ids.length; i += 200) {
        const { error } = await sb.from('sec_matriculas').update({ semipresencial: true }).in('id', ids.slice(i, i + 200)); if (error) throw error;
      }
      ids.forEach((id) => { const m = SEC.mats.find((x) => x.id === id); if (m) m.semipresencial = true; });
      toast(`${ids.length} ${ids.length === 1 ? 'aluno adicionado' : 'alunos adicionados'}.`); route();
    },
  });
  const btn = form.querySelector('[type=submit]');
  const draw = () => {
    const q = secFold(form.q.value.trim()), qd = q.replace(/\D/g, '');
    const list = semiSort(cand.filter((m) => { const i = semiInfo(m); return !q || secFold(i.nome).includes(q) || secFold(i.curso).includes(q) || (qd.length >= 3 && i.a?.cpf?.includes(qd)); })).slice(0, 80);
    $('#semi-pick').innerHTML = list.length ? list.map((m) => { const i = semiInfo(m), on = sel.has(m.id);
      return `<button type="button" class="semi-pick-r${on ? ' on' : ''}" data-id="${m.id}" aria-pressed="${on}"><span class="sc-check${on ? ' on' : ''}"><i data-icon="check"></i></span>
        <span class="sc-row-t"><b>${esc(i.nome)}</b><small>${[i.curso, i.per && i.per + 'º período', i.fac].filter(Boolean).map(esc).join(' · ')}</small></span></button>`; }).join('')
      : `<p class="sc-empty">${cand.length ? 'Ninguém encontrado.' : 'Todas as matrículas ativas já estão no semipresencial.'}</p>`;
    paintIcons($('#semi-pick'));
    btn.textContent = sel.size ? `Adicionar ${sel.size}` : 'Adicionar';
  };
  form.q.addEventListener('input', draw);
  form.q.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
  $('#semi-pick').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b) return; sel.has(b.dataset.id) ? sel.delete(b.dataset.id) : sel.add(b.dataset.id); draw(); });
  form.querySelector('.sc-sheet-sub a').addEventListener('click', close);
  draw();
}

/* =========================================================
   ATIVIDADES DO DIA (links por disciplina, prontos para o WhatsApp)
   ========================================================= */
const semiDiscNome = (d) => secCurso(d.curso_id)?.nome || d.nome || 'Disciplina';
const semiDiscFac = (d) => secLNome(secCurso(d.curso_id)?.faculdade_id);
const semiAtiv = (discId, data) => SEMI.ativ.find((a) => a.disciplina_id === discId && a.data === data);
function semiZap(d, data) {
  const nome = semiDiscNome(d).toUpperCase(), fac = semiDiscFac(d).toUpperCase(), links = semiAtiv(d.id, data)?.links || [];
  return `*${fac ? fac + ' - ' : ''}${nome}*\n\n*${nome}${d.periodo ? ` ${d.periodo}º PERÍODO` : ''}* ${semiDiaTxt(data)}\n\n`
    + (links.length ? links.map((l, i) => `${i + 1}º) - ${l.t || ''}`.trimEnd() + `\n${l.u}`).join('\n\n') : 'Nenhuma atividade cadastrada para este encontro.');
}
async function semiCopy(text) {
  try { await navigator.clipboard.writeText(text); toast('Texto copiado. É só colar no WhatsApp.'); }
  catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); toast('Texto copiado.'); }
}
async function semiSaveLinks(d, data, links) {
  const cur = semiAtiv(d.id, data);
  const { data: row, error } = await sb.from('semi_atividades').upsert({ disciplina_id: d.id, data, links, updated_at: new Date().toISOString() }, { onConflict: 'disciplina_id,data' }).select().single();
  if (error) throw error;
  if (cur) Object.assign(cur, row); else SEMI.ativ.push(row);
}
/* "Bacharelado em Educação Física" → ["Bacharelado em", "Educação Física"], para o título ter duas linhas */
function semiNomePartes(n) {
  const m = String(n).match(/^((?:bacharelado|licenciatura|tecnólogo|tecnologia|segunda licenciatura|2ª licenciatura|pós-graduação|especialização)\s+(?:em|de)\s+)(.+)$/i);
  return m ? [m[1].trim(), m[2]] : ['', n];
}
/* nome legível do link: tipo do arquivo + um pedaço do endereço */
function semiLinkInfo(u) {
  let h = '', path = '';
  try { const x = new URL(u); h = x.hostname.replace(/^www\./, ''); path = x.pathname; } catch { return ['Link', u]; }
  const tipo = /docs\.google\.com\/document/.test(u) ? 'Documento Google' : /docs\.google\.com\/forms|forms\.gle/.test(u) ? 'Formulário Google'
    : /docs\.google\.com\/spreadsheets/.test(u) ? 'Planilha Google' : /docs\.google\.com\/presentation/.test(u) ? 'Apresentação Google'
    : /drive\.google\.com/.test(u) ? 'Arquivo do Drive' : /youtu\.?be/.test(u) ? 'Vídeo do YouTube' : /\.pdf($|\?)/i.test(path) ? 'PDF' : h || 'Link';
  const id = (path.match(/\/d\/(?:e\/)?([\w-]{6,})/) || [])[1];
  return [tipo, id ? `${h} · ${id.slice(0, 10)}…` : (h + path).replace(/\/$/, '')];
}
function semiAtividades(view, data) {
  const hoje = secToday();
  if (!semiValidDate(data)) data = hoje;
  const discs = SEMI.disc.filter((d) => d.ativo).sort((a, b) => semiDiscFac(a).localeCompare(semiDiscFac(b), 'pt') || semiDiscNome(a).localeCompare(semiDiscNome(b), 'pt') || (a.periodo || 0) - (b.periodo || 0));
  const comLinks = discs.filter((d) => semiAtiv(d.id, data)?.links.length);
  const total = comLinks.reduce((s, d) => s + semiAtiv(d.id, data).links.length, 0);
  const datas = [...new Set(SEMI.ativ.filter((a) => a.links.length).map((a) => a.data))].sort();
  const prev = [...datas].reverse().find((x) => x < data), next = datas.find((x) => x > data);
  const extra = `
    <div class="semi-datebar">
      <a class="sc-x" href="#semipresencial/atividades/${semiAddDias(data, -1)}" aria-label="Dia anterior"><i data-icon="left"></i></a>
      <label class="semi-date"><i data-icon="calendar"></i><input type="date" id="semi-d" value="${data}" aria-label="Data do encontro"></label>
      <a class="sc-x" href="#semipresencial/atividades/${semiAddDias(data, 1)}" aria-label="Próximo dia"><i data-icon="right"></i></a>
      ${data !== hoje ? `<a class="sc-mini" href="#semipresencial/atividades/${hoje}">Hoje</a>` : ''}
    </div>`;
  const card = (d) => {
    const [c1, c2] = SEMI_CORES[d.cor] || SEMI_CORES.verde, links = semiAtiv(d.id, data)?.links || [], fac = semiDiscFac(d);
    const [grau, nome] = semiNomePartes(semiDiscNome(d));
    const meta = [fac, d.periodo && `${d.periodo}º período`].filter(Boolean).map(esc).join('<i class="semi-dot"></i>');
    return `<article class="semi-disc" data-d="${d.id}" style="--c1:${c1};--c2:${c2}">
      <header>
        <div class="semi-disc-top"><span class="semi-disc-meta">${meta}</span>
          <button type="button" class="semi-disc-ed" data-edit aria-label="Editar disciplina"><i data-icon="edit"></i></button></div>
        <h3>${grau ? `<small>${esc(grau)}</small>` : ''}${esc(nome)}</h3>
        <p><i data-icon="calendar"></i>${semiDiaTxt(data)}</p>
      </header>
      <div class="semi-disc-b">
        <div class="semi-disc-k"><span>Links do encontro</span><b>${links.length}</b></div>
        <form class="semi-disc-add" data-add><input name="u" type="url" inputmode="url" placeholder="Cole o link (ou vários)" autocomplete="off" aria-label="Link da atividade"><button type="submit" aria-label="Adicionar link"><i data-icon="plus"></i><span>Adicionar</span></button></form>
        ${links.length ? `<ol class="semi-links">${links.map((l, i) => { const [tipo, resto] = semiLinkInfo(l.u); return `<li><span class="semi-ln">${i + 1}</span>
          <a href="${esc(l.u)}" target="_blank" rel="noopener"><b>${esc(l.t || tipo)}</b><small>${esc(resto)}</small></a>
          <button type="button" class="semi-lx" data-up="${i}" aria-label="Subir"${i ? '' : ' disabled'}><i data-icon="chevron" class="semi-up"></i></button>
          <button type="button" class="semi-lx del" data-del="${i}" aria-label="Apagar link"><i data-icon="trash"></i></button></li>`; }).join('')}</ol>`
          : '<p class="semi-disc-none">Nenhum link neste encontro ainda.</p>'}
      </div>
      <footer><span>${links.length ? `${links.length} ${links.length === 1 ? 'link pronto' : 'links prontos'} para enviar` : 'Sem links para enviar'}</span><button type="button" class="semi-copy" data-copy${links.length ? '' : ' disabled'}><i data-icon="whatsapp"></i>Copiar texto</button></footer>
    </article>`;
  };
  const body = `
    <div class="semi-bulk">
      <span class="semi-tag-n"><i data-icon="link"></i>${total} ${total === 1 ? 'link' : 'links'} em ${comLinks.length} de ${discs.length} ${discs.length === 1 ? 'disciplina' : 'disciplinas'}</span>
      <span class="sc-grow"></span>
      ${prev ? `<button type="button" class="btn-soft" id="semi-repeat"><i data-icon="refresh"></i>Copiar links de ${secDate(prev).slice(0, 5)}</button>` : ''}
      <button type="button" class="btn-soft" id="semi-zap"${comLinks.length ? '' : ' disabled'}><i data-icon="whatsapp"></i>Copiar tudo para WhatsApp</button>
    </div>
    <span class="semi-jump">${prev ? `<a href="#semipresencial/atividades/${prev}">‹ encontro de ${secDate(prev).slice(0, 5)}</a>` : ''}${next ? `<a href="#semipresencial/atividades/${next}">encontro de ${secDate(next).slice(0, 5)} ›</a>` : ''}</span>
    ${discs.length ? `<div class="semi-discs">${discs.map(card).join('')}</div>`
      : `<div class="sc-none"><p>Nenhuma disciplina cadastrada ainda.</p><button type="button" class="btn-dark" data-new>Nova disciplina</button></div>`}`;
  semiShell(view, 'atividades', 'Atividades do dia', 'Os links de cada disciplina, com a mensagem pronta para mandar aos alunos.', body,
    extra + '<button type="button" class="btn-dark" data-new><i data-icon="plus"></i>Nova disciplina</button>');
  $('#semi-d').addEventListener('change', (e) => { if (semiValidDate(e.target.value)) location.hash = `#semipresencial/atividades/${e.target.value}`; });
  view.querySelectorAll('[data-new]').forEach((b) => b.addEventListener('click', () => semiDiscSheet()));
  $('#semi-zap')?.addEventListener('click', () => semiCopy(comLinks.map((d) => semiZap(d, data)).join('\n\n────────────────────\n\n')));
  $('#semi-repeat')?.addEventListener('click', async () => {
    const alvo = discs.filter((d) => semiAtiv(d.id, prev)?.links.length && !semiAtiv(d.id, data)?.links.length);
    if (!alvo.length) return toast('As disciplinas já têm links neste dia.');
    if (!(await confirmDialog({ title: `Repetir os links de ${secDate(prev).slice(0, 5)}?`, sub: `Copia os links do encontro anterior para ${alvo.length} ${alvo.length === 1 ? 'disciplina que está vazia' : 'disciplinas que estão vazias'} neste dia.`, ok: 'Copiar links', icon: 'refresh' }))) return;
    try { for (const d of alvo) await semiSaveLinks(d, data, semiAtiv(d.id, prev).links); toast('Links copiados.'); route(); } catch (err) { toast(semiErr(err)); }
  });
  const box = view.querySelector('.semi-discs'); if (!box) return;
  box.addEventListener('submit', async (e) => {
    const f = e.target.closest('[data-add]'); if (!f) return; e.preventDefault();
    const d = SEMI.disc.find((x) => x.id === f.closest('[data-d]').dataset.d);
    const urls = (f.u.value.match(/https?:\/\/\S+/g) || []).map((u) => u.replace(/[),.;]+$/, ''));
    if (!urls.length) return toast('Cole um link começando com https://');
    const links = [...(semiAtiv(d.id, data)?.links || []), ...urls.map((u) => ({ t: '', u }))];
    try { await semiSaveLinks(d, data, links); toast(urls.length === 1 ? 'Link adicionado.' : `${urls.length} links adicionados.`); route(); } catch (err) { toast(semiErr(err)); }
  });
  box.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-d]'); if (!el) return;
    const d = SEMI.disc.find((x) => x.id === el.dataset.d), links = [...(semiAtiv(d.id, data)?.links || [])];
    if (e.target.closest('[data-copy]')) return semiCopy(semiZap(d, data));
    if (e.target.closest('[data-edit]')) return semiDiscSheet(d);
    const up = e.target.closest('[data-up]'), del = e.target.closest('[data-del]');
    if (!up && !del) return;
    if (up) { const i = +up.dataset.up; [links[i - 1], links[i]] = [links[i], links[i - 1]]; } else links.splice(+del.dataset.del, 1);
    try { await semiSaveLinks(d, data, links); route(); } catch (err) { toast(semiErr(err)); }
  });
}
function semiDiscSheet(d = null) {
  const facs = secLista('faculdade', true);
  const usados = new Set(semiMats().map((m) => m.curso_id));
  const cursosOpts = (fac) => SEC.cursos.filter((c) => (c.ativo || c.id === d?.curso_id) && (!fac || c.faculdade_id === fac))
    .sort((x, y) => (usados.has(y.id) - usados.has(x.id)) || x.nome.localeCompare(y.nome, 'pt')).map((c) => [c.id, `${c.nome} · ${secLNome(c.faculdade_id)}`]);
  const cor = d?.cor || 'verde';
  const { form } = secSheet(d ? 'Editar disciplina' : 'Nova disciplina', `
    <div class="sc-cols c2">
      ${secField('Faculdade', `<select name="fac">${secOpts(facs.map((f) => [f.id, f.nome]), secCurso(d?.curso_id)?.faculdade_id || '', 'Todas')}</select>`)}
      ${secField('Período', `<select name="periodo">${secOpts(Array.from({ length: 10 }, (_, i) => [String(i + 1), `${i + 1}º período`]), d?.periodo ? String(d.periodo) : '', 'Sem período')}</select>`)}
      ${secField('Curso *', '<select name="curso_id"></select><small class="sc-hint">Os cursos com alunos no semipresencial aparecem primeiro.</small>', 'span2')}
    </div>
    <p class="semi-cor-l">Cor do cartão</p>
    <div class="semi-cores" role="radiogroup" aria-label="Cor do cartão">${Object.entries(SEMI_CORES).map(([k, [a, b]]) => `<label style="--c1:${a};--c2:${b}"><input type="radio" name="cor" value="${k}"${k === cor ? ' checked' : ''}><span aria-label="${k}"></span></label>`).join('')}</div>`, {
    saveLabel: d ? 'Salvar' : 'Criar disciplina',
    onSave: async (f, say) => {
      const row = { curso_id: secVal(f, 'curso_id'), periodo: f.periodo.value ? +f.periodo.value : null, cor: f.cor.value || 'verde' };
      if (!row.curso_id) return say('Escolha o curso.'), false;
      if (SEMI.disc.some((x) => x.id !== d?.id && x.ativo && x.curso_id === row.curso_id && (x.periodo || null) === row.periodo)) return say('Essa disciplina já existe.'), false;
      if (!d) row.ordem = SEMI.disc.length;
      const q = d ? sb.from('semi_disciplinas').update(row).eq('id', d.id) : sb.from('semi_disciplinas').insert(row);
      const { data, error } = await q.select().single(); if (error) throw error;
      if (d) Object.assign(d, data); else SEMI.disc.push(data);
      toast(d ? 'Disciplina atualizada.' : 'Disciplina criada.'); route();
    },
    danger: d && { label: 'Apagar disciplina', run: async () => {
      if (!(await confirmDialog({ title: 'Apagar esta disciplina?', sub: 'Os links de todos os encontros dela também são apagados. Não dá para desfazer.' }))) return false;
      const { error } = await sb.from('semi_disciplinas').delete().eq('id', d.id); if (error) return toast(semiErr(error)), false;
      SEMI.disc = SEMI.disc.filter((x) => x.id !== d.id); SEMI.ativ = SEMI.ativ.filter((a) => a.disciplina_id !== d.id);
      toast('Disciplina apagada.'); route();
    } },
  });
  const fill = () => { const cur = form.curso_id.value || d?.curso_id || ''; form.curso_id.innerHTML = secOpts(cursosOpts(form.fac.value), cur, 'Selecione o curso'); };
  form.fac.addEventListener('change', fill); fill();
}

/* =========================================================
   RELATÓRIO MENSAL
   ========================================================= */
function semiRelatorio(view, ym) {
  const hoje = secToday();
  if (!/^\d{4}-\d{2}$/.test(ym || '')) ym = hoje.slice(0, 7);
  const [y, mo] = ym.split('-').map(Number), dias = semiDiasMes(ym);
  // alunos: os ativos e os que tiveram registro no mês (mesmo que já tenham saído)
  const ids = new Set(SEMI.pres.filter((p) => p.data.startsWith(ym)).map((p) => p.matricula_id));
  const base = semiSort(SEC.mats.filter((m) => (m.semipresencial && m.status === 'ativo') || ids.has(m.id)));
  const extra = `
    <div class="semi-datebar">
      <a class="sc-x" href="#semipresencial/relatorio/${semiAddMes(ym, -1)}" aria-label="Mês anterior"><i data-icon="left"></i></a>
      <span class="semi-date semi-mes">${MESES[mo - 1]} ${y}</span>
      <a class="sc-x" href="#semipresencial/relatorio/${semiAddMes(ym, 1)}" aria-label="Próximo mês"><i data-icon="right"></i></a>
    </div>
    <button type="button" class="btn-soft" id="semi-csv"><i data-icon="report"></i>Baixar planilha</button>
    <button type="button" class="btn-soft" id="semi-print"><i data-icon="copy"></i>Imprimir</button>`;
  const body = `
    ${semiFilterBar(base)}
    <p class="sc-result" id="semi-count"></p>
    <div class="sc-table-wrap sc-print"><h2 class="sc-print-title">Frequência do semipresencial · ${MESES[mo - 1]} de ${y}</h2><table class="sc-table semi-table" id="semi-tb"></table></div>`;
  semiShell(view, 'relatorio', `Frequência de ${MESES[mo - 1]}`, `${dias.length} ${dias.length === 1 ? 'encontro registrado' : 'encontros registrados'} no mês. Toque num aluno para ver o relatório individual.`, body, extra);
  let rows = [];
  const draw = () => {
    rows = semiFiltered(base).map((m) => [m, semiFreq(m, dias)]);
    $('#semi-count').textContent = `${rows.length} ${rows.length === 1 ? 'aluno' : 'alunos'}`;
    const cell = (m, d) => { const p = semiPres(d, m.id); return p ? `<td class="c"><span class="semi-pf-c ${p.presente ? 'p' : 'f'}">${p.presente ? 'P' : 'F'}</span></td>` : '<td class="c semi-dash">–</td>'; };
    $('#semi-tb').innerHTML = `
      <thead><tr><th class="semi-stick">Aluno</th><th>Curso</th><th>Turma</th>${dias.map((d) => `<th class="c">${secDate(d).slice(0, 5)}</th>`).join('')}<th class="n">Frequência</th></tr></thead>
      <tbody>${rows.length ? rows.map(([m, f]) => { const i = semiInfo(m); return `<tr data-m="${m.id}"><td class="semi-stick"><b>${esc(i.nome)}</b></td><td>${esc(i.curso)}${i.per ? ` <small>${i.per}º</small>` : ''}</td><td>${esc(i.turma)}</td>
        ${dias.map((d) => cell(m, d)).join('')}<td class="n"><span class="semi-pct ${f.pct == null ? '' : f.pct >= 75 ? 'ok' : f.pct >= 50 ? 'warn' : 'bad'}">${f.pct == null ? '—' : f.pct + '%'}</span></td></tr>`; }).join('')
        : `<tr><td colspan="${4 + dias.length}" class="sc-empty">Nenhum aluno para mostrar.</td></tr>`}</tbody>`;
  };
  semiBindFilters(view, draw);
  $('#semi-tb').addEventListener('click', (e) => { const tr = e.target.closest('[data-m]'); if (tr) semiIndividual(SEC.mats.find((m) => m.id === tr.dataset.m)); });
  $('#semi-csv').addEventListener('click', () => secCsv(`frequencia-semipresencial-${ym}`, ['Aluno', 'CPF', 'Faculdade', 'Curso', 'Período', 'Turma', ...dias.map((d) => secDate(d)), 'Presenças', 'Frequência %'],
    rows.map(([m, f]) => { const i = semiInfo(m); return [i.nome, i.a?.cpf ? secCpfFmt(i.a.cpf) : '', i.fac, i.curso, i.per ? i.per + 'º' : '', i.turma, ...dias.map((d) => { const p = semiPres(d, m.id); return p ? (p.presente ? 'P' : 'F') : '-'; }), f.p, f.pct ?? '']; })));
  $('#semi-print').addEventListener('click', secRelPrint);
  draw();
}
function semiIndividual(m) {
  const i = semiInfo(m), regs = SEMI.pres.filter((p) => p.matricula_id === m.id).sort((a, b) => b.data.localeCompare(a.data));
  const meses = [...new Set(semiDias().map((d) => d.slice(0, 7)))].sort().reverse();
  const porMes = meses.map((ym) => [ym, semiFreq(m, semiDiasMes(ym))]).filter(([, f]) => f.total);
  const tot = porMes.reduce((s, [, f]) => [s[0] + f.p, s[1] + f.total], [0, 0]), pct = tot[1] ? Math.round((tot[0] / tot[1]) * 100) : null;
  secSheet('Relatório individual', `
    <div class="semi-ind sc-print">
      <h2 class="sc-print-title">Relatório individual de frequência · Semipresencial</h2>
      <div class="semi-ind-h"><span class="sc-av">${esc(initials(i.nome))}</span><div><b>${esc(i.nome)}</b><small>${[i.a?.cpf && 'CPF ' + secCpfFmt(i.a.cpf), i.curso, i.per && i.per + 'º período', i.turma, i.fac].filter(Boolean).map(esc).join(' · ')}</small></div></div>
      <div class="semi-sum">
        <div style="--c:#1f9d55"><b>${tot[0]}</b><span>presenças</span></div>
        <div style="--c:#d70015"><b>${regs.filter((r) => !r.presente).length}</b><span>faltas</span></div>
        <div style="--c:#7c4dff"><b>${pct == null ? '—' : pct + '%'}</b><span>frequência geral</span></div>
      </div>
      ${porMes.length ? `<table class="sc-table"><thead><tr><th>Mês</th><th class="n">Presenças</th><th class="n">Encontros</th><th class="n">Frequência</th></tr></thead>
        <tbody>${porMes.map(([ym, f]) => `<tr><td>${secMesNome(ym)}</td><td class="n">${f.p}</td><td class="n">${f.total}</td><td class="n">${f.pct}%</td></tr>`).join('')}</tbody></table>` : '<p class="sc-empty">Ainda não há encontros registrados.</p>'}
      ${regs.length ? `<p class="semi-cor-l">Registros</p><ul class="semi-ind-l">${regs.map((r) => `<li><span>${secDate(r.data)}</span><span class="semi-pf-c ${r.presente ? 'p' : 'f'}">${r.presente ? 'P' : 'F'}</span><small>${r.origem === 'checkin' ? 'check-in' : r.origem === 'automatica' ? 'falta ao finalizar' : 'chamada'}</small></li>`).join('')}</ul>` : ''}
    </div>`, { wide: true, saveLabel: 'Imprimir', onSave: () => {
      const t = document.querySelector('.semi-shell .sc-print'); t?.classList.remove('sc-print'); // imprime só a janela, não a tabela do mês
      secRelPrint(); setTimeout(() => t?.classList.add('sc-print'), 800); return false;
    } });
}

/* =========================================================
   ROTA
   ========================================================= */
let semiLastR = '';
window.HC_ROUTES = window.HC_ROUTES || {};
window.HC_ROUTES.semipresencial = async (view, r = 'semipresencial') => {
  const parts = r.split('/');
  const fresh = !semiLastR.startsWith('semipresencial'); // entrou agora: busca tudo de novo (o tablet ou outro administrador pode ter mexido)
  const moved = semiLastR !== r; semiLastR = r;
  if (!SEMI.ready || fresh) {
    view.innerHTML = '<div class="wrap sc"><div class="sc-loading"><span></span>Carregando o semipresencial…</div></div>';
    try { await semiLoad(fresh); } catch (err) {
      view.innerHTML = `<div class="wrap sc"><section class="soon">${pageHead('Semipresencial', 'Quase lá.', esc(semiErr(err)))}<button type="button" class="btn-dark" onclick="semiLastR='';route()">Tentar de novo</button></section></div>`;
      return;
    }
    if ((location.hash || '').slice(1) !== r) { semiLastR = ''; return; }
  }
  if (parts[1] === 'chamada') semiChamada(view, parts[2]);
  else if (parts[1] === 'checkin') semiCheckinPage(view);
  else if (parts[1] === 'alunos') semiAlunos(view);
  else if (parts[1] === 'atividades') semiAtividades(view, parts[2]);
  else if (parts[1] === 'relatorio') semiRelatorio(view, parts[2]);
  else semiHome(view);
  if (moved) {
    const nav = view.querySelector('.sc-nav');
    if (!semiSoft) window.scrollTo(0, 0);
    else if (nav && nav.getBoundingClientRect().top < 0) window.scrollTo({ top: window.scrollY + nav.getBoundingClientRect().top - 110, behavior: 'smooth' });
  }
};
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#semipresencial')) semiLastR = ''; });
