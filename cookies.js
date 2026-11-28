/* =========================================================
   PRIVACIDADE, COOKIES E SEGURANÇA (LGPD)
   - Aviso de cookies na primeira visita: "Aceitar todos", "Só essenciais" ou "Personalizar".
   - O site não usa rastreadores nem propaganda. O que ele guarda no aparelho é essencial
     (login, preferências, cópia do conteúdo para abrir rápido). O único item opcional é a
     fonte Inter, baixada do Google Fonts (o Google recebe o endereço IP de quem abre o site).
   - A escolha fica em localStorage "hc-cookies" e pode ser mudada em Segurança ou Privacidade.
   - Página #seguranca: conexão, conta (sair de todos os aparelhos), dados no aparelho e dicas.
   ========================================================= */
const CK_KEY = 'hc-cookies';
const CK_VER = 1; // se a política mudar de forma importante, aumentar para pedir a escolha de novo
const CK_FONT = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';

const ckGet = () => { try { const c = JSON.parse(localStorage.getItem(CK_KEY) || 'null'); return c && c.v === CK_VER ? c : null; } catch { return null; } };
function ckSave(opcionais) {
  const c = { v: CK_VER, opcionais: !!opcionais, em: new Date().toISOString() };
  try { localStorage.setItem(CK_KEY, JSON.stringify(c)); } catch {}
  ckApply(c);
  return c;
}
/* liga/desliga na hora o que é opcional (sem recarregar a página) */
function ckApply(c) {
  const link = document.querySelector(`link[href="${CK_FONT}"]`);
  if (c?.opcionais && !link) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: CK_FONT }));
  if (!c?.opcionais && link) link.remove();
}
const ckWhen = (c) => { try { return new Date(c.em).toLocaleDateString('pt-BR'); } catch { return ''; } };

/* ---------- Aviso (banner) ---------- */
function ckHide(el = document.getElementById('ck')) {
  if (!el || el.classList.contains('out')) return;
  el.classList.add('out');
  setTimeout(() => el.remove(), 360);
}
function ckShow(force = false) {
  if (!force && ckGet()) return;
  document.getElementById('ck')?.remove();
  const atual = ckGet();
  const el = document.createElement('section');
  el.id = 'ck'; el.className = 'ck';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'ck-t'); el.setAttribute('aria-describedby', 'ck-d');
  el.innerHTML = `
    <div class="ck-head">
      <span class="ck-ico" aria-hidden="true">${icon('shield')}</span>
      <div>
        <h2 id="ck-t">Sua privacidade</h2>
        <p id="ck-d">Usamos cookies e dados guardados no aparelho para manter você conectado e lembrar suas preferências. Não usamos rastreadores nem propaganda. <a href="#privacidade">Política de Privacidade</a></p>
      </div>
    </div>
    <div class="ck-opts" hidden>
      <label class="ck-opt">
        <span><strong>Essenciais</strong><small>Login, preferências e funcionamento do site. Sempre ativos.</small></span>
        <input type="checkbox" checked disabled><i class="ck-sw" aria-hidden="true"></i>
      </label>
      <label class="ck-opt">
        <span><strong>Serviços de terceiros</strong><small>Fonte do site baixada do Google Fonts (o Google recebe seu endereço IP). Sem ela, usamos a fonte do aparelho.</small></span>
        <input type="checkbox" id="ck-op" ${atual?.opcionais ? 'checked' : ''}><i class="ck-sw" aria-hidden="true"></i>
      </label>
    </div>
    <div class="ck-btns">
      <button type="button" class="ck-b ck-more" data-ck="mais">Personalizar</button>
      <button type="button" class="ck-b" data-ck="essenciais">Só essenciais</button>
      <button type="button" class="ck-b ck-ok" data-ck="todos">Aceitar todos</button>
    </div>`;
  document.body.append(el);
  el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ck]')?.dataset.ck;
    if (e.target.closest('a[href="#privacidade"]')) return ckHide(el); // escolhe depois, ao voltar
    if (!a) return;
    if (a === 'mais') {
      const opts = el.querySelector('.ck-opts');
      if (opts.hidden) { opts.hidden = false; e.target.textContent = 'Salvar escolhas'; e.target.dataset.ck = 'salvar'; }
      return;
    }
    const c = ckSave(a === 'todos' ? true : a === 'salvar' ? el.querySelector('#ck-op').checked : false);
    ckHide(el);
    toast(c.opcionais ? 'Preferências salvas: todos os cookies aceitos.' : 'Preferências salvas: só os essenciais.');
    if (location.hash === '#seguranca' || location.hash === '#privacidade') window.HC_ROUTES?.[location.hash.slice(1)]?.(document.getElementById('view'));
  });
  if (force) el.querySelector('[data-ck="mais"]').click();
  setTimeout(() => el.querySelector('.ck-ok')?.focus({ preventScroll: true }), 400);
}
window.HC_cookies = { abrir: () => ckShow(true), escolha: ckGet };

/* no celular, espera a tela de carregamento sair; depois, mais um instante para o site aparecer */
(() => {
  if (ckGet()) return;
  const go = () => setTimeout(() => { if (!ckGet() && location.hash !== '#privacidade') ckShow(); }, 900);
  if (document.documentElement.classList.contains('hc-splash') && !window.HC_splashDone) addEventListener('hc:splash-done', go, { once: true });
  else go();
  /* se a pessoa foi ler a política pelo link do aviso, ele volta ao sair de lá */
  addEventListener('hashchange', () => { if (!ckGet() && location.hash !== '#privacidade' && !document.getElementById('ck')) ckShow(); });
})();

/* ---------- Página Segurança ---------- */
const sgCard = (ico, cor, titulo, texto, corpo = '') => `
  <section class="sg-card">
    <span class="sg-ico" style="--c:${cor}">${icon(ico)}</span>
    <h3>${titulo}</h3>
    ${texto ? `<p>${texto}</p>` : ''}
    ${corpo}
  </section>`;

function renderSeguranca(view) {
  const c = ckGet();
  const https = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  const logado = typeof auth !== 'undefined' && auth.user;
  view.innerHTML = `
  <div class="wrap sg-page">
    ${pageHead('Segurança', 'Seus dados, protegidos.', 'O que o site faz para proteger você e o que você pode ajustar.')}
    <div class="sg-grid">
      ${sgCard('lock', https ? '#34c759' : '#ff9f0a', 'Conexão protegida',
        https ? 'Tudo o que você envia e recebe aqui viaja criptografado (HTTPS). Confira sempre se o endereço é <strong>hceducacional.app.br</strong>.'
              : 'Esta página não está usando conexão criptografada. Abra pelo endereço <strong>https://hceducacional.app.br</strong>.')}
      ${sgCard('user', '#0a84ff', 'Sua conta',
        logado ? `Você está conectado como <strong>${esc(auth.user.email || '')}</strong>. Sua senha é guardada criptografada: nem a equipe do polo consegue vê-la.`
               : 'Você não está conectado. Ao criar uma conta, a senha é guardada criptografada e só você a conhece.',
        logado ? `<div class="sg-actions">
            <a class="btn-soft" href="#perfil"><i>${icon('key')}</i>Trocar senha</a>
            <button class="btn-soft" type="button" data-sg="todos"><i>${icon('logout')}</i>Sair de todos os aparelhos</button>
          </div>` : `<div class="sg-actions"><button class="btn-dark" type="button" data-sg="entrar">Entrar</button></div>`)}
      ${sgCard('shield', '#5e5ce6', 'Cookies e privacidade',
        `Não usamos rastreadores nem propaganda. ${c ? `Sua escolha${ckWhen(c) ? ` (em ${ckWhen(c)})` : ''}: <strong>${c.opcionais ? 'todos os cookies' : 'só os essenciais'}</strong>.` : 'Você ainda não fez sua escolha.'}`,
        `<div class="sg-actions">
          <button class="btn-dark" type="button" data-sg="cookies">Gerenciar cookies</button>
          <a class="btn-soft" href="#privacidade">Política de Privacidade</a>
        </div>`)}
      ${sgCard('alert', '#ff3b30', 'Cuidado com golpes',
        '', `<ul class="sg-list">
          <li>Desconfie de links com endereço diferente de <strong>hceducacional.app.br</strong>.</li>
          <li>Pagamentos e boletos: confirme sempre com a secretaria do polo antes de pagar.</li>
          <li>Em computador compartilhado, toque em <strong>Desconectar</strong> ao terminar.</li>
          <li>Use uma senha só para este site e ative o bloqueio de tela do celular.</li>
        </ul>`)}
    </div>
  </div>`;
  view.querySelector('.sg-page').addEventListener('click', async (e) => {
    const a = e.target.closest('[data-sg]')?.dataset.sg;
    if (a === 'cookies') ckShow(true);
    if (a === 'entrar' && typeof openAuth === 'function') openAuth('login');
    if (a === 'todos') {
      if (!confirm('Sair da sua conta em todos os aparelhos (celular, computador, tablet)? Você vai precisar entrar de novo em cada um.')) return;
      e.target.disabled = true;
      if (typeof pushDisable === 'function') await pushDisable(true).catch(() => {});
      const { error } = await sb.auth.signOut({ scope: 'global' }).catch((err) => ({ error: err })) || {};
      if (error) { e.target.disabled = false; return toast('Não foi possível sair agora. Tente de novo.'); }
      toast('Você saiu da conta em todos os aparelhos.');
      renderSeguranca(view);
    }
  });
}
window.HC_ROUTES = Object.assign(window.HC_ROUTES || {}, { seguranca: renderSeguranca });
/* o site pode ter aberto direto em #seguranca antes deste arquivo carregar */
if (location.hash === '#seguranca') renderSeguranca(document.getElementById('view'));
