/* =========================================================
   COLABORADORES — folha de frequência mensal (só administradores)
   Cada colaborador tem um horário de costume (dias úteis e, se trabalhar, sábado).
   A folha do mês sai preenchida sozinha com esse horário; no "Ajustar mês" marca-se
   só o que mudou (falta, folga, atestado, férias, horário diferente). Feriados valem
   para todos. "Gerar PDF" monta a folha igual ao modelo do instituto (A4) e abre a
   janela de impressão, onde se escolhe "Salvar como PDF".
   Banco: supabase/28-colaboradores.sql (tabelas colab_*). Endereço: #colaboradores[/AAAA-MM]
   ========================================================= */
const CB = { ready: false, pessoas: [], folhas: [], feriados: [] };
const CB_TIPOS = {
  padrao: 'Horário de costume', horario: 'Horário diferente', falta: 'Falta', folga: 'Folga',
  atestado: 'Atestado médico', ferias: 'Férias', feriado: 'Feriado / ponto facultativo', livre: 'Não trabalha neste dia',
};
const CB_ROTULO = { falta: 'FALTA', folga: 'FOLGA', atestado: 'ATESTADO MÉDICO', ferias: 'FÉRIAS', feriado: 'FERIADO', livre: '—', sabado: 'SÁBADO', domingo: 'DOMINGO', antes: '—' };
const CB_SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const CB_HOR0 = { m: ['08:00', '12:00'], t: ['14:00', '18:00'], n: ['', ''] };

/* ---------- dados ---------- */
async function cbLoad() {
  const [p, f, h] = await Promise.all([secFetchAll('colab_pessoas', '*', 'nome'), secFetchAll('colab_folhas', '*', 'mes'), secFetchAll('colab_feriados', '*', 'data')]);
  Object.assign(CB, { pessoas: p, folhas: f, feriados: h, ready: true });
}
const cbErr = (err) => (/colab_|relation .* does not exist|could not find the table/i.test(String(err?.message || err || ''))
  ? 'O banco dos Colaboradores ainda não foi criado. Rode o script supabase/28-colaboradores.sql no Supabase.' : secErr(err));

/* ---------- horas ---------- */
const cbMin = (s) => (/^\d{1,2}:\d{2}$/.test(s || '') ? +s.split(':')[0] * 60 + +s.split(':')[1] : null);
const cbDur = (par) => { const a = cbMin(par?.[0]), b = cbMin(par?.[1]); return a == null || b == null ? 0 : (b >= a ? b - a : b + 1440 - a); };
const cbTot = (h) => (h ? cbDur(h.m) + cbDur(h.t) + cbDur(h.n) : 0);
const cbH = (min) => (min ? `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}` : '');
const cbHorTxt = (h) => ['m', 't', 'n'].filter((k) => cbDur(h?.[k])).map((k) => `${h[k][0]}–${h[k][1]}`).join(' · ') || 'sem horário';
const cbDiasMes = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const cbYmAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const cbFolha = (pid, ym) => CB.folhas.find((f) => f.colaborador_id === pid && f.mes === ym);
const cbFeriado = (data) => CB.feriados.find((f) => f.data === data);

/* como fica um dia na folha: { tipo, rotulo?, h? (horários), min (total do dia) } */
function cbDia(p, ym, d, semAjuste = false) {
  if (d > cbDiasMes(ym)) return null;
  const data = `${ym}-${String(d).padStart(2, '0')}`, w = new Date(`${data}T12:00`).getDay();
  if (p.admissao && data < p.admissao) return { tipo: 'antes', min: 0 };
  const ex = semAjuste ? null : cbFolha(p.id, ym)?.dias?.[d];
  if (ex?.tipo === 'horario') return { tipo: 'horario', h: ex, min: cbTot(ex) };
  if (ex?.tipo && ex.tipo !== 'padrao') return { tipo: ex.tipo, rotulo: ex.tipo === 'feriado' ? (ex.nome || cbFeriado(data)?.nome) : '', min: 0 };
  const fer = cbFeriado(data);
  if (fer) return { tipo: 'feriado', rotulo: fer.nome, min: 0 };
  if (w === 0) return { tipo: 'domingo', min: 0 };
  if (w === 6) return p.sabado ? { tipo: 'padrao', h: p.sabado, min: cbTot(p.sabado) } : { tipo: 'sabado', min: 0 };
  return { tipo: 'padrao', h: p.horario, min: cbTot(p.horario) };
}
function cbResumo(p, ym) {
  let dias = 0, min = 0, ex = 0;
  for (let d = 1; d <= cbDiasMes(ym); d++) {
    const x = cbDia(p, ym, d); if (!x) continue;
    if (x.min) { dias++; min += x.min; }
    if (['falta', 'atestado', 'ferias', 'folga', 'horario'].includes(x.tipo)) ex++;
  }
  return { dias, min, ex };
}

/* ---------- página ---------- */
function cbPage(view, ym) {
  const hoje = secToday();
  if (!/^\d{4}-\d{2}$/.test(ym || '')) ym = hoje.slice(0, 7);
  const [y, mo] = ym.split('-').map(Number);
  const ativos = CB.pessoas.filter((p) => p.ativo), fers = CB.feriados.filter((f) => f.data.startsWith(ym));
  view.innerHTML = `
  <div class="wrap sc cb">
    <header class="sc-head">
      <div>
        <p class="page-kicker">Colaboradores</p>
        <h1 class="page-title">Frequência de ${MESES[mo - 1]}</h1>
        <p class="page-sub">A folha sai preenchida com o horário de cada um. Ajuste só o que mudou no mês e gere o PDF.</p>
      </div>
      <div class="sc-head-act">
        <div class="semi-datebar">
          <a class="sc-x" href="#colaboradores/${cbYmAdd(ym, -1)}" aria-label="Mês anterior"><i data-icon="left"></i></a>
          <span class="semi-date semi-mes">${MESES[mo - 1]} ${y}</span>
          <a class="sc-x" href="#colaboradores/${cbYmAdd(ym, 1)}" aria-label="Próximo mês"><i data-icon="right"></i></a>
        </div>
        <button type="button" class="btn-dark" data-novo><i data-icon="userPlus"></i>Novo colaborador</button>
      </div>
    </header>
    <section class="cb-bar">
      <div class="cb-fer">
        <span class="cb-fer-t"><i data-icon="calendar"></i>Feriados do mês</span>
        ${fers.map((f) => `<span class="cb-chip"><b>${f.data.slice(8)}/${f.data.slice(5, 7)}</b>${esc(f.nome)}<button type="button" data-fer-del="${f.data}" aria-label="Remover feriado"><i data-icon="x"></i></button></span>`).join('') || '<span class="cb-fer-none">Nenhum</span>'}
        <button type="button" class="sc-mini" data-fer-add><i data-icon="plus"></i>Feriado</button>
      </div>
      <button type="button" class="btn-soft" data-pdf-todos${ativos.length ? '' : ' disabled'}><i data-icon="report"></i>Gerar PDF de todos</button>
    </section>
    ${ativos.length ? `<div class="cb-grid">${ativos.map((p) => { const r = cbResumo(p, ym); return `
      <article class="cb-card" data-p="${p.id}">
        <button type="button" class="cb-card-ed" data-ed aria-label="Editar colaborador"><i data-icon="settings"></i></button>
        <button type="button" class="cb-foto${p.foto ? ' tem' : ''}" data-foto aria-label="${p.foto ? 'Trocar a foto' : 'Adicionar foto'} de ${esc(p.nome)}">
          ${p.foto ? `<img src="${esc(p.foto)}" alt="" loading="lazy">` : `<span>${esc(initials(p.nome))}</span>`}
          <i class="cb-foto-cam" aria-hidden="true">${icon('image')}</i>
        </button>
        <h3>${esc(p.nome)}</h3>
        <p class="cb-cargo">${esc(p.cargo || 'Cargo não informado')}</p>
        <div class="cb-turnos">${[['Seg a sex', p.horario], ['Sábado', p.sabado]].filter(([, h]) => h).map(([t, h]) => `<span><small>${t}</small>${esc(cbHorTxt(h))}</span>`).join('')}</div>
        <div class="cb-stats">
          <div><b>${cbH(r.min) || '0h'}</b><small>no mês</small></div>
          <div><b>${r.dias}</b><small>${r.dias === 1 ? 'dia' : 'dias'}</small></div>
          <div><b>${r.ex}</b><small>${r.ex === 1 ? 'ajuste' : 'ajustes'}</small></div>
        </div>
        <footer>
          <button type="button" class="btn-soft" data-mes><i data-icon="edit"></i>Ajustar mês</button>
          <button type="button" class="btn-dark" data-pdf><i data-icon="report"></i>Gerar PDF</button>
        </footer>
      </article>`; }).join('')}</div>`
      : `<div class="sc-none cb-none"><p>Nenhum colaborador cadastrado ainda.</p><button type="button" class="btn-dark" data-novo>Cadastrar o primeiro</button></div>`}
  </div>`;
  paintIcons(view);
  const box = view.querySelector('.cb');
  box.addEventListener('click', async (e) => {
    const t = e.target.closest('button'); if (!t) return;
    const p = CB.pessoas.find((x) => x.id === t.closest('[data-p]')?.dataset.p);
    if (t.matches('[data-novo]')) return cbPessoaSheet();
    if (t.matches('[data-ed]')) return cbPessoaSheet(p);
    if (t.matches('[data-foto]')) return cbFotoPick(p);
    if (t.matches('[data-mes]')) return cbMesSheet(p, ym);
    if (t.matches('[data-pdf]')) return cbPdf([p], ym);
    if (t.matches('[data-pdf-todos]')) return cbPdf(ativos, ym);
    if (t.matches('[data-fer-add]')) return cbFeriadoSheet(ym);
    if (t.matches('[data-fer-del]')) {
      const { error } = await sb.from('colab_feriados').delete().eq('data', t.dataset.ferDel);
      if (error) return toast(cbErr(error));
      CB.feriados = CB.feriados.filter((f) => f.data !== t.dataset.ferDel); toast('Feriado removido.'); route();
    }
  });
}

/* ---------- foto (bucket público "site", pasta colaboradores/) ---------- */
const cbFotoPath = (url) => (url || '').split('/object/public/site/')[1]?.split('?')[0];
async function cbFotoDel(url) { const path = cbFotoPath(url); if (path) await sb.storage.from('site').remove([decodeURIComponent(path)]).catch(() => {}); }
function cbFotoPick(p) {
  const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
  inp.addEventListener('change', async () => {
    const file = inp.files?.[0]; if (!file) return;
    const card = document.querySelector(`.cb-card[data-p="${p.id}"] .cb-foto`); card?.classList.add('enviando');
    try {
      const blob = await compressAvatar(file);
      const path = `colaboradores/${p.id}-${Date.now()}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
      const up = await sb.storage.from('site').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }); if (up.error) throw up.error;
      const url = sb.storage.from('site').getPublicUrl(path).data.publicUrl;
      const { error } = await sb.from('colab_pessoas').update({ foto: url }).eq('id', p.id);
      if (error) { await sb.storage.from('site').remove([path]); throw error; }
      const antiga = p.foto; p.foto = url; cbFotoDel(antiga);
      toast('Foto atualizada.'); route();
    } catch (err) {
      card?.classList.remove('enviando');
      const m = String(err?.message || '');
      toast(/'foto' column|column .*foto/i.test(m) ? 'Falta rodar o script supabase/29-colaboradores-foto.sql no Supabase.'
        : /imagem|foto|navegador/i.test(m) ? m : cbErr(err));
    }
  });
  inp.click();
}

/* ---------- cadastro ---------- */
const cbHorCampos = (pre, h) => `
  <div class="cb-hor">${[['m', 'Manhã'], ['t', 'Tarde'], ['n', 'Noite']].map(([k, nome]) => `
    <div class="cb-hor-c"><span>${nome}</span>
      <label><small>Entrada</small><input type="time" name="${pre}${k}0" value="${esc(h?.[k]?.[0] || '')}"></label>
      <label><small>Saída</small><input type="time" name="${pre}${k}1" value="${esc(h?.[k]?.[1] || '')}"></label>
    </div>`).join('')}</div>`;
const cbHorLer = (f, pre) => Object.fromEntries(['m', 't', 'n'].map((k) => [k, [f[`${pre}${k}0`].value || '', f[`${pre}${k}1`].value || '']]));
const cbHorOk = (h) => ['m', 't', 'n'].every((k) => !h[k][0] === !h[k][1]);

function cbPessoaSheet(p = null) {
  const { form } = secSheet(p ? 'Editar colaborador' : 'Novo colaborador', `
    <div class="sc-cols c2">
      ${secField('Nome completo *', `<input name="nome" value="${esc(p?.nome || '')}" autocomplete="off">`, 'span2')}
      ${secField('Cargo', `<input name="cargo" value="${esc(p?.cargo || '')}" placeholder="Ex.: Auxiliar administrativo">`)}
      ${secField('Data de admissão', `<input type="date" name="admissao" value="${esc(p?.admissao || '')}">`)}
      ${secField('Unidade de exercício', `<input name="unidade" value="${esc(p?.unidade ?? 'HC Instituto Educacional')}">`)}
      ${secField('Localidade', `<input name="localidade" value="${esc(p?.localidade ?? 'Humberto de Campos - MA')}">`)}
    </div>
    <p class="semi-cor-l">Horário de segunda a sexta</p>
    ${cbHorCampos('h', p?.horario || CB_HOR0)}
    <label class="cb-check"><input type="checkbox" name="temsab"${p?.sabado ? ' checked' : ''}><span>Trabalha no sábado</span></label>
    <div class="cb-sab"${p?.sabado ? '' : ' hidden'}>${cbHorCampos('s', p?.sabado || { m: ['08:00', '12:00'], t: ['', ''], n: ['', ''] })}</div>
    <p class="sc-hint">Deixe em branco os turnos em que a pessoa não trabalha. Faltas, folgas e férias se marcam em "Ajustar mês". A foto se troca tocando nela, no cartão.</p>
    ${p?.foto ? '<label class="cb-check"><input type="checkbox" name="semfoto"><span>Remover a foto</span></label>' : ''}`, {
    wide: true, saveLabel: p ? 'Salvar' : 'Cadastrar',
    onSave: async (f, say) => {
      const row = { nome: secVal(f, 'nome'), cargo: secVal(f, 'cargo'), admissao: secVal(f, 'admissao'), unidade: secVal(f, 'unidade'), localidade: secVal(f, 'localidade'),
        horario: cbHorLer(f, 'h'), sabado: f.temsab.checked ? cbHorLer(f, 's') : null };
      if (!row.nome || row.nome.length < 2) return say('Escreva o nome do colaborador.'), false;
      if (!cbHorOk(row.horario) || (row.sabado && !cbHorOk(row.sabado))) return say('Em cada turno, preencha a entrada e a saída (ou deixe os dois em branco).'), false;
      const tirarFoto = !!f.semfoto?.checked; if (tirarFoto) row.foto = null;
      const q = p ? sb.from('colab_pessoas').update(row).eq('id', p.id) : sb.from('colab_pessoas').insert(row);
      const { data, error } = await q.select().single(); if (error) return say(cbErr(error)), false;
      if (tirarFoto) cbFotoDel(p.foto);
      if (p) Object.assign(p, data); else CB.pessoas.push(data);
      CB.pessoas.sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
      toast(p ? 'Colaborador atualizado.' : 'Colaborador cadastrado.'); route();
    },
    danger: p && { label: 'Remover colaborador', run: async () => {
      if (!(await confirmDialog({ title: `Remover ${p.nome.split(' ')[0]}?`, sub: 'As folhas de frequência dele também são apagadas. Não dá para desfazer.' }))) return false;
      const { error } = await sb.from('colab_pessoas').delete().eq('id', p.id); if (error) return toast(cbErr(error)), false;
      cbFotoDel(p.foto);
      CB.pessoas = CB.pessoas.filter((x) => x.id !== p.id); CB.folhas = CB.folhas.filter((x) => x.colaborador_id !== p.id);
      toast('Colaborador removido.'); route();
    } },
  });
  form.temsab.addEventListener('change', () => { form.querySelector('.cb-sab').hidden = !form.temsab.checked; });
}

function cbFeriadoSheet(ym) {
  const { form } = secSheet('Novo feriado', `
    <div class="sc-cols c2">
      ${secField('Data *', `<input type="date" name="data" value="${ym}-01">`)}
      ${secField('Nome', '<input name="nome" placeholder="Ex.: Proclamação da República">')}
    </div>
    <p class="sc-hint">Vale para todos os colaboradores: o dia sai como FERIADO na folha.</p>`, {
    saveLabel: 'Adicionar',
    onSave: async (f, say) => {
      const row = { data: secVal(f, 'data'), nome: secVal(f, 'nome') || 'Feriado' };
      if (!row.data) return say('Escolha a data.'), false;
      const { data, error } = await sb.from('colab_feriados').upsert(row).select().single(); if (error) return say(cbErr(error)), false;
      CB.feriados = CB.feriados.filter((x) => x.data !== data.data).concat(data).sort((a, b) => a.data.localeCompare(b.data));
      toast('Feriado adicionado.');
      if (!location.hash.endsWith(data.data.slice(0, 7))) location.hash = `#colaboradores/${data.data.slice(0, 7)}`; else route();
    },
  });
  form.nome.focus();
}

/* ---------- ajustar o mês (só o que muda) ---------- */
function cbMesSheet(p, ym) {
  const n = cbDiasMes(ym), [y, mo] = ym.split('-').map(Number);
  const dias = cbFolha(p.id, ym)?.dias || {};
  const linha = (d) => {
    const data = `${ym}-${String(d).padStart(2, '0')}`, w = new Date(`${data}T12:00`).getDay();
    const ex = dias[d];
    const tipo = ex?.tipo || 'padrao';
    const semAj = cbDia(p, ym, d, true); // como o dia sairia sem ajuste
    const padraoTxt = semAj.tipo === 'padrao' ? '' : semAj.tipo === 'feriado' ? `feriado${semAj.rotulo ? ' – ' + semAj.rotulo : ''}` : semAj.tipo === 'antes' ? 'antes da admissão' : semAj.tipo === 'sabado' ? 'sábado livre' : CB_ROTULO[semAj.tipo].toLowerCase();
    const h = tipo === 'horario' ? ex : tipo === 'padrao' ? (semAj.h || {}) : {};
    return `<tr data-d="${d}" data-def="${esc(JSON.stringify(semAj.h || {}))}" class="${w === 0 || w === 6 ? 'fim' : ''}${tipo !== 'padrao' ? ' aj' : ''}${tipo === 'horario' ? ' hr' : ''}">
      <td class="cb-mes-d"><b>${String(d).padStart(2, '0')}</b><small>${CB_SEM[w]}</small></td>
      <td class="cb-mes-s"><select name="t${d}" aria-label="Situação do dia ${d}">${Object.entries(CB_TIPOS).map(([k, v]) => `<option value="${k}"${k === tipo ? ' selected' : ''}>${k === 'padrao' ? (padraoTxt ? `Costume: ${padraoTxt}` : 'Costume') : v}</option>`).join('')}</select><small class="cb-mes-res">${tipo === 'padrao' && semAj.h ? esc(cbHorTxt(semAj.h)) : ''}</small></td>
      ${['m', 't', 'n'].map((k) => [0, 1].map((i) => `<td class="cb-mes-h" data-l="${k === 'm' ? 'Manhã' : k === 't' ? 'Tarde' : 'Noite'} · ${i ? 'saída' : 'entrada'}"><input type="time" name="h${d}${k}${i}" value="${esc(h?.[k]?.[i] || '')}"${tipo === 'horario' ? '' : ' disabled'} aria-label="${k === 'm' ? 'Manhã' : k === 't' ? 'Tarde' : 'Noite'} ${i ? 'saída' : 'entrada'} dia ${d}"></td>`).join('')).join('')}
    </tr>`;
  };
  const { form } = secSheet(`${p.nome.split(' ')[0]} · ${MESES[mo - 1]} de ${y}`, `
    <p class="sc-hint">Deixe em "Costume" os dias normais. Mude só os dias com falta, folga, atestado, férias ou horário diferente.</p>
    <div class="cb-mes-wrap"><table class="cb-mes">
      <thead><tr><th>Dia</th><th>Situação</th><th colspan="2">Manhã</th><th colspan="2">Tarde</th><th colspan="2">Noite</th></tr></thead>
      <tbody>${Array.from({ length: n }, (_, i) => linha(i + 1)).join('')}</tbody>
    </table></div>`, {
    wide: true, saveLabel: 'Salvar mês',
    onSave: async (f, say) => {
      const out = {};
      for (let d = 1; d <= n; d++) {
        const t = f[`t${d}`].value;
        if (t === 'padrao') continue;
        if (t === 'horario') {
          const h = Object.fromEntries(['m', 't', 'n'].map((k) => [k, [f[`h${d}${k}0`].value || '', f[`h${d}${k}1`].value || '']]));
          if (!cbHorOk(h)) return say(`Dia ${d}: preencha a entrada e a saída de cada turno usado.`), false;
          out[d] = { tipo: 'horario', ...h };
        } else out[d] = { tipo: t };
      }
      const { data, error } = await sb.from('colab_folhas').upsert({ colaborador_id: p.id, mes: ym, dias: out, updated_at: new Date().toISOString() }, { onConflict: 'colaborador_id,mes' }).select().single();
      if (error) return say(cbErr(error)), false;
      CB.folhas = CB.folhas.filter((x) => !(x.colaborador_id === p.id && x.mes === ym)).concat(data);
      toast('Mês salvo.'); route();
    },
  });
  form.closest('.sc-sheet-card').classList.add('cb-mes-card');
  form.addEventListener('change', (e) => {
    const s = e.target.closest('select'); if (!s) return;
    const tr = s.closest('tr'), on = s.value === 'horario';
    tr.classList.toggle('aj', s.value !== 'padrao'); tr.classList.toggle('hr', on);
    tr.querySelectorAll('input[type=time]').forEach((i) => { i.disabled = !on; });
    // costume: volta o horário de costume; falta, folga etc.: horários em branco; diferente: começa pelo de costume
    const def = JSON.parse(tr.dataset.def || '{}'), h = s.value === 'padrao' ? def : on ? (Object.keys(def).length ? def : p.horario) : {};
    if (!on || ![...tr.querySelectorAll('input[type=time]')].some((i) => i.value)) ['m', 't', 'n'].forEach((k) => [0, 1].forEach((i) => { form[`h${tr.dataset.d}${k}${i}`].value = h?.[k]?.[i] || ''; }));
    const res = tr.querySelector('.cb-mes-res'); if (res) res.textContent = s.value === 'padrao' && Object.keys(def).length ? cbHorTxt(def) : '';
    if (on && !matchMedia('(max-width: 860px)').matches) tr.querySelector('input[type=time]')?.focus();
  });
}

/* ---------- PDF (igual ao modelo do instituto) ---------- */
function cbFolhaHtml(p, ym) {
  const [y, mo] = ym.split('-').map(Number);
  const cel = (v) => `<td class="h">${v || ''}</td>`;
  const rows = Array.from({ length: 31 }, (_, i) => {
    const d = i + 1, x = cbDia(p, ym, d), dd = String(d).padStart(2, '0');
    if (!x) return `<tr class="fora"><td class="d">${dd}</td><td colspan="8"></td></tr>`;
    if (x.h) return `<tr><td class="d">${dd}</td>${['m', 't', 'n'].map((k) => cel(cbDur(x.h[k]) ? x.h[k][0] : '') + cel(cbDur(x.h[k]) ? x.h[k][1] : '')).join('')}<td class="h tot">${cbH(x.min)}</td><td></td></tr>`;
    const txt = x.tipo === 'feriado' ? `FERIADO${x.rotulo && x.rotulo !== 'Feriado' ? ' – ' + esc(x.rotulo.toUpperCase()) : ''}` : CB_ROTULO[x.tipo];
    return `<tr class="${['sabado', 'domingo', 'feriado', 'livre', 'antes'].includes(x.tipo) ? 'off' : 'oc'}"><td class="d">${dd}</td><td colspan="6" class="lbl">${txt}</td><td class="h tot">—</td><td></td></tr>`;
  }).join('');
  const adm = p.admissao ? p.admissao.split('-').reverse().join('/') : '';
  return `<section class="pg">
    <header class="top">
      <div class="inst"><img src="${location.origin}${location.pathname.replace(/[^/]*$/, '')}assets/colaboradores/logo-frequencia.png" alt="">
        <div><b>ESTADO DO MARANHÃO</b><b>MUNICÍPIO DE HUMBERTO DE CAMPOS</b><b>HC INSTITUTO EDUCACIONAL</b><span>CNPJ: 35.303.285/0001-14</span><span class="mail">educacionalhc@gmail.com</span></div></div>
      <div class="tit"><h1>CONTROLE DE FREQUÊNCIA</h1><p>MÊS/ANO: <u>${MESES[mo - 1].toUpperCase()}/${y}</u></p></div>
    </header>
    <div class="info">
      <div class="c w"><small>UNIDADE DE EXERCÍCIO</small><span>${esc(p.unidade || '')}</span></div><div class="c"><small>LOCALIDADE</small><span>${esc(p.localidade || '')}</span></div>
      <div class="c w"><small>NOME</small><span>${esc(p.nome)}</span></div><div class="c"><small>DATA DE ADMISSÃO</small><span>${adm}</span></div>
      <div class="c full"><small>CARGO</small><span>${esc(p.cargo || '')}</span></div>
    </div>
    <table class="grade">
      <colgroup><col class="cd"><col span="6" class="ch"><col class="ct"><col class="ca"></colgroup>
      <thead>
        <tr><th rowspan="2" class="dk">DIA</th><th colspan="2" class="dk">MANHÃ</th><th colspan="2" class="dk">TARDE</th><th colspan="2" class="dk">NOITE</th><th rowspan="2" class="sm">TOTAL DE<br>HORAS<br>NO DIA</th><th rowspan="2">ASSINATURA DO SERVIDOR</th></tr>
        <tr><th class="sub">ENTRADA</th><th class="sub">SAÍDA</th><th class="sub">ENTRADA</th><th class="sub">SAÍDA</th><th class="sub">ENTRADA</th><th class="sub">SAÍDA</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <footer class="visto"><b>VISTO DA CHEFIA</b><div class="ass"><span></span><small>Assinatura e carimbo</small></div><div class="dt">DATA: ____/____/________</div></footer>
  </section>`;
}
const cbPdfNome = (lista, ym) => { const [y, mo] = ym.split('-').map(Number); return `Frequência - ${lista.length === 1 ? lista[0].nome : 'Colaboradores'} - ${MESES[mo - 1]} ${y}`; };
function cbPdfHtml(lista, ym) {
  const nomeArq = cbPdfNome(lista, ym);
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(nomeArq)}</title><style>
  @page { size: A4 portrait; margin: 9mm 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #1f2a5a; }
  .pg { width: 190mm; display: flex; flex-direction: column; gap: 2mm; page-break-after: always; break-after: page; page-break-inside: avoid; break-inside: avoid; } /* sem altura fixa: no celular as margens da impressão são maiores */
  .pg:last-child { page-break-after: auto; break-after: auto; }
  .top { display: grid; grid-template-columns: minmax(0, 1fr) 66mm; border: .3mm solid #1f2a5a; overflow: hidden; }
  .inst { display: flex; align-items: center; gap: 4mm; padding: 1.4mm 3mm; }
  .inst img { width: 15mm; height: auto; }
  .inst b { display: block; font-size: 7.8pt; line-height: 1.15; }
  .inst span { display: block; font-size: 7.2pt; color: #222; line-height: 1.15; }
  .inst .mail { color: #2a5bd7; }
  .tit { display: grid; grid-template-rows: 1fr auto; min-width: 0; border-left: .3mm solid #1f2a5a; }
  .tit h1 { margin: 0; display: flex; align-items: center; justify-content: center; text-align: center; white-space: nowrap; padding: 2mm 1mm; background: #1f2a5a; color: #fff; font-size: 10.5pt; letter-spacing: .01em; overflow: hidden; }
  .tit p { margin: 0; padding: 1.6mm 3mm; font-size: 8.5pt; font-weight: 700; white-space: nowrap; overflow: hidden; }
  .tit u { text-decoration: none; display: inline-block; min-width: 36mm; border-bottom: .25mm solid #1f2a5a; padding: 0 1mm; color: #111; }
  .info { display: grid; grid-template-columns: 1fr 52mm; border: .3mm solid #1f2a5a; }
  .info .c { min-height: 0; padding: .9mm 2mm; border-bottom: .2mm solid #1f2a5a; }
  .info .c:not(.w):not(.full) { border-left: .2mm solid #1f2a5a; }
  .info .full { grid-column: 1 / -1; border-bottom: 0; }
  .info small { display: block; font-size: 6.4pt; font-weight: 700; }
  .info span { display: block; min-height: 3.6mm; margin-top: .4mm; font-size: 8.6pt; color: #111; }
  .grade { width: 100%; border-collapse: collapse; border: .35mm solid #1f2a5a; table-layout: fixed; }
  .cd { width: 12mm; } .ch { width: 16mm; } .ct { width: 18mm; }
  .grade th { font-size: 6.4pt; font-weight: 700; padding: .5mm .5mm; border: .2mm solid #1f2a5a; background: #e6e9f2; }
  .grade th.dk { background: #1f2a5a; color: #fff; font-size: 7.4pt; border-color: #1f2a5a; border-left-color: rgba(255, 255, 255, .55); }
  .grade thead tr:first-child th:first-child { border-left-color: #1f2a5a; }
  .grade th.sm { font-size: 5.6pt; line-height: 1.05; }
  .grade td { height: 5.4mm; padding: 0; border: .2mm solid #1f2a5a; font-size: 8pt; text-align: center; color: #111; }
  .grade tbody tr:nth-child(even) td { background: #e9edf5; }
  .grade td.d { font-weight: 700; color: #1f2a5a; text-align: left; padding-left: 2mm; }
  .grade td.tot { font-weight: 700; }
  .grade td.lbl { font-size: 7pt; font-weight: 700; letter-spacing: .12em; color: #6b7390; }
  .grade tr.oc td.lbl { color: #1f2a5a; }
  .grade tr.fora td:not(.d) { background: repeating-linear-gradient(135deg, #f1f3f8 0 1.2mm, #fff 1.2mm 2.4mm) !important; }
  .visto { margin-top: 1mm; display: grid; grid-template-columns: 1fr 72mm 56mm; grid-template-rows: auto 1fr; align-items: end; gap: 0 4mm; border: .3mm solid #1f2a5a; padding: 1.8mm 4mm 1.4mm; min-height: 15mm; }
  .visto b { grid-column: 1 / -1; align-self: start; font-size: 8pt; }
  .visto .ass { grid-column: 2; text-align: center; }
  .visto .ass span { display: block; border-bottom: .25mm solid #111; height: 5mm; }
  .visto .ass small { font-size: 6.4pt; color: #444; }
  .visto .dt { font-size: 8.4pt; font-weight: 700; padding-bottom: 2mm; }
  </style></head><body>${lista.map((p) => cbFolhaHtml(p, ym)).join('')}</body></html>`;
}
async function cbPdf(lista, ym) {
  if (!lista.length) return;
  const nomeArq = cbPdfNome(lista, ym), html = cbPdfHtml(lista, ym);
  const frame = Object.assign(document.createElement('iframe'), { style: 'position:fixed;width:0;height:0;border:0;right:0;bottom:0' });
  document.body.appendChild(frame);
  const doc = frame.contentDocument; doc.open(); doc.write(html); doc.close();
  await Promise.all([...doc.images].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = ok; i.onerror = ok; }))));
  const t0 = document.title; document.title = nomeArq; // nome sugerido para o arquivo ao "Salvar como PDF"
  toast('Na janela que abrir, escolha "Salvar como PDF".');
  let feito = false;
  const fim = () => { if (feito) return; feito = true; document.title = t0; setTimeout(() => frame.remove(), 1000); };
  frame.contentWindow.addEventListener('afterprint', fim);
  setTimeout(() => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(fim, 60000); }, 250);
}

/* ---------- rota ---------- */
let cbLastR = '';
window.HC_ROUTES = Object.assign(window.HC_ROUTES || {}, {
  colaboradores: async (view, r = 'colaboradores') => {
    const fresh = !cbLastR.startsWith('colaboradores'); cbLastR = r;
    if (!CB.ready || fresh) {
      view.innerHTML = '<div class="wrap sc"><div class="sc-loading"><span></span>Carregando os colaboradores…</div></div>';
      try { await cbLoad(); } catch (err) {
        view.innerHTML = `<div class="wrap sc"><section class="soon">${pageHead('Colaboradores', 'Quase lá.', esc(cbErr(err)))}<button type="button" class="btn-dark" onclick="cbLastR='';route()">Tentar de novo</button></section></div>`;
        return;
      }
      if ((location.hash || '').slice(1) !== r) return;
    }
    cbPage(view, r.split('/')[1]);
  },
});
addEventListener('hashchange', () => { if (!location.hash.startsWith('#colaboradores')) cbLastR = ''; });
if (location.hash.startsWith('#colaboradores')) route(); // abriu direto aqui antes deste arquivo carregar
