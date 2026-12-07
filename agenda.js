/* =========================================================
   AGENDAR — provas e tutoria presencial
   Formulário público (sem precisar de conta) e painel para administradores.
   As regras de dias, turnos e vagas também são conferidas no banco
   (supabase/04-agendamentos.sql), então ninguém agenda além do limite.
   ========================================================= */
const AG = {
  kinds: {
    prova: { label: 'Prova presencial', short: 'Prova', sub: 'Seg, ter, qui, sex e sáb (manhã) · 6 vagas por turno', cap: 6,
      days: { 1: ['manha', 'tarde'], 2: ['manha', 'tarde'], 4: ['manha', 'tarde'], 5: ['manha', 'tarde'], 6: ['manha'] } },
    tutoria: { label: 'Tutoria presencial', short: 'Tutoria', sub: 'Ter, qui, sex e sáb (manhã) · 2 vagas por turno', cap: 2,
      days: { 2: ['manha', 'tarde'], 4: ['manha', 'tarde'], 5: ['manha', 'tarde'], 6: ['manha'] } },
  },
  shifts: { manha: { label: 'Manhã', time: '08h30', start: 510 }, tarde: { label: 'Tarde', time: '14h30', start: 870 } },
  colleges: ['Unifaveni', 'Uniabeu', 'Futura', 'Dom Alberto', 'UNISBA', 'NEXUS'],
  phone: '5598984861475', phoneTxt: '98 98486-1475',
  address: 'Rua Santa Cruz, São Bernardo, Humberto de Campos – MA', manager: 'Adriane Carvalho',
  maxDays: 120,
};
const AG_STATUS = { pendente: 'Aguardando', confirmado: 'Confirmado', compareceu: 'Compareceu', faltou: 'Não compareceu', cancelado: 'Cancelado' };
const agActive = (a) => a.status === 'pendente' || a.status === 'confirmado'; // ocupa a vaga e ainda vai acontecer
const MESES_AG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/* datas no fuso do polo (Maranhão) */
function agNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
const isoAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const dow = (iso) => new Date(iso + 'T12:00:00').getDay();
const brDate = (iso) => iso ? iso.split('-').reverse().join('/') : '';
const cpfDigits = (v) => String(v || '').replace(/\D/g, '').slice(0, 11);
const cpfMask = (v) => { const d = cpfDigits(v); return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2'); };
function cpfOk(v) {
  const c = cpfDigits(v); if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const dv = (n) => { let s = 0; for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === +c[9] && dv(10) === +c[10];
}

/* ---------- vagas e bloqueios ---------- */
const agData = { counts: new Map(), blocked: [], loaded: 0 };
async function agLoad(force) {
  if (!sb || (!force && Date.now() - agData.loaded < 20000)) return;
  const t = agNow().date;
  const [c, b] = await Promise.all([
    sb.rpc('slot_counts', { d1: t, d2: isoAdd(t, AG.maxDays) }),
    sb.from('blocked_dates').select('*').gte('date', t).order('date'),
  ]);
  agData.counts = new Map((c.data || []).map((r) => [`${r.date}|${r.kind}|${r.shift}`, r.used]));
  agData.blocked = b.data || [];
  agData.loaded = Date.now();
}
/* turno do bloqueio: 'dia' (dia inteiro), 'manha' ou 'tarde' (bloqueios antigos não têm turno = dia inteiro) */
const blShift = (b) => b.shift || 'dia';
const blFor = (b, date, kind) => b.date === date && (b.scope === 'todos' || b.scope === kind);
const agBlocked = (date, kind) => agData.blocked.find((b) => blFor(b, date, kind) && blShift(b) === 'dia');
const agShiftBlocked = (date, kind, shift) => agData.blocked.find((b) => blFor(b, date, kind) && [shift, 'dia'].includes(blShift(b)));
/* situação de um turno: 'off' (não tem), 'past' (já começou), 'blocked' (bloqueado), 'full' (lotado) ou o número de vagas livres */
function agShiftState(kind, date, shift) {
  const k = AG.kinds[kind]; if (!(k.days[dow(date)] || []).includes(shift)) return 'off';
  const now = agNow();
  if (date < now.date || (date === now.date && now.min >= AG.shifts[shift].start)) return 'past';
  if (agShiftBlocked(date, kind, shift)) return 'blocked';
  const free = k.cap - (agData.counts.get(`${date}|${kind}|${shift}`) || 0);
  return free > 0 ? free : 'full';
}
function agDayOpen(kind, date) {
  const now = agNow();
  if (date < now.date || date > isoAdd(now.date, AG.maxDays) || agBlocked(date, kind)) return false;
  return ['manha', 'tarde'].some((s) => typeof agShiftState(kind, date, s) === 'number');
}

/* ---------- página pública: agendamento em etapas ---------- */
const agForm = { kind: '', name: '', cpf: '', course: '', college: '', date: '', shift: '', month: '', step: 0 };
const AG_COLLEGE_COLORS = { Unifaveni: ['#34d6ae', '#0e9f7e'], Uniabeu: ['#0b7a9a', '#070f3d'], Futura: ['#08a8f5', '#06237e'], 'Dom Alberto': ['#f0163a', '#8a0618'], UNISBA: ['#8b5cf6', '#4c1d95'], NEXUS: ['#f59e0b', '#b45309'] };
const AG_STEPS = [
  { id: 'tipo', title: 'O que você vai agendar?', sub: 'Escolha o tipo de atendimento presencial.', c: ['#60a5fa', '#2563eb'] },
  { id: 'dados', title: 'Seus dados', sub: 'Usados para confirmar a sua presença no polo.', c: ['#34d399', '#059669'] },
  { id: 'faculdade', title: 'Qual é a sua faculdade?', sub: 'A instituição do seu curso de graduação.', c: ['#2dd4bf', '#0d9488'] },
  { id: 'data', title: 'Escolha o dia', sub: 'Só aparecem os dias com vagas abertas.', c: ['#fbbf24', '#f97316'] },
  { id: 'turno', title: 'Escolha o turno', sub: '', c: ['#f472b6', '#db2777'] },
  { id: 'revisao', title: 'Confira e confirme', sub: 'Veja se está tudo certo antes de agendar.', c: ['#a78bfa', '#7c3aed'] },
];
const agLongDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

function renderAgenda(view) {
  // aluno logado: os dados do perfil já vêm preenchidos (ele ainda pode mudar no agendamento)
  if (auth.user && auth.profile) {
    const p = auth.profile;
    if (!agForm.name) agForm.name = p.name || '';
    if (!agForm.cpf && p.cpf) agForm.cpf = cpfMask(p.cpf);
    if (!agForm.course && p.course) agForm.course = p.course;
    if (!agForm.college && p.college) agForm.college = p.college;
  }
  view.innerHTML = `
  <div class="wrap ag-page">
    ${isAdmin() ? `<a class="ag-adm-go" href="#agendar/painel">
      <span class="ag-adm-go-ico"><i data-icon="calendar"></i></span>
      <span class="ag-adm-go-txt"><strong>Painel de agendamentos</strong><small>Confirmar, marcar presença e bloquear datas</small></span>
      <i class="ag-adm-go-arr" data-icon="right"></i></a>` : ''}
    <header class="ag-hero">
      <div class="ag-hero-glow" aria-hidden="true"><span></span><span></span></div>
      <div class="ag-orb" aria-hidden="true">
        <span class="ag-ring r1"></span><span class="ag-ring r2"></span>
        <span class="ag-core">
          <span class="ag-core-top"></span>
          <b class="ag-core-day">${new Date().toLocaleDateString('pt-BR', { day: 'numeric', timeZone: 'America/Fortaleza' })}</b>
          <small>${new Date().toLocaleDateString('pt-BR', { month: 'short', timeZone: 'America/Fortaleza' }).replace('.', '')}</small>
          <span class="ag-core-check"><svg viewBox="0 0 24 24"><path d="m6 12.5 4 4 8-9"/></svg></span>
        </span>
        <span class="orb-spin" style="--r:88px;--t:40s">
          <span class="orb-arm" style="--deg:-60deg"><span class="orb-up"><span class="ag-chip c1"><i data-icon="report"></i>Prova</span></span></span>
          <span class="orb-arm" style="--deg:30deg"><span class="orb-up"><span class="ag-chip c2"><i data-icon="users"></i>Tutoria</span></span></span>
          <span class="orb-arm" style="--deg:120deg"><span class="orb-up"><span class="ag-chip c3"><i data-icon="clock"></i>08h30</span></span></span>
          <span class="orb-arm" style="--deg:210deg"><span class="orb-up"><span class="ag-chip c4"><i data-icon="news"></i>Atividades</span></span></span>
        </span>
      </div>
      <p class="ag-kicker ag-in" style="--d:.55s"><i data-icon="calendar"></i>Polo Humberto de Campos</p>
      <h1 class="ag-words"><span style="--d:.7s">Agende</span> <span style="--d:.78s">sua</span> <span class="ap-grad" style="--d:.86s">prova</span> <span style="--d:.94s">ou</span> <span class="ap-grad" style="--d:1.02s">tutoria</span> <span style="--d:1.1s">presencial.</span></h1>
      <p class="ag-lead ag-in" style="--d:1.25s">O agendamento é obrigatório para as provas e a tutoria presencial dos cursos de graduação. Leva menos de um minuto.</p>
    </header>

    <section class="ag-card ag-wiz ag-rise" id="ag-box">
      <div class="ag-prog" id="ag-prog"></div>
      <div class="ag-stage" id="ag-stage" aria-live="polite"></div>
    </section>

    <section class="ag-mine" id="ag-mine" hidden></section>

    <section class="ag-polo ag-reveal">
      <h2>Polo Faveni HC</h2>
      <p>Informações de contato e localização</p>
      <div class="ag-info">
        <div><i data-icon="building"></i><span>Endereço do polo</span><strong>${AG.address}</strong></div>
        <div><i data-icon="phone"></i><span>WhatsApp de suporte</span><strong>${AG.phoneTxt}</strong></div>
        <div><i data-icon="user"></i><span>Gestora responsável</span><strong>${AG.manager}</strong></div>
      </div>
      <div class="ag-links">
        <a class="btn-dark" href="https://wa.me/${AG.phone}" target="_blank" rel="noopener">${WA_SVG}Falar com o suporte no WhatsApp</a>
        <a class="btn-soft" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(AG.address)}" target="_blank" rel="noopener"><i data-icon="external"></i>Ver no Google Maps</a>
      </div>
    </section>
  </div>`;
  paintIcons(view);
  const now = agNow();
  if (!agForm.month) agForm.month = now.date.slice(0, 7);
  agGo(agForm.step, 0);
  $('#ag-stage .ag-pane')?.classList.add('first'); // conteúdo da 1ª etapa entra depois do cartão
  // a animação de subida do cartão acontece só uma vez (não repete ao recolher)
  $('#ag-box').addEventListener('animationend', (e) => { if (e.target.id === 'ag-box' && e.animationName === 'agRise') e.target.classList.remove('ag-rise'); });
  // seção do polo aparece ao chegar nela
  const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.disconnect(); } }), { threshold: .2 });
  io.observe(view.querySelector('.ag-polo'));
  agMineLoad();
  agLoad(true).then(() => {
    if (agForm.date && !agDayOpen(agForm.kind, agForm.date)) { agForm.date = ''; agForm.shift = ''; }
    if (['data', 'turno'].includes(AG_STEPS[agForm.step].id)) agGo(agForm.step, 0);
  });
}

/* mostra a etapa n (dir: 1 avança, -1 volta, 0 sem animação de lado) */
/* Troca o conteúdo de um elemento animando a altura (o cartão cresce ou encolhe suavemente,
   e o que está abaixo dele acompanha, sem "pulo") */
function agMorph(el, render) {
  const h0 = el.offsetHeight;
  render();
  if (!h0 || reduceMotion() || el.closest('.expanded')) return;
  const h1 = el.offsetHeight;
  if (Math.abs(h1 - h0) < 2) return;
  clearTimeout(el._morph);
  el.style.transition = 'none'; el.style.height = h0 + 'px'; el.style.overflow = 'hidden';
  void el.offsetHeight;
  el.style.transition = 'height .6s cubic-bezier(.32, .72, 0, 1)';
  el.style.height = h1 + 'px';
  el._morph = setTimeout(() => { el.style.height = ''; el.style.transition = ''; el.style.overflow = ''; }, 650);
}

function agGo(n, dir = 1) {
  const stage = $('#ag-stage'); if (!stage) return;
  agForm.step = n;
  const st = AG_STEPS[n];
  $('#ag-prog').innerHTML = `
    <button type="button" class="ag-backbtn" data-back ${n === 0 ? 'disabled' : ''} aria-label="Voltar"><i data-icon="left"></i></button>
    <div class="ag-bars">${AG_STEPS.map((s, k) => `<span class="${k < n ? 'done' : k === n ? 'now' : ''}" style="--a:${s.c[0]};--b:${s.c[1]}"></span>`).join('')}</div>
    <span class="ag-count">${n + 1} de ${AG_STEPS.length}</span>
    <button type="button" class="ag-closebtn" data-close aria-label="Fechar"><i data-icon="x"></i></button>`;
  const sub = st.id === 'turno' && agForm.date ? agLongDate(agForm.date) : st.sub;
  agMorph(stage, () => { stage.innerHTML = `
    <div class="ag-pane step-${st.id} ${dir > 0 ? 'from-r' : dir < 0 ? 'from-l' : ''}" style="--a:${st.c[0]};--b:${st.c[1]}">
      <span class="ag-pane-ico"><i data-icon="${['report', 'user', 'building', 'calendar', 'clock', 'check'][n]}"></i></span>
      <h2>${st.title}</h2>
      ${sub ? `<p class="ag-pane-sub">${esc(sub)}</p>` : ''}
      <div class="ag-pane-body">${agStepHTML(st.id)}</div>
      <p class="ag-msg" id="ag-msg" role="alert"></p>
      ${['dados', 'revisao'].includes(st.id) ? `<button class="ag-submit" type="button" data-next>${st.id === 'revisao' ? 'Confirmar agendamento' : 'Continuar'}</button>` : ''}
    </div>`; });
  paintIcons($('#ag-box'));
  if (st.id === 'dados') {
    $('#ag-cpf').addEventListener('input', (e) => { e.target.value = cpfMask(e.target.value); agMsg(); });
    setTimeout(() => (agForm.name ? (agForm.cpf ? $('#ag-course') : $('#ag-cpf')) : $('#ag-name'))?.focus({ preventScroll: true }), 350);
  }
  const box = $('#ag-box');
  if (box.classList.contains('expanded')) box.scrollTo({ top: 0, behavior: dir ? 'smooth' : 'auto' });
  else if (dir && PHONE()) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
/* No celular e no tablet o cartão do agendamento se abre no próprio site (sem pop-up):
   ele fica na página, que rola normalmente — assim o aluno sobe e desce à vontade
   enquanto preenche, mesmo com o teclado aberto. O ✕ recolhe e volta para a etapa 1. */
function agExpand(on) {
  const box = $('#ag-box'); if (!box) return;
  if (on) {
    if (box.classList.contains('open') || !PHONE()) return; // no computador o cartão fica como está
    box.classList.remove('ag-rise');
    box.classList.add('open');
  } else {
    if (!box.classList.contains('open')) return;
    box.classList.remove('open');
    if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
window.addEventListener('hashchange', () => agExpand(false, true));

const agMsg = (t) => { const m = $('#ag-msg'); if (m) m.textContent = t || ''; };

function agStepHTML(id) {
  const now = agNow();
  if (id === 'tipo') return `<div class="ag-big2">${Object.entries(AG.kinds).map(([k, v]) => `
    <button type="button" class="ag-tile ${agForm.kind === k ? 'on' : ''}" data-kind="${k}" style="--a:${k === 'prova' ? '#60a5fa' : '#a78bfa'};--b:${k === 'prova' ? '#2563eb' : '#7c3aed'}">
      <span class="ag-tile-ico"><i data-icon="${k === 'prova' ? 'report' : 'users'}"></i></span>
      <strong>${v.short}<span class="ag-tile-long"> presencial</span></strong><small>${v.sub.replace(' · ', '<br>')}</small><em class="ag-tile-mini">${k === 'prova' ? '6 vagas/turno' : '2 vagas/turno'}</em><span class="ag-tile-go"><i data-icon="right"></i></span>
    </button>`).join('')}</div>`;
  if (id === 'dados') return `<div class="ag-grid">
    <label class="ag-field full"><span>Nome completo</span><input id="ag-name" autocomplete="name" maxlength="120" placeholder="Seu nome completo" value="${esc(agForm.name)}"></label>
    <label class="ag-field"><span>CPF</span><input id="ag-cpf" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" maxlength="14" value="${esc(agForm.cpf)}"></label>
    <label class="ag-field"><span>Curso</span><input id="ag-course" maxlength="80" placeholder="Ex.: Pedagogia" value="${esc(agForm.course)}"></label>
  </div>`;
  if (id === 'faculdade') return `<div class="ag-big4">${AG.colleges.map((c) => `
    <button type="button" class="ag-tile ag-sm ${agForm.college === c ? 'on' : ''}" data-college="${c}" style="--a:${AG_COLLEGE_COLORS[c][0]};--b:${AG_COLLEGE_COLORS[c][1]}">
      <strong>${c}</strong><span class="ag-tile-go"><i data-icon="right"></i></span>
    </button>`).join('')}</div>`;
  if (id === 'data') {
    const [y, m] = agForm.month.split('-').map(Number);
    const first = `${agForm.month}-01`, days = new Date(y, m, 0).getDate(), pad = dow(first);
    const minMonth = now.date.slice(0, 7), maxMonth = isoAdd(now.date, AG.maxDays).slice(0, 7);
    let cells = '';
    for (let i = 0; i < pad; i++) cells += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const iso = `${agForm.month}-${String(d).padStart(2, '0')}`;
      const open = agDayOpen(agForm.kind, iso), bl = iso >= now.date && agBlocked(iso, agForm.kind);
      cells += `<button type="button" class="ag-day ${iso === agForm.date ? 'on' : ''} ${iso === now.date ? 'today' : ''} ${bl ? 'blocked' : ''}" data-date="${iso}" ${open ? '' : 'disabled'} title="${bl ? esc('Bloqueado' + (bl.reason ? ': ' + bl.reason : '')) : ''}">${d}</button>`;
    }
    return `<div class="ag-cal">
      <div class="ag-cal-head">
        <button type="button" class="ag-nav" data-mv="-1" ${agForm.month <= minMonth ? 'disabled' : ''} aria-label="Mês anterior"><i data-icon="left"></i></button>
        <strong>${MESES_AG[m - 1]} ${y}</strong>
        <button type="button" class="ag-nav" data-mv="1" ${agForm.month >= maxMonth ? 'disabled' : ''} aria-label="Próximo mês"><i data-icon="right"></i></button>
      </div>
      <div class="ag-wk">${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((w) => `<span>${w}</span>`).join('')}</div>
      <div class="ag-days">${cells}</div>
      <p class="ag-legend"><span><i class="ok"></i>Com vagas</span><span><i></i>Sem atendimento ou lotado</span></p>
    </div>`;
  }
  if (id === 'turno') return `<div class="ag-big2">${['manha', 'tarde'].map((s) => {
    const st = agShiftState(agForm.kind, agForm.date, s), ok = typeof st === 'number';
    const note = st === 'off' ? 'Sem atendimento' : st === 'past' ? 'Já começou' : st === 'blocked' ? 'Bloqueado' : st === 'full' ? 'Lotado' : `${st} ${st === 1 ? 'vaga livre' : 'vagas livres'}`;
    const col = s === 'manha' ? ['#fbbf24', '#f97316'] : ['#f472b6', '#7c3aed'];
    return `<button type="button" class="ag-tile ${agForm.shift === s ? 'on' : ''}" data-shift="${s}" ${ok ? '' : 'disabled'} style="--a:${col[0]};--b:${col[1]}">
      <span class="ag-tile-ico"><i data-icon="${s === 'manha' ? 'sun' : 'clock'}"></i></span>
      <strong>${AG.shifts[s].label}</strong><small>Início às ${AG.shifts[s].time}</small><em>${note}</em><span class="ag-tile-go"><i data-icon="right"></i></span>
    </button>`;
  }).join('')}</div>`;
  if (id === 'revisao') {
    const k = AG.kinds[agForm.kind], s = AG.shifts[agForm.shift];
    const row = (lab, val, step) => `<div class="ag-rv"><span>${lab}</span><strong>${val}</strong><button type="button" data-goto="${step}">Alterar</button></div>`;
    return `<div class="ag-review">
      ${row('Tipo', k.label, 0)}
      ${row('Nome', esc(agForm.name), 1)}${row('CPF', esc(agForm.cpf), 1)}${row('Curso', esc(agForm.course), 1)}
      ${row('Faculdade', esc(agForm.college), 2)}
      ${row('Data', agLongDate(agForm.date), 3)}
      ${row('Turno', `${s.label} · início às ${s.time}`, 4)}
    </div>`;
  }
  return '';
}

/* cliques do assistente (um único ouvinte para todas as etapas) */
document.addEventListener('click', async (e) => {
  if (e.target.closest('.ag-backdrop')) { agExpand(false); return setTimeout(() => agGo(0, 0), 400); }
  const box = e.target.closest('.ag-wiz'); if (!box) return;
  const t = (sel) => e.target.closest(sel);
  const next = (n) => setTimeout(() => agGo(n, 1), 220); // pequena pausa para ver a escolha marcada
  if (t('[data-close]')) { agExpand(false); return setTimeout(() => agGo(0, 0), 400); }
  if (t('[data-back]')) return agGo(Math.max(0, agForm.step - 1), -1);
  if (t('[data-goto]')) return agGo(+t('[data-goto]').dataset.goto, -1);
  const k = t('[data-kind]');
  if (k) {
    if (agForm.kind !== k.dataset.kind) { agForm.date = ''; agForm.shift = ''; }
    agForm.kind = k.dataset.kind;
    box.querySelectorAll('[data-kind]').forEach((b) => b.classList.toggle('on', b === k));
    agExpand(true);
    return next(1);
  }
  const c = t('[data-college]');
  if (c) { agForm.college = c.dataset.college; box.querySelectorAll('[data-college]').forEach((b) => b.classList.toggle('on', b === c)); return next(3); }
  const mv = t('[data-mv]');
  if (mv) { const [y, m] = agForm.month.split('-').map(Number); const d = new Date(y, m - 1 + +mv.dataset.mv, 1); agForm.month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return agGo(3, 0); }
  const day = t('[data-date]');
  if (day && !day.disabled) {
    agForm.date = day.dataset.date;
    box.querySelectorAll('[data-date]').forEach((b) => b.classList.toggle('on', b === day));
    if (typeof agShiftState(agForm.kind, agForm.date, agForm.shift) !== 'number') agForm.shift = '';
    return next(4);
  }
  const sh = t('[data-shift]');
  if (sh && !sh.disabled) { agForm.shift = sh.dataset.shift; box.querySelectorAll('[data-shift]').forEach((b) => b.classList.toggle('on', b === sh)); return next(5); }
  if (!t('[data-next]')) return;

  if (AG_STEPS[agForm.step].id === 'dados') {
    agForm.name = $('#ag-name').value.trim().replace(/\s+/g, ' ');
    agForm.cpf = $('#ag-cpf').value; agForm.course = $('#ag-course').value.trim();
    if (agForm.name.split(' ').length < 2) { agMsg('Digite o seu nome completo.'); return $('#ag-name').focus(); }
    if (!cpfOk(agForm.cpf)) { agMsg('CPF inválido. Confira os números.'); return $('#ag-cpf').focus(); }
    if (agForm.course.length < 2) { agMsg('Digite o seu curso.'); return $('#ag-course').focus(); }
    return agGo(2, 1);
  }
  // revisão: confirmar
  const go = t('[data-next]'); go.disabled = true; go.textContent = 'Agendando…';
  const { data, error } = await sb.rpc('book_appointment', { p_kind: agForm.kind, p_name: agForm.name, p_cpf: cpfDigits(agForm.cpf), p_course: agForm.course, p_college: agForm.college, p_date: agForm.date, p_shift: agForm.shift });
  go.disabled = false; go.textContent = 'Confirmar agendamento';
  if (error) {
    agMsg(error.message || 'Não foi possível agendar. Tente de novo.');
    await agLoad(true);
    if (/lotar|bloquead|turno de hoje/i.test(error.message)) setTimeout(() => agGo(/turno/i.test(error.message) ? 4 : 3, -1), 1600);
    return;
  }
  const a = { kind: agForm.kind, name: agForm.name, cpf: cpfMask(agForm.cpf), course: agForm.course, college: agForm.college, date: agForm.date, shift: agForm.shift, ...(data?.[0] || {}) };
  // limpa tudo (nos computadores do polo, o próximo aluno não vê os dados do anterior)
  Object.assign(agForm, { kind: '', name: '', cpf: '', course: '', college: '', date: '', shift: '', step: 0 });
  agData.loaded = 0;
  $('#ag-prog').innerHTML = '';
  agSuccess(a);
  agMineLoad(); // o agendamento novo já aparece em "Meus agendamentos"
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.closest?.('.ag-wiz input')) { e.preventDefault(); $('.ag-wiz [data-next]')?.click(); }
});

function agSuccess(a) {
  const k = AG.kinds[a.kind], s = AG.shifts[a.shift];
  const box = $('#ag-box');
  agMorph(box, () => { box.innerHTML = `
    <div class="ag-done">
      <button type="button" class="ag-done-x" id="ag-done-x" aria-label="Fechar"><i data-icon="x"></i></button>
      <span class="ag-check"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="m15 27 7 7 15-16"/></svg></span>
      <h2>Agendamento recebido!</h2>
      <p>Sua vaga está reservada. O polo vai conferir e confirmar o seu agendamento.</p>
      <div class="ag-ticket">
        <div class="ag-ticket-top"><span>${k.label}</span><strong>${new Date(a.date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</strong><em>${s.label} · início às ${s.time}</em></div>
        <dl>
          <div><dt>Nome</dt><dd>${esc(a.name)}</dd></div>
          <div><dt>CPF</dt><dd>${esc(a.cpf)}</dd></div>
          <div><dt>Curso</dt><dd>${esc(a.course)}</dd></div>
          <div><dt>Faculdade</dt><dd>${esc(a.college)}</dd></div>
        </dl>
      </div>
      <div class="ag-done-actions">
        <button class="btn-soft" type="button" id="ag-home">Voltar ao início</button>
      </div>
    </div>`; });
  paintIcons(box);
  if (box.classList.contains('expanded')) box.scrollTo({ top: 0, behavior: 'smooth' }); else box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  // ✕: fecha o comprovante e o agendamento volta para a etapa 1
  $('#ag-done-x').addEventListener('click', () => { agExpand(false); setTimeout(() => { if ((location.hash || '').slice(1) === 'agendar') route(); }, 400); });
  // Voltar ao início: vai para a página inicial do site
  $('#ag-home').addEventListener('click', () => { agExpand(false, true); location.hash = '#dashboard'; });
}

/* ---------- Meus agendamentos (aluno logado) ----------
   Lista os agendamentos do aluno com a situação de cada um. Cada um some daqui
   10 dias depois da data (supabase/14-meus-agendamentos.sql). */
const AM_ST = {
  pendente: ['Aguardando confirmação', 'clock'], confirmado: ['Confirmado', 'check'],
  compareceu: ['Realizado', 'check'], faltou: ['Não compareceu', 'x'], cancelado: ['Cancelado', 'x'],
};
let agMineId = 0;
function agRel(iso) {
  const n = Math.round((new Date(iso + 'T12:00:00') - new Date(agNow().date + 'T12:00:00')) / 864e5);
  return n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : n === -1 ? 'Ontem' : n > 0 ? `Em ${n} dias` : `Há ${-n} dias`;
}
async function agMineLoad() {
  const box = $('#ag-mine'); if (!box) return;
  if (!auth.user || !sb) { box.hidden = true; return; }
  const id = ++agMineId;
  const { data, error } = await sb.rpc('my_appointments');
  if (id !== agMineId || !$('#ag-mine')) return; // a página mudou enquanto carregava
  if (error) { console.warn('Meus agendamentos:', error.message); box.hidden = true; return; }
  const today = agNow().date;
  const ativo = (a) => a.date >= today && (a.status === 'pendente' || a.status === 'confirmado');
  // os próximos primeiro (do mais perto ao mais longe), depois os que já passaram ou foram cancelados
  const list = [...(data || [])].sort((x, y) => (ativo(y) - ativo(x)) || (ativo(x) ? (x.date + x.shift).localeCompare(y.date + y.shift) : (y.date + y.shift).localeCompare(x.date + x.shift)));
  if (!list.length) { box.hidden = true; box.innerHTML = ''; return; }
  const prox = list.filter(ativo).length;
  box.innerHTML = `
    <div class="am-head">
      <div><h2>Meus agendamentos</h2><p>${prox ? `${prox} ${prox === 1 ? 'agendamento por vir' : 'agendamentos por vir'}` : 'Nenhum agendamento por vir'}</p></div>
      <span class="am-note"><i data-icon="clock"></i>Ficam aqui até 10 dias depois da data</span>
    </div>
    <div class="am-list">${list.map((a, k) => {
      const d = new Date(a.date + 'T12:00:00'), [lab, ico] = AM_ST[a.status] || [a.status, 'clock'];
      const step = a.status === 'compareceu' ? 3 : a.status === 'confirmado' ? 2 : a.status === 'pendente' ? 1 : 0;
      return `
      <article class="am-item s-${a.status} ${ativo(a) ? 'next' : 'past'}" style="--i:${k};--a:${a.kind === 'prova' ? '#60a5fa' : '#a78bfa'};--b:${a.kind === 'prova' ? '#2563eb' : '#7c3aed'}">
        <span class="am-date"><small>${AG_WD[d.getDay()]}</small><b>${d.getDate()}</b><small>${AG_MS[d.getMonth()]}</small></span>
        <div class="am-info">
          <div class="am-top">
            <strong>${AG.kinds[a.kind].label}</strong>
            <span class="am-st"><i data-icon="${ico}"></i>${lab}</span>
          </div>
          <p class="am-sub"><span><i data-icon="${a.shift === 'manha' ? 'sun' : 'clock'}"></i>${AG.shifts[a.shift].label} · ${AG.shifts[a.shift].time}</span><span class="am-rel">${agRel(a.date)}</span></p>
          ${step ? `<div class="am-track" aria-label="Andamento">
            ${['Recebido', 'Confirmado', 'Realizado'].map((t, n) => `<span class="${n < step ? 'on' : ''} ${n === step - 1 ? 'now' : ''}"><i></i>${t}</span>`).join('')}
          </div>` : ''}
        </div>
      </article>`;
    }).join('')}</div>`;
  box.hidden = false;
  paintIcons(box);
}

/* ---------- painel dos administradores ---------- */
const agAdm = { list: [], blocked: [], photos: {}, tab: 'agendados', f: { range: 'hoje', d1: '', d2: '', kind: '', shift: '', q: '' }, day: '' };
const AG_WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const AG_MS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const agDayLong = (iso) => { const t = new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
/* período em uso: datas escolhidas à mão ou o atalho (hoje, 7, 14, 30 dias, tudo) */
function agRange() {
  const f = agAdm.f, now = agNow().date;
  if (f.d1 || f.d2) return [f.d1 || '0000-01-01', f.d2 || '9999-12-31'];
  if (f.range === 'hoje') return [now, now];
  if (f.range === 'tudo') return ['0000-01-01', '9999-12-31'];
  return [now, isoAdd(now, +f.range - 1)];
}

function renderAgendaAdmin(view) {
  waitAuth(view, async () => {
    if (!isAdmin()) return adminOnly(view, 'Agendamentos');
    // sempre que o painel abre, começa em "Hoje", sem filtros
    Object.assign(agAdm, { list: [], tab: 'agendados', day: '', f: { range: 'hoje', d1: '', d2: '', kind: '', shift: '', q: '' } });
    const now = agNow().date, m1 = now.slice(0, 8) + '01';
    const mEnd = isoAdd(isoAdd(m1, 32).slice(0, 8) + '01', -1);
    view.innerHTML = `
    <div class="wrap ag-adm">
      <a class="ag-back" href="#agendar"><i data-icon="left"></i>Página de agendamento</a>
      <header class="aa-head">
        <div><p class="page-kicker">Painel</p><h1 class="page-title">Agendamentos.</h1></div>
        <div class="aa-head-btns">
          <button class="btn-soft" type="button" id="f-reload" title="Atualizar"><i data-icon="refresh"></i><span>Atualizar</span></button>
          <button class="btn-dark" type="button" id="rp-open" title="Relatório PDF"><i data-icon="report"></i><span>Relatório PDF</span></button>
        </div>
      </header>

      <div class="aa-kpis" id="aa-kpis"></div>

      <section class="aa-bar" id="aa-bar">
        <div class="aa-bar-top">
          <label class="us-search aa-search"><i data-icon="search"></i><input type="search" data-f="q" placeholder="Buscar aluno ou CPF"></label>
          <button class="aa-fbtn" type="button" id="aa-fbtn" aria-expanded="false"><i data-icon="settings"></i><span id="aa-fsum">Filtros</span><i class="aa-chev" data-icon="chevron"></i></button>
        </div>
        <div class="aa-filters">
        <div class="aa-seg" id="aa-range" role="tablist">${[['hoje', 'Hoje'], ['7', '7 dias'], ['14', '14 dias'], ['30', '30 dias'], ['tudo', 'Tudo']].map(([k, t]) => `<button type="button" data-range="${k}" class="${agAdm.f.range === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        <div class="aa-seg" id="aa-kind">${[['', 'Todos'], ['prova', 'Provas'], ['tutoria', 'Tutorias']].map(([k, t]) => `<button type="button" data-kindf="${k}" class="${agAdm.f.kind === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        <details class="aa-more">
          <summary><i data-icon="calendar"></i>Datas</summary>
          <div class="aa-more-box">
            <label class="ag-field"><span>De</span><input type="date" data-f="d1"></label>
            <label class="ag-field"><span>Até</span><input type="date" data-f="d2"></label>
            <label class="ag-field"><span>Turno</span><select data-f="shift"><option value="">Todos</option><option value="manha">Manhã</option><option value="tarde">Tarde</option></select></label>
            <button class="btn-soft" type="button" id="f-clear">Limpar filtros</button>
          </div>
        </details>
        </div>
      </section>

      <div class="aa-grid">
        <section class="ag-panel aa-agenda aa-fold folded">
          <button class="aa-fold-head" type="button" aria-expanded="false"><span class="aa-fold-ico c-g"><i data-icon="calendar"></i></span><span class="aa-fold-txt"><strong>Vagas por dia</strong><small id="aa-fold-vagas"></small></span><i class="aa-chev" data-icon="chevron"></i></button>
          <div class="aa-fold-body">
          <div class="aa-title"><h3><i data-icon="calendar"></i>Vagas por dia</h3><span class="aa-legend"><i class="l-free"></i>livre <i class="l-mid"></i>enchendo <i class="l-full"></i>lotado</span></div>
          <p class="ag-desc">Toque em um dia para ver só os alunos dele.</p>
          <div class="aa-days" id="ag-slots"></div>
          </div>
        </section>

        <section class="ag-panel aa-side aa-fold folded">
          <button class="aa-fold-head" type="button" aria-expanded="false"><span class="aa-fold-ico c-r"><i data-icon="lock"></i></span><span class="aa-fold-txt"><strong>Datas bloqueadas</strong><small id="aa-fold-bl"></small></span><i class="aa-chev" data-icon="chevron"></i></button>
          <div class="aa-fold-body">
          <h3><i data-icon="lock"></i>Datas bloqueadas</h3>
          <p class="ag-desc">Feriados ou fechamento do polo: o site não aceita agendamentos nesses dias.</p>
          <div class="aa-block-form">
            <label class="ag-field full"><span>Data</span><input type="date" id="bl-d" min="${now}"></label>
            <label class="ag-field"><span>Para</span><select id="bl-s"><option value="todos">Tudo</option><option value="prova">Só provas</option><option value="tutoria">Só tutorias</option></select></label>
            <label class="ag-field"><span>Turno</span><select id="bl-t"><option value="dia">Dia inteiro</option><option value="manha">Só manhã</option><option value="tarde">Só tarde</option></select></label>
            <label class="ag-field full"><span>Motivo (opcional)</span><input id="bl-r" maxlength="80" placeholder="Ex.: Feriado municipal"></label>
            <button class="btn-dark full" type="button" id="bl-go"><i data-icon="lock"></i>Bloquear data</button>
          </div>
          <div class="ag-blocks" id="ag-blocks"></div>
          </div>
        </section>
      </div>

      <section class="ag-panel ag-list-panel">
        <div class="aa-list-head">
          <div class="ag-tabs" id="ag-tabs"></div>
          <span class="aa-dayfilter" id="aa-dayfilter"></span>
        </div>
        <div class="ag-list" id="ag-list"><p class="me-loading">Carregando agendamentos…</p></div>
      </section>

      <dialog class="aa-dlg" id="rp-dlg">
        <form method="dialog" class="aa-dlg-card">
          <h3><i data-icon="report"></i>Relatório em PDF</h3>
          <p class="ag-desc">Gera uma lista para imprimir ou salvar em PDF, com os totais do período.</p>
          <label class="ag-field"><span>Início</span><input type="date" id="rp-d1" value="${m1}"></label>
          <label class="ag-field"><span>Fim</span><input type="date" id="rp-d2" value="${mEnd}"></label>
          <label class="ag-field"><span>Tipo</span><select id="rp-k"><option value="">Provas e tutorias</option><option value="prova">Só provas</option><option value="tutoria">Só tutorias</option></select></label>
          <div class="aa-dlg-btns"><button class="btn-soft" value="cancel">Cancelar</button><button class="btn-dark" type="button" id="rp-go"><i data-icon="report"></i>Gerar PDF</button></div>
        </form>
      </dialog>
    </div>`;
    paintIcons(view);
    const redraw = () => agDraw();
    view.querySelectorAll('[data-f]').forEach((el) => { el.value = agAdm.f[el.dataset.f] || ''; el.addEventListener('input', () => { agAdm.f[el.dataset.f] = el.value; redraw(); }); });
    $('#aa-range').addEventListener('click', (e) => { const b = e.target.closest('[data-range]'); if (!b) return; agAdm.f.range = b.dataset.range; agAdm.f.d1 = agAdm.f.d2 = ''; agAdm.day = ''; view.querySelectorAll('[data-f="d1"],[data-f="d2"]').forEach((x) => { x.value = ''; }); view.querySelectorAll('[data-range]').forEach((x) => x.classList.toggle('on', x === b)); redraw(); });
    $('#aa-kind').addEventListener('click', (e) => { const b = e.target.closest('[data-kindf]'); if (!b) return; agAdm.f.kind = b.dataset.kindf; view.querySelectorAll('[data-kindf]').forEach((x) => x.classList.toggle('on', x === b)); redraw(); });
    $('#f-clear').addEventListener('click', () => { Object.assign(agAdm.f, { d1: '', d2: '', shift: '', q: '' }); agAdm.day = ''; view.querySelectorAll('[data-f]').forEach((el) => { el.value = ''; }); redraw(); });
    $('#aa-fbtn').addEventListener('click', () => { const on = $('#aa-bar').classList.toggle('open'); $('#aa-fbtn').setAttribute('aria-expanded', on); });
    view.querySelectorAll('.aa-fold-head').forEach((b) => b.addEventListener('click', () => { const on = !b.parentElement.classList.toggle('folded'); b.setAttribute('aria-expanded', on); }));
    $('#f-reload').addEventListener('click', () => agReload().then(() => toast('Atualizado')));
    $('#ag-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { agAdm.tab = b.dataset.tab; redraw(); } });
    $('#ag-slots').addEventListener('click', (e) => { const d = e.target.closest('[data-day]'); if (!d) return; agAdm.day = agAdm.day === d.dataset.day ? '' : d.dataset.day; redraw(); if (agAdm.day && PHONE()) $('#ag-list').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('#aa-dayfilter').addEventListener('click', (e) => { if (e.target.closest('[data-clearday]')) { agAdm.day = ''; redraw(); } });
    $('#ag-list').addEventListener('click', agAction);
    $('#ag-blocks').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-unblock]'); if (!b) return;
      const [date, scope, shift] = b.dataset.unblock.split('|');
      let q = sb.from('blocked_dates').delete().eq('date', date).eq('scope', scope);
      if (shift) q = q.eq('shift', shift);
      const { error } = await q;
      if (error) return toast(authError(error));
      toast(shift && shift !== 'dia' ? 'Turno desbloqueado' : 'Data desbloqueada'); agReload();
    });
    $('#bl-go').addEventListener('click', async () => {
      const date = $('#bl-d').value, scope = $('#bl-s').value, shift = $('#bl-t').value, reason = $('#bl-r').value.trim();
      if (!date) return toast('Escolha a data para bloquear.');
      const row = { date, scope, reason }; if (shift !== 'dia') row.shift = shift; // dia inteiro funciona mesmo sem o script 41
      const { error } = await sb.from('blocked_dates').insert(row);
      if (error) return toast(/duplicate/i.test(error.message) ? (shift === 'dia' ? 'Essa data já está bloqueada.' : 'Esse turno já está bloqueado.') : /shift/i.test(error.message) ? 'Falta rodar o script 41 no Supabase para bloquear por turno.' : authError(error));
      const busy = agAdm.list.filter((a) => a.date === date && agActive(a) && (scope === 'todos' || a.kind === scope) && (shift === 'dia' || a.shift === shift)).length;
      const what = shift === 'dia' ? 'Data bloqueada' : `${AG.shifts[shift].label} bloqueada`;
      toast(busy ? `${what}. Atenção: ${busy} agendamento(s) já marcados${shift === 'dia' ? ' nesse dia' : ' nesse turno'}.` : what);
      $('#bl-d').value = ''; $('#bl-r').value = ''; $('#bl-t').value = 'dia'; agReload();
    });
    $('#rp-open').addEventListener('click', () => $('#rp-dlg').showModal());
    $('#rp-go').addEventListener('click', () => { $('#rp-dlg').close(); agReport($('#rp-d1').value, $('#rp-d2').value, $('#rp-k').value); });
    agReload();
  });
}
async function agReload() {
  const [a, b] = await Promise.all([
    sb.from('appointments').select('*').order('date').order('shift').order('created_at'),
    sb.from('blocked_dates').select('*').order('date'),
  ]);
  if (a.error) { $('#ag-list') && ($('#ag-list').innerHTML = `<p class="me-loading">${esc(authError(a.error))}</p>`); return; }
  const first = !agAdm.list.length;
  agAdm.list = a.data || []; agAdm.blocked = b.data || [];
  // fotos de perfil de quem agendou logado (administradores leem os perfis)
  const ids = [...new Set(agAdm.list.map((x) => x.user_id).filter(Boolean))];
  if (ids.length) {
    const { data: ps } = await sb.from('profiles').select('id, avatar_url, avatar_focus').in('id', ids);
    agAdm.photos = Object.fromEntries((ps || []).filter((p) => p.avatar_url).map((p) => [p.id, p]));
  }
  if (first && agAdm.tab === 'agendados' && agAdm.list.some((x) => x.status === 'pendente')) agAdm.tab = 'aguardando';
  agDraw();
}
const agTabOf = (a) => (a.status === 'pendente' ? 'aguardando' : a.status === 'confirmado' ? 'agendados' : a.status === 'cancelado' ? 'cancelados' : 'realizados');
/* alunos de uma aba, com os filtros: "Agendados" segue o período escolhido; "Realizados" e
   "Cancelados" mostram também os dias passados (a não ser que um dia ou datas estejam escolhidos).
   Cada aba é contada com a sua própria regra, então os números batem com o que aparece ao abri-la. */
function agFiltered(tab = agAdm.tab) {
  const f = agAdm.f, q = fold(f.q.trim()), qd = cpfDigits(f.q);
  const [d1, d2] = agAdm.day ? [agAdm.day, agAdm.day] : agRange();
  const todasAsDatas = tab !== 'agendados' && !agAdm.day && !f.d1 && !f.d2; // "Aguardando" mostra todos os que faltam confirmar
  return agAdm.list.filter((a) => agTabOf(a) === tab && (todasAsDatas ? true : a.date >= d1 && a.date <= d2)
    && (!f.kind || a.kind === f.kind) && (!f.shift || a.shift === f.shift)
    && (!q || fold(a.name).includes(q) || (qd.length >= 3 && a.cpf.includes(qd))));
}
function agDraw() {
  if (!$('#ag-list')) return;
  const now = agNow().date;
  const used = (d, k, s) => agAdm.list.filter((a) => a.date === d && a.kind === k && a.shift === s && a.status !== 'cancelado').length;

  // números do topo
  const conf = agAdm.list.filter(agActive);
  const pres = agAdm.list.filter((a) => a.status === 'compareceu').length, falt = agAdm.list.filter((a) => a.status === 'faltou').length;
  const kpi = (ico, c, n, t, s, sh) => `<div class="aa-kpi" style="--a:${c[0]};--b:${c[1]}"><span class="aa-kpi-ico"><i data-icon="${ico}"></i></span><b>${n}</b><span data-sh="${sh || t}">${t}</span>${s ? `<small>${s}</small>` : ''}</div>`;
  $('#aa-kpis').innerHTML =
    kpi('calendar', ['#34d399', '#059669'], conf.filter((a) => a.date === now).length, 'Hoje', agDayLong(now)) +
    kpi('clock', ['#60a5fa', '#2563eb'], conf.filter((a) => a.date > now && a.date <= isoAdd(now, 7)).length, 'Próximos 7 dias', 'agendados', '7 dias') +
    kpi('users', ['#a78bfa', '#7c3aed'], conf.filter((a) => a.date >= now).length, 'Agendados', `${conf.filter((a) => a.date >= now && a.kind === 'prova').length} provas · ${conf.filter((a) => a.date >= now && a.kind === 'tutoria').length} tutorias`, 'Marcados') +
    kpi('check', ['#fbbf24', '#f97316'], pres + falt ? Math.round((pres / (pres + falt)) * 100) + '%' : '—', 'Presença', `${pres} vieram · ${falt} faltaram`);

  // agenda de vagas: um dia por linha, com provas e tutorias lado a lado
  const [r1, r2raw] = agAdm.f.d1 || agAdm.f.d2 ? agRange() : agAdm.f.range === 'tudo' ? [now, isoAdd(now, 60)] : agRange();
  const r2 = r2raw > isoAdd(r1, 90) ? isoAdd(r1, 90) : r2raw;
  const kinds = agAdm.f.kind ? [agAdm.f.kind] : ['prova', 'tutoria'];
  const days = [];
  for (let d = r1 < now && !agAdm.f.d1 ? now : r1; d <= r2 && days.length < 90; d = isoAdd(d, 1)) {
    if (!kinds.some((k) => AG.kinds[k].days[dow(d)])) continue;
    days.push(d);
  }
  const bar = (u, c) => { const p = u / c; return `<span class="aa-meter ${u >= c ? 'full' : p >= .5 ? 'mid' : ''}"><i style="--p:${Math.min(1, p)}"></i></span><b>${u}/${c}</b>`; };
  $('#ag-slots').innerHTML = days.length ? days.map((d) => {
    const dd = new Date(d + 'T12:00:00');
    const bl = (agAdm.blocked || []).filter((b) => b.date === d);
    const cols = kinds.map((k) => {
      const shifts = AG.kinds[k].days[dow(d)];
      const kbs = bl.filter((b) => b.scope === 'todos' || b.scope === k);
      const kb = kbs.find((b) => blShift(b) === 'dia');
      const sb_ = (s) => kbs.find((b) => blShift(b) === s);
      if (!shifts) return `<div class="aa-k off"><span class="ag-tag t-${k}">${AG.kinds[k].short}</span><em>Sem atendimento</em></div>`;
      if (kb) return `<div class="aa-k off"><span class="ag-tag t-${k}">${AG.kinds[k].short}</span><em><i data-icon="lock"></i>Bloqueado${kb.reason ? ' · ' + esc(kb.reason) : ''}</em></div>`;
      return `<div class="aa-k"><span class="ag-tag t-${k}">${AG.kinds[k].short}</span>${shifts.map((s) => sb_(s) ? `<span class="aa-s locked"><span>${AG.shifts[s].label}</span><em><i data-icon="lock"></i>Bloqueado${sb_(s).reason ? ' · ' + esc(sb_(s).reason) : ''}</em><b>${used(d, k, s)}/${AG.kinds[k].cap}</b></span>` : `<span class="aa-s"><span>${AG.shifts[s].label}</span>${bar(used(d, k, s), AG.kinds[k].cap)}</span>`).join('')}</div>`;
    }).join('');
    return `<button type="button" class="aa-day ${d === now ? 'today' : ''} ${agAdm.day === d ? 'on' : ''}" data-day="${d}">
      <span class="aa-date"><small>${AG_WD[dd.getDay()]}</small><b>${dd.getDate()}</b><small>${AG_MS[dd.getMonth()]}</small></span>
      <span class="aa-cols">${cols}</span></button>`;
  }).join('') : '<p class="ag-desc">Nenhum dia com atendimento nesse período.</p>';

  // celular/tablet: o botão "Filtros" e as seções recolhidas dizem o que está escolhido
  const f = agAdm.f, rl = { hoje: 'Hoje', 7: '7 dias', 14: '14 dias', 30: '30 dias', tudo: 'Tudo' };
  const extra = [f.d1 || f.d2, f.shift].filter(Boolean).length;
  $('#aa-fsum').textContent = (f.d1 || f.d2 ? 'Datas' : rl[f.range]) + (f.kind ? ` · ${f.kind === 'prova' ? 'Provas' : 'Tutorias'}` : '') + (extra ? ` · +${extra}` : '');
  const lot = days.filter((d) => kinds.some((k) => { const sh = AG.kinds[k].days[dow(d)]; return sh && sh.some((s) => used(d, k, s) >= AG.kinds[k].cap); })).length;
  $('#aa-fold-vagas').textContent = days.length ? `${days.length} ${days.length === 1 ? 'dia' : 'dias'} no período${lot ? ` · ${lot} com turno lotado` : ''}` : 'Nenhum dia no período';
  const nbl = (agAdm.blocked || []).filter((b) => b.date >= now).length;
  $('#aa-fold-bl').textContent = nbl ? `${nbl} ${nbl === 1 ? 'data bloqueada' : 'datas bloqueadas'}` : 'Nenhuma data bloqueada';

  $('#ag-blocks').innerHTML = (agAdm.blocked || []).filter((b) => b.date >= now).map((b) => {
    const dd = new Date(b.date + 'T12:00:00');
    return `<div class="ag-block"><span class="aa-date sm"><small>${AG_WD[dd.getDay()]}</small><b>${dd.getDate()}</b><small>${AG_MS[dd.getMonth()]}</small></span>
    <span class="aa-bl-txt"><strong>${b.scope === 'todos' ? (blShift(b) === 'dia' ? 'Tudo bloqueado' : 'Tudo') : b.scope === 'prova' ? 'Só provas' : 'Só tutorias'}${blShift(b) === 'dia' ? '' : ` · ${AG.shifts[blShift(b)].label}`}</strong><em>${esc(b.reason || 'Sem motivo informado')}</em></span>
    <button class="icon-btn" type="button" data-unblock="${b.date}|${b.scope}${b.shift ? '|' + b.shift : ''}" title="Desbloquear"><i data-icon="trash"></i></button></div>`;
  }).join('') || '<p class="ag-desc">Nenhuma data bloqueada.</p>';

  // lista de alunos, agrupada por dia
  const count = (t) => agFiltered(t).length;
  $('#ag-tabs').innerHTML = [['aguardando', 'Aguardando'], ['agendados', 'Agendados'], ['realizados', 'Realizados'], ['cancelados', 'Cancelados']].map(([t, l]) => `<button type="button" data-tab="${t}" class="${agAdm.tab === t ? 'on' : ''} ${t === 'aguardando' && count(t) ? 'hot' : ''}">${l} <b>${count(t)}</b></button>`).join('');
  $('#aa-dayfilter').innerHTML = agAdm.day ? `<span class="aa-chip">${agDayLong(agAdm.day)}<button type="button" data-clearday aria-label="Ver todos os dias"><i data-icon="x"></i></button></span>` : '';
  const list = agFiltered(agAdm.tab);
  if (agAdm.tab === 'realizados' || agAdm.tab === 'cancelados') list.reverse();
  const groups = [];
  list.forEach((a) => { const g = groups.at(-1); if (g && g.date === a.date) g.items.push(a); else groups.push({ date: a.date, items: [a] }); });
  $('#ag-list').innerHTML = groups.length ? groups.map((g) => `
    <div class="aa-group">
      <h4 class="aa-gh"><span>${agDayLong(g.date)}${g.date === now ? ' · <b>hoje</b>' : ''}</span><small>${g.items.length} ${g.items.length === 1 ? 'aluno' : 'alunos'}</small></h4>
      ${g.items.map((a) => `
      <div class="aa-row ${a.user_id ? 'reg' : 'guest'}" data-id="${a.id}">
        <span class="aa-av" style="--a:${a.kind === 'prova' ? '#60a5fa' : '#a78bfa'};--b:${a.kind === 'prova' ? '#2563eb' : '#7c3aed'}">${agAdm.photos[a.user_id] ? `<img src="${esc(imgUrl(agAdm.photos[a.user_id].avatar_url))}" alt=""${objPos(agAdm.photos[a.user_id].avatar_focus)}>` : esc(initials(a.name))}${a.user_id ? '<i class="aa-av-badge" title="Aluno com cadastro no site"><i data-icon="check"></i></i>' : ''}</span>
        <span class="aa-who"><strong>${esc(a.name)}${a.user_id ? '<span class="aa-acc reg"><i data-icon="user"></i>Cadastrado</span>' : '<span class="aa-acc guest">Sem cadastro</span>'}</strong><small>${esc(a.course)} · ${esc(a.college)}<span class="aa-cpf"> · CPF ${cpfMask(a.cpf)}</span></small></span>
        <span class="aa-when"><span class="ag-tag t-${a.kind}">${AG.kinds[a.kind].short}</span><span class="aa-time"><i data-icon="${a.shift === 'manha' ? 'sun' : 'clock'}"></i>${AG.shifts[a.shift].label} · ${AG.shifts[a.shift].time}</span></span>
        <span class="ag-st s-${a.status}">${AG_STATUS[a.status]}</span>
        <span class="ag-acts">
          ${a.status === 'pendente' ? `
            <button class="aa-btn ok" data-ag="confirmar" title="Confirmar e avisar o aluno"><i data-icon="check"></i><span>Confirmar</span></button>` : a.status === 'confirmado' ? `
            <button class="aa-btn ok" data-ag="compareceu" title="Compareceu"><i data-icon="check"></i><span>Veio</span></button>
            <button class="aa-btn no" data-ag="faltou" title="Não compareceu"><i data-icon="x"></i><span>Faltou</span></button>` : `
            <button class="btn-soft sm" data-ag="desfazer"><i data-icon="left"></i>Desfazer</button>`}
          <span class="aa-sec">
            ${agActive(a) ? `
            <button class="icon-btn neutral" data-ag="remarcar" title="Remarcar"><i data-icon="calendar"></i><span class="aa-lbl">Remarcar</span></button>
            <button class="icon-btn" data-ag="cancelar" title="Cancelar agendamento"><i data-icon="trash"></i><span class="aa-lbl">Cancelar</span></button>` : ''}
            ${a.status === 'cancelado' ? `<button class="icon-btn" data-ag="excluir" title="Excluir de vez (ex.: agendamento de teste)"><i data-icon="trash"></i><span class="aa-lbl">Excluir</span></button>` : ''}
            ${a.history?.length ? `<button class="icon-btn neutral" data-ag="hist" title="Histórico"><i data-icon="clock"></i><span class="aa-lbl">Histórico</span></button>` : ''}
          </span>
          <button class="icon-btn neutral aa-dots" type="button" data-more aria-expanded="false" title="Mais opções"><i data-icon="more"></i></button>
        </span>
        <span class="aa-extra"><span>CPF <b>${cpfMask(a.cpf)}</b></span><span>${a.user_id ? 'Com cadastro no site' : 'Sem cadastro no site'}</span></span>
      </div>`).join('')}
    </div>`).join('') : (agAdm.tab === 'aguardando' ? `<p class="us-empty">Nenhum agendamento esperando confirmação${agAdm.day ? ' nesse dia' : ''}.</p>` : `<p class="us-empty">Nenhum agendamento ${agAdm.tab === 'agendados' ? 'marcado' : agAdm.tab === 'realizados' ? 'realizado' : 'cancelado'} ${agAdm.day ? 'nesse dia' : 'nesse período'}.</p>`);
  paintIcons($('.ag-adm'));
}
async function agUpdate(a, patch, note) {
  const history = [...(a.history || []), { em: new Date().toISOString(), por: meName(), ...note }];
  const { error } = await sb.from('appointments').update({ ...patch, history }).eq('id', a.id);
  if (error) { toast(authError(error)); return false; }
  Object.assign(a, patch, { history }); agDraw(); window.pdKick?.(); return true; // atualiza a pílula do setor pedagógico
}
/* manda o aviso para o celular do aluno e conta no toast se chegou */
async function agAvisar(a, tipo, txt) {
  toast(txt);
  const r = await pushNotifyAppointment(a.id, tipo);
  if (!r) return;
  if (r.enviados) toast(`${txt} · aviso enviado para o celular`);
  else if (tipo === 'confirmado') toast(`${txt} · ${r.conta ? 'o aluno não ativou os avisos' : 'agendado sem conta, sem aviso no celular'}`);
}
async function agAction(e) {
  const m = e.target.closest('[data-more]');
  if (m) { const on = m.closest('.aa-row').classList.toggle('open'); m.setAttribute('aria-expanded', on); return; }
  const b = e.target.closest('[data-ag]'); if (!b) return;
  const a = agAdm.list.find((x) => x.id === b.closest('[data-id]').dataset.id); if (!a) return;
  const act = b.dataset.ag;
  if (act === 'compareceu' || act === 'faltou') {
    if (await agUpdate(a, { status: act }, { acao: AG_STATUS[act] })) toast(`${a.name.split(' ')[0]}: ${AG_STATUS[act].toLowerCase()}`);
  }
  if (act === 'confirmar' && await agUpdate(a, { status: 'confirmado' }, { acao: 'Confirmado' })) agAvisar(a, 'confirmado', `${a.name.split(' ')[0]}: confirmado`);
  if (act === 'desfazer' && await agUpdate(a, { status: 'confirmado' }, { acao: 'Voltou para agendado' })) toast('Voltou para agendados');
  if (act === 'cancelar') {
    if (!(await confirmDialog({ title: `Cancelar o agendamento de ${a.name.split(' ')[0]}?`, sub: `${AG.kinds[a.kind].label} em ${brDate(a.date)}, ${AG.shifts[a.shift].label.toLowerCase()}. A vaga fica livre de novo.`, ok: 'Cancelar agendamento' }))) return;
    if (await agUpdate(a, { status: 'cancelado' }, { acao: 'Cancelado' })) agAvisar(a, 'cancelado', 'Agendamento cancelado');
  }
  if (act === 'remarcar') agRemarcar(a);
  if (act === 'excluir') {
    if (!(await confirmDialog({ title: `Excluir o agendamento de ${a.name.split(' ')[0]}?`, sub: `${AG.kinds[a.kind].label} em ${brDate(a.date)}. Some de vez do painel e dos relatórios. Não dá para desfazer.`, ok: 'Excluir' }))) return;
    b.disabled = true;
    const { data, error } = await sb.from('appointments').delete().eq('id', a.id).select('id');
    if (error || !data?.length) { b.disabled = false; return toast(error ? authError(error) : 'Não foi possível excluir. Tente de novo.'); }
    agAdm.list = agAdm.list.filter((x) => x.id !== a.id); agDraw(); window.pdKick?.();
    toast('Agendamento excluído');
  }
  if (act === 'hist') {
    openAuth('info', { title: 'Histórico', icon: 'clock', tone: 'ok', text: `<span class="ag-hist">${a.history.map((h) => `<span><b>${new Date(h.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</b> · ${esc(h.acao || '')}${h.de ? ` de ${brDate(h.de.date)} (${AG.shifts[h.de.shift].label}) para ${brDate(h.para.date)} (${AG.shifts[h.para.shift].label})` : ''}${h.por ? ` · por ${esc(h.por)}` : ''}</span>`).join('')}</span>` });
  }
}
function agRemarcar(a) {
  if (document.querySelector('.lk')) return;
  const wrap = document.createElement('div');
  wrap.className = 'lk au';
  wrap.innerHTML = `<div class="lk-backdrop"></div>
    <form class="lk-card au-card" role="dialog" aria-modal="true" aria-labelledby="rm-t" novalidate>
      <span class="lk-icon au-ico"><i data-icon="calendar"></i></span>
      <h2 id="rm-t">Remarcar</h2>
      <p class="lk-sub">${esc(a.name)} · ${AG.kinds[a.kind].label}<br>Hoje: ${brDate(a.date)}, ${AG.shifts[a.shift].label.toLowerCase()}</p>
      <label class="au-label" for="rm-d">Nova data</label><div class="lk-field"><input type="date" id="rm-d" value="${a.date}"></div>
      <label class="au-label" for="rm-s">Turno</label><div class="lk-field"><select id="rm-s" class="ag-select">${['manha', 'tarde'].map((s) => `<option value="${s}" ${s === a.shift ? 'selected' : ''}>${AG.shifts[s].label} (${AG.shifts[s].time})</option>`).join('')}</select></div>
      <p class="lk-msg" role="alert"></p>
      <div class="lk-actions"><button type="button" class="btn-soft lk-cancel">Cancelar</button><button type="submit" class="btn-dark lk-go">Remarcar</button></div>
    </form>`;
  document.body.appendChild(wrap); paintIcons(wrap);
  const close = () => { wrap.classList.remove('in'); setTimeout(() => wrap.remove(), 300); };
  wrap.querySelector('.lk-backdrop').addEventListener('click', close);
  wrap.querySelector('.lk-cancel').addEventListener('click', close);
  const msg = wrap.querySelector('.lk-msg');
  wrap.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const date = $('#rm-d').value, shift = $('#rm-s').value;
    if (!date) return (msg.textContent = 'Escolha a nova data.');
    if (date === a.date && shift === a.shift) return close();
    const cap = (AG.kinds[a.kind].days[dow(date)] || []).includes(shift) ? AG.kinds[a.kind].cap : 0;
    if (!cap) return (msg.textContent = `Não há ${AG.kinds[a.kind].short.toLowerCase()} nesse dia e turno.`);
    const u = agAdm.list.filter((x) => x.id !== a.id && x.date === date && x.kind === a.kind && x.shift === shift && x.status !== 'cancelado').length;
    if (u >= cap && !msg.dataset.force) { msg.textContent = `Esse turno já está lotado (${u}/${cap}). Clique em Remarcar de novo para encaixar mesmo assim.`; msg.dataset.force = '1'; return; }
    if (await agUpdate(a, { date, shift }, { acao: 'Remarcado', de: { date: a.date, shift: a.shift }, para: { date, shift } })) { close(); agAvisar(a, 'remarcado', 'Agendamento remarcado'); }
  });
  requestAnimationFrame(() => wrap.classList.add('in'));
}

/* relatório: monta uma página e abre a janela de impressão (salvar como PDF) */
async function agReport(d1, d2, kind) {
  if (!d1 || !d2 || d1 > d2) return toast('Escolha um período válido.');
  let q = sb.from('appointments').select('*').gte('date', d1).lte('date', d2).order('date').order('shift').order('name');
  if (kind) q = q.eq('kind', kind);
  const { data, error } = await q;
  if (error) return toast(authError(error));
  const tot = (st) => data.filter((a) => a.status === st).length;
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório de agendamentos ${brDate(d1)} a ${brDate(d2)}</title>
  <style>body{font:12px/1.4 Inter,Arial,sans-serif;color:#1d1d1f;margin:28px}h1{font-size:20px;margin:0 0 2px}p{margin:0 0 14px;color:#555}
  .k{display:flex;gap:10px;margin:0 0 16px}.k div{border:1px solid #ddd;border-radius:10px;padding:8px 12px}.k b{display:block;font-size:18px}
  table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e5e5e5;vertical-align:top}th{background:#f5f5f7;font-size:11px;text-transform:uppercase;letter-spacing:.03em}
  td small{color:#777}@page{margin:14mm}</style></head><body>
  <h1>Agendamentos — Polo Faveni Humberto de Campos</h1>
  <p>${kind ? AG.kinds[kind].label + 's' : 'Provas e tutorias'} · ${brDate(d1)} a ${brDate(d2)} · gerado em ${new Date().toLocaleString('pt-BR')}</p>
  <div class="k"><div><b>${data.length}</b>Total</div><div><b>${tot('pendente')}</b>Aguardando</div><div><b>${tot('confirmado')}</b>Agendados</div><div><b>${tot('compareceu')}</b>Compareceram</div><div><b>${tot('faltou')}</b>Não compareceram</div><div><b>${tot('cancelado')}</b>Cancelados</div></div>
  <table><thead><tr><th>Data</th><th>Turno</th><th>Tipo</th><th>Nome</th><th>CPF</th><th>Curso</th><th>Faculdade</th><th>Status</th></tr></thead><tbody>
  ${data.map((a) => `<tr><td>${brDate(a.date)}</td><td>${AG.shifts[a.shift].label}</td><td>${AG.kinds[a.kind].short}</td><td>${esc(a.name)}${a.history?.some((h) => h.de) ? '<br><small>remarcado</small>' : ''}</td><td>${cpfMask(a.cpf)}</td><td>${esc(a.course)}</td><td>${esc(a.college)}</td><td>${AG_STATUS[a.status]}</td></tr>`).join('') || '<tr><td colspan="8">Nenhum agendamento no período.</td></tr>'}
  </tbody></table></body></html>`;
  const frame = Object.assign(document.createElement('iframe'), { style: 'position:fixed;width:0;height:0;border:0;right:0;bottom:0' });
  document.body.appendChild(frame);
  frame.contentDocument.open(); frame.contentDocument.write(html); frame.contentDocument.close();
  setTimeout(() => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 60000); }, 300);
}

window.HC_ROUTES = Object.assign(window.HC_ROUTES || {}, { agendar: renderAgenda, 'agendar/painel': renderAgendaAdmin });
