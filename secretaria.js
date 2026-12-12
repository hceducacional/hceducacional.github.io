/* =========================================================
   SECRETARIA — base de alunos do polo (só administradores)
   Banco: supabase/22-secretaria.sql (tabelas sec_*). As regras de acesso
   ficam no banco; aqui é só a interface.
   Endereços: #secretaria (início) · /alunos · /aluno/<id|novo> · /cursos ·
   /relatorios · /cadastros · /mapa
   ========================================================= */
const SEC = { ready: false, loading: null, listas: [], cursos: [], alunos: [], mats: [], pend: [], tarefas: [] };
const SEC_STATUS = {
  ativo: ['Ativo', '#1f9d55'], concluido: ['Concluído', '#0a6cdf'], cancelado: ['Cancelado', '#d70015'],
  trancado: ['Trancado', '#6e6e73'], pendente: ['Pendente', '#c76a00'],
  pend_fin: ['Pendência financeira', '#c2255c'], pend_acad: ['Pendência acadêmica', '#6a4ce2'],
  pend_fin_acad: ['Pendência financeira/acadêmica', '#8b4513'],
};
// o relatório "Pendentes" reúne todos os tipos de pendência
const SEC_PENDENCIAS = ['pendente', 'pend_fin', 'pend_acad', 'pend_fin_acad'];
const secNoModo = (m, modo) => (modo === 'pendente' ? SEC_PENDENCIAS.includes(m.status) : m.status === modo);
const SEC_LISTAS = {
  faculdade: 'Faculdades', tipo_curso: 'Tipos de curso', area: 'Áreas dos cursos', periodo: 'Períodos', turma: 'Turmas',
  instrucao: 'Grau de instrução', formacao: 'Formação', conhecimento: 'Como conheceu o polo', etnia: 'Etnia', documento: 'Documentos exigidos',
};
const SEC_MAT_COLS = 'id,aluno_id,curso_id,numero,turma,periodo,status,inicio,expiracao,avaliacao,login,tem_senha,documentos,obs,created_at,updated_at';
const SEC_UF = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
const SEC_SEXO = ['Feminino', 'Masculino', 'Outro', 'Prefiro não informar'];
const SEC_AVISO_DIAS = 30; // alerta de expiração: quantos dias antes

/* ---------- datas (sempre "AAAA-MM-DD", sem fuso) ---------- */
const secToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const secDate = (s) => (s ? s.split('-').reverse().join('/') : '—');
const secAddMonths = (s, n) => {
  if (!s || !n) return '';
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(y, m - 1 + n, 1), last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(d, last));
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
};
const secDays = (s) => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); const t = new Date(); return Math.round((new Date(y, m - 1, d) - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5); };
const secSameMonth = (s) => s && s.slice(0, 7) === secToday().slice(0, 7);
const secCpfFmt = (c = '') => (c.length === 11 ? `${c.slice(0, 3)}.${c.slice(3, 6)}.${c.slice(6, 9)}-${c.slice(9)}` : c);
const secPhoneDigits = (p = '') => String(p).replace(/\D/g, '');
const secFold = (s = '') => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* ---------- consultas ---------- */
const secLista = (tipo, all = false) => SEC.listas.filter((l) => l.tipo === tipo && (all || l.ativo)).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt'));
const secLNome = (id) => SEC.listas.find((l) => l.id === id)?.nome || '';
const secCurso = (id) => SEC.cursos.find((c) => c.id === id);
const secAluno = (id) => SEC.alunos.find((a) => a.id === id);
const secMatsDe = (alunoId) => SEC.mats.filter((m) => m.aluno_id === alunoId).sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''));
const secTipoDoCurso = (c) => SEC.listas.find((l) => l.id === c?.tipo_id);
function secJanela(m) {
  if (m.status !== 'ativo' || !m.expiracao) return null;
  const tipo = secTipoDoCurso(secCurso(m.curso_id)); if (!tipo?.meses || tipo.meses >= 12) return null; // só cursos por período (graduação)
  const [y, mo, d] = m.expiracao.split('-').map(Number);
  const ab = new Date(y, mo - 1 - (d < 25 ? 1 : 0), 25), fe = new Date(ab.getFullYear(), ab.getMonth() + 1, 10);
  const iso = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const abre = iso(ab), fecha = iso(fe), hoje = secToday();
  if (hoje < abre) return { fase: 'antes', abre, fecha, dias: secDays(abre) };
  if (hoje <= fecha) { const r = secDays(fecha); return { fase: r <= 3 ? 'fechando' : 'aberta', abre, fecha, dias: r }; }
  return { fase: 'atrasada', abre, fecha, dias: -secDays(m.expiracao < fecha ? m.expiracao : fecha) };
}
/* Período do curso: o campo "período" da matrícula diz em que período o aluno estava na data de início.
   A cada ciclo do tipo do curso (6 meses na graduação) ele avança sozinho, até o nº de períodos do curso. */
const secPerNum = (txt) => { const n = parseInt(String(txt || '').match(/\d+/)?.[0], 10); return n > 0 ? n : null; };
const secPerNome = (n) => `${n}º Período`;
function secPeriodo(m, hoje = secToday()) {
  const p0 = secPerNum(m?.periodo); if (!p0) return null;
  const c = secCurso(m.curso_id), tipo = secTipoDoCurso(c), meses = tipo?.meses && tipo.meses < 12 ? tipo.meses : 0;
  const total = c?.periodos || null;
  if (!meses || !m.inicio) return { n: p0, total, nome: secPerNome(p0), fim: null, final: total ? p0 >= total : false, passou: false };
  let k = 0; while (k < 60 && secAddMonths(m.inicio, meses * (k + 1)) <= hoje) k++; // ciclos completos desde o início
  const corrido = m.status === 'ativo' ? p0 + k : p0; // só avança enquanto a matrícula está ativa
  const n = total ? Math.min(corrido, total) : corrido;
  const fim = total && total >= p0 ? secAddMonths(m.inicio, meses * (total - p0 + 1)) : null;
  // período dependente: ciclo extra, fora da numeração. "periodo" guarda o último período regular cursado,
  // então o ciclo seguinte já conta como o próximo (p0 + 1) sem outro ajuste
  if (m.atividades?.[m.inicio]?.dependente && (k === 0 || m.status !== 'ativo')) return { n: p0, total, nome: 'Período dependente', dep: true, fim, final: false, passou: false };
  return { n, total, nome: secPerNome(n), fim, final: total ? n >= total : false, passou: !!(fim && fim <= hoje) };
}
/* situação acadêmica: o período atual da matrícula (ciclo de 6 meses desde o início) e as atividades dele */
const SEC_ATV = [['plataforma', 'Atividades na plataforma', 'Plataforma'], ['avaliacao', 'Avaliação presencial', 'Avaliação'], ['estagio', 'Estágio', 'Estágio']];
// atividades que NÃO são exigidas do aluno: escolhidas no anel; valem para o período e passam para os
// seguintes até mudarem (sem escolha, vale a do período anterior). Formato antigo: estagio = 'na'
function secAtvNa(m, ini) {
  const all = m.atividades || {}, reg = all[ini] || {};
  if (Array.isArray(reg.na)) return new Set(reg.na);
  const ant = Object.keys(all).filter((k) => k < ini && Array.isArray(all[k].na)).sort().pop();
  const na = new Set(ant ? all[ant].na : []);
  if (reg.estagio === 'na') na.add('estagio');
  return na;
}
function secCiclo(m, hoje = secToday()) {
  if (!SEC.atvOk || m.status !== 'ativo' || !m.inicio) return null;
  const tipo = secTipoDoCurso(secCurso(m.curso_id)), meses = tipo?.meses && tipo.meses < 12 ? tipo.meses : 0; if (!meses) return null;
  let k = 0; while (k < 60 && secAddMonths(m.inicio, meses * (k + 1)) <= hoje) k++;
  const ini = k ? secAddMonths(m.inicio, meses * k) : m.inicio, fim = secAddMonths(ini, meses), terceiro = secAddMonths(ini, 2);
  let mes = 1; while (mes < meses && secAddMonths(ini, mes) <= hoje) mes++;
  const reg = (m.atividades || {})[ini] || {}, na = secAtvNa(m, ini);
  const conta = SEC_ATV.filter(([k2]) => !na.has(k2));
  const feitas = conta.filter(([k2]) => reg[k2] && reg[k2] !== 'na').length;
  return { ini, fim, terceiro, mes, reg, na, feitas, total: conta.length, ok: feitas === conta.length, acompanhar: hoje >= terceiro };
}
// falta fazer esta atividade? (só conta se for exigida do aluno)
const secAtvFalta = (cy, k) => !cy.na.has(k) && !(cy.reg[k] && cy.reg[k] !== 'na');
// chaves (estilo iPhone) das atividades do cartão da matrícula; as não exigidas aparecem apagadas
function secAtvItens(m, cy) {
  return SEC_ATV.map(([k, nome]) => {
    const v = cy.reg[k] && cy.reg[k] !== 'na' ? cy.reg[k] : '', off = cy.na.has(k);
    return `<div class="sa-item${off ? ' na' : ''}${v && !off ? ' on' : ''}">
      <span class="sa-n">${nome}${off ? '<small class="sa-off-t">Não exigido</small>' : v ? `<small>feito ${secDate(v).slice(0, 5)}</small>` : ''}</span>
      ${off ? '' : `<label class="switch sa-sw"><input type="checkbox" data-atv="${m.id}" data-atv-k="${k}"${v ? ' checked' : ''} aria-label="${nome}"><span></span></label>`}
    </div>`;
  }).join('') + `<button type="button" class="sa-cfg" data-atv-cfg="${m.id}"><i data-icon="settings"></i>Escolher as atividades deste aluno</button>`;
}
// grava as atividades do período e anima o anel no lugar; a tela é redesenhada depois (after)
async function secAtvSave(m, cy, mudar, after) {
  const all = { ...(m.atividades || {}) }, reg = { ...(all[cy.ini] || {}) };
  mudar(reg); all[cy.ini] = reg;
  const antes = m.atividades; m.atividades = all;
  const { error } = await sb.from('sec_matriculas').update({ atividades: all }).eq('id', m.id);
  if (error) { m.atividades = antes; toast(secErr(error)); route(); return false; }
  const novo = secCiclo(m);
  document.querySelectorAll(`[data-ring="${m.id}"]`).forEach((r) => { r.style.setProperty('--sap', (novo.feitas / novo.total).toFixed(3)); r.classList.toggle('full', novo.ok); const t = r.querySelector('em'); if (t) t.textContent = `${novo.feitas}/${novo.total}`; });
  document.querySelectorAll(`[data-ring-t="${m.id}"]`).forEach((t) => { t.textContent = `${novo.feitas} de ${novo.total} feitas`; });
  if (novo.ok && !cy.ok) toast(`${secAluno(m.aluno_id)?.nome?.split(' ')[0] || 'Aluno'} concluiu as atividades do período.`);
  after?.(m, novo);
  return true;
}
// escolher quais atividades são exigidas deste aluno (pelo menos uma)
function secAtvConfig(m, after) {
  const cy = secCiclo(m); if (!cy) return;
  const a = secAluno(m.aluno_id);
  secSheet('Atividades do aluno', `
    <p class="sc-sheet-sub">${esc(a?.nome || '')} · ${esc(secCurso(m.curso_id)?.nome || '')}</p>
    <p class="sc-hint">Ligue as atividades que este aluno precisa fazer. As desligadas não contam no anel; vale para este período e os próximos.</p>
    <div class="sa-cfg-list">${SEC_ATV.map(([k, nome]) => `<label class="sa-cfg-row"><span>${nome}</span>
      <span class="switch"><input type="checkbox" name="${k}"${cy.na.has(k) ? '' : ' checked'}><span></span></span></label>`).join('')}</div>`, {
    saveLabel: 'Salvar',
    onSave: async (f, say) => {
      const na = SEC_ATV.map(([k]) => k).filter((k) => !f[k].checked);
      if (na.length === SEC_ATV.length) return say('Deixe pelo menos uma atividade ligada.'), false;
      const ok = await secAtvSave(m, cy, (reg) => { reg.na = na; if (reg.estagio === 'na') delete reg.estagio; }, after);
      if (ok) toast('Atividades do aluno atualizadas.');
    },
  });
}
function secBindAtv(root, after) {
  root.querySelectorAll('input[data-atv]').forEach((el) => el.addEventListener('change', () => {
    const m = SEC.mats.find((x) => x.id === el.dataset.atv), cy = m && secCiclo(m); if (!cy) return;
    secAtvSave(m, cy, (reg) => { if (el.checked) reg[el.dataset.atvK] = secToday(); else delete reg[el.dataset.atvK]; }, after);
  }));
  root.querySelectorAll('[data-atv-cfg]').forEach((el) => el.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    const m = SEC.mats.find((x) => x.id === el.dataset.atvCfg); if (m) secAtvConfig(m, after);
  }));
}
const secPerTxt = (pp) => pp?.dep ? 'Dependente' : pp ? `${pp.n}º${pp.total ? ` de ${pp.total}` : ''}` : '';
const SEC_JANELA = { aberta: ['Rematrícula aberta', 'ok'], fechando: ['Rematrícula fechando', 'warn'], atrasada: ['Rematrícula atrasada', 'bad'] };
const secJanelaTxt = (j) => j.fase === 'aberta' ? `aberta até ${secDate(j.fecha).slice(0, 5)}` : j.fase === 'fechando' ? (j.dias === 0 ? 'fecha hoje' : `fecha em ${j.dias} ${j.dias === 1 ? 'dia' : 'dias'}`) : `há ${j.dias} ${j.dias === 1 ? 'dia' : 'dias'} sem rematrícula`;
const secStatusPill = (s) => `<span class="sc-pill" style="--c:${SEC_STATUS[s]?.[1] || '#6e6e73'}"><i></i>${SEC_STATUS[s]?.[0] || s}</span>`;

async function secFetchAll(table, cols, order) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select(cols).order(order).range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}
function secLoad(force = false) {
  if (SEC.ready && !force) return Promise.resolve();
  if (SEC.loading) return SEC.loading;
  SEC.loading = Promise.all([
    secFetchAll('sec_listas', '*', 'ordem'),
    secFetchAll('sec_cursos', '*', 'nome'),
    secFetchAll('sec_alunos', '*', 'nome'),
    secFetchAll('sec_matriculas', SEC_MAT_COLS, 'created_at'),
    secFetchAll('sec_pendencias', '*', 'created_at'),
    secFetchAll('sec_tarefas', '*', 'created_at'),
    // Semipresencial (script 27): quais matrículas estão marcadas; se o script ainda não rodou, segue sem
    (async () => { const out = []; for (let f = 0; ; f += 1000) {
      const { data, error } = await sb.from('sec_matriculas').select('id').eq('semipresencial', true).order('id').range(f, f + 999);
      if (error) return null; out.push(...data); if (data.length < 1000) return out; } })().catch(() => null),
    // Situação acadêmica (script 34): atividades de cada período; se o script ainda não rodou, segue sem
    (async () => { const out = []; for (let f = 0; ; f += 1000) {
      const { data, error } = await sb.from('sec_matriculas').select('id,atividades').order('id').range(f, f + 999);
      if (error) return null; out.push(...data); if (data.length < 1000) return out; } })().catch(() => null),
  ]).then(([l, c, a, m, p, t, semi, atv]) => {
    const on = new Set((semi || []).map((x) => x.id));
    const at = new Map((atv || []).map((x) => [x.id, x.atividades || {}]));
    m.forEach((x) => { x.semipresencial = on.has(x.id); x.atividades = at.get(x.id) || {}; });
    Object.assign(SEC, { listas: l, cursos: c, alunos: a, mats: m, pend: p, tarefas: t, semiOk: !!semi, atvOk: !!atv, ready: true });
  }).finally(() => { SEC.loading = null; });
  return SEC.loading;
}
const secErr = (error) => {
  console.error(error);
  const m = String(error?.message || error || '');
  if (/relation .* does not exist|could not find the table/i.test(m)) return 'O banco da Secretaria ainda não foi criado. Rode o script supabase/22-secretaria.sql no Supabase.';
  if (/sec_alunos_cpf|duplicate key.*cpf/i.test(m)) return 'Já existe um aluno com esse CPF.';
  if (/sec_listas_unico|duplicate key/i.test(m)) return 'Esse item já existe na lista.';
  return 'Não foi possível salvar. Verifique a internet e tente de novo.';
};

/* ---------- moldura das páginas ---------- */
const SEC_NAV = [['', 'Início', 'grid', '#5a5a5e', '#1d1d1f'], ['alunos', 'Alunos', 'users', '#34c759', '#1f9d55'], ['cursos', 'Cursos', 'cap', '#4aa3ff', '#0a5fd7'],
  ['relatorios', 'Relatórios', 'report', '#b18cff', '#7c4dff'], ['cadastros', 'Cadastros', 'settings', '#ffb340', '#f08a00'], ['mapa', 'Mapeamento', 'map', '#2dd4bf', '#0d9488'],
  ['acessos', 'Histórico de acesso', 'clock', '#ff7a7a', '#e5484d']];
let secSoft = false; // true quando a troca foi só do conteúdo (a moldura já estava na tela)
function secShell(view, tab, title, sub, body, extra = '') {
  const head = `
      <div>
        <p class="page-kicker">Secretaria</p>
        <h1 class="page-title">${title}</h1>
        ${sub ? `<p class="page-sub">${sub}</p>` : ''}
      </div>
      <div class="sc-head-act">${extra}<a class="btn-dark sc-new" href="#secretaria/aluno/novo"><i data-icon="userPlus"></i>Novo aluno</a></div>`;
  const shell = view.querySelector(':scope > .sc-shell');
  if (shell) {
    // a moldura já está na tela: troca só o título e o conteúdo de baixo; a pílula desliza até a aba
    secSoft = true;
    shell.querySelector('.sc-head').innerHTML = head;
    const nav = shell.querySelector('.sc-nav');
    nav.querySelectorAll('[data-t]').forEach((a) => { const on = a.dataset.t === tab; a.classList.toggle('on', on); a.setAttribute('aria-selected', on); });
    const box = shell.querySelector('.sc-body');
    const changed = box.dataset.scTab !== tab || box.dataset.title !== title;
    box.dataset.scTab = tab; box.dataset.title = title;
    box.innerHTML = body;
    paintIcons(shell.querySelector('.sc-head')); paintIcons(box);
    shell._moveInd?.();
    if (changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      [...box.children].slice(0, 6).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 480, delay: i * 60, easing: 'cubic-bezier(.28, .11, .32, 1)', fill: 'backwards' }));
    }
    return;
  }
  secSoft = false;
  view.innerHTML = `
  <div class="wrap sc sc-shell">
    <header class="sc-head">${head}</header>
    <nav class="sc-nav ap-pills" role="tablist" aria-label="Seções da secretaria">
      <span class="ap-pill-ind" aria-hidden="true"></span>
      ${SEC_NAV.map(([r, t, ico, a, b]) => `<a href="#secretaria${r ? '/' + r : ''}" data-t="${r}" role="tab" aria-selected="${tab === r}" class="ap-pill ${tab === r ? 'on' : ''}" style="--a:${a};--b:${b}"><i data-icon="${ico}"></i><span>${t}</span></a>`).join('')}
    </nav>
    <div class="sc-body" data-sc-tab="${tab}" data-title="${esc(title)}">${body}</div>
  </div>`;
  paintIcons(view);
  const shellEl = view.querySelector('.sc-shell'), nav = shellEl.querySelector('.sc-nav'), ind = nav.querySelector('.ap-pill-ind');
  // mesma pílula colorida das notícias: desliza até a aba escolhida, na cor dela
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
function secLoading(view) {
  view.innerHTML = '<div class="wrap sc"><div class="sc-loading"><span></span>Carregando a secretaria…</div></div>';
}

/* ---------- janela (painel) genérica ---------- */
function secSheet(title, html, { onSave, saveLabel = 'Salvar', wide = false, danger } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sc-sheet';
  wrap.innerHTML = `
    <div class="sc-sheet-bg" data-close></div>
    <form class="sc-sheet-card${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}" novalidate>
      <header><h2>${esc(title)}</h2><button type="button" class="sc-x" data-close aria-label="Fechar"><i data-icon="x"></i></button></header>
      <div class="sc-sheet-body">${html}</div>
      <p class="sc-msg" role="alert"></p>
      <footer>
        ${danger ? `<button type="button" class="btn-soft sc-danger" data-danger>${esc(danger.label)}</button>` : ''}
        <span class="sc-grow"></span>
        <button type="button" class="btn-soft" data-close>Cancelar</button>
        ${onSave ? `<button type="submit" class="btn-dark">${esc(saveLabel)}</button>` : ''}
      </footer>
    </form>`;
  document.body.appendChild(wrap);
  document.body.classList.add('modal-open');
  paintIcons(wrap);
  const form = wrap.querySelector('form'), msg = wrap.querySelector('.sc-msg');
  const close = () => { wrap.classList.remove('in'); document.body.classList.remove('modal-open'); document.removeEventListener('keydown', onKey); setTimeout(() => wrap.remove(), 280); };
  const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.lk')) close(); };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!onSave) return;
    const btn = form.querySelector('[type=submit]'); btn.disabled = true; msg.textContent = '';
    try { const r = await onSave(form, (t) => { msg.textContent = t; }); if (r !== false) close(); }
    catch (err) { msg.textContent = secErr(err); }
    finally { btn.disabled = false; }
  });
  wrap.querySelector('[data-danger]')?.addEventListener('click', async () => { if ((await danger.run()) !== false) close(); });
  requestAnimationFrame(() => wrap.classList.add('in'));
  setTimeout(() => form.querySelector('input:not([type=hidden]),select,textarea')?.focus({ preventScroll: true }), 120);
  return { wrap, form, close };
}
const secOpts = (items, sel, empty = 'Selecione') => `<option value="">${empty}</option>` + items.map((it) => {
  const [v, t] = Array.isArray(it) ? it : [it, it];
  return `<option value="${esc(v)}"${String(v) === String(sel ?? '') ? ' selected' : ''}>${esc(t)}</option>`;
}).join('');
const secField = (label, input, cls = '') => `<label class="sc-f ${cls}"><span>${label}</span>${input}</label>`;
const secVal = (form, name) => { const v = form.elements[name]?.value?.trim() ?? ''; return v === '' ? null : v; };

/* =========================================================
   INÍCIO — alertas e quadros do dia
   ========================================================= */
const SEC_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
// mini calendário (mês pequeno, dia grande) usado nas linhas dos widgets
const secCal = (s, tone = '') => (s ? `<span class="sw-cal ${tone}"><small>${SEC_MES[+s.slice(5, 7) - 1]}</small><b>${+s.slice(8, 10)}</b></span>` : '');
function secHome(view) {
  const ativos = SEC.mats.filter((m) => m.status === 'ativo');
  const vence = ativos.filter((m) => m.expiracao && secDays(m.expiracao) <= SEC_AVISO_DIAS).sort((a, b) => a.expiracao.localeCompare(b.expiracao));
  const vencidas = vence.filter((m) => secDays(m.expiracao) < 0).length;
  const hoje = secToday().slice(5);
  const niver = SEC.alunos.filter((a) => a.nascimento && a.nascimento.slice(5) === hoje);
  // situação acadêmica: do 3º mês do período em diante, até avaliação, plataforma e estágio (se houver) estarem feitos
  const acad = ativos.map((m) => [m, secCiclo(m)]).filter(([, cy]) => cy && cy.acompanhar && !cy.ok)
    .sort(([a, ca], [b, cb]) => ca.fim.localeCompare(cb.fim) || secFold(secAluno(a.aluno_id)?.nome).localeCompare(secFold(secAluno(b.aluno_id)?.nome)));
  const ordemJ = { atrasada: 0, fechando: 1, aberta: 2 };
  const remat = ativos.map((m) => [m, secJanela(m)]).filter(([, j]) => j && j.fase !== 'antes')
    .sort(([a, ja], [b, jb]) => ordemJ[ja.fase] - ordemJ[jb.fase] || a.expiracao.localeCompare(b.expiracao));
  const pend = SEC.pend.filter((p) => p.status === 'aberta').sort((a, b) => b.created_at.localeCompare(a.created_at));
  const tarefas = SEC.tarefas.filter((t) => !t.feita).length;
  const counts = Object.keys(SEC_STATUS).map((s) => [s, SEC.mats.filter((m) => m.status === s).length]);
  const totalMats = SEC.mats.length;

  // saudação e frase do dia
  const now = new Date(), h = now.getHours();
  const hello = h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
  const first = (typeof meName === 'function' ? String(meName() || '') : '').trim().split(/\s+/)[0];
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const resumo = [vence.length && plural(vence.length, 'matrícula pede atenção', 'matrículas pedem atenção'), niver.length && plural(niver.length, 'aniversariante', 'aniversariantes'),
    remat.length && plural(remat.length, 'rematrícula na janela', 'rematrículas na janela'), pend.length && plural(pend.length, 'pendência aberta', 'pendências abertas'), tarefas && plural(tarefas, 'tarefa do setor', 'tarefas do setor')].filter(Boolean);

  // anel das situações (conic-gradient)
  let acc = 0;
  const ring = totalMats ? counts.filter(([, n]) => n).map(([s, n]) => { const a = acc; acc += (n / totalMats) * 360; return `${SEC_STATUS[s][1]} ${a.toFixed(1)}deg ${acc.toFixed(1)}deg`; }).join(', ') : '#e5e5ea 0deg 360deg';

  const person = (m, date, tag = '', tone = '') => {
    const a = secAluno(m.aluno_id), c = secCurso(m.curso_id);
    return `<a class="sw-row" href="#secretaria/aluno/${m.aluno_id}">${secCal(date, tone)}
      <span class="sw-row-t"><b>${esc(a?.nome || 'Aluno')}</b><small>${esc(c?.nome || 'Curso não informado')}</small></span>${tag}</a>`;
  };
  const venceTone = (m) => { const d = secDays(m.expiracao); return d < 0 ? 'bad' : d <= 7 ? 'warn' : ''; };
  const venceTag = (m) => { const d = secDays(m.expiracao); return `<span class="sw-chip ${venceTone(m)}">${d < 0 ? `venceu há ${-d} d` : d === 0 ? 'hoje' : `em ${d} d`}</span>`; };
  const empty = (ico, t) => `<div class="sw-empty"><i data-icon="${ico}"></i><span>${t}</span></div>`;
  // fold: quadro recolhido (só o cabeçalho); toca no cabeçalho para abrir/fechar e a escolha fica guardada
  const aberto = (cls) => { try { return localStorage.getItem('sec-sw-' + cls) === '1'; } catch { return false; } };
  const widget = (cls, ico, title, n, body, act = '', fold = false) => fold ? `
    <section class="sw ${cls} sw-fold${aberto(cls) ? ' open' : ''}" data-fold="${cls}">
      <header role="button" tabindex="0" aria-expanded="${aberto(cls)}"><span class="sw-ico"><i data-icon="${ico}"></i></span><h2>${title}</h2>${act}${n != null ? `<b class="sw-n">${n}</b>` : ''}<i class="sw-chev" data-icon="chevron"></i></header>
      <div class="sw-fold-in"><div class="sw-body">${body}</div></div>
    </section>` : `
    <section class="sw ${cls}">
      <header><span class="sw-ico"><i data-icon="${ico}"></i></span><h2>${title}</h2>${act}${n != null ? `<b class="sw-n">${n}</b>` : ''}</header>
      <div class="sw-body">${body}</div>
    </section>`;

  // saudação: decidida antes de montar o painel, para ele já nascer escondido por baixo dela
  // (se o Início for redesenhado durante a saudação, ela continua pelo tempo que falta)
  if (secIntro) { secIntroAte = Date.now() + 5000; secIntro = false; secIntroFeita = true; }
  const resta = secIntroAte - Date.now();
  const body = `
    <div class="sw-grid">
      <section class="sw sw-hero${resta > 300 ? ' intro' : ''}" id="sw-hero">
        <span class="sw-hero-glow" aria-hidden="true"></span>
        <nav class="swh-tabs" role="tablist" aria-label="Painel">${['Resumo', 'Vencimentos', 'Cursos'].map((t, i) => `<button type="button" role="tab" data-swh="${i}" class="${i ? '' : 'on'}" aria-selected="${!i}">${t}</button>`).join('')}</nav>
        <div class="swh-slides">
        <div class="swh-slide on" data-slide="0">
        <p class="sw-hero-hi">${hello}${first ? ', ' + esc(first) : ''}</p>
        <h2>${DIAS[now.getDay()]}, ${now.getDate()} de ${MESES[now.getMonth()]}</h2>
        <p class="sw-hero-sum">${resumo.length ? resumo.join(' · ') : 'Tudo em dia por aqui. Nenhum alerta para hoje.'}</p>
        ${(() => {
          // três indicadores com número que conta, uma frase de contexto e uma barrinha que enche
          const comMat = new Set(SEC.mats.map((m) => m.aluno_id)).size, nAl = SEC.alunos.length;
          const cursosAt = SEC.cursos.filter((c) => c.ativo), comAluno = new Set(SEC.mats.filter((m) => m.status === 'ativo').map((m) => m.curso_id)).size;
          const facs = new Set(cursosAt.map((c) => c.faculdade_id).filter(Boolean)).size;
          const kpi = (href, ico, n, label, sub, p, tone) => { const pc = Math.round(Math.min(1, p) * 100); return `<div class="swk ${tone}" style="--kp:${pc}">
            <span class="swk-top"><span class="swk-ico"><i data-icon="${ico}"></i></span><span class="swk-l">${label}</span></span>
            <span class="swk-mid"><a class="swk-num" href="${href}" title="Ver ${label}"><b data-count="${n}">${n.toLocaleString('pt-BR')}</b><i class="swk-go" data-icon="right"></i></a></span>
            <span class="swk-pbar"><span class="swk-pbar-t"><small>${sub}</small><em>${pc}%</em></span><span class="swk-pbar-tr"><i></i></span></span></div>`; };
          return `<div class="sw-hero-kpis">
            ${kpi('#secretaria/alunos', 'users', nAl, 'alunos', `${comMat.toLocaleString('pt-BR')} com matrícula`, nAl ? comMat / nAl : 0, 'g')}
            ${kpi('#secretaria/alunos/ativo', 'check', counts[0][1], 'matrículas ativas', `de ${totalMats} matrículas no total`, totalMats ? counts[0][1] / totalMats : 0, 'b')}
            ${kpi('#secretaria/cursos', 'cap', cursosAt.length, 'cursos', `${comAluno} com alunos · ${facs} ${facs === 1 ? 'faculdade' : 'faculdades'}`, cursosAt.length ? comAluno / cursosAt.length : 0, 'p')}
          </div>`; })()}
        </div>
        ${secHeroVenc()}
        ${secHeroCursos()}
        </div>
      </section>

      <section class="sw sw-ring">
        <header><span class="sw-ico"><i data-icon="report"></i></span><h2>Matrículas</h2></header>
        <div class="sw-ring-in">
          <div class="sw-donut" style="--ring:conic-gradient(${ring})"><span><b>${totalMats}</b><small>no total</small></span></div>
          <ul>${counts.map(([s, n]) => `<li><a href="#secretaria/alunos/${s}" style="--c:${SEC_STATUS[s][1]}"><i></i>${SEC_STATUS[s][0]}<b>${n}</b></a></li>`).join('')}</ul>
        </div>
      </section>

      <section class="sw sw-alert${vence.length ? ' on' : ''}" id="sw-alert" data-tons="${vence.length ? 1 : 0},0">
        <span class="sw-alert-bg" aria-hidden="true"></span>
        <div class="sw-faces">
          <div class="sw-face on" data-face="0">
            <header><span class="sw-ico"><i data-icon="alert"></i></span><h2>Atenção</h2></header>
            <div class="sw-alert-n"><b>${vence.length}</b><span>${vence.length === 1 ? 'matrícula vence' : 'matrículas vencem'} em até ${SEC_AVISO_DIAS} dias</span></div>
            <div class="sw-alert-foot"><span><b>${vencidas}</b>já ${vencidas === 1 ? 'venceu' : 'venceram'}</span><span><b>${remat.length}</b>na janela de rematrícula</span></div>
          </div>
          <a class="sw-face" data-face="1" href="#secretaria/acessos" aria-hidden="true" tabindex="-1">${secAcFace()}</a>
        </div>
        <div class="sw-flip-dots" role="tablist" aria-label="Trocar painel">
          <button type="button" data-go="0" class="on" aria-label="Atenção: matrículas"></button><button type="button" data-go="1" aria-label="Histórico de acesso"></button>
        </div>
      </section>

      ${widget('sw-remat', 'refresh', 'Rematrículas', remat.length, remat.length ? remat.map(([m, j]) => person(m, j.fecha, `<span class="sw-chip ${SEC_JANELA[j.fase][1]}">${secJanelaTxt(j)}</span>`, j.fase === 'atrasada' ? 'bad' : j.fase === 'fechando' ? 'warn' : '')).join('') : empty('refresh', 'Nenhum aluno na janela de rematrícula (dia 25 ao dia 10).'))}

      <section class="sw sw-bday">
        <header><span class="sw-ico"><i data-icon="party"></i></span><h2>Aniversariantes</h2><b class="sw-n">${niver.length}</b></header>
        <div class="sw-body">${niver.length ? niver.map((a) => {
          const tel = secPhoneDigits(a.celular), anos = a.nascimento ? now.getFullYear() - +a.nascimento.slice(0, 4) : 0;
          return `<div class="sw-bday-row"><span class="sw-av">${esc(initials(a.nome))}</span><a class="sw-row-t" href="#secretaria/aluno/${a.id}"><b>${esc(a.nome)}</b><small>${anos ? `faz ${anos} anos hoje` : 'aniversário hoje'}</small></a>
            ${tel ? `<a class="sw-wa" target="_blank" rel="noopener" href="https://wa.me/55${tel}?text=${encodeURIComponent(`Feliz aniversário, ${a.nome.split(' ')[0]}! 🎉 Toda a equipe do HC Instituto Educacional deseja um dia muito especial.`)}">Parabéns</a>` : ''}</div>`;
        }).join('') : '<p class="sw-bday-none">Ninguém faz aniversário hoje.</p>'}</div>
      </section>

      ${widget('sw-aval', 'cap', 'Situação acadêmica', null, !SEC.atvOk ? empty('cap', 'Rode o script supabase/34-secretaria-atividades.sql no Supabase para ativar.') : (() => {
        const falta = (k) => acad.filter(([, cy]) => secAtvFalta(cy, k)).length;
        return `<div class="saw">
          <div class="saw-n"><b>${acad.length}</b><span>${acad.length === 1 ? 'aluno com atividades do período em aberto' : 'alunos com atividades do período em aberto'}</span></div>
          <ul class="saw-st">
            <li><span>Atividades na plataforma</span><b>${falta('plataforma')}</b></li>
            <li><span>Avaliação presencial</span><b>${falta('avaliacao')}</b></li>
            <li><span>Estágio</span><b>${falta('estagio')}</b></li>
          </ul>
          <a class="btn-dark saw-go" href="#secretaria/academico">Conferir alunos<i data-icon="right"></i></a>
        </div>`; })())}
      ${widget('sw-exp', 'clock', 'Expiração próxima', vence.length, vence.length ? vence.slice(0, 40).map((m) => person(m, m.expiracao, venceTag(m), venceTone(m))).join('') : empty('check', `Nenhuma matrícula ativa vence nos próximos ${SEC_AVISO_DIAS} dias.`), '', true)}
      ${widget('sw-pend', 'bell', 'Pendências', pend.length, pend.length ? pend.map(secPendRow).join('') : empty('check', 'Nenhuma pendência em aberto.'), '<button type="button" class="sw-add" data-pend-new aria-label="Nova pendência"><i data-icon="plus"></i></button>', true)}
      ${widget('sw-task', 'check', 'Tarefas do setor', tarefas, secTarefas(), '', true)}
    </div>`;
  secShell(view, '', 'Início', '', body);
  secBindPend(view); secBindTarefas(view); secAlertFlip(view);
  // ao entrar na Secretaria (vindo de outra página do site), o painel mostra a saudação por 5 s
  secHeroBind(resta > 300 ? first : null, resta);
  view.querySelectorAll('[data-fold] > header').forEach((h) => {
    const sw = h.parentElement, go = (e) => {
      if (e.target.closest('button, a, input')) return; // o "+" das pendências não abre/fecha
      const on = sw.classList.toggle('open'); h.setAttribute('aria-expanded', on);
      try { localStorage.setItem('sec-sw-' + sw.dataset.fold, on ? '1' : '0'); } catch { /* sem armazenamento */ }
    };
    h.addEventListener('click', go);
    h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
  });

}

/* ---------- painel do Início: resumo + dois gráficos animados (alternam sozinhos) ---------- */
// vencimentos: matrículas ativas que vencem em cada um dos próximos 6 meses (e as já vencidas)
function secHeroVenc() {
  const ativos = SEC.mats.filter((m) => m.status === 'ativo' && m.expiracao), hoje = secToday();
  const meses = Array.from({ length: 6 }, (_, i) => secAddMonths(hoje.slice(0, 7) + '-01', i) || hoje.slice(0, 7) + '-01').map((d) => d.slice(0, 7));
  const vencidas = ativos.filter((m) => m.expiracao < hoje).length;
  const cols = [['Vencidas', vencidas, 'bad'], ...meses.map((ym, i) => [SEC_MES[+ym.slice(5) - 1], ativos.filter((m) => m.expiracao >= hoje && m.expiracao.slice(0, 7) === ym).length, i === 0 ? 'now' : ''])];
  const max = Math.max(1, ...cols.map(([, n]) => n)), tot = cols.slice(1).reduce((a, [, n]) => a + n, 0);
  const pico = cols.slice(1).reduce((b, c) => (c[1] > b[1] ? c : b), ['', -1]);
  return `<div class="swh-slide" data-slide="1">
    <p class="sw-hero-hi">Vencimentos das matrículas</p>
    <h2>${tot} nos próximos 6 meses</h2>
    <p class="sw-hero-sum">${pico[1] > 0 ? `Pico em <b>${pico[0]}</b> com ${pico[1]} ${pico[1] === 1 ? 'matrícula' : 'matrículas'}` : 'Nenhum vencimento previsto'}${vencidas ? ` · <b>${vencidas}</b> já ${vencidas === 1 ? 'venceu' : 'venceram'} sem rematrícula` : ''}.</p>
    <div class="swh-cols">${cols.map(([t, n, tone], i) => `<a class="swh-col ${tone}${i && n === pico[1] && n > 0 ? ' peak' : ''}" href="#secretaria/relatorios" data-venc="${i ? meses[i - 1] : ''}" style="--swv:${(n / max).toFixed(3)};--i:${i}" title="${n} ${n === 1 ? 'matrícula' : 'matrículas'} ${t === 'Vencidas' ? 'vencidas' : 'vencem em ' + t}">
      <span class="swh-colbar"><i></i><em>${n}</em></span><small>${t}${i ? `<span>${meses[i - 1].slice(0, 4)}</span>` : '<span>atraso</span>'}</small></a>`).join('')}</div>
  </div>`;
}
// cursos: os 5 com mais matrículas ativas e o restante somado
function secHeroCursos() {
  const ativos = SEC.mats.filter((m) => m.status === 'ativo'), g = new Map();
  ativos.forEach((m) => g.set(m.curso_id || '', (g.get(m.curso_id || '') || 0) + 1));
  const ord = [...g.entries()].sort((a, b) => b[1] - a[1]);
  const top = ord.slice(0, 5), resto = ord.slice(5).reduce((a, [, n]) => a + n, 0);
  const linhas = top.map(([id, n]) => [secCurso(id)?.nome?.replace(/^(Licenciatura|Bacharelado|Tecnólogo) em /, '') || 'Sem curso', secCurso(id) ? `${secCurso(id).nome.split(' em ')[0]} · ${secLNome(secCurso(id).faculdade_id)}` : '', n, id]);
  const max = Math.max(1, ...linhas.map(([, , n]) => n)), tot = ativos.length || 1;
  return `<div class="swh-slide" data-slide="2">
    <p class="sw-hero-hi">Matrículas ativas por curso</p>
    <h2>${g.size} ${g.size === 1 ? 'curso' : 'cursos'} com alunos</h2>
    <ul class="swh-rows">${linhas.map(([nome, sub, n], i) => `<li style="--w:${(n / max).toFixed(3)};--i:${i}">
      <span class="swh-row-t"><b>${esc(nome)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
      <span class="swh-rowbar"><i></i></span><em>${n}<small>${Math.round((n / tot) * 100)}%</small></em></li>`).join('')}
      ${resto ? `<li class="swh-rest" style="--i:${linhas.length}">+ ${resto} ${resto === 1 ? 'matrícula' : 'matrículas'} em outros ${ord.length - 5} cursos (${Math.round((resto / tot) * 100)}%)</li>` : ''}</ul>
  </div>`;
}
let secHeroT = null;
function secHeroBind(intro = null, ms = 5000) {
  const hero = $('#sw-hero'); if (!hero) return;
  let cur = 0, pausa = false;
  if (intro != null) {
    const box = document.createElement('div');
    box.className = 'swh-intro'; box.setAttribute('role', 'status');
    const R = 54, C = 2 * Math.PI * R;
    box.innerHTML = `<div class="swh-intro-in"><p class="swh-intro-hi">Olá${intro ? ', ' + esc(intro) : ''}!</p>
      <p class="swh-intro-sub">Aguarde, estamos preparando tudo<span class="swh-dots"><i></i><i></i><i></i></span></p></div>
      <div class="swh-ring" aria-hidden="true"><svg viewBox="0 0 128 128">
        <defs><linearGradient id="swhg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7cf0c4"/><stop offset=".55" stop-color="#22c08a"/><stop offset="1" stop-color="#64b5ff"/></linearGradient></defs>
        <circle class="swh-ring-bg" cx="64" cy="64" r="${R}"/><circle class="swh-ring-fg" cx="64" cy="64" r="${R}" stroke="url(#swhg)" style="stroke-dasharray:${C.toFixed(2)};stroke-dashoffset:${C.toFixed(2)}"/></svg>
        <span class="swh-ring-n"><b>0</b><small>%</small></span></div>`;
    hero.appendChild(box); hero.classList.add('intro');
    // o anel enche num ritmo sorteado (como os carregamentos da Informática): rápido e depois devagar,
    // com pausas, em etapas… e a porcentagem do meio acompanha
    const PERFIS = [
      [[0, 0], [.22, .46], [.55, .74], [.82, .9], [1, 1]],
      [[0, 0], [.35, .12], [.62, .33], [.84, .7], [1, 1]],
      [[0, 0], [.18, .3], [.42, .37], [.54, .63], [.8, .82], [1, 1]],
      [[0, 0], [.14, .2], [.3, .23], [.48, .55], [.62, .58], [.86, .94], [1, 1]],
      [[0, 0], [.1, .06], [.4, .58], [.7, .66], [.9, .97], [1, 1]],
    ];
    const EASES = ['cubic-bezier(.2, .7, .3, 1)', 'cubic-bezier(.6, 0, .8, .4)', 'cubic-bezier(.45, 0, .2, 1)', 'linear', 'cubic-bezier(.3, .1, .3, 1)'];
    const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
    let ult = 0;
    const frames = sorteia(PERFIS).map(([t, v], i, arr) => {
      const fim = i === arr.length - 1, val = fim ? 1 : i === 0 ? 0 : Math.min(.97, Math.max(ult + .02, v + (Math.random() - .5) * .1));
      ult = val; return { offset: t, strokeDashoffset: (C * (1 - val)).toFixed(2), easing: sorteia(EASES) };
    });
    const fg = box.querySelector('.swh-ring-fg'), num = box.querySelector('.swh-ring-n b');
    const anim = fg.animate(frames, { duration: Math.max(800, ms - 900), delay: 350, fill: 'both' });
    const lendo = () => {
      if (!box.isConnected) return;
      const off = parseFloat(getComputedStyle(fg).strokeDashoffset) || 0;
      num.textContent = Math.round((1 - off / C) * 100);
      if (anim.playState !== 'finished') requestAnimationFrame(lendo);
      else { num.textContent = '100'; box.querySelector('.swh-ring').classList.add('done'); }
    };
    requestAnimationFrame(lendo);
    setTimeout(() => {
      if (!hero.isConnected) return;
      box.classList.add('out'); hero.classList.remove('intro'); ir(0);
      setTimeout(() => box.remove(), 700);
    }, ms);
  }
  const ir = (n) => {
    cur = n;
    hero.querySelectorAll('[data-swh]').forEach((b) => { const on = +b.dataset.swh === n; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    hero.querySelectorAll('.swh-slide').forEach((sl) => {
      const on = +sl.dataset.slide === n;
      sl.classList.toggle('on', on);
      sl.classList.remove('play'); if (on) { void sl.offsetWidth; sl.classList.add('play'); } // recomeça a animação dos gráficos
      if (on) sl.querySelectorAll('[data-count]').forEach((b) => { // números contam de 0 até o valor
        const alvo = +b.dataset.count, t0 = performance.now(), dur = 1100;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(alvo * e).toLocaleString('pt-BR'); if (k < 1 && b.isConnected) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    });
  };
  const tick = () => { clearTimeout(secHeroT); secHeroT = setTimeout(() => { if (!document.body.contains(hero)) return; if (!pausa && !document.hidden) ir((cur + 1) % 3); tick(); }, 30000); };
  hero.querySelectorAll('[data-swh]').forEach((b) => b.addEventListener('click', () => { ir(+b.dataset.swh); tick(); }));
  hero.addEventListener('mouseenter', () => { pausa = true; });
  hero.addEventListener('mouseleave', () => { pausa = false; });
  hero.querySelectorAll('[data-venc]').forEach((a) => a.addEventListener('click', () => { secRelModo = 'venc'; if (a.dataset.venc) secRelState.mes = a.dataset.venc; }));
  if (intro == null) ir(0); else hero.querySelectorAll('[data-swh]').forEach((b) => b.classList.toggle('on', b.dataset.swh === '0'));
  tick();
}

/* ---------- situação acadêmica: tela de conferência ---------- */
const secAcadState = { f: 'aberto', q: '', fac: '', page: 1 };
const SEC_ACAD_POR_PAGINA = 25;
function secAcademico(view) {
  if (!SEC.atvOk) { secShell(view, '', 'Situação acadêmica', 'Rode o script supabase/34-secretaria-atividades.sql no Supabase para ativar.', '<a class="sc-back" href="#secretaria"><i data-icon="left"></i>Início</a>'); return; }
  const st = secAcadState;
  const todos = SEC.mats.filter((m) => m.status === 'ativo').map((m) => [m, secCiclo(m)]).filter(([, cy]) => cy && cy.acompanhar)
    .sort(([a, ca], [b, cb]) => ca.fim.localeCompare(cb.fim) || secFold(secAluno(a.aluno_id)?.nome).localeCompare(secFold(secAluno(b.aluno_id)?.nome)));
  const aberto = todos.filter(([, cy]) => !cy.ok);
  const FILTROS = [
    ['aberto', 'Em aberto', aberto.length, 'clock'],
    ['plataforma', 'Sem plataforma', aberto.filter(([, cy]) => secAtvFalta(cy, 'plataforma')).length, 'monitor'],
    ['avaliacao', 'Sem avaliação', aberto.filter(([, cy]) => secAtvFalta(cy, 'avaliacao')).length, 'report'],
    ['estagio', 'Sem estágio', aberto.filter(([, cy]) => secAtvFalta(cy, 'estagio')).length, 'building'],
    ['ok', 'Concluídos', todos.length - aberto.length, 'check'],
  ];
  const facs = secLista('faculdade', true);
  const body = `
    <a class="sc-back" href="#secretaria"><i data-icon="left"></i>Início</a>
    <div class="sa-tiles" role="tablist">${FILTROS.map(([k, t, n, ico]) => `<button type="button" role="tab" data-saf="${k}" class="sa-tile${st.f === k ? ' on' : ''}${k === 'ok' ? ' ok' : ''}" aria-selected="${st.f === k}">
      <i data-icon="${ico}"></i><b>${n}</b><span>${t}</span></button>`).join('')}</div>
    <div class="sc-tools">
      <label class="sc-search"><i data-icon="search"></i><input type="search" id="sa-q" placeholder="Buscar aluno" value="${esc(st.q)}" autocomplete="off"></label>
      <select id="sa-fac" aria-label="Faculdade">${secOpts(facs.map((f) => [f.id, f.nome]), st.fac, 'Todas as faculdades')}</select>
    </div>
    <p class="sc-result" id="sa-count"></p>
    <section class="sa-board">
      <div class="sa-r sa-r-h" aria-hidden="true"><span>Aluno</span><span>Período</span><span>Plataforma</span><span>Avaliação</span><span>Estágio</span><span></span></div>
      <div id="sa-list"></div>
    </section>
    <nav class="sc-pager" id="sa-pager" aria-label="Páginas da lista"></nav>`;
  secShell(view, '', 'Situação acadêmica', 'Do 3º mês de cada período em diante, até plataforma, avaliação e estágio estarem feitos.', body);

  const row = ([m, cy]) => {
    const a = secAluno(m.aluno_id), c = secCurso(m.curso_id), pp = secPeriodo(m), d = secDays(cy.fim);
    const cell = (k, nome) => {
      const v = cy.reg[k] && cy.reg[k] !== 'na', off = cy.na.has(k);
      return `<div class="sa-c${v && !off ? ' on' : ''}${off ? ' na' : ''}"><small class="sa-c-l">${nome}</small>
        ${off ? '<span class="sa-off" title="Não exigido deste aluno">—</span>' : `<label class="switch"><input type="checkbox" data-atv="${m.id}" data-atv-k="${k}"${v ? ' checked' : ''} aria-label="${nome} de ${esc(a?.nome || '')}"><span></span></label>`}</div>`;
    };
    return `<article class="sa-r${cy.ok ? ' done' : ''}" data-sa="${m.id}">
      <a class="sa-who" href="#secretaria/aluno/${m.aluno_id}"><span class="sa-av">${esc(initials(a?.nome || '?'))}</span>
        <span class="sw-row-t"><b>${esc(a?.nome || 'Aluno')}</b><small>${esc(c?.nome || 'Curso não informado')}${c?.faculdade_id ? ' · ' + esc(secLNome(c.faculdade_id)) : ''}</small></span></a>
      <div class="sa-per"><b>${pp ? `${pp.n}º período` : 'Período'}</b><small>${cy.mes}º mês · ${d <= 0 ? 'encerrando' : `faltam ${d} ${d === 1 ? 'dia' : 'dias'}`}</small></div>
      ${cell('plataforma', 'Plataforma')}${cell('avaliacao', 'Avaliação')}${cell('estagio', 'Estágio')}
      <button type="button" class="sa-prog" data-ring="${m.id}" data-atv-cfg="${m.id}" style="--sap:${(cy.feitas / cy.total).toFixed(3)}" title="${cy.feitas} de ${cy.total} feitas · toque para escolher as atividades" aria-label="${cy.feitas} de ${cy.total} feitas. Escolher as atividades de ${esc(a?.nome || '')}"><em>${cy.feitas}/${cy.total}</em></button>
    </article>`;
  };
  const draw = () => {
    const q = secFold(st.q.trim());
    let lista = st.f === 'ok' ? todos.filter(([, cy]) => cy.ok) : aberto.filter(([, cy]) => st.f === 'aberto' || secAtvFalta(cy, st.f));
    lista = lista.filter(([m]) => (!st.fac || secCurso(m.curso_id)?.faculdade_id === st.fac) && (!q || secFold(secAluno(m.aluno_id)?.nome).includes(q)));
    const total = lista.length, POR = SEC_ACAD_POR_PAGINA, pages = Math.max(1, Math.ceil(total / POR));
    const pg = st.page = Math.min(Math.max(1, st.page), pages), de = (pg - 1) * POR;
    $('#sa-count').textContent = total > POR ? `${de + 1}–${Math.min(de + POR, total)} de ${total} alunos` : `${total} ${total === 1 ? 'aluno' : 'alunos'}`;
    $('#sa-list').innerHTML = total ? lista.slice(de, de + POR).map(row).join('')
      : `<div class="sw-empty sa-empty"><i data-icon="check"></i><span>${st.f === 'ok' ? 'Nenhum aluno concluiu as atividades deste período ainda.' : 'Ninguém aqui. Tudo em dia!'}</span></div>`;
    const nums = [...new Set([1, pg - 2, pg - 1, pg, pg + 1, pg + 2, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
    const btns = []; nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) btns.push('<span class="sc-pg-gap">…</span>'); btns.push(`<button type="button" data-pg="${n}" class="${n === pg ? 'on' : ''}"${n === pg ? ' aria-current="page"' : ''}>${n}</button>`); });
    $('#sa-pager').innerHTML = pages > 1 ? `<button type="button" class="sc-pg-arrow" data-pg="${pg - 1}" ${pg === 1 ? 'disabled' : ''} aria-label="Página anterior"><i data-icon="left"></i></button>${btns.join('')}
      <button type="button" class="sc-pg-arrow" data-pg="${pg + 1}" ${pg === pages ? 'disabled' : ''} aria-label="Próxima página"><i data-icon="right"></i></button>` : '';
    paintIcons($('#sa-list')); paintIcons($('#sa-pager'));
    secBindAtv($('#sa-list'), (m, cy) => {
      const el = view.querySelector(`[data-sa="${m.id}"]`);
      const sai = st.f === 'ok' ? !cy.ok : (cy.ok || (st.f !== 'aberto' && !secAtvFalta(cy, st.f)));
      // primeiro o anel enche; depois a linha sai (se saiu do filtro) e a tela se atualiza
      clearTimeout(secAtvT);
      secAtvT = setTimeout(() => { if (el && sai) { el.classList.add('out'); secAtvT = setTimeout(() => secAcademico(view), 420); } else secAcademico(view); }, cy.ok ? 750 : 650);
    });
  };
  view.querySelectorAll('[data-saf]').forEach((b) => b.addEventListener('click', () => { st.f = b.dataset.saf; st.page = 1; secAcademico(view); }));
  $('#sa-q').addEventListener('input', (e) => { st.q = e.target.value; st.page = 1; draw(); });
  $('#sa-fac').addEventListener('change', (e) => { st.fac = e.target.value; st.page = 1; draw(); });
  $('#sa-pager').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pg]'); if (!b || b.disabled) return;
    st.page = +b.dataset.pg; draw();
    const top = $('.sa-tiles').getBoundingClientRect().top + window.scrollY - 110;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  });
  draw();
}

/* ---------- pendências ---------- */
function secPendRow(p) {
  const a = p.aluno_id && secAluno(p.aluno_id);
  return `<div class="sc-pend" data-pend="${p.id}">
    <button type="button" class="sc-check${p.status === 'resolvida' ? ' on' : ''}" data-pend-done aria-label="${p.status === 'resolvida' ? 'Resolvida' : 'Marcar como resolvida'}"><i data-icon="check"></i></button>
    <button type="button" class="sc-pend-t" data-pend-open><b>${esc(p.titulo)}</b>
      <small>${a ? esc(a.nome) + ' · ' : ''}${p.protocolo ? 'Protocolo ' + esc(p.protocolo) + ' · ' : ''}${secDate(p.created_at.slice(0, 10))}${p.status === 'resolvida' && p.resolvida_em ? ' · resolvida em ' + secDate(p.resolvida_em.slice(0, 10)) : ''}</small>
      ${p.obs ? `<span>${esc(p.obs)}</span>` : ''}</button>
  </div>`;
}
function secPendSheet(p = null, alunoId = null) {
  const alunos = SEC.alunos.map((a) => [a.id, `${a.nome} · ${secCpfFmt(a.cpf)}`]);
  const sel = p?.aluno_id || alunoId || '';
  secSheet(p ? 'Pendência' : 'Nova pendência', `
    ${secField('O que precisa ser resolvido *', `<input name="titulo" maxlength="200" required value="${esc(p?.titulo || '')}" placeholder="Ex.: Solicitar declaração de matrícula">`)}
    ${secField('Aluno', `<select name="aluno_id">${secOpts(alunos, sel, 'Sem aluno (do setor)')}</select>`)}
    ${secField('Nº do protocolo', `<input name="protocolo" maxlength="60" value="${esc(p?.protocolo || '')}">`)}
    ${secField('Observações', `<textarea name="obs" rows="4" maxlength="2000">${esc(p?.obs || '')}</textarea>`)}`, {
    onSave: async (f, say) => {
      const row = { titulo: secVal(f, 'titulo'), aluno_id: secVal(f, 'aluno_id'), protocolo: secVal(f, 'protocolo'), obs: secVal(f, 'obs') };
      if (!row.titulo || row.titulo.length < 2) return say('Escreva o que precisa ser resolvido.'), false;
      const q = p ? sb.from('sec_pendencias').update(row).eq('id', p.id) : sb.from('sec_pendencias').insert(row);
      const { data, error } = await q.select().single(); if (error) throw error;
      if (p) Object.assign(p, data); else SEC.pend.push(data);
      toast(p ? 'Pendência atualizada.' : 'Pendência registrada.'); route();
    },
    danger: p && { label: 'Excluir', run: async () => {
      if (!(await confirmDialog({ title: 'Excluir esta pendência?', sub: 'Ela some do histórico. Para encerrar normalmente, marque como resolvida.' }))) return false;
      const { error } = await sb.from('sec_pendencias').delete().eq('id', p.id); if (error) return toast(secErr(error)), false;
      SEC.pend = SEC.pend.filter((x) => x.id !== p.id); route();
    } },
  });
}
function secBindPend(root, alunoId = null) {
  root.querySelector('[data-pend-new]')?.addEventListener('click', () => secPendSheet(null, alunoId));
  root.querySelectorAll('[data-pend]').forEach((el) => {
    const p = SEC.pend.find((x) => x.id === el.dataset.pend);
    el.querySelector('[data-pend-open]').addEventListener('click', () => secPendSheet(p));
    el.querySelector('[data-pend-done]').addEventListener('click', async () => {
      const done = p.status !== 'resolvida';
      const row = done ? { status: 'resolvida', resolvida_em: new Date().toISOString(), resolvida_por: auth.user?.id } : { status: 'aberta', resolvida_em: null, resolvida_por: null };
      const { error } = await sb.from('sec_pendencias').update(row).eq('id', p.id);
      if (error) return toast(secErr(error));
      Object.assign(p, row); toast(done ? 'Pendência resolvida.' : 'Pendência reaberta.'); route();
    });
  });
}

/* ---------- tarefas ---------- */
function secTarefas() {
  const list = [...SEC.tarefas].sort((a, b) => a.feita - b.feita || b.created_at.localeCompare(a.created_at));
  return `
    <form class="sc-task-add" data-task-add><input name="t" maxlength="300" placeholder="Anotar uma tarefa…" aria-label="Nova tarefa"><button class="sc-mini" type="submit"><i data-icon="plus"></i>Anotar</button></form>
    ${list.length ? list.map((t) => `<div class="sc-task${t.feita ? ' done' : ''}" data-task="${t.id}">
      <button type="button" class="sc-check${t.feita ? ' on' : ''}" data-task-done aria-label="${t.feita ? 'Desmarcar' : 'Marcar como feita'}"><i data-icon="check"></i></button>
      <span>${esc(t.texto)}</span><button type="button" class="sc-x sm" data-task-del aria-label="Apagar tarefa"><i data-icon="x"></i></button></div>`).join('') : '<p class="sc-empty">Nenhuma tarefa anotada.</p>'}`;
}
function secBindTarefas(root) {
  root.querySelector('[data-task-add]')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const texto = e.target.t.value.trim(); if (!texto) return;
    const { data, error } = await sb.from('sec_tarefas').insert({ texto }).select().single();
    if (error) return toast(secErr(error));
    SEC.tarefas.push(data); route();
  });
  root.querySelectorAll('[data-task]').forEach((el) => {
    const t = SEC.tarefas.find((x) => x.id === el.dataset.task);
    el.querySelector('[data-task-done]').addEventListener('click', async () => {
      const row = { feita: !t.feita, feita_em: t.feita ? null : new Date().toISOString() };
      const { error } = await sb.from('sec_tarefas').update(row).eq('id', t.id); if (error) return toast(secErr(error));
      Object.assign(t, row); route();
    });
    el.querySelector('[data-task-del]').addEventListener('click', async () => {
      const { error } = await sb.from('sec_tarefas').delete().eq('id', t.id); if (error) return toast(secErr(error));
      SEC.tarefas = SEC.tarefas.filter((x) => x.id !== t.id); route();
    });
  });
}

/* =========================================================
   ALUNOS — lista com busca e filtros
   ========================================================= */
const secListState = { q: '', status: '', fac: '', page: 1 };
const SEC_POR_PAGINA = 25;
function secAlunos(view, status) {
  if (status != null && status !== secListState.status) { secListState.status = status; secListState.page = 1; }
  const facs = secLista('faculdade', true);
  const body = `
    <div class="sc-tools">
      <label class="sc-search"><i data-icon="search"></i><input type="search" id="sc-q" placeholder="Buscar por nome, CPF ou código" value="${esc(secListState.q)}" autocomplete="off"></label>
      <select id="sc-fac" aria-label="Faculdade">${secOpts(facs.map((f) => [f.id, f.nome]), secListState.fac, 'Todas as faculdades')}</select>
    </div>
    <div class="sc-chips" role="tablist">
      <button type="button" data-st="" class="${!secListState.status ? 'on' : ''}">Todos</button>
      ${Object.entries(SEC_STATUS).map(([s, [t, c]]) => `<button type="button" data-st="${s}" style="--c:${c}" class="${secListState.status === s ? 'on' : ''}"><i></i>${t}</button>`).join('')}
    </div>
    <p class="sc-result" id="sc-count"></p>
    <div class="sc-list" id="sc-list"></div>
    <nav class="sc-pager" id="sc-pager" aria-label="Páginas da lista"></nav>`;
  secShell(view, 'alunos', 'Alunos', 'Toque num aluno para abrir a ficha completa.', body);
  const draw = () => {
    const q = secFold(secListState.q.trim()), qd = q.replace(/\D/g, '');
    let list = SEC.alunos.filter((a) => {
      if (q && !(secFold(a.nome).includes(q) || (qd && (a.cpf.includes(qd) || String(a.codigo) === qd)))) return false;
      const ms = secMatsDe(a.id);
      if (secListState.status && !ms.some((m) => m.status === secListState.status)) return false;
      if (secListState.fac && !ms.some((m) => secCurso(m.curso_id)?.faculdade_id === secListState.fac)) return false;
      return true;
    });
    // páginas de 50: 1 2 3 … (a página escolhida fica guardada ao abrir uma ficha e voltar)
    const total = list.length, pages = Math.max(1, Math.ceil(total / SEC_POR_PAGINA));
    const pg = secListState.page = Math.min(Math.max(1, secListState.page), pages);
    const de = (pg - 1) * SEC_POR_PAGINA;
    const fmt = (n) => n.toLocaleString('pt-BR');
    $('#sc-count').textContent = total > SEC_POR_PAGINA ? `${fmt(de + 1)}–${fmt(Math.min(de + SEC_POR_PAGINA, total))} de ${fmt(total)} alunos` : `${fmt(total)} ${total === 1 ? 'aluno' : 'alunos'}`;
    list = list.slice(de, de + SEC_POR_PAGINA);
    $('#sc-list').innerHTML = list.length ? list.map((a) => {
      const ms = secMatsDe(a.id), m = ms[0], c = m && secCurso(m.curso_id);
      return `<a class="sc-item" href="#secretaria/aluno/${a.id}">
        <span class="sc-av">${esc(initials(a.nome))}</span>
        <span class="sc-item-t"><b>${esc(a.nome)}</b><small>Cód. ${a.codigo} · CPF ${secCpfFmt(a.cpf)}${a.celular ? ' · ' + esc(a.celular) : ''}</small></span>
        <span class="sc-item-c">${c ? `<small>${esc(c.nome)}${ms.length > 1 ? ` <em>+${ms.length - 1}</em>` : ''}</small>` : '<small class="sc-faint">Sem matrícula</small>'}${m ? secStatusPill(m.status) : ''}</span>
        <i data-icon="right" class="sc-go"></i></a>`;
    }).join('')
      : `<div class="sc-none"><p>Nenhum aluno encontrado.</p><a class="btn-dark" href="#secretaria/aluno/novo">Cadastrar aluno</a></div>`;
    paintIcons($('#sc-list'));
    // números das páginas: sempre a 1ª e a última, e as vizinhas da atual (1 … 4 5 6 … 42)
    const nums = [...new Set([1, pg - 2, pg - 1, pg, pg + 1, pg + 2, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
    const btns = []; nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) btns.push('<span class="sc-pg-gap">…</span>'); btns.push(`<button type="button" data-pg="${n}" class="${n === pg ? 'on' : ''}"${n === pg ? ' aria-current="page"' : ''}>${n}</button>`); });
    $('#sc-pager').innerHTML = pages > 1 ? `
      <button type="button" class="sc-pg-arrow" data-pg="${pg - 1}" ${pg === 1 ? 'disabled' : ''} aria-label="Página anterior"><i data-icon="left"></i></button>
      ${btns.join('')}
      <button type="button" class="sc-pg-arrow" data-pg="${pg + 1}" ${pg === pages ? 'disabled' : ''} aria-label="Próxima página"><i data-icon="right"></i></button>` : '';
    paintIcons($('#sc-pager'));
  };
  $('#sc-pager').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pg]'); if (!b || b.disabled) return;
    secListState.page = +b.dataset.pg; draw();
    const top = $('.sc-tools').getBoundingClientRect().top + window.scrollY - 110;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  });
  $('#sc-q').addEventListener('input', (e) => { secListState.q = e.target.value; secListState.page = 1; draw(); });
  $('#sc-fac').addEventListener('change', (e) => { secListState.fac = e.target.value; secListState.page = 1; draw(); });
  view.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => {
    secListState.status = b.dataset.st; secListState.page = 1; history.replaceState(null, '', '#secretaria/alunos' + (b.dataset.st ? '/' + b.dataset.st : ''));
    view.querySelectorAll('[data-st]').forEach((x) => x.classList.toggle('on', x === b)); draw();
  }));
  draw();
}

/* =========================================================
   FICHA DO ALUNO
   ========================================================= */
let secTab = 'matriculas', secOpenMat = null;
const SEC_FICHA_TABS = ['matriculas', 'pendencias', 'convalidacao'];
function secFicha(view, id) {
  const a = id === 'novo' ? null : secAluno(id);
  if (id !== 'novo' && !a) { secShell(view, 'alunos', 'Aluno não encontrado', 'Ele pode ter sido excluído.', '<a class="btn-dark" href="#secretaria/alunos">Ver alunos</a>'); return; }
  const v = (k) => esc(a?.[k] ?? '');
  // transferência: só aparece depois do script 33 (colunas transferido e transferido_polo)
  const tOk = !SEC.alunos.length || 'transferido' in SEC.alunos[0];
  const sel = (k, tipo) => `<select name="${k}">${secOpts(secLista(tipo).map((l) => l.nome).concat(a?.[k] && !secLista(tipo).some((l) => l.nome === a[k]) ? [a[k]] : []), a?.[k])}</select>`;
  const form = `
  <form class="sc-ficha" id="sc-ficha" novalidate autocomplete="off">
    <section class="sc-block"><h3><i data-icon="user"></i>Dados pessoais</h3>
      <div class="sc-cols">
        ${secField('Nome completo *', `<input name="nome" required maxlength="160" value="${v('nome')}">`, 'span2')}
        ${secField('CPF *', `<input name="cpf" inputmode="numeric" maxlength="14" value="${a ? secCpfFmt(a.cpf) : ''}" placeholder="000.000.000-00">`)}
        ${secField('Data de nascimento', `<input type="date" name="nascimento" value="${v('nascimento')}">`)}
        ${secField('RG (identidade)', `<input name="rg" maxlength="30" value="${v('rg')}">`)}
        ${secField('Sexo', `<select name="sexo">${secOpts(SEC_SEXO, a?.sexo)}</select>`)}
        ${secField('Etnia', sel('etnia', 'etnia'))}
        ${secField('Naturalidade', `<input name="naturalidade" maxlength="80" value="${v('naturalidade')}" placeholder="Cidade - UF">`)}
        ${secField('Nome da mãe', `<input name="mae" maxlength="160" value="${v('mae')}">`, 'span2')}
        ${secField('Nome do pai', `<input name="pai" maxlength="160" value="${v('pai')}">`, 'span2')}
        ${tOk ? `<div class="sc-transf span4">
          <label class="sc-checkline"><input type="checkbox" name="transferido"${a?.transferido ? ' checked' : ''}> Aluno <b>transferido</b> para outro polo</label>
          <label class="sc-f sc-transf-polo"${a?.transferido ? '' : ' hidden'}><span>Polo de destino</span><input name="transferido_polo" maxlength="160" value="${v('transferido_polo')}" placeholder="Para qual polo ele foi transferido?"></label>
        </div>` : ''}
      </div>
    </section>
    <section class="sc-block"><h3><i data-icon="phone"></i>Contato e endereço</h3>
      <div class="sc-cols">
        ${secField('Celular / WhatsApp', `<input name="celular" inputmode="tel" maxlength="20" value="${v('celular')}" placeholder="(98) 90000-0000">`)}
        ${secField('Telefone', `<input name="telefone" inputmode="tel" maxlength="20" value="${v('telefone')}">`)}
        ${secField('E-mail', `<input type="email" name="email" maxlength="120" value="${v('email')}">`, 'span2')}
        ${secField('CEP', `<input name="cep" inputmode="numeric" maxlength="9" value="${v('cep')}" placeholder="00000-000"><small class="sc-hint" id="sc-cep-hint">Digite o CEP para preencher o endereço.</small>`)}
        ${secField('Endereço', `<input name="endereco" maxlength="160" value="${v('endereco')}">`, 'span2')}
        ${secField('Nº', `<input name="numero" maxlength="12" value="${v('numero')}">`)}
        ${secField('Complemento', `<input name="complemento" maxlength="80" value="${v('complemento')}">`)}
        ${secField('Bairro', `<input name="bairro" maxlength="80" value="${v('bairro')}">`)}
        ${secField('Cidade', `<input name="cidade" maxlength="80" value="${v('cidade')}">`)}
        ${secField('Estado', `<select name="estado">${secOpts(SEC_UF, a?.estado || (a ? '' : 'MA'), 'UF')}</select>`)}
      </div>
    </section>
    <section class="sc-block"><h3><i data-icon="cap"></i>Formação e origem</h3>
      <div class="sc-cols">
        ${secField('Grau de instrução', sel('instrucao', 'instrucao'))}
        ${secField('Formação', sel('formacao', 'formacao'))}
        ${secField('Instituição onde estudou', `<input name="instituicao" maxlength="120" value="${v('instituicao')}">`)}
        ${secField('Ano de conclusão', `<input name="ano_formacao" inputmode="numeric" maxlength="4" value="${v('ano_formacao')}">`)}
        ${secField('Como conheceu o polo', sel('conhecimento', 'conhecimento'))}
        ${secField('Indicado por', `<input name="indicacao" maxlength="160" value="${v('indicacao')}" placeholder="Nome de quem indicou">`)}
        ${secField('Observações', `<textarea name="obs" rows="3" maxlength="3000">${v('obs')}</textarea>`, 'span4')}
      </div>
    </section>
    <div class="sc-savebar">
      <p class="sc-msg" id="sc-ficha-msg" role="alert"></p>
      ${a ? '<button type="button" class="btn-soft sc-danger" id="sc-del">Excluir aluno</button>' : ''}
      <button type="submit" class="btn-dark">${a ? 'Salvar alterações' : 'Cadastrar aluno'}</button>
    </div>
  </form>`;

  if (!SEC_FICHA_TABS.includes(secTab)) secTab = 'matriculas';
  const mats = a ? secMatsDe(a.id) : [];
  const pend = a ? SEC.pend.filter((p) => p.aluno_id === a.id).sort((x, y) => (x.status === 'aberta' ? -1 : 1) - (y.status === 'aberta' ? -1 : 1) || y.created_at.localeCompare(x.created_at)) : [];
  const tabs = a ? `
  <section class="sc-tabs-wrap">
    <div class="sc-tabs" role="tablist">
      ${[['matriculas', `Matrículas <em>${mats.length}</em>`], ['pendencias', `Pendências <em>${pend.filter((p) => p.status === 'aberta').length}</em>`], ['convalidacao', 'Convalidação']]
        .map(([k, t]) => `<button type="button" role="tab" data-tab="${k}" class="${secTab === k ? 'on' : ''}">${t}</button>`).join('')}
    </div>
    <div class="sc-tab" data-pane="matriculas"${secTab === 'matriculas' ? '' : ' hidden'}>
      <button type="button" class="btn-dark sc-addmat" data-mat-new><i data-icon="plus"></i>Nova matrícula</button>
      ${mats.length ? mats.map(secMatCard).join('') : '<p class="sc-empty">Este aluno ainda não tem matrícula.</p>'}
    </div>
    <div class="sc-tab" data-pane="pendencias"${secTab === 'pendencias' ? '' : ' hidden'}>
      <button type="button" class="btn-dark sc-addmat" data-pend-new><i data-icon="plus"></i>Nova pendência</button>
      ${pend.length ? pend.map(secPendRow).join('') : '<p class="sc-empty">Nenhuma pendência para este aluno.</p>'}
    </div>
    ${['convalidacao'].map((k) => `<div class="sc-tab" data-pane="${k}"${secTab === k ? '' : ' hidden'}><p class="sc-empty">Em breve.</p></div>`).join('')}
  </section>` : '';

  secShell(view, 'alunos', a ? esc(a.nome) + (a.transferido ? `<span class="sc-transf-tag"><i data-icon="arrow"></i>Transferido${a.transferido_polo ? ` · ${esc(a.transferido_polo)}` : ''}</span>` : '') : 'Novo aluno',
    a ? `Código ${a.codigo} · cadastrado em ${secDate(a.created_at.slice(0, 10))}${a.updated_at && a.updated_at.slice(0, 16) !== a.created_at.slice(0, 16) ? ' · alterado em ' + secDate(a.updated_at.slice(0, 10)) : ''}` : 'Preencha os dados. Só nome e CPF são obrigatórios.',
    `<a class="sc-back" href="#secretaria/alunos"><i data-icon="left"></i>Alunos</a>${a ? tabs : ''}${form}`);

  const f = $('#sc-ficha'), msg = $('#sc-ficha-msg');
  f.transferido?.addEventListener('change', () => { const box = f.querySelector('.sc-transf-polo'); box.hidden = !f.transferido.checked; if (f.transferido.checked) f.transferido_polo.focus(); });
  // máscaras simples
  f.cpf.addEventListener('input', () => { const d = f.cpf.value.replace(/\D/g, '').slice(0, 11); f.cpf.value = d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2'); });
  ['celular', 'telefone'].forEach((k) => f[k].addEventListener('input', () => {
    const d = f[k].value.replace(/\D/g, '').slice(0, 11);
    f[k].value = d.length > 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
  }));
  // CEP: preenche o endereço (serviço público ViaCEP; só o CEP é enviado)
  f.cep.addEventListener('input', async () => {
    const d = f.cep.value.replace(/\D/g, '').slice(0, 8);
    f.cep.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
    if (d.length !== 8) return;
    const hint = $('#sc-cep-hint'); hint.textContent = 'Buscando endereço…';
    try {
      const r = await (await fetch(`https://viacep.com.br/ws/${d}/json/`)).json();
      if (r.erro) { hint.textContent = 'CEP não encontrado. Preencha o endereço à mão.'; return; }
      if (r.logradouro) f.endereco.value = r.logradouro;
      if (r.bairro) f.bairro.value = r.bairro;
      if (r.localidade) f.cidade.value = r.localidade;
      if (r.uf) f.estado.value = r.uf;
      hint.textContent = 'Endereço preenchido. Confira e complete o número.'; f.numero.focus();
    } catch { hint.textContent = 'Não foi possível buscar o CEP agora.'; }
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); msg.textContent = '';
    const row = {};
    ['nome', 'nascimento', 'rg', 'sexo', 'etnia', 'naturalidade', 'mae', 'pai', 'instrucao', 'formacao', 'instituicao', 'indicacao', 'conhecimento',
      'cep', 'endereco', 'numero', 'complemento', 'bairro', 'estado', 'cidade', 'email', 'celular', 'telefone', 'obs'].forEach((k) => { row[k] = secVal(f, k); });
    row.cpf = f.cpf.value.replace(/\D/g, '');
    if (tOk) { row.transferido = !!f.transferido.checked; row.transferido_polo = row.transferido ? secVal(f, 'transferido_polo') : null; }
    row.ano_formacao = secVal(f, 'ano_formacao') ? +secVal(f, 'ano_formacao') : null;
    if (!row.nome || row.nome.length < 3) { msg.textContent = 'Informe o nome completo.'; return f.nome.focus(); }
    if (!cpfOk(row.cpf)) { msg.textContent = 'CPF inválido. Confira os números.'; return f.cpf.focus(); }
    const dup = SEC.alunos.find((x) => x.cpf === row.cpf && x.id !== a?.id);
    if (dup) { msg.innerHTML = `Já existe um aluno com esse CPF: <a href="#secretaria/aluno/${dup.id}">${esc(dup.nome)}</a>.`; return; }
    if (row.ano_formacao && (row.ano_formacao < 1900 || row.ano_formacao > 2100)) { msg.textContent = 'Ano de conclusão inválido.'; return f.ano_formacao.focus(); }
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    const q = a ? sb.from('sec_alunos').update(row).eq('id', a.id) : sb.from('sec_alunos').insert(row);
    const { data, error } = await q.select().single();
    btn.disabled = false;
    if (error) { msg.textContent = secErr(error); return; }
    if (a) { Object.assign(a, data); toast('Ficha salva.'); route(); }
    else { SEC.alunos.push(data); toast('Aluno cadastrado. Agora escolha o curso.'); secTab = 'matriculas'; secOpenMat = data.id; location.hash = `#secretaria/aluno/${data.id}`; }
  });
  $('#sc-del')?.addEventListener('click', async () => {
    if (!(await confirmDialog({ title: `Excluir ${a.nome}?`, sub: 'A ficha, as matrículas e as pendências deste aluno serão apagadas. Não dá para desfazer.' }))) return;
    const { error } = await sb.from('sec_alunos').delete().eq('id', a.id);
    if (error) return toast(secErr(error));
    SEC.alunos = SEC.alunos.filter((x) => x.id !== a.id); SEC.mats = SEC.mats.filter((m) => m.aluno_id !== a.id); SEC.pend = SEC.pend.filter((p) => p.aluno_id !== a.id);
    toast('Aluno excluído.'); location.hash = '#secretaria/alunos';
  });
  if (!a) return;
  view.querySelectorAll('.sc-tabs [data-tab]').forEach((b) => b.addEventListener('click', () => {
    secTab = b.dataset.tab;
    view.querySelectorAll('.sc-tabs [data-tab]').forEach((x) => x.classList.toggle('on', x === b));
    view.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== secTab; });
  }));
  view.querySelector('[data-mat-new]').addEventListener('click', () => secMatSheet(a));
  if (secOpenMat === a.id) { secOpenMat = null; setTimeout(() => secMatSheet(a), 350); } // aluno recém-cadastrado: já pede o curso
  view.querySelectorAll('[data-mat]').forEach((el) => {
    const m = SEC.mats.find((x) => x.id === el.dataset.mat);
    el.querySelector('[data-mat-edit]').addEventListener('click', () => secMatSheet(a, m));
    el.querySelector('[data-mat-renew]')?.addEventListener('click', () => secRenew(m));
    el.querySelectorAll('[data-doc]').forEach((b) => b.addEventListener('click', async () => {
      const docs = { ...(m.documentos || {}) };
      if (docs[b.dataset.doc]) delete docs[b.dataset.doc]; else docs[b.dataset.doc] = secToday();
      const { error } = await sb.from('sec_matriculas').update({ documentos: docs }).eq('id', m.id);
      if (error) return toast(secErr(error));
      m.documentos = docs; secOpenDocs = m.id; route();
    }));
    secBindAtv(el, () => { secOpenAtv = m.id; clearTimeout(secAtvT); secAtvT = setTimeout(route, 700); });
    el.querySelector('[data-pass-show]')?.addEventListener('click', (e) => secShowPass(m, e.currentTarget));
    el.querySelector('[data-pass-copy]')?.addEventListener('click', () => secCopyPass(m));
    el.querySelector('[data-login-copy]')?.addEventListener('click', () => navigator.clipboard?.writeText(m.login).then(() => toast('Login copiado.')));
  });
  secBindPend(view.querySelector('[data-pane="pendencias"]'), a.id);
}

/* ---------- cartão de matrícula ---------- */
let secOpenDocs = null, secOpenAtv = null, secAtvT = null;
function secMatCard(m) {
  const c = secCurso(m.curso_id), tipo = secTipoDoCurso(c), d = m.expiracao ? secDays(m.expiracao) : null;
  let prog = null;
  if (m.inicio && m.expiracao) { const tot = secDays(m.expiracao) - secDays(m.inicio); prog = tot > 0 ? Math.min(1, Math.max(0, -secDays(m.inicio) / tot)) : 1; }
  if (m.status === 'concluido') prog = 1;
  const ativo = m.status === 'ativo', alerta = ativo && d != null && d <= SEC_AVISO_DIAS;
  const plural = (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
  const prazo = !ativo ? SEC_STATUS[m.status]?.[0] : d == null ? 'Sem data de expiração' : d < 0 ? `Venceu há ${plural(-d)}` : d === 0 ? 'Vence hoje' : `Faltam ${plural(d)}`;
  const j = secJanela(m), docs = secLista('documento'), docOk = docs.filter((dc) => (m.documentos || {})[dc.id]).length;
  const pp = secPeriodo(m), cy = secCiclo(m);
  const info = [['Turma', m.turma], ['Período', pp ? `${secPerTxt(pp)}${pp.final && m.status === 'ativo' && !pp.passou ? ' · último' : ''}` : m.periodo],
    ['Conclusão prevista', pp?.fim && m.status === 'ativo' ? `${secDate(pp.fim).slice(3)}${pp.passou ? ' (prazo encerrado)' : ''}` : ''], ['Nº da matrícula', m.numero], ['Próxima avaliação', m.avaliacao && secDate(m.avaliacao)], ['Modalidade', m.semipresencial ? 'Semipresencial' : '']].filter(([, v]) => v);
  return `<article class="sm${alerta ? ' alert' : ''}" data-mat="${m.id}" style="--c:${SEC_STATUS[m.status]?.[1]}">
    <header class="sm-top">
      <span class="sm-ico"><i data-icon="cap"></i></span>
      <div class="sm-title"><h4>${esc(c?.nome || 'Curso não informado')}</h4><p>${[tipo?.nome, secLNome(c?.faculdade_id)].filter(Boolean).map(esc).join(' · ') || '&nbsp;'}</p></div>
      <span class="sm-status"><i></i>${SEC_STATUS[m.status]?.[0] || m.status}</span>
    </header>
    <div class="sm-time">
      <div class="sm-time-head"><b class="${alerta ? 'bad' : ''}">${prazo}</b>${prog != null ? `<span>${Math.round(prog * 100)}% do período</span>` : ''}</div>
      <span class="sm-bar"><i style="--p:${(prog ?? 0).toFixed(3)}"></i></span>
      <div class="sm-dates">
        <span><small>Início</small>${secCal(m.inicio) || '<em>—</em>'}<b>${m.inicio ? m.inicio.slice(0, 4) : ''}</b></span>
        <span class="r"><small>Expiração</small>${secCal(m.expiracao, alerta ? (d < 0 ? 'bad' : 'warn') : '') || '<em>—</em>'}<b>${m.expiracao ? m.expiracao.slice(0, 4) : ''}</b></span>
      </div>
    </div>
    ${j && j.fase !== 'antes' ? `<p class="sm-janela ${SEC_JANELA[j.fase][1]}"><i data-icon="refresh"></i><b>${SEC_JANELA[j.fase][0]}</b><span>${secJanelaTxt(j)}</span></p>`
      : j ? `<p class="sm-janela"><i data-icon="calendar"></i><b>Próxima rematrícula</b><span>${secDate(j.abre).slice(0, 5)} a ${secDate(j.fecha).slice(0, 5)}</span></p>` : ''}
    ${docs.length ? `<details class="sm-docs${docOk === docs.length ? ' done' : ''}"${secOpenDocs === m.id ? ' open' : ''}>
      <summary><span class="sm-docs-ring" style="--p:${(docOk / docs.length).toFixed(3)}"></span><b>Documentos</b><span>${docOk} de ${docs.length} enviados</span><i data-icon="chevron"></i></summary>
      <ul>${docs.map((dc) => { const em = (m.documentos || {})[dc.id]; return `<li><button type="button" class="sm-doc${em ? ' on' : ''}" data-doc="${dc.id}" aria-pressed="${!!em}">
        <span class="sc-check${em ? ' on' : ''}"><i data-icon="check"></i></span><span class="sm-doc-n">${esc(dc.nome)}</span><small>${em ? 'Enviado ' + secDate(em).slice(0, 5) : 'Pendente'}</small></button></li>`; }).join('')}</ul>
    </details>` : ''}
    ${cy ? `<details class="sm-docs sm-atv${cy.ok ? ' done' : ''}"${secOpenAtv === m.id ? ' open' : ''}>
      <summary><span class="sm-docs-ring" data-ring="${m.id}" style="--sap:${(cy.feitas / cy.total).toFixed(3)}"></span><b>Atividades do período</b><span data-ring-t="${m.id}">${cy.feitas} de ${cy.total} feitas</span><i data-icon="chevron"></i></summary>
      <div class="sa-list">${secAtvItens(m, cy)}</div>
      <p class="sa-note">${pp ? `${pp.n}º período · ` : ''}${secDate(cy.ini)} a ${secDate(cy.fim)} · ${cy.acompanhar ? (cy.ok ? 'tudo feito neste período' : 'aparece na Situação acadêmica até tudo estar feito') : `entra na Situação acadêmica em ${secDate(cy.terceiro)} (3º mês)`}</p>
    </details>` : ''}
    ${info.length ? `<dl class="sm-info">${info.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${m.login || m.tem_senha ? `<div class="sm-cred"><span class="sm-cred-ico"><i data-icon="key"></i></span><div class="sm-cred-in">
      ${m.login ? `<p><small>Login</small><b>${esc(m.login)}</b><button type="button" class="sc-ib" data-login-copy aria-label="Copiar login"><i data-icon="copy"></i></button></p>` : ''}
      ${m.tem_senha ? `<p><small>Senha</small><b class="sc-pass">••••••••</b><button type="button" class="sc-ib" data-pass-show aria-label="Mostrar senha"><i data-icon="eye"></i></button><button type="button" class="sc-ib" data-pass-copy aria-label="Copiar senha"><i data-icon="copy"></i></button></p>` : ''}
    </div></div>` : ''}
    ${m.obs ? `<p class="sm-obs">${esc(m.obs)}</p>` : ''}
    <footer class="sm-foot">
      ${ativo && tipo?.meses && tipo.meses < 12 ? `<button type="button" class="sm-btn" data-mat-renew><i data-icon="refresh"></i>Rematricular</button>` : ''}
      <button type="button" class="sm-btn" data-mat-edit><i data-icon="edit"></i>Editar</button>
    </footer>
  </article>`;
}
async function secShowPass(m, btn) {
  const span = btn.parentElement.querySelector('.sc-pass');
  if (span.dataset.open) { span.textContent = '••••••••'; delete span.dataset.open; return; }
  const { data, error } = await sb.rpc('sec_ver_senha', { p_matricula: m.id });
  if (error) return toast(secErr(error));
  span.textContent = data || ''; span.dataset.open = '1';
  setTimeout(() => { if (span.isConnected && span.dataset.open) { span.textContent = '••••••••'; delete span.dataset.open; } }, 15000); // esconde de novo sozinha
}
async function secCopyPass(m) {
  const { data, error } = await sb.rpc('sec_ver_senha', { p_matricula: m.id });
  if (error) return toast(secErr(error));
  try { await navigator.clipboard.writeText(data || ''); toast('Senha copiada.'); } catch { toast('Não foi possível copiar.'); }
}
// início do novo período pela data da rematrícula (calendário da FAVENI):
// do dia 25 ao fim do mês → dia 1º do mês seguinte; do dia 1 ao 10 → dia 1º do próprio mês;
// fora da janela (11 a 24) a faculdade não aceita rematrícula
const secForaJanela = (data) => { const d = +data.slice(8, 10); return d > 10 && d < 25; };
const secTurmaDe = (ini) => `${ini.slice(5, 7)}/${ini.slice(0, 4)}`;
function secInicioPeriodo(data) {
  const [y, m, d] = data.split('-').map(Number);
  if (d >= 25) { const t = new Date(y, m, 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-01`; }
  if (d <= 10) return `${y}-${String(m).padStart(2, '0')}-01`;
  return data;
}
// período que começa na rematrícula: o atual + 1 (ou mais, se ficou mais de um ciclo sem rematricular);
// com repetir, o aluno refaz o período em que estava (não avança)
function secProxPeriodo(m, ini, repetir = false) {
  const p0 = secPerNum(m.periodo), c = secCurso(m.curso_id), tipo = secTipoDoCurso(c); if (!p0 || !tipo?.meses) return null;
  let k = 0; if (m.inicio) while (k < 60 && secAddMonths(m.inicio, tipo.meses * (k + 1)) <= ini) k++;
  const n = p0 + Math.max(1, k) - (repetir ? 1 : 0);
  return c?.periodos ? Math.min(n, c.periodos) : n;
}
// renovação: o novo período conta a partir da rematrícula (atraso empurra o fim do curso)
function secRenew(m) {
  const tipo = secTipoDoCurso(secCurso(m.curso_id)); if (!tipo?.meses) return;
  const a = secAluno(m.aluno_id);
  const { form } = secSheet('Rematrícula', `
    <p class="sc-sheet-sub">${esc(a?.nome || '')} · ${esc(secCurso(m.curso_id)?.nome || '')}</p>
    <div class="sc-renew-opts" role="radiogroup" aria-label="Tipo de rematrícula">
      <label class="sc-renew-opt"><input type="radio" name="modo" value="novo" checked><span class="sc-renew-ico"><i data-icon="arrow"></i></span>
        <span><b>Novo período</b><small id="sc-renew-novo">O aluno avança para o próximo período.</small></span></label>
      <label class="sc-renew-opt"><input type="radio" name="modo" value="repetir"><span class="sc-renew-ico"><i data-icon="rotate"></i></span>
        <span><b>Repetir o período</b><small id="sc-renew-rep">O aluno refaz o mesmo período em que está.</small></span></label>
      <label class="sc-renew-opt"><input type="radio" name="modo" value="dependente"><span class="sc-renew-ico"><i data-icon="clock"></i></span>
        <span><b>Período dependente</b><small>Período extra para as disciplinas reprovadas. Não conta na numeração.</small></span></label>
    </div>
    ${secField('Data da rematrícula', `<input type="date" name="data" value="${secToday()}" required>`)}
    <p class="sc-hint" id="sc-renew-hint"></p>`, {
    saveLabel: 'Rematricular',
    onSave: async (f, say) => {
      const data = f.data.value; if (!data) return say('Informe a data da rematrícula.'), false;
      if (secForaJanela(data)) return say('Fora da janela: a rematrícula só é feita do dia 25 ao dia 10.'), false;
      const dependente = f.modo.value === 'dependente', repetir = dependente || f.modo.value === 'repetir'; // os dois não avançam
      if (dependente && !SEC.atvOk) return say('Para marcar período dependente, rode o script supabase/34-secretaria-atividades.sql no Supabase.'), false;
      const ini = secInicioPeriodo(data), row = { inicio: ini, expiracao: secAddMonths(ini, tipo.meses) };
      const prox = secProxPeriodo(m, ini, repetir); if (prox) row.periodo = secPerNome(prox);
      row.turma = secTurmaDe(ini); // a turma passa a ser a do mês em que o novo período começa
      // a marca de dependente fica no registro desse período (chave = início), então some sozinha no próximo
      if (SEC.atvOk && (dependente || m.atividades?.[ini]?.dependente)) {
        const reg = { ...(m.atividades?.[ini] || {}) };
        if (dependente) reg.dependente = true; else delete reg.dependente;
        row.atividades = { ...(m.atividades || {}), [ini]: reg };
      }
      const { error } = await sb.from('sec_matriculas').update(row).eq('id', m.id); if (error) throw error;
      Object.assign(m, row);
      // turma nova entra na lista de Cadastros para aparecer nos filtros e na edição
      if (!secLista('turma', true).some((l) => l.nome === row.turma)) {
        const { data: nova } = await sb.from('sec_listas').insert({ tipo: 'turma', nome: row.turma, ordem: Math.max(0, ...secLista('turma', true).map((l) => l.ordem || 0)) + 1 }).select().single();
        if (nova) SEC.listas.push(nova);
      }
      toast(dependente ? `Rematrícula registrada como período dependente. Turma ${row.turma}.` : repetir ? `Rematrícula registrada repetindo o ${prox ? prox + 'º ' : ''}período. Turma ${row.turma}.` : `Rematrícula registrada. Turma ${row.turma}.`); route();
    },
  });
  const hint = () => {
    const v = form.data.value, el = $('#sc-renew-hint'), fora = v && secForaJanela(v), ini = v && secInicioPeriodo(v), dependente = form.modo.value === 'dependente', repetir = dependente || form.modo.value === 'repetir';
    const iniRef = ini && !fora ? ini : secInicioPeriodo(secToday()), pN = secProxPeriodo(m, iniRef), pR = secProxPeriodo(m, iniRef, true);
    if (pN) $('#sc-renew-novo').textContent = pR && pN === pR ? `Já está no último período (${pN}º).` : `Passa para o ${pN}º período.`;
    if (pR) $('#sc-renew-rep').textContent = `Refaz o ${pR}º período, sem avançar.`;
    el.classList.toggle('sc-warn', !!fora);
    el.textContent = !v ? '' : fora ? 'A faculdade só aceita rematrícula do dia 25 ao dia 10. Nos dias 11 a 24 ela fica fechada; aguarde a próxima janela.'
      : `Novo período: ${secDate(ini)} até ${secDate(secAddMonths(ini, tipo.meses))} (${tipo.meses} meses). Turma ${secTurmaDe(ini)}.${(() => {
        const prox = secProxPeriodo(m, ini, repetir), tot = secCurso(m.curso_id)?.periodos, p0 = secPeriodo(m)?.n;
        if (!prox) return '';
        if (dependente) return ` Período extra de dependência (não numerado); o fim do curso é adiado em ${tipo.meses} meses.`;
        if (repetir) return ` Repete o ${prox}º período${tot ? ` de ${tot}` : ''}; o fim do curso é adiado em ${tipo.meses} meses.`;
        if (tot && p0 >= tot) return ` O aluno já está no último período (${tot}º); se terminou o curso, marque a matrícula como Concluído.`;
        return ` Passa para o ${prox}º período${tot ? ` de ${tot}${prox === tot ? ' (último)' : ''}` : ''}.`;
      })()}`;
    form.querySelector('[type=submit]').disabled = !!fora;
  };
  form.data.addEventListener('input', hint);
  form.querySelectorAll('[name=modo]').forEach((r) => r.addEventListener('change', hint)); hint();
}

/* ---------- nova matrícula / editar ---------- */
function secMatSheet(aluno, m = null) {
  const cursoAtual = m && secCurso(m.curso_id);
  const facs = secLista('faculdade', true);
  const cursosOpts = (fac) => SEC.cursos.filter((c) => (c.ativo || c.id === m?.curso_id) && (!fac || c.faculdade_id === fac))
    .sort((x, y) => x.nome.localeCompare(y.nome, 'pt')).map((c) => [c.id, `${c.nome}${secTipoDoCurso(c) ? ' · ' + secTipoDoCurso(c).nome : ''}`]);
  const listOpts = (tipo, cur) => secOpts(secLista(tipo).map((l) => l.nome).concat(cur && !secLista(tipo).some((l) => l.nome === cur) ? [cur] : []), cur);
  const { form } = secSheet(m ? 'Editar matrícula' : 'Nova matrícula', `
    <p class="sc-sheet-sub">${esc(aluno.nome)}</p>
    <div class="sc-cols c2">
      ${secField('Faculdade', `<select name="fac">${secOpts(facs.map((f) => [f.id, f.nome]), cursoAtual?.faculdade_id || (facs.length === 1 ? facs[0].id : ''), 'Todas')}</select>`)}
      ${secField('Situação *', `<select name="status">${Object.entries(SEC_STATUS).map(([s, [t]]) => `<option value="${s}"${(m?.status || 'ativo') === s ? ' selected' : ''}>${t}</option>`).join('')}</select>`)}
      ${secField('Curso *', `<select name="curso_id" required></select><small class="sc-hint" id="sc-curso-hint"></small>`, 'span2')}
      ${secField('Data de início', `<input type="date" name="inicio" value="${esc(m?.inicio || '')}">`)}
      ${secField('Expiração', `<input type="date" name="expiracao" value="${esc(m?.expiracao || '')}"><small class="sc-hint" id="sc-exp-hint"></small>`)}
      ${secField('Turma', `<select name="turma">${listOpts('turma', m?.turma)}</select>`)}
      ${secField('Período no início', `<select name="periodo">${listOpts('periodo', m?.periodo)}</select><small class="sc-hint" id="sc-per-hint"></small>`)}
      ${secField('Nº da matrícula', `<input name="numero" maxlength="40" value="${esc(m?.numero || '')}">`)}
      ${secField('Próxima avaliação', `<input type="date" name="avaliacao" value="${esc(m?.avaliacao || '')}">`)}
    </div>
    <fieldset class="sc-cred-box"><legend><i data-icon="key"></i>Acesso ao portal da faculdade</legend>
      <div class="sc-cols c2">
        ${secField('Login', `<input name="login" maxlength="120" value="${esc(m?.login || '')}" autocomplete="off">`)}
        ${secField(m?.tem_senha ? 'Nova senha <em>(em branco mantém a atual)</em>' : 'Senha', `<input name="senha" type="password" maxlength="120" autocomplete="new-password">`)}
      </div>
      <p class="sc-hint">A senha fica guardada criptografada e só administradores podem ver. Cada vez que alguém vê ou altera, fica registrado.</p>
      ${m?.tem_senha ? '<label class="sc-checkline"><input type="checkbox" name="apagar_senha"> Apagar a senha guardada</label>' : ''}
    </fieldset>
    ${SEC.semiOk ? `<label class="sc-checkline"><input type="checkbox" name="semipresencial"${m?.semipresencial ? ' checked' : ''}> Aluno do <b>Semipresencial</b> (entra na chamada e nos relatórios de frequência)</label>` : ''}
    ${secField('Observações', `<textarea name="obs" rows="3" maxlength="2000">${esc(m?.obs || '')}</textarea>`)}`, {
    wide: true,
    saveLabel: m ? 'Salvar' : 'Matricular',
    onSave: async (f, say) => {
      const row = { curso_id: secVal(f, 'curso_id'), status: f.status.value, inicio: secVal(f, 'inicio'), expiracao: secVal(f, 'expiracao'),
        turma: secVal(f, 'turma'), periodo: secVal(f, 'periodo'), numero: secVal(f, 'numero'), avaliacao: secVal(f, 'avaliacao'), login: secVal(f, 'login'), obs: secVal(f, 'obs') };
      if (SEC.semiOk) row.semipresencial = !!f.semipresencial?.checked;
      if (!row.curso_id) return say('Escolha o curso.'), false;
      if (row.inicio && row.expiracao && row.expiracao < row.inicio) return say('A expiração não pode ser antes do início.'), false;
      if (!m) row.aluno_id = aluno.id;
      const q = m ? sb.from('sec_matriculas').update(row).eq('id', m.id) : sb.from('sec_matriculas').insert(row);
      const { data, error } = await q.select(SEC_MAT_COLS).single(); if (error) throw error;
      if (SEC.semiOk) data.semipresencial = row.semipresencial;
      const senha = f.senha.value, apagar = f.apagar_senha?.checked;
      if (senha || apagar) {
        const { error: e2 } = await sb.rpc('sec_definir_senha', { p_matricula: data.id, p_senha: apagar ? '' : senha });
        if (e2) { toast('Matrícula salva, mas a senha não foi gravada.'); console.error(e2); } else data.tem_senha = !apagar;
      }
      if (m) Object.assign(m, data); else SEC.mats.push(data);
      toast(m ? 'Matrícula atualizada.' : 'Matrícula registrada.'); route();
    },
    danger: m && { label: 'Excluir matrícula', run: async () => {
      if (!(await confirmDialog({ title: 'Excluir esta matrícula?', sub: 'Para encerrar normalmente, prefira mudar a situação para Concluído, Cancelado ou Trancado.' }))) return false;
      const { error } = await sb.from('sec_matriculas').delete().eq('id', m.id); if (error) return toast(secErr(error)), false;
      SEC.mats = SEC.mats.filter((x) => x.id !== m.id); toast('Matrícula excluída.'); route();
    } },
  });
  // curso conforme a faculdade; expiração calculada pelo tipo do curso (pode ajustar à mão)
  let expManual = !!m?.expiracao;
  const fillCursos = () => {
    const cur = form.curso_id.value || m?.curso_id || '';
    const opts = cursosOpts(form.fac.value);
    form.curso_id.innerHTML = secOpts(opts, cur, opts.length ? 'Selecione o curso' : 'Nenhum curso cadastrado');
  };
  const calc = () => {
    const c = secCurso(form.curso_id.value), tipo = secTipoDoCurso(c);
    $('#sc-curso-hint').textContent = c ? [tipo?.nome, secLNome(c.area_id), c.ch && c.ch + ' h'].filter(Boolean).join(' · ') : (SEC.cursos.length ? '' : 'Cadastre os cursos na aba Cursos.');
    const hint = $('#sc-exp-hint');
    if (!tipo?.meses) { hint.textContent = ''; return; }
    if (!expManual && form.inicio.value) form.expiracao.value = secAddMonths(form.inicio.value, tipo.meses);
    hint.textContent = `${tipo.nome}: ${tipo.meses} meses após o início${expManual ? ' (ajustada à mão)' : ''}.`;
  };
  // período: mostra na hora em que período o aluno está hoje e quando termina o curso
  const perHint = () => {
    const el = $('#sc-per-hint'); if (!el) return;
    const pp = secPeriodo({ periodo: form.periodo.value, curso_id: form.curso_id.value, inicio: form.inicio.value, status: form.status.value, atividades: m?.atividades });
    const c = secCurso(form.curso_id.value);
    el.textContent = !pp ? 'Em que período o aluno estava na data de início; depois avança sozinho.'
      : `Hoje: ${secPerTxt(pp)}${pp.fim ? ` · conclusão prevista ${secDate(pp.fim).slice(3)}` : ''}${c && !c.periodos ? ' · informe o nº de períodos do curso na aba Cursos' : ''}.`;
  };
  ['periodo', 'curso_id', 'inicio', 'status'].forEach((k) => form[k].addEventListener('change', perHint));
  form.inicio.addEventListener('input', perHint);
  fillCursos(); calc(); perHint();
  form.fac.addEventListener('change', () => { fillCursos(); calc(); });
  form.curso_id.addEventListener('change', () => { expManual = false; calc(); });
  form.inicio.addEventListener('input', () => { expManual = false; calc(); });
  form.expiracao.addEventListener('input', () => { expManual = true; calc(); });
}

/* =========================================================
   CURSOS
   ========================================================= */
const secCursoState = { q: '', fac: '', tipo: '', ativo: '1' };
function secCursos(view) {
  const facs = secLista('faculdade', true), tipos = secLista('tipo_curso', true);
  const body = `
    <div class="sc-tools">
      <label class="sc-search"><i data-icon="search"></i><input type="search" id="sc-cq" placeholder="Buscar curso" value="${esc(secCursoState.q)}" autocomplete="off"></label>
      <select id="sc-cfac" aria-label="Faculdade">${secOpts(facs.map((f) => [f.id, f.nome]), secCursoState.fac, 'Todas as faculdades')}</select>
      <select id="sc-ctipo" aria-label="Tipo">${secOpts(tipos.map((t) => [t.id, t.nome]), secCursoState.tipo, 'Todos os tipos')}</select>
      <select id="sc-cativo" aria-label="Situação">${secOpts([['1', 'Ativos'], ['0', 'Inativos']], secCursoState.ativo, 'Ativos e inativos')}</select>
    </div>
    <p class="sc-result" id="sc-ccount"></p>
    <div class="sc-table-wrap"><table class="sc-table"><thead><tr><th>Curso</th><th>Faculdade</th><th>Tipo</th><th>Área</th><th class="n">CH</th><th class="n">Períodos</th><th class="n">Mín–máx</th><th></th></tr></thead><tbody id="sc-cbody"></tbody></table></div>`;
  secShell(view, 'cursos', 'Cursos', 'Cadastre os cursos uma vez; na matrícula é só escolher.', body,
    '<button type="button" class="btn-soft" id="sc-cexp"><i data-icon="report"></i>Planilha</button><button type="button" class="btn-soft" id="sc-cnew"><i data-icon="plus"></i>Novo curso</button>');
  const filtered = () => {
    const q = secFold(secCursoState.q.trim());
    return SEC.cursos.filter((c) => (!q || secFold(c.nome).includes(q)) && (!secCursoState.fac || c.faculdade_id === secCursoState.fac)
      && (!secCursoState.tipo || c.tipo_id === secCursoState.tipo) && (secCursoState.ativo === '' || String(+c.ativo) === secCursoState.ativo))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  };
  const draw = () => {
    const list = filtered();
    $('#sc-ccount').textContent = `${list.length} ${list.length === 1 ? 'curso' : 'cursos'}`;
    $('#sc-cbody').innerHTML = list.length ? list.map((c) => `<tr data-c="${c.id}" class="${c.ativo ? '' : 'off'}">
      <td><b>${esc(c.nome)}</b>${c.ativo ? '' : ' <span class="sc-tag">inativo</span>'}</td><td>${esc(secLNome(c.faculdade_id))}</td><td>${esc(secLNome(c.tipo_id))}</td><td>${esc(secLNome(c.area_id))}</td>
      <td class="n">${c.ch ?? ''}</td><td class="n">${c.periodos ?? ''}</td><td class="n">${c.tempo_min ?? ''}${c.tempo_max ? '–' + c.tempo_max : ''}${c.tempo_min || c.tempo_max ? ' m' : ''}</td><td class="n"><i data-icon="edit"></i></td></tr>`).join('')
      : '<tr><td colspan="8" class="sc-empty">Nenhum curso encontrado.</td></tr>';
    paintIcons($('#sc-cbody'));
    $('#sc-cbody').querySelectorAll('[data-c]').forEach((tr) => tr.addEventListener('click', () => secCursoSheet(SEC.cursos.find((c) => c.id === tr.dataset.c))));
  };
  $('#sc-cq').addEventListener('input', (e) => { secCursoState.q = e.target.value; draw(); });
  [['#sc-cfac', 'fac'], ['#sc-ctipo', 'tipo'], ['#sc-cativo', 'ativo']].forEach(([s, k]) => $(s).addEventListener('change', (e) => { secCursoState[k] = e.target.value; draw(); }));
  $('#sc-cnew').addEventListener('click', () => secCursoSheet());
  $('#sc-cexp').addEventListener('click', () => secCsv('cursos', ['Código', 'Curso', 'Faculdade', 'Tipo', 'Área', 'CH', 'Períodos', 'Tempo mínimo (meses)', 'Tempo máximo (meses)', 'Ativo'],
    filtered().map((c) => [c.codigo, c.nome, secLNome(c.faculdade_id), secLNome(c.tipo_id), secLNome(c.area_id), c.ch, c.periodos, c.tempo_min, c.tempo_max, c.ativo ? 'Sim' : 'Não'])));
  draw();
}
function secCursoSheet(c = null) {
  const o = (tipo) => secLista(tipo, true).map((l) => [l.id, l.nome]);
  secSheet(c ? 'Editar curso' : 'Novo curso', `
    ${secField('Nome do curso *', `<input name="nome" required maxlength="160" value="${esc(c?.nome || '')}" placeholder="Ex.: Pedagogia">`)}
    <div class="sc-cols c3">
      ${secField('Faculdade', `<select name="faculdade_id">${secOpts(o('faculdade'), c?.faculdade_id ?? (secLista('faculdade').length === 1 ? secLista('faculdade')[0].id : ''))}</select>`)}
      ${secField('Tipo *', `<select name="tipo_id">${secOpts(o('tipo_curso'), c?.tipo_id)}</select>`)}
      ${secField('Área', `<select name="area_id">${secOpts(o('area'), c?.area_id)}</select>`)}
      ${secField('Carga horária (h)', `<input name="ch" inputmode="numeric" maxlength="5" value="${c?.ch ?? ''}">`)}
      ${secField('Nº de períodos', `<input name="periodos" inputmode="numeric" maxlength="2" value="${c?.periodos ?? ''}">`)}
      ${secField('Situação', `<select name="ativo"><option value="1"${c?.ativo === false ? '' : ' selected'}>Ativo</option><option value="0"${c?.ativo === false ? ' selected' : ''}>Inativo</option></select>`)}
      ${secField('Tempo mínimo (meses)', `<input name="tempo_min" inputmode="numeric" maxlength="3" value="${c?.tempo_min ?? ''}">`)}
      ${secField('Tempo máximo (meses)', `<input name="tempo_max" inputmode="numeric" maxlength="3" value="${c?.tempo_max ?? ''}">`)}
    </div>`, {
    wide: true,
    onSave: async (f, say) => {
      const num = (k) => (secVal(f, k) ? parseInt(secVal(f, k), 10) || 0 : null);
      const row = { nome: secVal(f, 'nome'), faculdade_id: secVal(f, 'faculdade_id'), tipo_id: secVal(f, 'tipo_id'), area_id: secVal(f, 'area_id'),
        ch: num('ch'), periodos: num('periodos'), tempo_min: num('tempo_min'), tempo_max: num('tempo_max'), ativo: f.ativo.value === '1' };
      if (!row.nome || row.nome.length < 2) return say('Informe o nome do curso.'), false;
      if (!row.tipo_id) return say('Escolha o tipo do curso (ele define a expiração da matrícula).'), false;
      const q = c ? sb.from('sec_cursos').update(row).eq('id', c.id) : sb.from('sec_cursos').insert(row);
      const { data, error } = await q.select().single(); if (error) throw error;
      if (c) Object.assign(c, data); else SEC.cursos.push(data);
      toast(c ? 'Curso atualizado.' : 'Curso cadastrado.'); route();
    },
    danger: c && { label: 'Excluir curso', run: async () => {
      const n = SEC.mats.filter((m) => m.curso_id === c.id).length;
      if (!(await confirmDialog({ title: `Excluir ${c.nome}?`, sub: n ? `${n} ${n === 1 ? 'matrícula usa' : 'matrículas usam'} este curso e ficarão sem curso. Prefira marcar como Inativo.` : 'Não dá para desfazer.' }))) return false;
      const { error } = await sb.from('sec_cursos').delete().eq('id', c.id); if (error) return toast(secErr(error)), false;
      SEC.cursos = SEC.cursos.filter((x) => x.id !== c.id); SEC.mats.forEach((m) => { if (m.curso_id === c.id) m.curso_id = null; }); toast('Curso excluído.'); route();
    } },
  });
}

/* =========================================================
   CADASTROS — listas de base
   ========================================================= */
let secListaTab = 'faculdade';
function secCadastros(view) {
  const items = secLista(secListaTab, true);
  const isTipo = secListaTab === 'tipo_curso';
  const used = (l) => {
    if (['faculdade', 'tipo_curso', 'area'].includes(l.tipo)) return SEC.cursos.filter((c) => c[{ faculdade: 'faculdade_id', tipo_curso: 'tipo_id', area: 'area_id' }[l.tipo]] === l.id).length;
    if (['turma', 'periodo'].includes(l.tipo)) return SEC.mats.filter((m) => m[l.tipo] === l.nome).length;
    if (l.tipo === 'documento') return SEC.mats.filter((m) => (m.documentos || {})[l.id]).length;
    return SEC.alunos.filter((a) => a[l.tipo] === l.nome).length;
  };
  const body = `
    <div class="sc-split">
      <nav class="sc-side">${Object.entries(SEC_LISTAS).map(([k, t]) => `<button type="button" data-lt="${k}" class="${k === secListaTab ? 'on' : ''}">${t}<em>${secLista(k, true).length}</em></button>`).join('')}</nav>
      <section class="sc-card sc-lists">
        <header><h2>${SEC_LISTAS[secListaTab]}</h2></header>
        ${isTipo ? '<p class="sc-hint">Os meses definem a data de expiração calculada na matrícula (ex.: Graduação 6 meses, Pós 18 meses).</p>' : ''}
        <form class="sc-task-add" id="sc-ladd"><input name="nome" maxlength="120" placeholder="Adicionar item…" aria-label="Novo item">${isTipo ? '<input name="meses" inputmode="numeric" maxlength="3" placeholder="Meses" class="sc-meses" aria-label="Meses">' : ''}<button class="sc-mini" type="submit"><i data-icon="plus"></i>Adicionar</button></form>
        <div class="sc-litems">${items.length ? items.map((l) => `<div class="sc-litem${l.ativo ? '' : ' off'}" data-l="${l.id}">
          <input value="${esc(l.nome)}" maxlength="120" data-lname aria-label="Nome">
          ${isTipo ? `<input value="${l.meses ?? ''}" inputmode="numeric" maxlength="3" class="sc-meses" data-lmeses aria-label="Meses"><small>meses</small>` : ''}
          <small class="sc-faint">${used(l) ? `em uso (${used(l)})` : ''}</small>
          <button type="button" class="sc-mini" data-lativo>${l.ativo ? 'Ocultar' : 'Mostrar'}</button>
          <button type="button" class="sc-x sm" data-ldel aria-label="Excluir"><i data-icon="trash"></i></button></div>`).join('') : '<p class="sc-empty">Lista vazia.</p>'}</div>
      </section>
    </div>`;
  secShell(view, 'cadastros', 'Cadastros', 'Listas usadas nas fichas, matrículas e cursos. Itens ocultos não aparecem para escolher, mas continuam nos registros antigos.', body);
  view.querySelectorAll('[data-lt]').forEach((b) => b.addEventListener('click', () => { secListaTab = b.dataset.lt; secCadastros(view); }));
  $('#sc-ladd').addEventListener('submit', async (e) => {
    e.preventDefault(); const nome = e.target.nome.value.trim(); if (!nome) return;
    const row = { tipo: secListaTab, nome, ordem: (items.at(-1)?.ordem || 0) + 1 };
    if (isTipo) row.meses = parseInt(e.target.meses.value, 10) || null;
    const { data, error } = await sb.from('sec_listas').insert(row).select().single();
    if (error) return toast(secErr(error));
    SEC.listas.push(data); secCadastros(view); $('#sc-ladd input')?.focus();
  });
  view.querySelectorAll('[data-l]').forEach((el) => {
    const l = SEC.listas.find((x) => x.id === el.dataset.l);
    const save = async (row) => { const { error } = await sb.from('sec_listas').update(row).eq('id', l.id); if (error) { toast(secErr(error)); return false; } Object.assign(l, row); return true; };
    el.querySelector('[data-lname]').addEventListener('change', async (e) => {
      const nome = e.target.value.trim(), old = l.nome; if (!nome || nome === old) { e.target.value = old; return; }
      if (await save({ nome })) {
        // listas guardadas como texto nas fichas/matrículas acompanham o nome novo
        const col = l.tipo, tbl = ['turma', 'periodo'].includes(col) ? 'sec_matriculas' : !['faculdade', 'tipo_curso', 'area', 'documento'].includes(col) ? 'sec_alunos' : null;
        if (tbl) { await sb.from(tbl).update({ [col]: nome }).eq(col, old); (tbl === 'sec_matriculas' ? SEC.mats : SEC.alunos).forEach((r) => { if (r[col] === old) r[col] = nome; }); }
        toast('Nome atualizado.');
      } else e.target.value = old;
    });
    el.querySelector('[data-lmeses]')?.addEventListener('change', async (e) => { if (await save({ meses: parseInt(e.target.value, 10) || null })) toast('Meses atualizados.'); });
    el.querySelector('[data-lativo]').addEventListener('click', async () => { if (await save({ ativo: !l.ativo })) secCadastros(view); });
    el.querySelector('[data-ldel]').addEventListener('click', async () => {
      const n = used(l);
      if (!(await confirmDialog({ title: `Excluir "${l.nome}"?`, sub: n ? `Está em uso em ${n} ${n === 1 ? 'registro' : 'registros'}. Prefira "Ocultar".` : 'Não dá para desfazer.' }))) return;
      const { error } = await sb.from('sec_listas').delete().eq('id', l.id); if (error) return toast(secErr(error));
      SEC.listas = SEC.listas.filter((x) => x.id !== l.id); secCadastros(view);
    });
  });
}

/* =========================================================
   GRÁFICOS DOS RELATÓRIOS — rosca, pizza, barras e colunas animados
   ========================================================= */
// cores das categorias em ordem fixa (nunca sorteadas); "Outros" sempre cinza
const SEC_GRAF_COR = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const SEC_GRAF_OUTROS = '#aeaeb2';
// conta valores: lista de [rótulo, quantidade] do maior para o menor; o resto vira "Outros"
function secGrafConta(lista, max = 6) {
  const g = new Map(); lista.forEach((k) => { const r = k || 'Não informado'; g.set(r, (g.get(r) || 0) + 1); });
  const ord = [...g.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt'));
  if (ord.length <= max) return ord;
  const resto = ord.slice(max - 1).reduce((s, [, n]) => s + n, 0);
  return [...ord.slice(0, max - 1), ['Outros', resto]];
}
// meses de uma janela: os n meses que terminam em "fim" (AAAA-MM)
const secGrafMesMais = (ym, n) => { const [y, m] = ym.split('-').map(Number), t = new Date(y, m - 1 + n, 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`; };
const secGrafMeses = (fim, n = 12) => Array.from({ length: n }, (_, i) => secGrafMesMais(fim, i - n + 1));
const secGrafMesCurto = (ym) => `${MESES[+ym.slice(5) - 1].slice(0, 3)}/${ym.slice(2, 4)}`;
// ícone e cor do cabeçalho pelo assunto do gráfico (mesmo jeito dos quadros do Início)
function secGrafIco(titulo, tipo) {
  const t = secFold(titulo);
  const tab = [['fase', 'calendar', '#6a4ce2'], ['faculdade', 'building', '#0a6cdf'], ['curso', 'cap', '#6a4ce2'], ['avaliacao', 'check', '#1f9d55'], ['situacao', 'report', '#0a6cdf'], ['janela', 'refresh', '#1f9d55'],
    ['document', 'report', '#c76a00'], ['idade', 'party', '#e0457b'], ['estado', 'map', '#0f9b6c'], ['cidade', 'map', '#0f9b6c'], ['concentra', 'map', '#0f9b6c']];
  const [, ico, cor] = tab.find(([k]) => t.includes(k)) || ['', tipo === 'barras' ? 'report' : 'report', '#0a6cdf'];
  return { ico, cor };
}
// rótulo da coluna em duas linhas: "dez/26" → Dez · 2026; "08/2026" → Ago · 2026; "3º Período" → 3º · período
function secGrafRotCol(l) {
  const ab = (i) => MESES[i].slice(0, 3);
  let m = /^(\d{2})\/(\d{4})$/.exec(l); if (m && +m[1] >= 1 && +m[1] <= 12) return [ab(+m[1] - 1), m[2]];
  m = /^([a-zç]{3})\/(\d{2})$/i.exec(l); if (m) return [m[1], `20${m[2]}`];
  m = /^(\d+º)\s+(.+)$/.exec(l); if (m) return [m[1], m[2].toLowerCase()];
  return [l, ''];
}
/* um gráfico: { tipo: 'rosca' | 'pizza' | 'barras' | 'colunas', titulo, sub, dados: [[rótulo, n, cor?]], destaque, centro } */
function secGraf({ tipo, titulo, sub = '', dados, destaque = null, centro = 'total' }) {
  const fmt = (n) => n.toLocaleString('pt-BR');
  const total = dados.reduce((s, [, n]) => s + n, 0);
  const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
  const cor = (d, i) => d[2] || (d[0] === 'Outros' ? SEC_GRAF_OUTROS : SEC_GRAF_COR[i % SEC_GRAF_COR.length]);
  const tip = (d) => `${esc(d[0])}: ${fmt(d[1])} (${pct(d[1])}%)`;

  // colunas: cartão escuro igual ao de Vencimentos do Início
  if (tipo === 'colunas') {
    const max = Math.max(...dados.map(([, n]) => n), 1), pico = dados.findIndex(([, n]) => n === max && n > 0);
    return `<article class="rgf-card rgf-escuro"><div class="sw-hero-glow"></div>
      <p class="rgf-hi">${titulo}</p>
      <h3 class="rgf-big"><b class="rgf-num" data-n="${total}">${fmt(total)}</b> no total</h3>
      ${sub ? `<p class="rgf-sum">${sub}</p>` : ''}
      ${total ? `<div class="rgf-cols" style="--n:${dados.length}">${dados.map((d, i) => {
        const [top, base] = secGrafRotCol(d[0]), on = destaque != null && d[0] === destaque;
        return `<div class="rgf-col${on ? ' on' : ''}${i === pico ? ' pico' : ''}" data-tip="${esc(d[0])}: ${fmt(d[1])}">
          <span class="rgf-colbar" style="--v:${(d[1] / max).toFixed(3)};--i:${i}"><i></i><em>${fmt(d[1])}</em></span>
          <small>${esc(top)}${base ? `<span>${esc(base)}</span>` : ''}</small></div>`;
      }).join('')}</div>` : '<p class="rgf-vazio">Sem dados para mostrar.</p>'}
    </article>`;
  }

  const { ico, cor: cc } = secGrafIco(titulo, tipo);
  const cab = `<header class="rgf-cab"><span class="sw-ico"><i data-icon="${ico}"></i></span><div><h3>${titulo}</h3>${sub ? `<p>${sub}</p>` : ''}</div>
    ${tipo === 'barras' && total ? `<b class="rgf-tot rgf-num" data-n="${total}">${fmt(total)}</b>` : ''}</header>`;
  if (!total) return `<article class="rgf-card" style="--c:${cc}">${cab}<p class="rgf-vazio">Sem dados para mostrar.</p></article>`;

  if (tipo === 'rosca' || tipo === 'pizza') {
    const pizza = tipo === 'pizza', r = pizza ? 26 : 50, w = pizza ? 52 : 15;
    let acc = 0;
    const fatias = dados.map((d, i) => {
      const p = (d[1] / total) * 100, gap = dados.length > 1 && p > 1.5 ? (pizza ? 0.5 : 1.1) : 0, len = Math.max(p - gap, 0.01);
      const el = `<circle r="${r}" cx="60" cy="60" pathLength="100" style="--c:${cor(d, i)};--i:${i};stroke-width:${w};stroke-dasharray:${len} ${100 - len};stroke-dashoffset:${-acc}" data-k="${i}" data-tip="${tip(d)}"></circle>`;
      acc += p; return el;
    }).join('');
    return `<article class="rgf-card" style="--c:${cc}">${cab}<div class="rgf-rosca${pizza ? ' pizza' : ''}">
      <div class="rgf-rosca-svg"><svg viewBox="0 0 120 120" role="img" aria-label="${esc(titulo)}">${pizza ? '' : `<circle class="rgf-trilha" r="${r}" cx="60" cy="60" style="stroke-width:${w}"></circle>`}${fatias}</svg>
        ${pizza ? '' : `<div class="rgf-centro"><b class="rgf-num" data-n="${total}">${fmt(total)}</b><span>${centro}</span></div>`}</div>
      <ul class="rgf-leg">${dados.map((d, i) => `<li data-k="${i}" style="--i:${i};--c:${cor(d, i)};--p:${(d[1] / total).toFixed(4)}">
        <span class="rgf-leg-t"><i></i><span>${esc(d[0])}</span></span>
        <b class="rgf-num" data-n="${d[1]}">${fmt(d[1])}</b><em>${pct(d[1])}%</em>
        <span class="rgf-leg-bar"><s></s></span></li>`).join('')}</ul>
    </div></article>`;
  }

  // barras: linhas com nome, % do total e barra arredondada (como o quadro Cursos do Início)
  const max = Math.max(...dados.map(([, n]) => n), 1);
  return `<article class="rgf-card" style="--c:${cc}">${cab}<ul class="rgf-barras">${dados.map((d, i) => `<li class="rgf-barra${d[0] === 'Outros' ? ' outros' : ''}" data-tip="${tip(d)}" style="--i:${i}">
    <span class="rgf-rot"><b>${esc(d[0])}</b><small>${pct(d[1])}% do total</small></span>
    <span class="rgf-trilho"><i style="--p:${(d[1] / max).toFixed(3)}"></i></span>
    <em class="rgf-num" data-n="${d[1]}">${fmt(d[1])}</em></li>`).join('')}</ul></article>`;
}
// liga a animação dos números e a dica ao passar o dedo/mouse
function secGrafAnima(root) {
  const box = root.querySelector('.rgf-grade'); if (!box) return;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.querySelectorAll('.rgf-num').forEach((el) => {
    const alvo = +el.dataset.n; if (reduz || alvo < 2) return;
    const t0 = performance.now(), dur = 900;
    const passo = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3; el.textContent = Math.round(alvo * e).toLocaleString('pt-BR'); if (k < 1) requestAnimationFrame(passo); };
    el.textContent = '0'; requestAnimationFrame(passo);
  });
  let tip = document.getElementById('rgf-tip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'rgf-tip'; document.body.append(tip); }
  const some = () => tip.classList.remove('on');
  box.addEventListener('pointermove', (e) => {
    const alvo = e.target.closest('[data-tip]'); if (!alvo) return some();
    tip.textContent = alvo.dataset.tip; tip.classList.add('on');
    const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8), y = e.clientY - tip.offsetHeight - 12;
    tip.style.transform = `translate(${x}px, ${y < 8 ? e.clientY + 18 : y}px)`;
  });
  box.addEventListener('pointerleave', some);
  // legenda e fatia acendem juntas
  box.querySelectorAll('.rgf-rosca').forEach((ro) => {
    const acende = (k) => { ro.classList.toggle('foco', k != null); ro.querySelectorAll('[data-k]').forEach((el) => el.classList.toggle('on', el.dataset.k === k)); };
    ro.addEventListener('pointerover', (e) => { const el = e.target.closest('[data-k]'); acende(el ? el.dataset.k : null); });
    ro.addEventListener('pointerleave', () => acende(null));
  });
}
const secGrafGrade = (lista) => { const g = lista.filter(Boolean); return g.length ? `<section class="rgf-grade${g.length === 1 ? ' um' : ''}">${g.join('')}</section>` : ''; };
// nome curto da faculdade / curso para os rótulos
const secGrafFac = (m) => secLNome(secCurso(m?.curso_id)?.faculdade_id) || 'Sem faculdade';
const secGrafCurso = (m) => secCurso(m?.curso_id)?.nome || 'Sem curso';
const secGrafStatus = (lista) => Object.entries(SEC_STATUS).map(([k, [t, c]]) => [t, lista.filter((s) => s === k).length, c]).filter(([, n]) => n);

/* gráficos de cada relatório pronto: itens no formato que o relatório usa */
function secRelGraficos(modo, itens, mes) {
  const G = secGraf, conta = secGrafConta;
  if (modo === 'remat') {
    const fase = { antes: ['Ainda não abriu', '#8e8e93'], aberta: ['Aberta', '#1f9d55'], fechando: ['Fechando', '#c76a00'], atrasada: ['Atrasada', '#d70015'] };
    return [G({ tipo: 'rosca', titulo: 'Situação da janela', sub: 'Como estão as rematrículas do mês', centro: 'rematrículas',
      dados: Object.entries(fase).map(([k, [t, c]]) => [t, itens.filter(([, j]) => j.fase === k).length, c]).filter(([, n]) => n) }),
    G({ tipo: 'barras', titulo: 'Por faculdade', sub: 'Onde estão as rematrículas', dados: conta(itens.map(([m]) => secGrafFac(m))) })];
  }
  if (modo === 'aval') {
    const est = ([m, ini]) => { if (secAtvNa(m, ini).has('avaliacao')) return 'Não exigida'; const v = (m.atividades || {})[ini]?.avaliacao; return v && v !== 'na' ? 'Feita' : 'Pendente'; };
    const cores = { Feita: '#1f9d55', Pendente: '#c76a00', 'Não exigida': '#8e8e93' };
    return [G({ tipo: 'rosca', titulo: 'Avaliação presencial', sub: 'Quem já fez a avaliação deste período', centro: 'alunos',
      dados: ['Feita', 'Pendente', 'Não exigida'].map((t) => [t, itens.filter((x) => est(x) === t).length, cores[t]]).filter(([, n]) => n) }),
    G({ tipo: 'barras', titulo: 'Por curso', sub: 'Cursos com mais alunos em avaliação', dados: conta(itens.map(([m]) => secGrafCurso(m))) })];
  }
  if (modo === 'venc') {
    const meses = Array.from({ length: 12 }, (_, i) => secGrafMesMais(mes, i - 5));
    const ativas = SEC.mats.filter((m) => m.status === 'ativo' && m.expiracao);
    return [G({ tipo: 'colunas', titulo: 'Vencimentos mês a mês', sub: 'Matrículas ativas que vencem em cada mês', destaque: secGrafMesCurto(mes),
      dados: meses.map((ym) => [secGrafMesCurto(ym), ativas.filter((m) => m.expiracao.slice(0, 7) === ym).length]) }),
    G({ tipo: 'barras', titulo: 'Por curso', sub: 'Quem vence no mês escolhido', dados: conta(itens.map((m) => secGrafCurso(m))) })];
  }
  if (modo === 'novas') {
    return [G({ tipo: 'colunas', titulo: 'Novas matrículas nos últimos 12 meses', sub: 'Entradas no 1º período, mês a mês', destaque: secGrafMesCurto(mes),
      dados: secGrafMeses(mes).map((ym) => [secGrafMesCurto(ym), SEC.mats.filter((m) => secEntrada(m) === ym).length]) }),
    G({ tipo: 'pizza', titulo: 'Por faculdade', sub: `Novas matrículas em ${secMesNome(mes).split(' de')[0]}`, dados: conta(itens.map((m) => secGrafFac(m)), 5) })];
  }
  if (['pendente', 'trancado', 'cancelado'].includes(modo)) {
    const fim = secToday().slice(0, 7), nome = { pendente: 'pendências', trancado: 'trancamentos', cancelado: 'cancelamentos' }[modo];
    return [G({ tipo: 'colunas', titulo: `Últimos 12 meses`, sub: `Mês da última alteração dessas matrículas (${nome})`, destaque: secGrafMesCurto(fim),
      dados: secGrafMeses(fim).map((ym) => [secGrafMesCurto(ym), itens.filter((m) => m.updated_at?.slice(0, 7) === ym).length]) }),
    G({ tipo: 'barras', titulo: 'Por curso', sub: 'Cursos com mais casos', dados: conta(itens.map((m) => secGrafCurso(m))) })];
  }
  if (modo === 'niver') {
    const faixa = (a) => { const id = +mes.slice(0, 4) - +a.nascimento.slice(0, 4); return id < 20 ? 'Até 19 anos' : id < 30 ? '20 a 29 anos' : id < 40 ? '30 a 39 anos' : id < 50 ? '40 a 49 anos' : '50 anos ou mais'; };
    const ordem = ['Até 19 anos', '20 a 29 anos', '30 a 39 anos', '40 a 49 anos', '50 anos ou mais'];
    return [G({ tipo: 'colunas', titulo: 'Aniversariantes no ano', sub: 'Quantos fazem aniversário em cada mês', destaque: MESES[+mes.slice(5) - 1].slice(0, 3),
      dados: MESES.map((n, i) => [n.slice(0, 3), SEC.alunos.filter((a) => +a.nascimento?.slice(5, 7) === i + 1).length]) }),
    G({ tipo: 'rosca', titulo: 'Idade que vão completar', sub: `Aniversariantes de ${secMesNome(mes).split(' de')[0]}`, centro: 'aniversariantes',
      dados: ordem.map((t, i) => [t, itens.filter((a) => faixa(a) === t).length, SEC_GRAF_COR[i]]).filter(([, n]) => n) })];
  }
  if (modo === 'docs') {
    const docs = secLista('documento');
    return [G({ tipo: 'barras', titulo: 'Documentos que mais faltam', sub: 'Em quantas matrículas ativas cada um está pendente',
      dados: docs.map((d) => [d.nome, itens.filter(([, f]) => f.includes(d)).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 8) }),
    G({ tipo: 'rosca', titulo: 'Quantos documentos faltam', sub: 'Por matrícula', centro: 'matrículas',
      dados: [['Falta 1', itens.filter(([, f]) => f.length === 1).length, SEC_GRAF_COR[0]], ['Faltam 2', itens.filter(([, f]) => f.length === 2).length, SEC_GRAF_COR[1]],
        ['Faltam 3 ou mais', itens.filter(([, f]) => f.length >= 3).length, SEC_GRAF_COR[2]]].filter(([, n]) => n) })];
  }
  return [];
}
// gráficos da lista com filtros: situação e faculdade dos resultados
function secRelGraficosLista(rows) {
  return [secGraf({ tipo: 'rosca', titulo: 'Situação das matrículas', sub: 'Dos alunos que aparecem na lista', centro: 'alunos',
    dados: [...secGrafStatus(rows.map(({ m }) => m?.status)), ['Sem matrícula', rows.filter(({ m }) => !m).length, '#d1d1d6']].filter(([, n]) => n) }),
  secGraf({ tipo: 'barras', titulo: 'Por faculdade', sub: 'Alunos da lista com matrícula, em cada faculdade', dados: secGrafConta(rows.filter(({ m }) => m).map(({ m }) => secGrafFac(m))) })];
}

/* =========================================================
   RELATÓRIOS — filtros, tabela, imprimir e planilha
   ========================================================= */
const secRel = { docs: '', fac: '', curso: '', tipo: '', status: '', turma: '', periodo: '', instrucao: '', formacao: '', estado: '', cidade: '', conhecimento: '', indicacao: '', campo: 'inclusao', de: '', ate: '', ordem: 'alfa' };
/* tipos de relatório: a lista com filtros e os relatórios prontos */
const SEC_REL_MODOS = [
  ['lista', 'Lista de alunos', 'users'], ['remat', 'Rematrículas do mês', 'refresh'], ['aval', 'Período de avaliação', 'clock'], ['novas', 'Novas matrículas', 'userPlus'],
  ['pendente', 'Pendentes', 'alert'], ['trancado', 'Trancados', 'lock'], ['cancelado', 'Cancelados', 'x'],
  ['fac', 'Por faculdade', 'building'], ['curso', 'Por curso', 'cap'], ['estado', 'Por estado', 'map'], ['cidade', 'Por cidade', 'map'],
  ['turma', 'Por turma', 'users'], ['periodo', 'Por período', 'calendar'], ['niver', 'Aniversariantes do mês', 'party'], ['docs', 'Documentos pendentes', 'report'],
  ['venc', 'Vencimentos do mês', 'clock', true], // fora dos botões: só pelo gráfico de vencimentos do Início
];
let secRelModo = 'lista', secRelAberto = false; // painel de filtros da Lista de alunos começa recolhido
const secRelState = { mes: '', atrasadas: '1', ativas: '1' };
function secRelatorios(view) {
  const modos = `<div class="sc-rel-scroll"><button type="button" class="sc-rel-seta esq" data-rseta="-1" aria-label="Ver relatórios anteriores"><i data-icon="chevron"></i></button>
    <div class="sc-chips sc-rel-modos" role="tablist">${SEC_REL_MODOS.filter((x) => !x[3]).map(([k, t, ico]) => `<button type="button" data-rmodo="${k}" class="${secRelModo === k ? 'on' : ''}"><i data-icon="${ico}"></i>${t}</button>`).join('')}</div>
    <button type="button" class="sc-rel-seta dir" data-rseta="1" aria-label="Ver mais relatórios"><i data-icon="chevron"></i></button></div>`;
  if (secRelModo !== 'lista') return secRelPronto(view, modos);
  const l = (t) => secLista(t, true).map((x) => x.nome);
  const sel = (k, label, opts) => secField(label, `<select data-r="${k}">${secOpts(opts, secRel[k], 'Todos')}</select>`);
  const cidades = [...new Set(SEC.alunos.filter((a) => !secRel.estado || a.estado === secRel.estado).map((a) => a.cidade).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
  const nAtivos = Object.entries(secRel).filter(([k, v]) => v && !(k === 'campo' && v === 'inclusao') && !(k === 'ordem' && v === 'alfa') && !(k === 'campo' && !secRel.de && !secRel.ate)).length;
  const body = `${modos}
    <section class="sc-card sc-filters sc-fold${secRelAberto ? ' open' : ''}">
      <div class="sc-fold-head">
        <button type="button" class="sc-fold-btn" id="sc-rfold" aria-expanded="${secRelAberto}" aria-controls="sc-rfold-body">
          <span class="sc-fold-ico"><i data-icon="settings"></i></span><b>Filtros</b>
          <span class="sc-fold-n${nAtivos ? ' on' : ''}">${nAtivos ? `${nAtivos} ${nAtivos === 1 ? 'ativo' : 'ativos'}` : 'Nenhum ativo'}</span>
          <i data-icon="chevron" class="sc-fold-chev"></i></button>
        <span class="sc-grow"></span>
        ${nAtivos ? '<button type="button" class="btn-soft" id="sc-rclear">Limpar filtros</button>' : ''}
        <button type="button" class="btn-soft" id="sc-rcsv"><i data-icon="report"></i>Exportar planilha</button><button type="button" class="btn-dark" id="sc-rprint"><i data-icon="report"></i>Imprimir / PDF</button>
      </div>
      <div class="sc-fold-body" id="sc-rfold-body"><div class="sc-fold-in">
      <div class="sc-cols c4">
        ${sel('fac', 'Faculdade', secLista('faculdade', true).map((f) => [f.id, f.nome]))}
        ${sel('tipo', 'Tipo de curso', secLista('tipo_curso', true).map((f) => [f.id, f.nome]))}
        ${sel('curso', 'Curso', SEC.cursos.filter((c) => (!secRel.fac || c.faculdade_id === secRel.fac) && (!secRel.tipo || c.tipo_id === secRel.tipo)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt')).map((c) => [c.id, c.nome]))}
        ${sel('status', 'Situação da matrícula', Object.entries(SEC_STATUS).map(([s, [t]]) => [s, t]))}
        ${sel('turma', 'Turma', l('turma'))}
        ${sel('periodo', 'Período', l('periodo'))}
        ${sel('instrucao', 'Grau de instrução', l('instrucao'))}
        ${sel('formacao', 'Formação', l('formacao'))}
        ${sel('estado', 'Estado', SEC_UF)}
        ${sel('cidade', 'Cidade', cidades)}
        ${sel('conhecimento', 'Como conheceu', l('conhecimento'))}
        ${sel('docs', 'Documentos', [['pendente', 'Com documento pendente'], ['completo', 'Documentos completos']])}
        ${secField('Indicado por', `<input data-r="indicacao" value="${esc(secRel.indicacao)}" placeholder="Nome contém…">`)}
      </div>
      <div class="sc-cols c4 sc-period">
        ${secField('Período por', `<select data-r="campo">${secOpts([['inclusao', 'Data de cadastro'], ['alteracao', 'Última alteração'], ['aniversario', 'Aniversário'], ['inicio', 'Início da matrícula'], ['expiracao', 'Expiração da matrícula']], secRel.campo, 'Data de cadastro').replace('<option value="">Data de cadastro</option>', '')}</select>`)}
        ${secField('De', `<input type="date" data-r="de" value="${secRel.de}">`)}
        ${secField('Até', `<input type="date" data-r="ate" value="${secRel.ate}">`)}
        ${secField('Ordenar por', `<select data-r="ordem">${[['alfa', 'Nome (A–Z)'], ['codigo', 'Código'], ['cidade', 'Cidade e nome'], ['data', 'Data e nome']].map(([v, t]) => `<option value="${v}"${secRel.ordem === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`)}
      </div>
      </div></div>
    </section>
    ${secGrafGrade(secRelGraficosLista(secRelRows()))}
    <p class="sc-result" id="sc-rcount"></p>
    <div class="sc-table-wrap sc-print"><h2 class="sc-print-title">Relatório de alunos · HC Instituto Educacional · ${secDate(secToday())}</h2>
      <table class="sc-table"><thead><tr><th>Nome</th><th>CPF</th><th>Curso</th><th>Faculdade</th><th>Período</th><th>Turma</th><th>Situação</th><th>Celular</th><th>Cidade</th><th>UF</th><th>Início</th><th>Expiração</th></tr></thead><tbody id="sc-rbody"></tbody></table></div>
    <nav class="sc-pager" id="sc-rpager" aria-label="Páginas do relatório"></nav>`;
  secShell(view, 'relatorios', 'Relatórios', 'Escolha os filtros; a lista se atualiza na hora.', body);
  secGrafAnima(view);

  const rows = secRelRows();
  const nRes = `${rows.length.toLocaleString('pt-BR')} ${rows.length === 1 ? 'resultado' : 'resultados'}`;
  $('#sc-rcount').textContent = nRes;
  if (!rows.length) $('#sc-rbody').innerHTML = '<tr><td colspan="12" class="sc-empty">Nenhum aluno com esses filtros.</td></tr>';
  else secRelPaginar(rows.length, (i) => { const { a, m, c } = rows[i]; return `<tr data-a="${a.id}"><td><b>${esc(a.nome)}</b></td><td>${secCpfFmt(a.cpf)}</td><td>${esc(c?.nome || '')}</td><td>${esc(secLNome(c?.faculdade_id))}</td>
    <td>${m ? esc(secPeriodo(m)?.nome || m.periodo || '') : ''}</td><td>${esc(m?.turma || '')}</td><td>${m ? secStatusPill(m.status) : ''}</td><td>${esc(a.celular || '')}</td>
    <td>${esc(a.cidade || '')}</td><td>${esc(a.estado || '')}</td><td>${m ? secDate(m.inicio) : ''}</td><td>${m ? secDate(m.expiracao) : ''}</td></tr>`; },
    (corpo) => corpo.querySelectorAll('[data-a]').forEach((tr) => tr.addEventListener('click', () => { location.hash = `#secretaria/aluno/${tr.dataset.a}`; })),
    (faixa) => { $('#sc-rcount').textContent = faixa ? `${nRes} · mostrando ${faixa}` : nRes; });

  view.querySelectorAll('[data-r]').forEach((el) => el.addEventListener(el.tagName === 'INPUT' && el.type !== 'date' ? 'change' : 'change', () => {
    secRel[el.dataset.r] = el.value;
    if (el.dataset.r === 'estado') secRel.cidade = '';
    if (['fac', 'tipo'].includes(el.dataset.r)) secRel.curso = '';
    secRelatorios(view);
  }));
  secRelModoBind(view);
  $('#sc-rfold').addEventListener('click', (e) => {
    secRelAberto = !secRelAberto;
    e.currentTarget.closest('.sc-fold').classList.toggle('open', secRelAberto);
    e.currentTarget.setAttribute('aria-expanded', secRelAberto);
  });
  $('#sc-rclear')?.addEventListener('click', () => { Object.keys(secRel).forEach((k) => { secRel[k] = ''; }); secRel.campo = 'inclusao'; secRel.ordem = 'alfa'; secRelatorios(view); });
  $('#sc-rprint').addEventListener('click', secRelPrint);
  $('#sc-rcsv').addEventListener('click', () => secCsv('relatorio-alunos', ['Nome', 'CPF', 'Curso', 'Faculdade', 'Tipo de curso', 'Período', 'Turma', 'Situação', 'Nº da matrícula', 'Início', 'Expiração', 'Documentos pendentes',
    'Celular', 'Telefone', 'E-mail', 'Nascimento', 'Sexo', 'Endereço', 'Nº', 'Bairro', 'Cidade', 'UF', 'CEP', 'Grau de instrução', 'Formação', 'Como conheceu', 'Indicado por', 'Código', 'Cadastrado em'],
    rows.map(({ a, m, c }) => [a.nome, secCpfFmt(a.cpf), c?.nome, secLNome(c?.faculdade_id), secLNome(c?.tipo_id), m ? (secPeriodo(m)?.nome || m.periodo) : '', m?.turma, m ? SEC_STATUS[m.status]?.[0] : '', m?.numero,
      m ? secDate(m.inicio) : '', m ? secDate(m.expiracao) : '', m ? secLista('documento').filter((d) => !(m.documentos || {})[d.id]).map((d) => d.nome).join(', ') : '',
      a.celular, a.telefone, a.email, secDate(a.nascimento), a.sexo, a.endereco, a.numero, a.bairro, a.cidade, a.estado, a.cep, a.instrucao, a.formacao, a.conhecimento, a.indicacao, a.codigo, secDate(a.created_at.slice(0, 10))])));
}
let secRelScroll = 0; // posição da faixa de relatórios, mantida quando a tela é redesenhada
function secRelModoBind(view) {
  const faixa = view.querySelector('.sc-rel-modos'), caixa = faixa?.parentElement;
  view.querySelectorAll('[data-rmodo]').forEach((b) => b.addEventListener('click', () => { secRelScroll = faixa?.scrollLeft || 0; secRelModo = b.dataset.rmodo; secRelatorios(view); }));
  if (!faixa) return;
  // setas de rolagem: aparecem só quando há relatório escondido daquele lado
  const marca = () => {
    const max = faixa.scrollWidth - faixa.clientWidth;
    caixa.classList.toggle('tem-esq', faixa.scrollLeft > 4);
    caixa.classList.toggle('tem-dir', faixa.scrollLeft < max - 4);
  };
  faixa.scrollLeft = secRelScroll;
  const on = faixa.querySelector('button.on');
  if (on && (on.offsetLeft < faixa.scrollLeft || on.offsetLeft + on.offsetWidth > faixa.scrollLeft + faixa.clientWidth)) faixa.scrollLeft = on.offsetLeft - 40;
  caixa.querySelectorAll('[data-rseta]').forEach((b) => b.addEventListener('click', () => faixa.scrollBy({ left: +b.dataset.rseta * faixa.clientWidth * 0.7, behavior: 'smooth' })));
  faixa.addEventListener('scroll', marca, { passive: true });
  window.addEventListener('resize', marca, { passive: true });
  marca();
}
/* páginas das tabelas de relatório: 25 por vez, com o mesmo paginador da lista de alunos.
   linha(i) devolve o <tr> da linha i; depois(corpo) religa os toques. Imprimir sempre leva todas as linhas. */
let secRelTudo = null;
function secRelPaginar(total, linha, depois, info) {
  const corpo = $('#sc-rbody'), nav = $('#sc-rpager'), POR = SEC_POR_PAGINA, pages = Math.max(1, Math.ceil(total / POR));
  const fmt = (n) => n.toLocaleString('pt-BR');
  const pinta = (de, ate) => { corpo.innerHTML = Array.from({ length: ate - de }, (_, k) => linha(de + k)).join(''); depois?.(corpo); };
  const go = (n, rolar) => {
    const pg = Math.min(Math.max(1, n), pages), de = (pg - 1) * POR, ate = Math.min(de + POR, total);
    pinta(de, ate);
    info?.(total > POR ? `${fmt(de + 1)}–${fmt(ate)} de ${fmt(total)}` : '');
    const nums = [...new Set([1, pg - 2, pg - 1, pg, pg + 1, pg + 2, pages])].filter((x) => x >= 1 && x <= pages).sort((a, b) => a - b);
    const btns = []; nums.forEach((x, i) => { if (i && x - nums[i - 1] > 1) btns.push('<span class="sc-pg-gap">…</span>'); btns.push(`<button type="button" data-pg="${x}" class="${x === pg ? 'on' : ''}"${x === pg ? ' aria-current="page"' : ''}>${x}</button>`); });
    nav.innerHTML = pages > 1 ? `
      <button type="button" class="sc-pg-arrow" data-pg="${pg - 1}" ${pg === 1 ? 'disabled' : ''} aria-label="Página anterior"><i data-icon="left"></i></button>
      ${btns.join('')}
      <button type="button" class="sc-pg-arrow" data-pg="${pg + 1}" ${pg === pages ? 'disabled' : ''} aria-label="Próxima página"><i data-icon="right"></i></button>` : '';
    paintIcons(nav);
    if (rolar) corpo.closest('.sc-table-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    secRelTudo = () => { pinta(0, total); return () => go(pg); };
  };
  nav.addEventListener('click', (e) => { const b = e.target.closest('[data-pg]'); if (b && !b.disabled) go(+b.dataset.pg, true); });
  go(1);
}
const secRelPrint = () => {
  const desfaz = secRelTudo?.();
  document.body.classList.add('sc-printing'); window.print();
  setTimeout(() => { document.body.classList.remove('sc-printing'); desfaz?.(); }, 500);
};
// mês de entrada da matrícula: a turma (MM/AAAA) quando ela está no 1º período gravado; como a rematrícula troca
// a turma e o período, matrícula em período mais adiantado não é nova; sem período, vale o início
const secEntrada = (m) => {
  const p = secPerNum(m.periodo); if (p && p > 1) return '';
  const t = /^(\d{2})\/(\d{4})$/.exec(String(m.turma || '').trim()); return t ? `${t[2]}-${t[1]}` : (m.inicio || '').slice(0, 7);
};
const secMesNome = (ym) => { const [y, m] = ym.split('-').map(Number); return `${MESES[m - 1]} de ${y}`; };

/* relatórios prontos: rematrículas, vencimentos, aniversariantes, documentos e os agrupados */
function secRelPronto(view, modos) {
  const modo = secRelModo, [, titulo] = SEC_REL_MODOS.find(([k]) => k === modo);
  if (!secRelState.mes) secRelState.mes = secToday().slice(0, 7);
  const mes = secRelState.mes, fmt = (n) => n.toLocaleString('pt-BR');
  const porMes = ['remat', 'venc', 'aval', 'niver', 'novas'].includes(modo), agrupado = ['fac', 'curso', 'estado', 'cidade', 'turma', 'periodo'].includes(modo);
  const pct = (n, t) => (t ? Math.round((n / t) * 100) : 0);
  let head = [], rows = [], csvHead = [], csvRows = [], resumo = '', onRow = null, sub = '', graf = [];

  // cada relatório é uma lista de colunas [título, valor, html opcional]: a tela, a impressão e a planilha
  // saem da mesma lista, com um dado por coluna e sempre começando por Nome · CPF · Curso · Faculdade
  const base = (get) => [
    ['Nome', (x) => get(x).a?.nome || '', (x) => `<b>${esc(get(x).a?.nome || '')}</b>`],
    ['CPF', (x) => (get(x).a?.cpf ? secCpfFmt(get(x).a.cpf) : '')],
    ['Curso', (x) => get(x).c?.nome || ''],
    ['Faculdade', (x) => secLNome(get(x).c?.faculdade_id)],
  ];
  let cols = [], itens = [], idDe = () => null;
  if (modo === 'remat') {
    // matrículas ativas de graduação cuja janela (25 → 10) abre no mês escolhido; opcionalmente as atrasadas
    itens = SEC.mats.map((m) => [m, secJanela(m)]).filter(([, j]) => j && (j.abre.slice(0, 7) === mes || (secRelState.atrasadas && j.fase === 'atrasada' && j.abre.slice(0, 7) < mes)))
      .sort(([a, ja], [b, jb]) => ja.abre.localeCompare(jb.abre) || secFold(secAluno(a.aluno_id)?.nome).localeCompare(secFold(secAluno(b.aluno_id)?.nome)));
    const fase = { antes: 'Ainda não abriu', aberta: 'Aberta', fechando: 'Fechando', atrasada: 'Atrasada' };
    const tone = { antes: '#6e6e73', aberta: '#1f9d55', fechando: '#c76a00', atrasada: '#d70015' };
    const get = ([m]) => ({ m, a: secAluno(m.aluno_id), c: secCurso(m.curso_id) });
    const prox = ([m, j]) => secProxPeriodo(m, secInicioPeriodo(j.fecha));
    cols = [...base(get),
      ['Período atual', ([m]) => secPeriodo(m)?.nome || m.periodo || ''],
      ['Próximo período', (x) => (prox(x) && prox(x) !== secPeriodo(x[0])?.n ? secPerNome(prox(x)) : '')],
      ['Celular', (x) => get(x).a?.celular || ''],
      ['Expiração', ([m]) => secDate(m.expiracao)],
      ['Janela abre', ([, j]) => secDate(j.abre)],
      ['Janela fecha', ([, j]) => secDate(j.fecha)],
      ['Situação', ([, j]) => fase[j.fase], ([, j]) => `<span class="sc-pill" style="--c:${tone[j.fase]}"><i></i>${fase[j.fase]}</span>`]];
    idDe = (x) => x[0].aluno_id;
    const atr = itens.filter(([, j]) => j.fase === 'atrasada').length;
    resumo = `${fmt(itens.length)} ${itens.length === 1 ? 'rematrícula' : 'rematrículas'}${atr ? ` · ${atr} atrasada${atr > 1 ? 's' : ''}` : ''}`;
    sub = `Janela da faculdade do dia 25 ao dia 10. Só cursos por período (graduação).`;
  } else if (modo === 'venc') {
    itens = SEC.mats.filter((m) => m.status === 'ativo' && m.expiracao?.slice(0, 7) === mes).sort((a, b) => a.expiracao.localeCompare(b.expiracao));
    const get = (m) => ({ a: secAluno(m.aluno_id), c: secCurso(m.curso_id) });
    cols = [...base(get),
      ['Período', (m) => secPeriodo(m)?.nome || m.periodo || ''],
      ['Turma', (m) => m.turma || ''],
      ['Celular', (m) => get(m).a?.celular || ''],
      ['Expiração', (m) => secDate(m.expiracao)]];
    idDe = (m) => m.aluno_id;
    resumo = `${fmt(itens.length)} ${itens.length === 1 ? 'matrícula vence' : 'matrículas vencem'} em ${secMesNome(mes).split(' de')[0]}`;
  } else if (modo === 'aval') {
    // período de avaliação: matrículas ativas cujo 5º mês do período (6 meses) começa no mês escolhido
    const fimMes = (() => { const [y, mm] = mes.split('-').map(Number); const d = new Date(y, mm, 0); return `${mes}-${String(d.getDate()).padStart(2, '0')}`; })();
    itens = SEC.mats.filter((m) => m.status === 'ativo' && m.inicio).map((m) => {
      const tipo = secTipoDoCurso(secCurso(m.curso_id)), meses = tipo?.meses && tipo.meses < 12 ? tipo.meses : 0; if (meses < 5) return null;
      let k = 0; while (k < 60 && secAddMonths(m.inicio, meses * (k + 1)) <= fimMes) k++;
      const ini = k ? secAddMonths(m.inicio, meses * k) : m.inicio, quinto = secAddMonths(ini, 4);
      return quinto.slice(0, 7) === mes ? [m, ini, quinto, secAddMonths(ini, 5)] : null;
    }).filter(Boolean).sort(([a], [b]) => secFold(secAluno(a.aluno_id)?.nome).localeCompare(secFold(secAluno(b.aluno_id)?.nome)));
    const get = ([m]) => ({ a: secAluno(m.aluno_id), c: secCurso(m.curso_id) });
    const aval = ([m, ini]) => { if (secAtvNa(m, ini).has('avaliacao')) return 'Não exigida'; const v = (m.atividades || {})[ini]?.avaliacao; return v && v !== 'na' ? `Feita ${secDate(v).slice(0, 5)}` : 'Pendente'; };
    cols = [...base(get),
      ['Período', ([m]) => secPeriodo(m, fimMes)?.nome || m.periodo || ''],
      ['Turma', ([m]) => m.turma || ''],
      ['Celular', (x) => get(x).a?.celular || ''],
      ['Início do período', ([, ini]) => secDate(ini)],
      ['5º mês começa', ([, , q]) => secDate(q)],
      ['Avaliação', aval, (x) => { const t = aval(x); return `<span class="sc-pill" style="--c:${t === 'Pendente' ? '#c76a00' : t === 'Não exigida' ? '#6e6e73' : '#1f9d55'}"><i></i>${t}</span>`; }]];
    idDe = (x) => x[0].aluno_id;
    const pend = itens.filter((x) => aval(x) === 'Pendente').length;
    resumo = `${fmt(itens.length)} ${itens.length === 1 ? 'aluno no 5º mês do período' : 'alunos no 5º mês do período'} em ${secMesNome(mes).split(' de')[0]}${pend ? ` · ${pend} com avaliação pendente` : ''}`;
    sub = 'Matrículas ativas cujo 5º mês do período cai nesse mês (período de avaliação).';
  } else if (modo === 'novas') {
    // mês de entrada: a turma (MM/AAAA) de quem começou no 1º período; sem turma, o início da matrícula
    itens = SEC.mats.filter((m) => secEntrada(m) === mes).sort((a, b) => secFold(secAluno(a.aluno_id)?.nome).localeCompare(secFold(secAluno(b.aluno_id)?.nome)));
    const get = (m) => ({ a: secAluno(m.aluno_id), c: secCurso(m.curso_id) });
    cols = [...base(get),
      ['Turma', (m) => m.turma || ''],
      ['Período', (m) => secPeriodo(m)?.nome || m.periodo || ''],
      ['Celular', (m) => get(m).a?.celular || ''],
      ['Início', (m) => secDate(m.inicio)],
      ['Expiração', (m) => secDate(m.expiracao)],
      ['Situação', (m) => SEC_STATUS[m.status]?.[0] || m.status, (m) => secStatusPill(m.status)]];
    idDe = (m) => m.aluno_id;
    resumo = `${fmt(itens.length)} ${itens.length === 1 ? 'nova matrícula' : 'novas matrículas'} em ${secMesNome(mes).split(' de')[0]}`;
    sub = 'Matrículas que começaram no 1º período nesse mês (pela turma). Rematrículas ficam de fora.';
  } else if (['pendente', 'trancado', 'cancelado'].includes(modo)) {
    itens = SEC.mats.filter((m) => secNoModo(m, modo)).sort((a, b) => secFold(secAluno(a.aluno_id)?.nome).localeCompare(secFold(secAluno(b.aluno_id)?.nome)));
    const get = (m) => ({ a: secAluno(m.aluno_id), c: secCurso(m.curso_id) });
    cols = [...base(get),
      ...(modo === 'pendente' ? [['Situação', (m) => SEC_STATUS[m.status]?.[0] || m.status, (m) => secStatusPill(m.status)]] : []),
      ['Período', (m) => secPeriodo(m)?.nome || m.periodo || ''],
      ['Turma', (m) => m.turma || ''],
      ['Celular', (m) => get(m).a?.celular || ''],
      ['Início', (m) => secDate(m.inicio)],
      ['Expiração', (m) => secDate(m.expiracao)],
      ['Última alteração', (m) => secDate(m.updated_at?.slice(0, 10))],
      ['Observação', (m) => m.obs || '', (m) => `<small>${esc(m.obs || '')}</small>`]];
    idDe = (m) => m.aluno_id;
    const nome = { pendente: ['matrícula pendente', 'matrículas pendentes'], trancado: ['matrícula trancada', 'matrículas trancadas'], cancelado: ['matrícula cancelada', 'matrículas canceladas'] }[modo];
    resumo = `${fmt(itens.length)} ${itens.length === 1 ? nome[0] : nome[1]}`;
  } else if (modo === 'niver') {
    const mm = mes.slice(5), ano = +mes.slice(0, 4);
    itens = SEC.alunos.filter((a) => a.nascimento?.slice(5, 7) === mm).sort((a, b) => a.nascimento.slice(8).localeCompare(b.nascimento.slice(8)) || secFold(a.nome).localeCompare(secFold(b.nome)));
    const get = (a) => { const m = secMatsDe(a.id)[0]; return { a, c: m && secCurso(m.curso_id) }; };
    cols = [...base(get),
      ['Celular', (a) => a.celular || ''],
      ['E-mail', (a) => a.email || ''],
      ['Nascimento', (a) => secDate(a.nascimento)],
      ['Dia', (a) => +a.nascimento.slice(8)],
      ['Idade no aniversário', (a) => ano - +a.nascimento.slice(0, 4), (a) => `${ano - +a.nascimento.slice(0, 4)} anos`]];
    idDe = (a) => a.id;
    resumo = `${fmt(itens.length)} ${itens.length === 1 ? 'aniversariante' : 'aniversariantes'} em ${secMesNome(mes).split(' de')[0]}`;
  } else if (modo === 'docs') {
    const docs = secLista('documento');
    itens = SEC.mats.filter((m) => m.status === 'ativo').map((m) => [m, docs.filter((d) => !(m.documentos || {})[d.id])]).filter(([, f]) => f.length)
      .sort(([a, fa], [b, fb]) => fb.length - fa.length || secFold(secAluno(a.aluno_id)?.nome).localeCompare(secFold(secAluno(b.aluno_id)?.nome)));
    const get = ([m]) => ({ a: secAluno(m.aluno_id), c: secCurso(m.curso_id) });
    cols = [...base(get),
      ['Celular', (x) => get(x).a?.celular || ''],
      ['Qtd. pendente', ([, f]) => f.length, ([, f]) => `${f.length} de ${docs.length}`],
      ['Documentos pendentes', ([, f]) => f.map((d) => d.nome).join(', '), ([, f]) => `<small>${f.map((d) => esc(d.nome)).join(', ')}</small>`]];
    idDe = (x) => x[0].aluno_id;
    resumo = docs.length ? `${fmt(itens.length)} ${itens.length === 1 ? 'matrícula ativa com documento pendente' : 'matrículas ativas com documento pendente'}` : 'Nenhum documento exigido cadastrado (aba Cadastros).';
  }
  if (cols.length) {
    graf = secRelGraficos(modo, itens, mes);
    head = cols.map(([h]) => h);
    rows = itens.map((x) => ({ id: idDe(x), cells: cols.map(([, v, html]) => (html ? html(x) : esc(String(v(x) ?? '')))) }));
    csvHead = head;
    csvRows = itens.map((x) => cols.map(([, v]) => v(x)));
  } else {
    // agrupados: faculdade, curso, turma e período contam matrículas; estado e cidade contam alunos
    const porMat = ['fac', 'curso', 'turma', 'periodo'].includes(modo), soAtivas = !!secRelState.ativas;
    const g = new Map();
    const add = (key, label, sub2, filtro, a, m) => {
      const e = g.get(key) || { label, sub: sub2, filtro, alunos: new Set(), st: {} }; g.set(key, e);
      e.alunos.add(a.id); if (m) e.st[m.status] = (e.st[m.status] || 0) + 1;
    };
    if (porMat) {
      SEC.mats.forEach((m) => {
        if (soAtivas && m.status !== 'ativo') return;
        const a = secAluno(m.aluno_id); if (!a) return; const c = secCurso(m.curso_id);
        if (modo === 'fac') { const f = c?.faculdade_id || ''; add(f, secLNome(f) || 'Sem faculdade', '', { fac: f }, a, m); }
        if (modo === 'curso') add(m.curso_id || '', c?.nome || 'Sem curso', secLNome(c?.faculdade_id), { fac: c?.faculdade_id || '', curso: m.curso_id || '' }, a, m);
        if (modo === 'turma') add(m.turma || '', m.turma || 'Sem turma', '', { turma: m.turma || '' }, a, m);
        if (modo === 'periodo') { const pp = secPeriodo(m); add(pp ? (pp.dep ? '900' : String(pp.n).padStart(3, '0')) : '~', pp ? pp.nome : 'Sem período', '', { periodo: pp?.nome || '' }, a, m); }
      });
    } else {
      SEC.alunos.forEach((a) => {
        const ms = secMatsDe(a.id), ativa = ms.find((m) => m.status === 'ativo');
        if (soAtivas && !ativa) return;
        const uf = String(a.estado || '').trim().toUpperCase();
        if (modo === 'estado') add(uf || '~', uf ? `${uf} · ${BR_UF_NOME[uf] || uf}` : 'Sem estado informado', '', { estado: uf }, a, ativa || ms[0]);
        if (modo === 'cidade') { const ci = String(a.cidade || '').trim(); add(ci ? secFold(ci + uf) : '~', ci ? `${ci}${uf ? ' - ' + uf : ''}` : 'Sem cidade informada', '', { estado: uf, cidade: ci }, a, ativa || ms[0]); }
      });
    }
    const totAlunos = new Set([...g.values()].flatMap((e) => [...e.alunos])).size;
    const grupos = [...g.entries()].sort(([ka, a], [kb, b]) => (modo === 'periodo' || modo === 'turma' ? (ka === '' || ka === '~') - (kb === '' || kb === '~') || ka.localeCompare(kb) : b.alunos.size - a.alunos.size || a.label.localeCompare(b.label, 'pt')));
    const st = (e, k) => e.st[k] || 0;
    const max = Math.max(1, ...grupos.map(([, e]) => e.alunos.size));
    // gráfico do agrupado: pizza nas faculdades, colunas no que tem ordem (turma, período), barras no resto
    const gd = grupos.map(([, e]) => [e.label, e.alunos.size]);
    const topo = (n) => (gd.length > n ? [...gd.slice(0, n - 1), ['Outros', gd.slice(n - 1).reduce((t, [, v]) => t + v, 0)]] : gd);
    const tit = { fac: 'Alunos por faculdade', curso: 'Cursos com mais alunos', estado: 'Alunos por estado', cidade: 'Cidades com mais alunos', turma: 'Alunos por turma', periodo: 'Alunos por período' }[modo];
    const ordenado = modo === 'turma'
      ? grupos.filter(([k]) => /^\d{2}\/\d{4}$/.test(k)).sort(([a], [b]) => (a.slice(3) + a.slice(0, 2)).localeCompare(b.slice(3) + b.slice(0, 2))).slice(-12).map(([, e]) => [e.label, e.alunos.size])
      : gd.filter(([l]) => l !== 'Sem período');
    graf = [
      modo === 'fac' ? secGraf({ tipo: 'pizza', titulo: tit, sub: 'Fatia de cada faculdade no total', dados: topo(6) })
        : ['turma', 'periodo'].includes(modo) ? secGraf({ tipo: 'colunas', titulo: tit, sub: modo === 'turma' ? 'As 12 turmas mais recentes' : 'Do 1º ao último período', dados: ordenado })
          : secGraf({ tipo: 'barras', titulo: tit, sub: modo === 'curso' ? 'Os que mais têm alunos' : 'Onde estão os alunos', dados: topo(8) }),
      porMat && soAtivas ? (() => {
        const ativas = SEC.mats.filter((m) => m.status === 'ativo' && secAluno(m.aluno_id));
        if (modo !== 'fac') return secGraf({ tipo: 'rosca', titulo: 'Por faculdade', sub: 'Matrículas ativas em cada faculdade', centro: 'matrículas', dados: secGrafConta(ativas.map(secGrafFac), 6) });
        const fase = (m) => { const n = secPeriodo(m)?.n; return !n ? 'Sem período' : n <= 2 ? 'Início (1º e 2º)' : n <= 4 ? 'Meio (3º e 4º)' : n <= 6 ? 'Avançado (5º e 6º)' : 'Reta final (7º em diante)'; };
        const ordem = ['Início (1º e 2º)', 'Meio (3º e 4º)', 'Avançado (5º e 6º)', 'Reta final (7º em diante)', 'Sem período'];
        return secGraf({ tipo: 'rosca', titulo: 'Fase do curso', sub: 'Em que período estão as matrículas ativas', centro: 'matrículas',
          dados: ordem.map((t, i) => [t, ativas.filter((m) => fase(m) === t).length, t === 'Sem período' ? SEC_GRAF_OUTROS : SEC_GRAF_COR[i]]).filter(([, n]) => n) });
      })()
      : porMat ? secGraf({ tipo: 'rosca', titulo: 'Situação das matrículas', sub: 'Todas as matrículas contadas', centro: 'matrículas',
        dados: Object.entries(SEC_STATUS).map(([k, [t, c]]) => [t, grupos.reduce((sm, [, e]) => sm + st(e, k), 0), c]).filter(([, n]) => n) })
        : secGraf({ tipo: 'rosca', titulo: 'Concentração', sub: `Os 3 primeiros contra o resto`, centro: 'alunos',
          dados: [...gd.slice(0, 3).map(([l, n], i) => [l, n, SEC_GRAF_COR[i]]), ['Outros', gd.slice(3).reduce((t, [, v]) => t + v, 0)]].filter(([, n]) => n) }),
    ];
    const nomeG = { fac: 'Faculdade', curso: 'Curso', estado: 'Estado', cidade: 'Cidade', turma: 'Turma', periodo: 'Período' }[modo];
    const comFac = modo === 'curso';
    head = [nomeG, ...(comFac ? ['Faculdade'] : []), 'Alunos', 'Ativas', 'Concluídas', 'Canceladas / trancadas', '% dos alunos'];
    rows = grupos.map(([, e]) => ({ filtro: e.filtro, cells: [`<b>${esc(e.label)}</b>`, ...(comFac ? [esc(e.sub || '')] : []), `<b>${fmt(e.alunos.size)}</b>`, fmt(st(e, 'ativo')), fmt(st(e, 'concluido')), fmt(st(e, 'cancelado') + st(e, 'trancado')),
      `<span class="sc-relbar"><i style="--p:${(e.alunos.size / max).toFixed(3)}"></i><em>${pct(e.alunos.size, totAlunos)}%</em></span>`] }));
    csvHead = [nomeG, ...(modo === 'curso' ? ['Faculdade'] : []), 'Alunos', 'Matrículas ativas', 'Concluídas', 'Canceladas', 'Trancadas', 'Pendentes', '% dos alunos'];
    csvRows = grupos.map(([, e]) => [e.label, ...(modo === 'curso' ? [e.sub] : []), e.alunos.size, st(e, 'ativo'), st(e, 'concluido'), st(e, 'cancelado'), st(e, 'trancado'), SEC_PENDENCIAS.reduce((t, k) => t + st(e, k), 0), pct(e.alunos.size, totAlunos)]);
    resumo = `${fmt(grupos.length)} ${grupos.length === 1 ? 'grupo' : 'grupos'} · ${fmt(totAlunos)} alunos${soAtivas ? ' com matrícula ativa' : ''}`;
    sub = porMat ? 'Conta as matrículas (um aluno com dois cursos aparece nos dois).' : 'Conta cada aluno uma vez, pelo endereço da ficha.';
    onRow = (filtro) => { Object.keys(secRel).forEach((k) => { secRel[k] = ''; }); secRel.campo = 'inclusao'; secRel.ordem = 'alfa'; Object.assign(secRel, filtro); if (soAtivas) secRel.status = 'ativo'; secRelModo = 'lista'; secRelatorios(view); };
  }

  const nTxt = agrupado && modo === 'curso' ? 1 : 0; // no "por curso", nome e faculdade ficam à esquerda
  const body = `${modos}
    <section class="sc-card sc-filters sc-rel-bar">
      ${porMes ? secField('Mês', `<input type="month" id="sc-rmes" value="${mes}">`) : ''}
      ${modo === 'remat' ? `<label class="sc-checkline"><input type="checkbox" id="sc-ratr"${secRelState.atrasadas ? ' checked' : ''}> Incluir atrasadas de meses anteriores</label>` : ''}
      ${agrupado ? `<label class="sc-checkline"><input type="checkbox" id="sc-rati"${secRelState.ativas ? ' checked' : ''}> Só matrículas ativas</label>` : ''}
      <span class="sc-grow"></span>
      <button type="button" class="btn-soft" id="sc-rcsv"><i data-icon="report"></i>Exportar planilha</button><button type="button" class="btn-dark" id="sc-rprint"><i data-icon="report"></i>Imprimir / PDF</button>
    </section>
    ${secGrafGrade(graf)}
    <p class="sc-result">${resumo}<span class="sc-faint" id="sc-rfaixa"></span>${sub ? `<span class="sc-faint"> · ${sub}</span>` : ''}${onRow ? '<span class="sc-faint"> · Toque numa linha para ver os alunos.</span>' : ''}</p>
    <div class="sc-table-wrap sc-print"><h2 class="sc-print-title">${titulo}${porMes ? ' · ' + secMesNome(mes) : ''} · HC Instituto Educacional · ${secDate(secToday())}</h2>
      <table class="sc-table${agrupado ? ' sc-table-g' : ''}"><thead><tr>${head.map((h, i) => `<th${agrupado && i > nTxt ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead>
      <tbody id="sc-rbody">${rows.length ? '' : `<tr><td colspan="${head.length}" class="sc-empty">Nada para mostrar${porMes ? ' nesse mês' : ''}.</td></tr>`}</tbody></table></div>
    <nav class="sc-pager" id="sc-rpager" aria-label="Páginas do relatório"></nav>`;
  secShell(view, 'relatorios', 'Relatórios', 'Escolha um relatório; dá para imprimir ou baixar a planilha.', body);
  secGrafAnima(view);
  secRelModoBind(view);
  if (rows.length) secRelPaginar(rows.length, (i) => `<tr data-i="${i}"${rows[i].id || rows[i].filtro ? ' class="go"' : ''}>${rows[i].cells.map((c, j) => `<td${agrupado && j > nTxt ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`,
    (corpo) => corpo.querySelectorAll('tr.go').forEach((tr) => tr.addEventListener('click', () => { const r = rows[+tr.dataset.i]; if (r.filtro) onRow(r.filtro); else location.hash = `#secretaria/aluno/${r.id}`; })),
    (faixa) => { $('#sc-rfaixa').textContent = faixa ? ` · mostrando ${faixa}` : ''; });
  $('#sc-rmes')?.addEventListener('change', (e) => { if (e.target.value) { secRelState.mes = e.target.value; secRelatorios(view); } });
  $('#sc-ratr')?.addEventListener('change', (e) => { secRelState.atrasadas = e.target.checked ? '1' : ''; secRelatorios(view); });
  $('#sc-rati')?.addEventListener('change', (e) => { secRelState.ativas = e.target.checked ? '1' : ''; secRelatorios(view); });
  $('#sc-rprint').addEventListener('click', secRelPrint);
  $('#sc-rcsv').addEventListener('click', () => secCsv(`relatorio-${modo}${porMes ? '-' + mes : ''}`, csvHead, csvRows));
}
const BR_UF_NOME = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };

function secRelRows() {
  const r = secRel, ind = secFold(r.indicacao.trim());
  const docIds = secLista('documento').map((d) => d.id);
  const matFilter = r.docs || r.fac || r.curso || r.tipo || r.status || r.turma || r.periodo || (['inicio', 'expiracao'].includes(r.campo) && (r.de || r.ate));
  const inRange = (d) => d && (!r.de || d >= r.de) && (!r.ate || d <= r.ate);
  const out = [];
  SEC.alunos.forEach((a) => {
    if (r.instrucao && a.instrucao !== r.instrucao) return;
    if (r.formacao && a.formacao !== r.formacao) return;
    if (r.estado && a.estado !== r.estado) return;
    if (r.cidade && a.cidade !== r.cidade) return;
    if (r.conhecimento && a.conhecimento !== r.conhecimento) return;
    if (ind && !secFold(a.indicacao || '').includes(ind)) return;
    if (r.de || r.ate) {
      if (r.campo === 'inclusao' && !inRange(a.created_at.slice(0, 10))) return;
      if (r.campo === 'alteracao' && !inRange((a.updated_at || a.created_at).slice(0, 10))) return;
      if (r.campo === 'aniversario') { // compara só dia e mês
        if (!a.nascimento) return;
        const md = a.nascimento.slice(5), de = r.de ? r.de.slice(5) : '01-01', ate = r.ate ? r.ate.slice(5) : '12-31';
        if (de <= ate ? (md < de || md > ate) : (md < de && md > ate)) return;
      }
    }
    const ms = secMatsDe(a.id).filter((m) => {
      const c = secCurso(m.curso_id);
      if (r.fac && c?.faculdade_id !== r.fac) return false;
      if (r.curso && m.curso_id !== r.curso) return false;
      if (r.tipo && c?.tipo_id !== r.tipo) return false;
      if (r.status && m.status !== r.status) return false;
      if (r.turma && m.turma !== r.turma) return false;
      if (r.periodo && (secPeriodo(m)?.nome || m.periodo) !== r.periodo) return false;
      if (r.docs) { const ok = docIds.every((id) => (m.documentos || {})[id]); if ((r.docs === 'completo') !== ok) return false; }
      if ((r.de || r.ate) && ['inicio', 'expiracao'].includes(r.campo) && !inRange(m[r.campo])) return false;
      return true;
    });
    if (matFilter) ms.forEach((m) => out.push({ a, m, c: secCurso(m.curso_id) }));
    else { const m = secMatsDe(a.id)[0]; out.push({ a, m, c: m && secCurso(m.curso_id) }); }
  });
  const key = { alfa: (x) => secFold(x.a.nome), codigo: (x) => String(x.a.codigo).padStart(10, '0'), cidade: (x) => secFold((x.a.cidade || '~') + ' ' + x.a.nome),
    data: (x) => {
      const d = r.campo === 'aniversario' ? (x.a.nascimento || '').slice(5) : r.campo === 'inicio' || r.campo === 'expiracao' ? x.m?.[r.campo] || '' : r.campo === 'alteracao' ? x.a.updated_at : x.a.created_at;
      return (d || '9999') + ' ' + secFold(x.a.nome);
    } }[r.ordem] || ((x) => secFold(x.a.nome));
  return out.sort((x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0));
}

/* planilha do Excel (.xlsx) feita aqui mesmo, sem biblioteca: cada dado numa coluna,
   cabeçalho em negrito e fixo, filtro nas colunas e largura ajustada ao conteúdo.
   Abre igual no Excel, no Google Planilhas, no LibreOffice e no celular. */
const SEC_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function secZip(files) { // zip sem compressão (método "store")
  const enc = new TextEncoder(), parts = [], dir = []; let off = 0;
  const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  files.forEach(([name, text]) => {
    const nm = enc.encode(name), data = enc.encode(text);
    let crc = 0xffffffff; for (let i = 0; i < data.length; i++) crc = SEC_CRC[(crc ^ data[i]) & 255] ^ (crc >>> 8); crc = (crc ^ 0xffffffff) >>> 0;
    const head = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nm.length), ...u16(0)];
    parts.push(new Uint8Array([0x50, 0x4b, 3, 4, ...head]), nm, data);
    dir.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...head, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm);
    off += 30 + nm.length + data.length;
  });
  const size = dir.reduce((s, d) => s + d.length, 0);
  return new Blob([...parts, ...dir, new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(size), ...u32(off), 0, 0])],
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
// (o nome ficou secCsv para não mexer em quem já chama; agora sai .xlsx)
function secCsv(name, head, rows) {
  const x = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const col = (i) => { let s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
  const cell = (v, r, c, st) => {
    if (v == null || v === '') return '';
    const ref = col(c) + r;
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${st ? ` s="${st}"` : ''}><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"${st ? ` s="${st}"` : ''}><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  };
  const all = [head, ...rows];
  const widths = head.map((_, c) => Math.min(60, Math.max(8, ...all.map((r) => String(r[c] ?? '').length + 2))));
  const last = col(head.length - 1) + (rows.length + 1);
  const sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    + `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
    + `<sheetData>${all.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => cell(v, i + 1, c, i ? 0 : 1)).join('')}</row>`).join('')}</sheetData>`
    + (rows.length ? `<autoFilter ref="A1:${last}"/>` : '')
    + '</worksheet>';
  const NS = 'http://schemas.openxmlformats.org';
  const files = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets><sheet name="Relatório" sheetId="1" r:id="rId1"/></sheets>${rows.length ? `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'Relatório'!$A$1:$${col(head.length - 1)}$${rows.length + 1}</definedName></definedNames>` : ''}</workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${NS}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF067A57"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`],
    ['xl/worksheets/sheet1.xml', sheet],
  ];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(secZip(files));
  a.download = `${name}-${secToday()}.xlsx`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Planilha baixada.');
}

/* =========================================================
   MAPEAMENTO — onde estão os alunos, por estado (e cidades)
   O desenho do mapa fica em assets/mapa-brasil.js e só é baixado ao abrir a aba.
   ========================================================= */
let secMapaUF = '';
let secMapaJS = null;
const secMapaLoad = () => secMapaJS || (secMapaJS = typeof BR_MAPA !== 'undefined' ? Promise.resolve() : new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = `assets/mapa-brasil.js?v=${window.HC_V || ''}`; s.onload = ok; s.onerror = () => { secMapaJS = null; no(new Error('mapa')); };
  document.head.appendChild(s);
}));
// cor do estado: do verde-água bem claro (poucos alunos) ao petróleo (muitos)
const secMapaCor = (t) => {
  const a = [204, 251, 241], b = [15, 118, 110], k = Math.sqrt(t);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
};
// texto por cima da cor: escuro nos tons claros, branco nos escuros
const secMapaBadge = (t) => `--f:${secMapaCor(t)};--tx:${Math.sqrt(t) > .5 ? '#fff' : '#115e59'}`;
async function secMapa(view, soft) {
  const sub = 'Onde estão os alunos, pelo estado da ficha. Toque num estado para ver as cidades.';
  if (!soft) secShell(view, 'mapa', 'Mapeamento', sub, '<div class="mp-wait"><span class="mp-spin"></span>Carregando o mapa…</div>');
  try { await secMapaLoad(); } catch {
    const b = view.querySelector('.sc-body'); if (b) b.innerHTML = '<div class="mp-wait">Não foi possível carregar o mapa. Verifique a internet e tente de novo.</div>';
    return;
  }
  if (!(location.hash || '').startsWith('#secretaria/mapa')) return;
  const box = view.querySelector('.sc-body'); if (!box) return;

  const ativosDe = new Set(SEC.mats.filter((m) => m.status === 'ativo').map((m) => m.aluno_id));
  const por = {}; let sem = 0;
  SEC.alunos.forEach((a) => {
    const uf = String(a.estado || '').trim().toUpperCase();
    if (!BR_MAPA.uf[uf]) { sem++; return; }
    const e = por[uf] || (por[uf] = { n: 0, at: 0, cid: {} });
    e.n++; if (ativosDe.has(a.id)) e.at++;
    const c = String(a.cidade || '').trim(); if (c) e.cid[c] = (e.cid[c] || 0) + 1;
  });
  const ufs = Object.keys(por).sort((x, y) => por[y].n - por[x].n || x.localeCompare(y));
  const comUF = SEC.alunos.length - sem, max = Math.max(1, ...ufs.map((u) => por[u].n));
  if (secMapaUF && !por[secMapaUF]) secMapaUF = '';
  const pct = (n) => (comUF ? Math.round((n / comUF) * 100) : 0);
  const plural = (n, a, b) => `${n.toLocaleString('pt-BR')} ${n === 1 ? a : b}`;

  const svg = `<svg class="mp-svg" viewBox="0 0 ${BR_MAPA.w} ${BR_MAPA.h}" role="img" aria-label="Mapa do Brasil com a quantidade de alunos por estado">
    ${Object.entries(BR_MAPA.uf).map(([uf, d]) => `<path d="${d}" data-uf="${uf}" class="${por[uf] ? 'has' : ''} ${uf === secMapaUF ? 'sel' : ''}" style="${por[uf] ? `--f:${secMapaCor(por[uf].n / max)}` : ''}"><title>${BR_MAPA.n[uf]}: ${por[uf] ? plural(por[uf].n, 'aluno', 'alunos') : 'nenhum aluno'}</title></path>`).join('')}
    ${ufs.map((uf) => { const [x, y] = BR_MAPA.c[uf]; const r = 15 + Math.round(13 * Math.sqrt(por[uf].n / max)); return `<g class="mp-pin ${uf === secMapaUF ? 'sel' : ''}" data-uf="${uf}" transform="translate(${x} ${y})"><circle r="${r}"/><text dy=".35em" style="font-size:${Math.max(13, r * .78)}px">${por[uf].n}</text></g>`; }).join('')}
  </svg>`;

  const sel = secMapaUF && por[secMapaUF];
  const cidades = sel ? Object.entries(sel.cid).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt')) : [];
  const semCid = sel ? sel.n - cidades.reduce((t, [, n]) => t + n, 0) : 0;
  const detalhe = sel ? `
    <section class="mp-det">
      <header>
        <span class="mp-badge" style="${secMapaBadge(sel.n / max)}">${secMapaUF}</span>
        <div><h3>${BR_MAPA.n[secMapaUF]}</h3><p>${plural(sel.n, 'aluno', 'alunos')} · ${plural(sel.at, 'com matrícula ativa', 'com matrícula ativa')}</p></div>
        <button type="button" class="icon-btn neutral" data-mpx aria-label="Fechar"><i data-icon="x"></i></button>
      </header>
      <h4>Cidades</h4>
      ${cidades.length ? `<ul class="mp-cid">${cidades.slice(0, 12).map(([c, n]) => `<li><span>${esc(c)}</span><i style="--p:${n / cidades[0][1]}"></i><b>${n}</b></li>`).join('')}</ul>
        ${cidades.length > 12 ? `<p class="mp-note">e mais ${cidades.length - 12} cidades</p>` : ''}` : ''}
      ${semCid ? `<p class="mp-note">${plural(semCid, 'aluno ainda sem cidade na ficha', 'alunos ainda sem cidade na ficha')}</p>` : ''}
      <button type="button" class="btn-soft mp-rel" data-mprel><i data-icon="report"></i>Ver os alunos no relatório</button>
    </section>` : '';

  box.innerHTML = `
    <div class="mp">
      <section class="mp-map">
        <div class="mp-kpis">
          <div><b>${comUF.toLocaleString('pt-BR')}</b><span>com estado na ficha</span></div>
          <div><b>${ufs.length}</b><span>${ufs.length === 1 ? 'estado' : 'estados'}</span></div>
          <div class="${sem ? 'warn' : ''}"><b>${sem.toLocaleString('pt-BR')}</b><span>sem estado</span></div>
        </div>
        <div class="mp-canvas">${svg}
          ${ufs.length ? `<div class="mp-legend"><span>menos</span><i></i><span>mais alunos</span></div>` : ''}
        </div>
      </section>
      <aside class="mp-side">
        ${detalhe}
        ${ufs.length ? `<div class="mp-list">${ufs.map((uf) => `
          <button type="button" class="mp-uf ${uf === secMapaUF ? 'on' : ''}" data-uf="${uf}">
            <span class="mp-badge" style="${secMapaBadge(por[uf].n / max)}">${uf}</span>
            <span class="mp-uf-t"><b>${BR_MAPA.n[uf]}</b><small>${plural(por[uf].at, 'ativo', 'ativos')} · ${pct(por[uf].n)}%</small></span>
            <b class="mp-uf-n">${por[uf].n.toLocaleString('pt-BR')}</b>
            <i class="mp-bar" style="--p:${por[uf].n / max}"></i>
          </button>`).join('')}</div>` : `
          <div class="mp-empty"><i data-icon="map"></i><h3>O mapa ainda está em branco</h3><p>Nenhum aluno tem o estado preenchido na ficha. Assim que estados e cidades forem informados, cada estado ganha cor e um cartão aqui.</p></div>`}
        ${sem ? `<div class="mp-sem"><span class="mp-badge none">?</span><span class="mp-uf-t"><b>Sem estado informado</b><small>complete na ficha do aluno</small></span><b class="mp-uf-n">${sem.toLocaleString('pt-BR')}</b></div>` : ''}
      </aside>
    </div>`;
  paintIcons(box);
  const pick = (uf) => { secMapaUF = secMapaUF === uf ? '' : uf; secMapa(view, true); if (secMapaUF && window.innerWidth <= 1000) view.querySelector('.mp-det')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  box.querySelector('.mp-svg').addEventListener('click', (e) => { const t = e.target.closest('[data-uf]'); if (t && por[t.dataset.uf]) pick(t.dataset.uf); });
  box.querySelectorAll('.mp-uf').forEach((b) => b.addEventListener('click', () => pick(b.dataset.uf)));
  box.querySelector('[data-mpx]')?.addEventListener('click', () => pick(secMapaUF));
  box.querySelector('[data-mprel]')?.addEventListener('click', () => { Object.assign(secRel, { estado: secMapaUF, cidade: '' }); location.hash = '#secretaria/relatorios'; });
}

/* =========================================================
   ROTA
   ========================================================= */
let secIntro = false, secIntroAte = 0, secIntroFeita = false; // saudação: uma vez só por carregamento do site
window.HC_ROUTES = window.HC_ROUTES || {};
window.HC_ROUTES.secretaria = async (view, r = 'secretaria') => {
  const parts = r.split('/');
  const fresh = !secLastR.startsWith('secretaria'); // entrou agora na secretaria: busca os dados de novo (outro administrador pode ter mexido)
  const moved = secLastR !== r; secLastR = r;
  if (fresh && !secIntroFeita) secIntro = true; // a saudação só é gasta quando o Início aparece (e só uma vez até recarregar o site)
  if (parts[1]) secIntro = false; // entrou direto em outra aba: sem saudação
  if (!SEC.ready || fresh) {
    secLoading(view);
    try { await secLoad(fresh); } catch (err) {
      view.innerHTML = `<div class="wrap sc"><section class="soon">${pageHead('Secretaria', 'Ops.', esc(secErr(err)))}<button type="button" class="btn-dark" onclick="route()">Tentar de novo</button></section></div>`;
      return;
    }
    if ((location.hash || '').slice(1) !== r) { secLastR = ''; return; } // a pessoa já foi para outra página
  }
  if (parts[1] === 'alunos') secAlunos(view, parts[2] ?? '');
  else if (parts[1] === 'aluno' && parts[2]) secFicha(view, parts[2]);
  else if (parts[1] === 'cursos') secCursos(view);
  else if (parts[1] === 'cadastros') secCadastros(view);
  else if (parts[1] === 'relatorios') secRelatorios(view);
  else if (parts[1] === 'academico') secAcademico(view);
  else if (parts[1] === 'mapa') secMapa(view);
  else if (parts[1] === 'acessos') secAcessos(view);
  else secHome(view);
  // troca de aba: só sobe se a pessoa estava lá embaixo (a pílula fica à vista); depois de salvar, não pula
  if (moved) {
    const nav = view.querySelector('.sc-nav');
    if (!secSoft) window.scrollTo(0, 0);
    else if (nav && nav.getBoundingClientRect().top < 0) window.scrollTo({ top: window.scrollY + nav.getBoundingClientRect().top - 110, behavior: 'smooth' });
  }
};
let secLastR = '';
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#secretaria')) secLastR = ''; });

/* =========================================================
   HISTÓRICO DE ACESSO — alunos (contas do site vinculadas a um aluno da
   Secretaria) e o último toque num botão de faculdade do Acesso rápido.
   A janela de 14 dias recomeça a cada toque; cheia, fica vermelha.
   Banco: supabase/36-historico-de-acesso.sql (acesso_portal, sec_vinculos)
   ========================================================= */
const SEC_AC_DIAS = 14;
const SEC_AC = { ok: false, acessos: [], vinc: [], users: [] };
const secAcState = { fac: '', q: '' };
const SEC_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
async function secAcLoad() {
  const [a, v, u] = await Promise.all([
    secFetchAll('acesso_portal', 'user_id,botao,em', 'user_id'),
    secFetchAll('sec_vinculos', 'user_id,aluno_id,created_at', 'user_id'),
    secFetchAll('profiles', 'id,name,username,email,avatar_url,avatar_focus,cpf,role', 'name'),
  ]);
  Object.assign(SEC_AC, { ok: true, acessos: a, vinc: v, users: u });
}
const secAcUser = (id) => SEC_AC.users.find((u) => u.id === id);
const secAcDe = (id) => SEC_AC.acessos.find((x) => x.user_id === id);
// dias corridos desde a data (pela data do calendário, não por 24 h)
const secAcDias = (iso) => { const d = new Date(iso), t = new Date(); return Math.max(0, Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5)); };
const secAcQuando = (iso) => { const d = new Date(iso), p = (n) => String(n).padStart(2, '0'); return `${SEC_SEMANA[d.getDay()]}, ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} às ${p(d.getHours())}:${p(d.getMinutes())}`; };
// faculdades do aluno: as das matrículas ativas (sem ativa, a da matrícula mais recente)
function secAcFacs(alunoId) {
  const ms = secMatsDe(alunoId), at = ms.filter((m) => m.status === 'ativo');
  return [...new Set((at.length ? at : ms.slice(0, 1)).map((m) => secCurso(m.curso_id)?.faculdade_id).filter(Boolean))];
}
const secAcUserNome = (u) => (u ? `${u.name || u.email || 'Sem nome'}${u.username ? ` (@${u.username})` : ''}` : 'Conta excluída');
const secAcAv = (u, nome) => `<span class="sc-av ac-av">${u?.avatar_url ? `<img src="${esc(u.avatar_url)}" alt=""${objPos(u.avatar_focus)} loading="lazy">` : esc(initials(nome || ''))}</span>`;
// ALUNO TESTE (demonstração para a gestora): aparece na lista e no Início com 18 dias sem acessar.
// Não existe no banco. Para remover, troque para false (ou apague este bloco e o uso em secAcRows).
const SEC_AC_DEMO = true;
function secAcDemo() {
  const d = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const fac = secLista('faculdade', true).find((f) => /faveni/i.test(f.nome));
  return { demo: true, v: { user_id: 'demo', created_at: d(40) }, aluno: { id: 'demo', nome: 'Aluno Teste', codigo: '—', cpf: '', celular: '' },
    user: { id: 'demo', name: 'Aluno Teste', username: 'aluno.teste', email: '' }, ac: { botao: 'UNIFAVENI', em: d(18) }, dias: 18, facs: fac ? [fac.id] : [] };
}
function secAcRows() {
  return SEC_AC.vinc.map((v) => {
    const aluno = secAluno(v.aluno_id); if (!aluno) return null;
    const user = secAcUser(v.user_id), ac = secAcDe(v.user_id);
    const dias = secAcDias(ac?.em || v.created_at);
    return { v, aluno, user, ac, dias, facs: secAcFacs(aluno.id) };
  }).filter(Boolean).concat(SEC_AC_DEMO ? [secAcDemo()] : []).sort((a, b) => b.dias - a.dias || a.aluno.nome.localeCompare(b.aluno.nome, 'pt'));
}
// WhatsApp para quem está há 15 dias ou mais sem acessar (SEC_AC_WA_DIAS): mensagem amigável perguntando o motivo
const SEC_AC_WA_DIAS = 15;
function secAcWa(r) {
  const tel = secPhoneDigits(r.aluno.celular);
  if (r.dias < SEC_AC_WA_DIAS || (tel.length < 10 && !r.demo)) return '';
  const nome = r.aluno.nome.split(' ')[0];
  const fac = r.facs.map(secLNome).join(' / ') || r.ac?.botao || '';
  const msg = `Oi, ${nome}! Tudo bem? 😊 Aqui é do HC Instituto Educacional. Notamos que faz ${r.dias} dias que você não entra no portal${fac ? ` da ${fac}` : ' da sua faculdade'}. Aconteceu alguma coisa? Se estiver com alguma dificuldade para acessar ou precisar de ajuda com as atividades, é só contar pra gente que a gente te ajuda. 💚`;
  if (r.demo) return `https://wa.me/?text=${encodeURIComponent(msg)}`; // teste: o WhatsApp pede para escolher o contato
  return `https://wa.me/55${tel.replace(/^55(?=\d{10,11}$)/, '')}?text=${encodeURIComponent(msg)}`;
}
const secAcTom = (d) => (d >= SEC_AC_DIAS ? 'bad' : d >= 10 ? 'warn' : 'ok');
function secAcBar(r) {
  const d = Math.min(r.dias, SEC_AC_DIAS), pct = Math.max(4, (d / SEC_AC_DIAS) * 100);
  const txt = r.dias >= SEC_AC_DIAS ? `${r.dias} dias sem acessar` : r.dias === 0 ? (r.ac ? 'Acessou hoje' : 'Vinculado hoje') : `${d} de ${SEC_AC_DIAS} dias`;
  return `<span class="ac-meter ${secAcTom(r.dias)}" title="${esc(txt)}"><span class="ac-track"><span class="ac-fill" style="width:${pct}%"></span></span><small>${txt}</small></span>`;
}

async function secAcessos(view) {
  if (!SEC_AC.ok || secAcFresh) {
    secShell(view, 'acessos', 'Histórico de acesso', '', '<div class="sc-loading"><span></span>Carregando os acessos…</div>');
    try { await secAcLoad(); secAcFresh = false; } catch (err) {
      console.error(err);
      const m = String(err?.message || err);
      const txt = /acesso_portal|sec_vinculos|does not exist|could not find/i.test(m) ? 'O banco do histórico ainda não foi criado. Rode o script supabase/36-historico-de-acesso.sql no Supabase.' : 'Não foi possível carregar. Verifique a internet e tente de novo.';
      secShell(view, 'acessos', 'Histórico de acesso', '', `<div class="sc-none"><p>${esc(txt)}</p><button type="button" class="btn-dark" onclick="route()">Tentar de novo</button></div>`);
      return;
    }
    if (!(location.hash || '').startsWith('#secretaria/acessos')) return;
  }
  const rows = secAcRows();
  const facs = secLista('faculdade', true).map((f) => [f.id, f.nome, rows.filter((r) => r.facs.includes(f.id)).length]).filter((f) => f[2]);
  const semMat = rows.filter((r) => !r.facs.length).length;
  if (secAcState.fac && !facs.some((f) => f[0] === secAcState.fac) && !(secAcState.fac === '-' && semMat)) secAcState.fac = '';
  const n = (t) => rows.filter((r) => secAcTom(r.dias) === t).length;
  const linked = new Set(SEC_AC.vinc.map((v) => v.user_id));
  const soltos = SEC_AC.acessos.filter((x) => !linked.has(x.user_id)).sort((a, b) => b.em.localeCompare(a.em));
  const body = `
    <div class="ac-stats">
      <div class="ac-stat"><b>${rows.length}</b><small>alunos vinculados</small></div>
      <div class="ac-stat ok"><b>${n('ok')}</b><small>acessando em dia</small></div>
      <div class="ac-stat warn"><b>${n('warn')}</b><small>de 10 a 13 dias</small></div>
      <div class="ac-stat bad"><b>${n('bad')}</b><small>${SEC_AC_DIAS} dias ou mais</small></div>
    </div>
    <div class="sc-tools">
      <label class="sc-search"><i data-icon="search"></i><input type="search" id="ac-q" placeholder="Buscar aluno ou usuário do site" value="${esc(secAcState.q)}" autocomplete="off"></label>
    </div>
    <div class="sc-chips" id="ac-fac">
      <button type="button" data-f="" class="${!secAcState.fac ? 'on' : ''}">Todas <em>${rows.length}</em></button>
      ${facs.map(([id, nome, c]) => `<button type="button" data-f="${id}" class="${secAcState.fac === id ? 'on' : ''}">${esc(nome)} <em>${c}</em></button>`).join('')}
      ${semMat ? `<button type="button" data-f="-" class="${secAcState.fac === '-' ? 'on' : ''}">Sem matrícula <em>${semMat}</em></button>` : ''}
    </div>
    <p class="sc-result" id="ac-count"></p>
    <div class="sc-list" id="ac-list"></div>
    ${soltos.length ? `
    <h3 class="ac-h3">Acessaram, mas ainda sem vínculo <em>${soltos.length}</em></h3>
    <p class="sc-hint ac-hint">Contas do site que já tocaram num botão de faculdade. Vincule ao aluno da Secretaria para acompanhar.</p>
    <div class="sc-list">${soltos.map((x) => { const u = secAcUser(x.user_id); return `
      <button type="button" class="sc-item ac-item" data-link="${x.user_id}">
        ${secAcAv(u, u?.name)}
        <span class="sc-item-t"><b>${esc(secAcUserNome(u))}</b><small>${esc(x.botao)} · ${secAcQuando(x.em)}</small></span>
        <span class="btn-soft ac-btn"><i data-icon="link"></i>Vincular</span></button>`; }).join('')}</div>` : ''}`;
  secShell(view, 'acessos', 'Histórico de acesso', `Toque num botão de faculdade do Acesso rápido renova a janela de ${SEC_AC_DIAS} dias. Barra cheia: o aluno não acessa há ${SEC_AC_DIAS} dias ou mais.`, body,
    '<button type="button" class="btn-soft" id="ac-new"><i data-icon="link"></i>Vincular usuário</button>');
  const draw = () => {
    const q = secFold(secAcState.q.trim());
    const list = rows.filter((r) => (!secAcState.fac || (secAcState.fac === '-' ? !r.facs.length : r.facs.includes(secAcState.fac)))
      && (!q || secFold(r.aluno.nome).includes(q) || secFold(secAcUserNome(r.user)).includes(q) || secFold(r.user?.email || '').includes(q)));
    $('#ac-count').textContent = `${list.length} ${list.length === 1 ? 'aluno' : 'alunos'}`;
    $('#ac-list').innerHTML = list.length ? list.map((r) => `
      <div class="sc-item ac-item" role="button" tabindex="0" data-v="${r.v.user_id}">
        ${secAcAv(r.user, r.aluno.nome)}
        <span class="sc-item-t"><b>${esc(r.aluno.nome)}${r.demo ? ' <span class="sc-tag warn">Teste</span>' : ''}</b><small>No site: ${esc(secAcUserNome(r.user))}</small>
          <small class="ac-last">${r.ac ? `<strong>${esc(r.ac.botao)}</strong> · ${secAcQuando(r.ac.em)}` : 'Nenhum acesso desde o vínculo'}</small></span>
        ${secAcWa(r) ? `<a class="ac-wa" href="${esc(secAcWa(r))}" target="_blank" rel="noopener" title="Enviar mensagem no WhatsApp"><i data-icon="whatsapp"></i><span>Enviar mensagem</span></a>` : ''}
        ${secAcBar(r)}
      </div>`).join('')
      : `<div class="sc-none"><p>${SEC_AC.vinc.length ? 'Nenhum aluno encontrado.' : 'Nenhum usuário do site vinculado ainda.'}</p>${SEC_AC.vinc.length ? '' : '<button type="button" class="btn-dark" data-new>Vincular usuário</button>'}</div>`;
    paintIcons($('#ac-list'));
  };
  draw();
  $('#ac-q').addEventListener('input', (e) => { secAcState.q = e.target.value; draw(); });
  $('#ac-fac').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    secAcState.fac = b.dataset.f; $('#ac-fac').querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b)); draw();
  });
  const body2 = view.querySelector('.sc-body');
  body2.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.ac-item[data-v]')) { e.preventDefault(); e.target.click(); } };
  body2.onclick = (e) => {
    if (e.target.closest('.ac-wa')) return; // WhatsApp abre direto, sem abrir o detalhe
    const it = e.target.closest('[data-v]'); if (it) return secAcDetalhe(rows.find((r) => r.v.user_id === it.dataset.v));
    const lk = e.target.closest('[data-link]'); if (lk) return secAcVincular(lk.dataset.link);
    if (e.target.closest('[data-new]')) secAcVincular();
  };
  $('#ac-new').onclick = () => secAcVincular();
}
let secAcFresh = true;
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#secretaria/acessos')) secAcFresh = true; });

function secAcDetalhe(r) {
  if (!r) return;
  const u = r.user, fac = r.facs.map(secLNome).join(', ');
  secSheet('Histórico de acesso', `
    <div class="ac-det">
      ${secAcAv(u, r.aluno.nome)}
      <div><b>${esc(r.aluno.nome)}</b><small>Cód. ${r.aluno.codigo}${fac ? ' · ' + esc(fac) : ''}</small></div>
    </div>
    ${secAcBar(r)}
    <dl class="ac-dl">
      <dt>Último acesso</dt><dd>${r.ac ? `${secAcQuando(r.ac.em)}` : 'Nenhum desde o vínculo'}</dd>
      <dt>Botão tocado</dt><dd>${r.ac ? esc(r.ac.botao) : '—'}</dd>
      <dt>Usuário do site</dt><dd>${esc(secAcUserNome(u))}${u?.email ? `<br><small>${esc(u.email)}</small>` : ''}</dd>
      <dt>Vinculado em</dt><dd>${secAcQuando(r.v.created_at)}</dd>
    </dl>
    <div class="ac-acts">
      ${secAcWa(r) ? `<a class="ac-wa" href="${esc(secAcWa(r))}" target="_blank" rel="noopener"><i data-icon="whatsapp"></i><span>Enviar mensagem</span></a>` : ''}
      ${r.demo ? '' : `<a class="btn-soft ac-ficha" href="#secretaria/aluno/${r.aluno.id}"><i data-icon="user"></i>Abrir ficha do aluno</a>`}
    </div>
    ${r.demo ? '<p class="sc-hint sc-warn">Aluno de teste, só para demonstração. Ele não existe no banco; no WhatsApp você escolhe o contato.</p>' : ''}
    ${r.dias >= SEC_AC_WA_DIAS && !secAcWa(r) ? '<p class="sc-hint">Sem celular válido na ficha para enviar mensagem no WhatsApp.</p>' : ''}`, {
    danger: r.demo ? undefined : { label: 'Desvincular', run: async () => {
      if (!confirm(`Desvincular ${secAcUserNome(u)} de ${r.aluno.nome}? O histórico de toques da conta continua guardado.`)) return false;
      const { error } = await sb.from('sec_vinculos').delete().eq('user_id', r.v.user_id);
      if (error) { toast(secErr(error)); return false; }
      SEC_AC.vinc = SEC_AC.vinc.filter((v) => v.user_id !== r.v.user_id); toast('Vínculo desfeito.'); route();
    } },
  }).wrap.querySelector('.ac-ficha')?.addEventListener('click', () => { document.body.classList.remove('modal-open'); document.querySelector('.sc-sheet')?.remove(); });
}

/* Vincular: escolhe a conta do site e o aluno da Secretaria (a mesma pessoa). Sugere quem tem o mesmo CPF. */
function secAcVincular(userId = null) {
  const linkedU = new Set(SEC_AC.vinc.map((v) => v.user_id)), linkedA = new Map(SEC_AC.vinc.map((v) => [v.aluno_id, v.user_id]));
  const sel = { u: userId, a: null };
  const s = secSheet('Vincular usuário ao aluno', `
    <p class="sc-hint">A conta do site e o cadastro da Secretaria continuam separados; o vínculo só diz que são a mesma pessoa.</p>
    <div class="ac-pick"><span class="ac-step">1</span><b>Usuário do site</b></div>
    <div id="ac-u"></div>
    <div class="ac-pick"><span class="ac-step">2</span><b>Aluno da Secretaria</b></div>
    <div id="ac-a"></div>`, {
    saveLabel: 'Vincular',
    onSave: async (form, say) => {
      if (!sel.u) return say('Escolha o usuário do site.'), false;
      if (!sel.a) return say('Escolha o aluno da Secretaria.'), false;
      const { data, error } = await sb.from('sec_vinculos').insert({ user_id: sel.u, aluno_id: sel.a }).select().single();
      if (error) { say(/duplicate|unique/i.test(error.message) ? 'Essa conta ou esse aluno já tem vínculo.' : secErr(error)); return false; }
      SEC_AC.vinc.push(data); toast('Vínculo feito.'); route();
    },
  });
  const box = s.wrap;
  const chosen = (av, t, sub, k) => `<div class="ac-chosen">${av}<span class="sc-item-t"><b>${esc(t)}</b><small>${esc(sub)}</small></span><button type="button" class="btn-soft" data-troca="${k}">Trocar</button></div>`;
  const drawU = (q = '') => {
    const el = box.querySelector('#ac-u');
    if (sel.u) { const u = secAcUser(sel.u); el.innerHTML = chosen(secAcAv(u, u?.name), secAcUserNome(u), u?.email || '', 'u'); return; }
    const f = secFold(q.trim());
    const list = SEC_AC.users.filter((u) => !linkedU.has(u.id) && (!f || secFold(`${u.name} ${u.username || ''} ${u.email}`).includes(f)))
      .sort((a, b) => (secAcDe(b.id)?.em || '').localeCompare(secAcDe(a.id)?.em || '')).slice(0, 8);
    el.innerHTML = `<label class="sc-search ac-s"><i data-icon="search"></i><input type="search" data-q="u" placeholder="Nome, @usuário ou e-mail" value="${esc(q)}" autocomplete="off"></label>
      <div class="ac-opts">${list.map((u) => `<button type="button" class="sc-row" data-u="${u.id}">${secAcAv(u, u.name)}<span class="sc-row-t"><b>${esc(secAcUserNome(u))}</b><small>${esc(u.email || '')}</small></span></button>`).join('') || '<p class="sc-hint">Nenhuma conta sem vínculo encontrada.</p>'}</div>`;
    paintIcons(el);
  };
  const drawA = (q = '') => {
    const el = box.querySelector('#ac-a');
    if (sel.a) { const a = secAluno(sel.a); el.innerHTML = chosen(`<span class="sc-av">${esc(initials(a.nome))}</span>`, a.nome, `Cód. ${a.codigo} · CPF ${secCpfFmt(a.cpf)}`, 'a'); return; }
    const u = sel.u && secAcUser(sel.u);
    const f = secFold(q.trim()), fd = f.replace(/\D/g, '');
    // sugestões: mesmo CPF do perfil, ou mesmo nome
    const sug = !f && u ? SEC.alunos.filter((a) => (u.cpf && a.cpf === u.cpf) || (u.name && secFold(a.nome) === secFold(u.name))) : [];
    const list = f ? SEC.alunos.filter((a) => secFold(a.nome).includes(f) || (fd && (a.cpf.includes(fd) || String(a.codigo) === fd))).slice(0, 8) : sug;
    el.innerHTML = `<label class="sc-search ac-s"><i data-icon="search"></i><input type="search" data-q="a" placeholder="Nome, CPF ou código" value="${esc(q)}" autocomplete="off"></label>
      ${sug.length && !f ? '<p class="sc-hint">Sugestão pelo CPF ou nome da conta:</p>' : ''}
      <div class="ac-opts">${list.map((a) => { const ja = linkedA.get(a.id); return `<button type="button" class="sc-row" data-a="${a.id}" ${ja ? 'disabled' : ''}><span class="sc-av">${esc(initials(a.nome))}</span><span class="sc-row-t"><b>${esc(a.nome)}</b><small>${ja ? `Já vinculado a ${esc(secAcUserNome(secAcUser(ja)))}` : `Cód. ${a.codigo} · CPF ${secCpfFmt(a.cpf)}`}</small></span></button>`; }).join('') || (f ? '<p class="sc-hint">Nenhum aluno encontrado.</p>' : '')}</div>`;
    paintIcons(el);
  };
  box.addEventListener('input', (e) => {
    const q = e.target.dataset.q; if (!q) return;
    const pos = e.target.selectionStart; (q === 'u' ? drawU : drawA)(e.target.value);
    const inp = box.querySelector(`[data-q="${q}"]`); inp.focus(); inp.setSelectionRange(pos, pos);
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-u],[data-a],[data-troca]'); if (!b || b.disabled) return;
    if (b.dataset.u) { sel.u = b.dataset.u; drawU(); drawA(); }
    else if (b.dataset.a) { sel.a = b.dataset.a; drawA(); }
    else { sel[b.dataset.troca] = null; b.dataset.troca === 'u' ? (drawU(), drawA()) : drawA(); }
  });
  drawU(); drawA();
}

/* Início: o painel "Atenção" se alterna com o resumo do Histórico de acesso a cada 35 s; as bolinhas trocam na hora */
const SEC_FLIP_MS = 35000;
let secFlipFace = 0, secFlipT = null;
function secAcFace() {
  if (!SEC_AC.ok) return `<header><span class="sw-ico"><i data-icon="clock"></i></span><h2>Histórico de acesso</h2></header>
    <div class="sw-alert-n"><b>…</b><span>Carregando os acessos dos alunos</span></div><div class="sw-alert-foot"><span><b>—</b>de 10 a 13 dias</span><span><b>—</b>alunos vinculados</span></div>`;
  const rows = secAcRows(), bad = rows.filter((r) => secAcTom(r.dias) === 'bad').length, warn = rows.filter((r) => secAcTom(r.dias) === 'warn').length;
  return `<header><span class="sw-ico"><i data-icon="clock"></i></span><h2>Histórico de acesso</h2><i data-icon="right" class="sw-face-go"></i></header>
    <div class="sw-alert-n"><b>${bad}</b><span>${bad === 1 ? 'aluno sem acessar' : 'alunos sem acessar'} a faculdade há ${SEC_AC_DIAS} dias ou mais</span></div>
    <div class="sw-alert-foot"><span><b>${warn}</b>de 10 a 13 dias</span><span><b>${rows.length}</b>${rows.length === 1 ? 'aluno vinculado' : 'alunos vinculados'}</span></div>`;
}
function secAlertFlip(view) {
  const sec = view.querySelector('#sw-alert'); if (!sec) return;
  const faces = [...sec.querySelectorAll('.sw-face')], dots = [...sec.querySelectorAll('[data-go]')];
  const tons = sec.dataset.tons.split(',');
  const show = (i) => {
    secFlipFace = i;
    faces.forEach((f, k) => { const on = k === i; f.classList.toggle('on', on); f.setAttribute('aria-hidden', !on); f.tabIndex = on ? 0 : -1; });
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    sec.classList.toggle('on', tons[i] === '1');
  };
  const timer = () => {
    clearInterval(secFlipT);
    secFlipT = setInterval(() => { if (!sec.isConnected) return clearInterval(secFlipT); show((secFlipFace + 1) % faces.length); }, SEC_FLIP_MS);
  };
  const paintAc = () => {
    if (!sec.isConnected) return;
    faces[1].innerHTML = secAcFace(); paintIcons(faces[1]);
    const rows = secAcRows(); tons[1] = rows.some((r) => secAcTom(r.dias) === 'bad') ? '1' : '0';
    show(secFlipFace);
  };
  dots.forEach((d) => d.addEventListener('click', () => { show(+d.dataset.go); timer(); }));
  show(secFlipFace); timer();
  if (SEC_AC.ok && !secAcFresh) paintAc();
  else secAcLoad().then(() => { secAcFresh = false; paintAc(); }).catch((err) => {
    console.warn(err);
    faces[1].querySelector('.sw-alert-n').innerHTML = '<b>—</b><span>Não foi possível carregar os acessos</span>';
  });
}
