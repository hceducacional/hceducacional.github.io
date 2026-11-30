/* =========================================================
   BANCO HC EDUCACIONAL — transferir e receber moedas HC entre alunos de Informática
   Card em "Seu curso" (plataforma.js: journeyHTML, [data-bank]).
   • Receber / Transferir: o card entra em modo de pareamento. Quem está no modo oposto aparece na hora
     (Supabase Realtime, presença no canal "banco-hc"; nada fica atualizando a página).
   • Quem transfere toca no colega, escolhe o valor e digita a senha da conta. A função hc_transferir
     (supabase/32-banco-hc.sql) confere senha e saldo e registra tudo de uma vez.
   • As moedas voam de um card para o outro; o saldo conta para cima (ou para baixo).
   • Quem recebe é avisado pelo canal e, por garantia, também confere o extrato a cada 4 s enquanto espera.
   ========================================================= */
window.HC_banco = (() => {
  const fmt = (v) => window.HC_cashFmt(v);
  const C = () => window.HC_cash;
  const I = {
    bank: '<path d="M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18M12 3l9 5H3l9-5Z"/>',
    send: '<path d="M7 17 17 7M8 7h9v9"/>',
    recv: '<path d="M17 7 7 17M16 17H7V8"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    next: '<path d="M9 6l6 6-6 6"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
  const ava = (p, cls = '') => avatarHTML({ name: p?.nome || '?', image: p?.foto || '', focus: p?.focus || '' }, 'bk-av ' + cls);
  const first = (n) => esc(String(n || 'Aluno').trim().split(/\s+/)[0]);
  const moedaSrc = 'assets/moeda/moeda.webp';
  const PAIR_MAX_MS = 5 * 60 * 1000; // modo de pareamento fecha sozinho depois de 5 minutos

  const seenPeers = new Set(); // fotos que já entraram (a animação de entrada roda uma vez por pessoa)
  let box = null, ch = null, mode = null, peers = [], target = null, senhaMem = '', lastIn = 0, pollT = 0, watchT = 0, idleT = 0, busy = false, shown = 0;
  const meInfo = () => ({ id: auth.user.id, nome: auth.profile?.name || 'Aluno', foto: auth.profile?.avatar_url || '', focus: auth.profile?.avatar_focus || '' });
  const saldo = () => C().get().saldo;
  // professor (administrador): transfere do "Caixa do professor", sem limite de saldo, para premiar as atividades presenciais
  const prof = () => !!window.HC_isAdmin?.();
  const val = () => (prof() ? 'Ilimitado' : fmt(saldo()));
  // troca as classes do card mantendo a de "card visível" do revezamento com o estágio (plataforma.js: jrRotate)
  const setCls = (c) => { const on = box.classList.contains('jr-on'); box.className = c + (on ? ' jr-on' : ''); };

  /* ---------- telas do card ---------- */
  const head = (small, strong, extra = '') => `
      <div class="pf-jr-head">
        <span class="pf-jr-badge">${svg('bank')}</span>
        <div class="pf-jr-t"><small>${small}</small><strong class="bk-val">${strong}</strong></div>
        ${extra}
      </div>`;
  const closeBtn = '<button type="button" class="bk-x" data-bk="sair" aria-label="Sair do modo de pareamento">' + svg('x') + '</button>';

  function idle() {
    mode = null; target = null; seenPeers.clear();
    setCls('pf-jr bk'); box.dataset.pm = '';
    const pg = !!box.dataset.page;
    box.innerHTML = `${head(prof() ? 'Caixa do professor' : pg ? 'Área de transferência' : 'Banco HC Educacional', val(), '<img class="bk-coin" src="' + moedaSrc + '" alt="" draggable="false">')}
      <p class="pf-jx-msg">${prof() ? 'Saldo ilimitado para premiar os alunos: toque em Transferir e o aluno em Receber. O que você envia não sai das suas moedas.' : pg ? 'Toque em Transferir ou Receber: o colega que tocar no outro botão aparece aqui na hora.' : 'Transfira moedas HC para colegas ou receba de quem quiser te recompensar.'}</p>
      <div class="bk-acts">
        <button type="button" class="bk-btn send" data-bk="send">${svg('send')}Transferir</button>
        <button type="button" class="bk-btn recv" data-bk="recv">${svg('recv')}Receber</button>
      </div>
      ${box.dataset.page ? '' : `<button type="button" class="bk-btn bk-conta" data-bk="conta">${svg('user')}Acessar conta${svg('next')}</button>`}`;
    shown = saldo();
  }

  function pairing() {
    const other = mode === 'send' ? 'recv' : 'send';
    const list = peers.filter((p) => p.modo === other);
    const vindo = mode === 'recv' && list.find((p) => p.alvo === auth.user.id);
    const msg = mode === 'send'
      ? (list.length ? 'Toque em quem vai receber:' : 'Peça para o colega tocar em <b>Receber</b> no Banco HC dele.')
      : vindo ? `<b>${first(vindo.nome)}</b> está escolhendo o valor para você…`
        : list.length ? 'Online para transferir agora:' : 'Aguardando alguém tocar em <b>Transferir</b>…';
    const peersHTML = list.map((p) => `
        <${mode === 'send' ? 'button type="button"' : 'div'} class="bk-peer${p.alvo === auth.user.id ? ' alvo' : ''}${seenPeers.has(p.id) ? '' : ' new'}" data-peer="${esc(p.id)}">
          ${ava(p)}<span>${esc(String(p.nome || 'Aluno').trim().split(/\s+/).slice(0, 2).join(' '))}</span>
        </${mode === 'send' ? 'button' : 'div'}>`).join('');
    // já está na tela do mesmo modo: troca só a mensagem e as fotos (a animação de entrada não recomeça)
    if (box.dataset.pm === mode && box.querySelector('.bk-radar')) {
      box.classList.toggle('coming', !!vindo);
      const m = box.querySelector('.bk-msg'); if (m.innerHTML !== msg) m.innerHTML = msg;
      box.querySelector('.bk-peers').innerHTML = peersHTML;
    } else {
      box.dataset.pm = mode;
      setCls('pf-jr bk pairing ' + mode + (vindo ? ' coming' : ''));
      box.innerHTML = `${head(mode === 'send' ? 'Transferir moedas' : 'Receber moedas', val(), closeBtn)}
      <div class="bk-radar" aria-hidden="true"><i></i><i></i><i></i><b class="bk-burst"></b>${ava(meInfo(), 'me')}<span class="bk-mode">${svg(mode)}</span></div>
      <p class="bk-msg" role="status">${msg}</p>
      <div class="bk-peers">${peersHTML}</div>`;
    }
    list.forEach((p) => seenPeers.add(p.id));
  }

  function amountView(err = '') {
    const t = target, on = peers.some((p) => p.id === t.id && p.modo === 'recv');
    box.dataset.pm = ''; setCls('pf-jr bk amount enter'); setTimeout(() => box?.classList.remove('enter'), 1400);
    box.innerHTML = `${head('Transferir para ' + first(t.nome), val(), closeBtn)}
      <div class="bk-pair">
        <div>${ava(meInfo(), 'me')}<small>Você</small></div>
        <span class="bk-flow" aria-hidden="true"><i></i><i></i><i></i></span>
        <div data-to>${ava(t)}<small>${first(t.nome)}${on ? '' : ' · saiu'}</small></div>
      </div>
      <form class="bk-form" autocomplete="off">
        <label class="bk-amt"><span>HC</span><input name="v" inputmode="decimal" placeholder="0,00" aria-label="Valor da transferência" required></label>
        <div class="bk-chips">${[5, 10, 50, 100].map((n) => `<button type="button" data-add="${n}">+${n}</button>`).join('')}${prof() ? '' : '<button type="button" data-add="tudo">Tudo</button>'}</div>
        <label class="bk-pass">${svg('lock')}<input name="s" type="password" autocomplete="current-password" placeholder="Senha da sua conta" aria-label="Senha da sua conta" required></label>
        <p class="bk-err" role="alert">${err}</p>
        <div class="bk-acts">
          <button type="button" class="bk-btn ghost" data-bk="voltar">${svg('back')}Voltar</button>
          <button type="submit" class="bk-btn send">${svg('send')}Transferir</button>
        </div>
      </form>`;
    const f = box.querySelector('form'), v = f.v;
    f.s.value = senhaMem;
    setTimeout(() => v.focus({ preventScroll: true }), 50);
    f.addEventListener('click', (e) => {
      const b = e.target.closest('[data-add]'); if (!b) return;
      const cur = parse(v.value) || 0, s = prof() ? Infinity : saldo();
      v.value = fmt(b.dataset.add === 'tudo' ? s : Math.min(s, cur + +b.dataset.add));
    });
    f.addEventListener('submit', (e) => { e.preventDefault(); send(parse(v.value), f.s.value); });
  }
  const parse = (s) => { const n = parseFloat(String(s || '').replace(/\s|HC/gi, '').replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; };

  /* ---------- pareamento ao vivo ---------- */
  function track() { ch?.track({ ...meInfo(), modo: mode, alvo: target?.id || null }).catch(() => {}); }
  function join(m) {
    if (!auth?.user || typeof sb === 'undefined') return toast('Entre na sua conta para usar o Banco HC.');
    mode = m; target = null; peers = []; seenPeers.clear();
    box.dataset.pm = ''; pairing();
    box.classList.add('enter'); setTimeout(() => box?.classList.remove('enter'), 1600);
    clearTimeout(idleT); idleT = setTimeout(() => { if (mode) { leave(); toast('O pareamento do Banco HC foi encerrado por tempo.'); } }, PAIR_MAX_MS);
    if (!ch) {
      ch = sb.channel('banco-hc', { config: { presence: { key: auth.user.id }, broadcast: { self: false } } });
      ch.on('presence', { event: 'sync' }, () => {
        const st = ch.presenceState(), me = auth.user.id;
        peers = Object.values(st).map((metas) => metas[metas.length - 1]).filter((p) => p && p.id !== me);
        if (busy) return; // animação em andamento: a lista é redesenhada quando ela termina
        if (mode && !target) pairing();
        else if (target) { const el = box.querySelector('[data-to] small'); if (el) el.textContent = first(target.nome) + (peers.some((p) => p.id === target.id && p.modo === 'recv') ? '' : ' · saiu'); }
      });
      ch.on('broadcast', { event: 'pago' }, ({ payload: p }) => { if (p?.para === auth.user.id) gotPaid(p); });
      ch.subscribe((status) => {
        if (status === 'SUBSCRIBED') track();
        else if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && mode) { const m = box.querySelector('.bk-msg'); if (m) m.innerHTML = 'Sem conexão ao vivo agora. Tente de novo em instantes.'; }
      });
    } else track();
    clearInterval(pollT);
    if (m === 'recv') {
      lastIn = Math.max(0, ...(window.HC_bancoUltimas || []).filter((u) => u.entrada).map((u) => +u.id));
      pollT = setInterval(poll, 4000);
    }
  }
  function leave() {
    clearInterval(pollT); clearTimeout(idleT); pollT = 0;
    if (ch) { const c = ch; ch = null; c.untrack().catch(() => {}).finally(() => sb.removeChannel(c)); }
    senhaMem = ''; peers = [];
    if (box?.isConnected) idle();
  }
  // garantia para quem recebe: se o aviso ao vivo não chegar, o extrato mostra a transferência nova
  async function poll() {
    if (mode !== 'recv' || busy) return;
    const prev = saldo();
    await C().pullBanco().catch(() => {});
    const novo = (window.HC_bancoUltimas || []).filter((u) => u.entrada && +u.id > lastIn).sort((a, b) => a.id - b.id);
    let base = prev;
    for (const u of novo) { await gotPaid({ id: u.id, de: u.quem, valor: +u.valor, nome: u.nome, foto: u.avatar_url, focus: u.avatar_focus }, base); base += +u.valor; }
  }

  /* ---------- transferir ---------- */
  async function send(v, senha) {
    if (busy) return;
    const err = (m) => { const e = box.querySelector('.bk-err'); if (e) e.textContent = m; };
    if (!(v > 0)) return err('Digite o valor da transferência.');
    if (!prof() && v > saldo()) return err(`Saldo insuficiente: você tem ${fmt(saldo())}.`);
    if (!senha) return err('Digite a senha da sua conta.');
    busy = true; box.classList.add('busy'); err('');
    const btn = box.querySelector('button[type=submit]'); if (btn) btn.disabled = true;
    try {
      await C().sync().catch(() => {}); // o banco precisa conhecer as moedas ganhas neste aparelho
      const { data, error } = await sb.rpc('hc_transferir', { destino: target.id, valor: v, senha });
      if (error) throw error;
      if (!data?.ok) {
        const e = data?.erro;
        busy = false; box.classList.remove('busy'); if (btn) btn.disabled = false;
        if (e === 'senha') { senhaMem = ''; box.querySelector('form').s.value = ''; return err(data.restam > 0 ? `Senha incorreta. Restam ${data.restam} tentativa${data.restam > 1 ? 's' : ''}.` : 'Senha incorreta. Aguarde 15 minutos para tentar de novo.'); }
        if (e === 'bloqueado') return err('Muitas senhas erradas. Aguarde 15 minutos para tentar de novo.');
        if (e === 'saldo') return err(`Saldo insuficiente: o banco conta ${fmt(+data.saldo || 0)}.`);
        if (e === 'destino') return err('Este colega não pode receber moedas.');
        return err('Valor inválido.');
      }
      senhaMem = senha;
      const before = saldo();
      C().setBanco({ recebido: data.recebido, enviado: data.enviado });
      const t = target;
      ch?.send({ type: 'broadcast', event: 'pago', payload: { id: data.id, de: auth.user.id, para: t.id, valor: data.valor, ...((({ nome, foto, focus }) => ({ nome, foto, focus }))(meInfo())) } });
      C().pullBanco().catch(() => {});
      // moedas saem do seu avatar e vão até o do colega
      const from = box.querySelector('.bk-pair .me'), to = box.querySelector('[data-to] .bk-av');
      await coins(from, to, data.valor);
      countTo(before, saldo());
      receipt({ tipo: 'enviado', valor: +data.valor, id: data.id, de: meInfo(), para: t });
      dispatchEvent(new CustomEvent('hc-banco', { detail: { tipo: 'enviado', valor: data.valor } }));
      box.classList.add('sent');
      const m = box.querySelector('.bk-err'); if (m) { m.className = 'bk-ok'; m.innerHTML = `${svg('check')} Enviado: <b>${fmt(data.valor)}</b> para ${first(t.nome)}`; }
      setTimeout(() => { busy = false; if (mode === 'send' && box.isConnected) { target = null; track(); pairing(); } }, 2600);
    } catch (e) {
      busy = false; box.classList.remove('busy'); if (btn) btn.disabled = false;
      err(/hc_transferir|function|schema cache/i.test(e?.message || '') ? 'O Banco HC ainda não foi ativado (script 32 no Supabase).' : 'Não foi possível transferir. Verifique a internet e tente de novo.');
    }
  }

  /* ---------- receber ---------- */
  const seen = new Set();
  async function gotPaid(p, prev) {
    if (seen.has(+p.id)) return; seen.add(+p.id); lastIn = Math.max(lastIn, +p.id);
    const fromPoll = prev !== undefined, before = fromPoll ? prev : saldo();
    if (!fromPoll) await C().pullBanco().catch(() => {});
    if (saldo() <= before) C().setBanco({ recebido: C().get().recebido + +p.valor, enviado: C().get().enviado }); // aviso chegou antes do extrato
    const rc = () => receipt({ tipo: 'recebido', valor: +p.valor, id: p.id, de: { nome: p.nome, foto: p.foto, focus: p.focus }, para: meInfo() });
    if (!box?.isConnected) return rc();
    busy = true;
    const src = box.querySelector(`[data-peer="${CSS.escape(p.de || '')}"] .bk-av`) || box.querySelector('.pf-jr-badge');
    const dst = box.querySelector('.bk-radar .me') || box.querySelector('.bk-val');
    box.classList.add('got');
    const m = box.querySelector('.bk-msg'); if (m) m.innerHTML = `<b>${first(p.nome)}</b> te enviou <b class="in">+${fmt(+p.valor)}</b>`;
    await coins(src, dst, +p.valor);
    countTo(before, saldo());
    rc();
    dispatchEvent(new CustomEvent('hc-banco', { detail: { tipo: 'recebido', valor: +p.valor } }));
    if (navigator.vibrate) try { navigator.vibrate([30, 40, 30]); } catch {}
    setTimeout(() => { busy = false; box.classList.remove('got'); if (mode === 'recv' && box.isConnected) pairing(); }, 2800);
  }

  /* ---------- animações ---------- */
  function coins(a, b, v) {
    if (!a || !b || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const n = Math.max(6, Math.min(16, Math.round(Math.log10(v + 1) * 5)));
    const layer = document.createElement('div'); layer.className = 'bk-fly'; document.body.append(layer);
    const ps = [];
    for (let i = 0; i < n; i++) {
      const img = Object.assign(document.createElement('img'), { src: moedaSrc, alt: '' });
      layer.append(img);
      const x0 = ra.left + ra.width / 2 - 14 + (Math.random() - .5) * 16, y0 = ra.top + ra.height / 2 - 14 + (Math.random() - .5) * 16;
      const x1 = rb.left + rb.width / 2 - 14, y1 = rb.top + rb.height / 2 - 14;
      const lift = -60 - Math.random() * 70, side = (Math.random() - .5) * 80;
      const an = img.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(.3) rotate(0deg)`, opacity: 0 },
        { transform: `translate(${x0 + side}px, ${y0 + lift}px) scale(1.1) rotate(${180 + Math.random() * 180}deg)`, opacity: 1, offset: .35 },
        { transform: `translate(${x1}px, ${y1}px) scale(.55) rotate(540deg)`, opacity: 1, offset: .92 },
        { transform: `translate(${x1}px, ${y1}px) scale(.2) rotate(560deg)`, opacity: 0 },
      ], { duration: 1000 + Math.random() * 250, delay: i * 70, easing: 'cubic-bezier(.45, .05, .35, 1)', fill: 'both' });
      ps.push(an.finished.catch(() => {}));
      if (i === n - 1) an.finished.then(() => b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' })).catch(() => {});
    }
    return Promise.all(ps).then(() => layer.remove());
  }
  function countTo(from, to) {
    const el = box?.querySelector('.bk-val'); if (!el || prof()) return;
    el.classList.remove('up', 'down'); void el.offsetWidth; el.classList.add(to >= from ? 'up' : 'down');
    const t0 = performance.now(), D = 900;
    const step = (t) => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step); shown = to;
  }

  /* ---------- comprovante em tela cheia (quem envia vê um, quem recebe vê outro); fecha sozinho em 6 s ---------- */
  const RECEIPT_MS = 6000;
  function receipt({ tipo, valor, id, de, para }) {
    document.querySelector('.bkr')?.remove();
    const env = tipo === 'enviado', quando = new Date();
    const data = quando.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '');
    const nm = (x) => first(x?.nome);
    const el = document.createElement('div');
    el.className = `bkr ${env ? 'env' : 'rec'}`;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'bkr-t');
    el.style.setProperty('--ms', `${RECEIPT_MS}ms`);
    el.innerHTML = `
      <div class="bkr-bg" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="bkr-card">
        <div class="bkr-check" aria-hidden="true"><span></span><span></span><em class="bkr-halo"></em>${Array.from({ length: 10 }, (_, i) => `<b class="bkr-spark" style="--a:${i * 36}deg;--d:${(i % 2) * 14}px"></b>`).join('')}<div class="bkr-disc"><svg viewBox="11 11 30 30"><path d="M16 27l6.5 6.5L36 20"/></svg></div></div>
        <small class="bkr-st" id="bkr-t">${env ? 'Transferência enviada' : 'Transferência recebida'}</small>
        <div class="bkr-val"><img src="${moedaSrc}" alt=""><b>${env ? '−' : '+'}<span>${fmt(0)}</span></b></div>
        <p class="bkr-msg">${env ? `<b>${nm(para)}</b> recebeu <b>${fmt(valor)}</b> moedas HC enviadas por você.` : `Você recebeu <b>${fmt(valor)}</b> moedas HC de <b>${nm(de)}</b>.`}</p>
        <div class="bkr-people">
          <div class="bkr-p">${ava(de, 'bkr-av')}<b>${env ? 'Você' : nm(de)}</b><small>Enviou</small></div>
          <div class="bkr-flow" aria-hidden="true"><i></i><img src="${moedaSrc}" alt=""><img src="${moedaSrc}" alt=""><img src="${moedaSrc}" alt=""></div>
          <div class="bkr-p">${ava(para, 'bkr-av')}<b>${env ? nm(para) : 'Você'}</b><small>Recebeu</small></div>
        </div>
        <dl class="bkr-info">
          <div><dt>Status</dt><dd class="ok">${svg('check')}Confirmado</dd></div>
          <div><dt>Data</dt><dd>${data} · ${quando.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</dd></div>
          ${id ? `<div><dt>Código</dt><dd>#${esc(String(id)).padStart(6, '0')}</dd></div>` : ''}
        </dl>
        <button type="button" class="bkr-ok">Fechar</button>
        <div class="bkr-time" aria-hidden="true"><i></i></div>
      </div>`;
    document.body.append(el);
    document.documentElement.classList.add('bkr-lock');
    requestAnimationFrame(() => el.classList.add('in'));
    // o valor conta de 0 até o total
    const out = el.querySelector('.bkr-val span'), t0 = performance.now() + 450, D = 1100;
    const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / D)), e = 1 - Math.pow(1 - k, 3); out.textContent = fmt(valor * e); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    if (navigator.vibrate) try { navigator.vibrate(env ? 40 : [30, 40, 30]); } catch {}
    let tm = 0;
    const close = () => {
      clearTimeout(tm); removeEventListener('keydown', onKey);
      if (!el.classList.contains('in')) return;
      el.classList.remove('in'); el.classList.add('out');
      document.documentElement.classList.remove('bkr-lock');
      setTimeout(() => el.remove(), 500);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    el.querySelector('.bkr-ok').addEventListener('click', close);
    tm = setTimeout(close, RECEIPT_MS);
    setTimeout(() => el.querySelector('.bkr-ok')?.focus({ preventScroll: true }), 300);
  }

  /* ---------- montar ---------- */
  function mount(el, opt = {}) {
    if (opt.page) el.dataset.page = '1';
    if (box && box !== el && ch) leave();
    box = el; idle();
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-bk], [data-peer]'); if (!b || busy) return;
      e.preventDefault();
      if (b.dataset.peer && mode === 'send') { target = peers.find((p) => p.id === b.dataset.peer); if (target) { track(); amountView(); } return; }
      const a = b.dataset.bk;
      if (a === 'send' || a === 'recv') join(a);
      else if (a === 'sair') leave();
      else if (a === 'conta') openBank();
      else if (a === 'voltar') { target = null; track(); pairing(); }
    });
    // o card saiu da tela (trocou de página): sai do pareamento
    clearInterval(watchT); watchT = setInterval(() => { if (!el.isConnected) { clearInterval(watchT); if (box === el) leave(); } }, 1500);
    C().pullBanco().then((ch2) => { if (box === el && !mode && (ch2 || saldo() !== shown)) idle(); }).catch(() => {});
  }
  addEventListener('pagehide', () => { if (ch) leave(); });

  /* =========================================================
     TELA DO BANCO (#informatica/banco): saldo no estilo do banner do Saldo HC, a área ao vivo
     de transferir/receber (o mesmo card) e o extrato com filtro. Atualiza sozinha a cada transferência.
     ========================================================= */
  const when = (iso) => {
    const d = new Date(iso), now = new Date(), dia = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((dia(now) - dia(d)) / 864e5);
    return diff === 0 ? 'Hoje' : diff === 1 ? 'Ontem' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
  };
  const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const money = (v) => { const [i, c] = fmt(v).split(','); return `${i}<small>,${c}</small>`; };
  let filtro = 'todas';
  function extratoHTML() {
    const all = window.HC_bancoUltimas || [];
    const list = all.filter((u) => filtro === 'todas' || (filtro === 'in' ? u.entrada : !u.entrada));
    if (!list.length) return `<div class="bkp-empty"><img src="${moedaSrc}" alt="" draggable="false"><b>${all.length ? 'Nada por aqui' : 'Nenhuma transferência ainda'}</b><span>${all.length ? 'Nenhuma transferência neste filtro.' : 'Quando você enviar ou receber moedas HC, elas aparecem aqui.'}</span></div>`;
    let lastDay = '';
    return list.map((u, i) => {
      const d = when(u.em), sep = d !== lastDay ? `<li class="bkp-day">${d}</li>` : ''; lastDay = d;
      return `${sep}<li class="bkp-tx ${u.entrada ? 'in' : 'out'}" style="--i:${i}">
          ${ava({ nome: u.nome, foto: u.avatar_url, focus: u.avatar_focus })}
          <span class="bkp-tx-t"><b>${esc(String(u.nome || 'Aluno').trim().split(/\s+/).slice(0, 2).join(' '))}</b><small>${u.entrada ? 'Recebido' : 'Enviado'} · ${hora(u.em)}</small></span>
          <span class="bkp-tx-v">${u.entrada ? '+' : '−'}${money(+u.valor)}</span>
        </li>`;
    }).join('');
  }
  /* fundo do app do banco: os mesmos cenários dos níveis das lições (cor escura + três luzes de aurora + pontinhos),
     um sorteado a cada abertura, nunca o mesmo da vez anterior */
  const SCENES = [
    { base: '14, 32, 46', a1: '45 212 191', a2: '139 92 246', a3: '34 211 238' },
    { base: '12, 26, 60', a1: '59 130 246', a2: '6 182 212', a3: '99 102 241' },
    { base: '50, 18, 42', a1: '244 63 94', a2: '245 158 11', a3: '168 85 247' },
    { base: '26, 16, 62', a1: '168 85 247', a2: '236 72 153', a3: '59 130 246' },
    { base: '34, 24, 58', a1: '192 132 252', a2: '129 140 248', a3: '240 171 252' },
    { base: '46, 20, 26', a1: '251 113 133', a2: '251 146 60', a3: '250 204 21' },
    { base: '16, 20, 38', a1: '56 189 248', a2: '167 139 250', a3: '244 114 182' },
  ];
  const pickScene = () => {
    let last = -1; try { last = +localStorage.getItem('hc-bk-scene'); } catch {}
    let i = Math.floor(Math.random() * (SCENES.length - 1)); if (i >= last && last >= 0) i++;
    try { localStorage.setItem('hc-bk-scene', String(i)); } catch {}
    return SCENES[i] || SCENES[0];
  };
  function page(view, opt = {}) {
    const me = meInfo(), c = C().get(), n = (window.HC_bancoUltimas || []).length, sc = pickScene();
    view.innerHTML = `
    <div class="bkp">
      <header class="bkp-hero">
        <div class="bkp-hero-bg"></div>
        <div class="bkp-top">
          <a class="bkp-back" href="#informatica/cursos">${svg('back')}Seu curso</a>
          <span class="bkp-logo"><span class="bkt-mark"><img src="assets/icons/logo-hc.webp" alt="HC" draggable="false"></span><span class="bkp-logo-t"><small>Banco</small><b>HC Educacional</b></span></span>
        </div>
        <div class="bkp-hero-in">
          <div class="bkp-coin" aria-hidden="true"><span class="bkp-ring"></span><span class="bkp-ring r2"></span><img src="${moedaSrc}" alt="" draggable="false"></div>
          <div class="bkp-info">
            <span class="bkp-tag">${svg('bank')}Banco HC Educacional</span>
            <small class="bkp-lbl">${prof() ? 'Caixa do professor' : 'Saldo disponível'}</small>
            <strong class="bkp-saldo" data-v="${c.saldo}">${prof() ? 'Ilimitado' : money(0)}</strong>
            <div class="bkp-owner">${ava(me)}<span>Conta de <b>${esc(me.nome)}</b></span></div>
          </div>
        </div>
        <div class="bkp-stats">
          <span><i class="in">${svg('recv')}</i><small>Recebido</small><b>+${fmt(c.recebido)}</b></span>
          <span><i class="out">${svg('send')}</i><small>Enviado</small><b>−${fmt(c.enviado)}</b></span>
          <span><i class="tx">${svg('bank')}</i><small>Transferências</small><b data-n>${n}</b></span>
        </div>
      </header>
      <div class="bkp-grid">
        <section class="bkp-live">
          <h2 class="bkp-h">Transferir e receber <span>Ao vivo, direto com o colega</span></h2>
          <section class="pf-jr bk" data-bank-page aria-label="Transferir e receber"></section>
        </section>
        <section class="bkp-ext">
          <div class="bkp-ext-head">
            <h2 class="bkp-h">Extrato <span>Suas últimas transferências</span></h2>
            <div class="bkp-filtro" role="tablist">${[['todas', 'Todas'], ['in', 'Recebidas'], ['out', 'Enviadas']].map(([k, l]) => `<button type="button" role="tab" data-f="${k}" aria-selected="${filtro === k}">${l}</button>`).join('')}</div>
          </div>
          <ol class="bkp-list">${extratoHTML()}</ol>
        </section>
      </div>
    </div>`;
    const root = view.querySelector('.bkp');
    // fundo do app do banco: o cenário sorteado cobre a tela inteira (some ao sair do banco)
    document.getElementById('bk-bgfx')?.remove();
    const bg = document.createElement('div'); bg.id = 'bk-bgfx'; bg.setAttribute('aria-hidden', 'true');
    bg.style.cssText = `--b:${sc.base};--a1:${sc.a1};--a2:${sc.a2};--a3:${sc.a3}`;
    document.body.append(bg); document.body.classList.add('bk-bg-on');
    const bgT = setInterval(() => { if (!root.isConnected) { clearInterval(bgT); bg.remove(); if (!document.getElementById('bk-bgfx')) document.body.classList.remove('bk-bg-on'); } }, 500);
    mount(root.querySelector('[data-bank-page]'), { page: true });
    // saldo sobe contando quando a tela entra
    const sEl = root.querySelector('.bkp-saldo');
    const run = (from, to, ms = 1400, delay = 0) => { if (prof()) return; const t0 = performance.now() + delay; const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - Math.pow(1 - k, 4); sEl.innerHTML = money(from + (to - from) * e); if (k < 1 && sEl.isConnected) requestAnimationFrame(step); }; requestAnimationFrame(step); };
    run(0, c.saldo, 1500, opt.fromTransition ? 250 : 400);
    root.querySelector('.bkp-filtro').addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]'); if (!b) return;
      filtro = b.dataset.f;
      root.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-selected', x === b));
      root.querySelector('.bkp-list').innerHTML = extratoHTML();
    });
    const refresh = () => {
      if (!root.isConnected) return removeEventListener('hc-banco', onTx);
      const cc = C().get(), from = parseFloat(sEl.dataset.v) || 0;
      sEl.dataset.v = cc.saldo; if (from !== cc.saldo) run(from, cc.saldo, 900);
      root.querySelector('.bkp-stats span:nth-child(1) b').textContent = '+' + fmt(cc.recebido);
      root.querySelector('.bkp-stats span:nth-child(2) b').textContent = '−' + fmt(cc.enviado);
      root.querySelector('[data-n]').textContent = (window.HC_bancoUltimas || []).length;
      root.querySelector('.bkp-list').innerHTML = extratoHTML();
    };
    const onTx = () => C().pullBanco().catch(() => {}).finally(refresh);
    addEventListener('hc-banco', onTx);
    C().pullBanco().then(refresh).catch(() => {});
  }

  /* =========================================================
     TRANSIÇÃO "Acessar conta" — calma e elegante, com cara de app carregando (~3,5 s):
     1) a tela escurece num fundo dourado-escuro  2) a moeda HC aparece suave e fica flutuando (como no card)
     3) a logo do HC surge numa pílula clara, que se alarga para o lado revelando "Banco HC Educacional"
     4) uma barrinha fina carrega embaixo; a tela do banco monta por baixo e o véu se dissolve.
     ========================================================= */
  function openBank() {
    const go = () => { location.hash = '#informatica/banco'; };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
    document.querySelector('.bkt')?.remove();
    const el = document.createElement('div');
    el.className = 'bkt'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Abrindo o Banco HC Educacional');
    el.innerHTML = `
      <div class="bkt-bg"></div>
      <div class="bkt-in">
        <div class="bkt-coin"><span class="bkt-glow"></span><img src="${moedaSrc}" alt="" draggable="false"></div>
        <div class="bkt-pill"><span class="bkt-mark"><img src="assets/icons/logo-hc.webp" alt="" draggable="false"></span><span class="bkt-name"><small>Banco</small><b>HC Educacional</b></span></div>
        <div class="bkt-load"><small>Abrindo sua conta</small><span class="bkt-bar"><i></i></span></div>
      </div>`;
    document.body.append(el);
    window.HC_bankFromTransition = true;
    setTimeout(go, 2700); // a tela do banco monta por baixo enquanto a barra termina
    setTimeout(() => el.classList.add('out'), 3300);
    setTimeout(() => el.remove(), 4200);
  }
  return { mount, page, receipt, openBank };
})();
