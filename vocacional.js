/* =========================================================
   TESTE VOCACIONAL (Faveni HC) e área COMERCIAL
   - #teste-vocacional: qualquer pessoa faz (sem conta e sem CPF). Dados → 18 perguntas
     (uma por tela, pode voltar) → resultado com o perfil e os 3 cursos. O cálculo e o
     rodízio das consultoras ficam no banco (função voc_enviar): o navegador manda só as respostas.
   - #teste-vocacional/resultado/<token>: link do resultado (vale 90 dias).
   - #comercial (= #comercial/vocacional[/conversao|/cursos]): o setor comercial; por enquanto só o
     Teste vocacional, com testes recebidos, conversão por consultor e cursos. Só administradores e
     quem tem a tag Comercial (isComercial em auth.js; pode_comercial() no banco).
   Banco: supabase/40-teste-vocacional.sql (tabelas voc_*).
   ========================================================= */

/* ---------- perfis (dimensões) ---------- */
const VOC_DIMS = {
  EDU: { nome: 'Educação e Ensino', curto: 'Educação', cor: '#0a84ff', desc: 'Você demonstra interesse em compartilhar conhecimento, orientar pessoas e transformar vidas por meio da aprendizagem.' },
  GES: { nome: 'Gestão, Liderança e Negócios', curto: 'Gestão e negócios', cor: '#f08a00', desc: 'Seu perfil combina liderança, organização e visão de oportunidades para fazer projetos e negócios avançarem.' },
  TEC: { nome: 'Tecnologia, Dados e Inovação', curto: 'Tecnologia', cor: '#5e5ce6', desc: 'Você demonstra curiosidade, raciocínio lógico e vontade de construir soluções inovadoras para o futuro.' },
  CRI: { nome: 'Comunicação, Marketing e Criatividade', curto: 'Criatividade', cor: '#ff375f', desc: 'Sua força está em criar, comunicar ideias e conectar pessoas com mensagens que geram impacto.' },
  HUM: { nome: 'Ciências Humanas e Sociedade', curto: 'Ciências humanas', cor: '#af52de', desc: 'Você busca compreender pessoas, culturas e sociedade, com olhar crítico e sensível para diferentes realidades.' },
  SOC: { nome: 'Impacto Social e Desenvolvimento Humano', curto: 'Impacto social', cor: '#28a745', desc: 'Você valoriza relações humanas e deseja usar seu trabalho para melhorar a vida de pessoas e comunidades.' },
  FIN: { nome: 'Finanças, Economia e Análise', curto: 'Finanças', cor: '#0e9fb5', desc: 'Você se identifica com análise, planejamento e decisões baseadas em números e resultados.' },
  PUB: { nome: 'Gestão Pública, Política e Segurança', curto: 'Gestão pública', cor: '#3a5a8c', desc: 'Você se interessa pelo funcionamento das instituições e por soluções que promovam segurança, direitos e cidadania.' },
  ESP: { nome: 'Esporte e Qualidade de Vida', curto: 'Esporte', cor: '#ff6a00', desc: 'Movimento, disciplina e qualidade de vida são temas que despertam seu interesse e sua energia profissional.' },
  INT: { nome: 'Relações Internacionais, Idiomas e Comércio', curto: 'Idiomas e mundo', cor: '#00a19a', desc: 'Você tem curiosidade por idiomas, culturas e conexões entre países, pessoas e mercados.' },
};
const VOC_ORDEM = ['EDU', 'GES', 'TEC', 'CRI', 'HUM', 'SOC', 'FIN', 'PUB', 'ESP', 'INT'];

/* ---------- as 18 perguntas (ordem e alternativas iguais às do banco; os pesos ficam lá) ---------- */
const VOC_Q = [
  ['Quando você participa de um trabalho em grupo, qual atividade mais combina com você?', ['Explicar ideias e ajudar os outros a compreender.', 'Organizar as tarefas e acompanhar os resultados.', 'Resolver as partes mais técnicas ou complexas.', 'Pensar na apresentação e em formas criativas de mostrar o trabalho.']],
  ['Se você pudesse escolher uma atividade para fazer durante um dia inteiro, qual seria?', ['Participar de um projeto educacional ou social.', 'Planejar um negócio ou pensar em como fazê-lo crescer.', 'Explorar tecnologias, programas e ferramentas digitais.', 'Produzir vídeos, imagens, campanhas ou conteúdos.']],
  ['Diante de um problema difícil, qual costuma ser sua primeira atitude?', ['Conversar com as pessoas envolvidas.', 'Avaliar as possibilidades e tomar uma decisão.', 'Buscar informações, dados e padrões para encontrar a causa.', 'Procurar uma solução diferente das alternativas tradicionais.']],
  ['Qual ambiente profissional parece mais interessante para você?', ['Escola, faculdade ou projeto educacional.', 'Empresa, escritório ou meu próprio negócio.', 'Empresa de tecnologia, laboratório de inovação ou trabalho digital.', 'Agência, estúdio, produtora ou ambiente criativo.']],
  ['Qual desses assuntos você pesquisaria por vontade própria?', ['Educação, comportamento e aprendizagem.', 'Empreendedorismo, liderança e negócios.', 'Inteligência artificial, programação e novas tecnologias.', 'Marketing, redes sociais, fotografia ou design.']],
  ['Qual dessas características mais representa você?', ['Tenho facilidade para ouvir e orientar pessoas.', 'Gosto de organização e de assumir responsabilidades.', 'Sou curioso(a) e gosto de entender como as coisas funcionam.', 'Tenho muitas ideias e gosto de criar coisas diferentes.']],
  ['Qual projeto você escolheria para participar?', ['Desenvolver uma ação para melhorar a educação de uma comunidade.', 'Criar uma empresa e elaborar sua estratégia de crescimento.', 'Desenvolver um aplicativo ou solução tecnológica.', 'Criar a identidade e a campanha de lançamento de uma marca.']],
  ['Qual habilidade você mais gostaria de desenvolver?', ['Ensinar e me comunicar melhor.', 'Liderar pessoas e administrar projetos.', 'Programar, analisar dados ou dominar novas tecnologias.', 'Criar, comunicar e influenciar pessoas.']],
  ['Se tivesse que trabalhar com números, qual situação pareceria mais interessante?', ['Utilizá-los para ensinar ou realizar pesquisas.', 'Analisar custos, investimentos e resultados de uma empresa.', 'Transformar grandes volumes de dados em informações úteis.', 'Analisar métricas de campanhas e comportamento do público.']],
  ['Qual dessas situações faria você sentir que seu trabalho tem propósito?', ['Ver alguém aprender algo graças à minha orientação.', 'Perceber que minha decisão ajudou uma organização a crescer.', 'Criar uma solução que facilite a vida de muitas pessoas.', 'Ajudar pessoas ou comunidades a superar dificuldades sociais.']],
  ['Quando acompanha notícias, qual assunto costuma despertar mais sua atenção?', ['Educação, cultura e sociedade.', 'Economia, empresas e mercado.', 'Tecnologia, ciência e inovação.', 'Política, direitos, segurança e questões sociais.']],
  ['Imagine que você recebeu recursos para desenvolver um projeto. O que faria?', ['Criaria uma iniciativa educacional.', 'Investiria em um negócio com potencial de crescimento.', 'Criaria uma plataforma ou produto tecnológico.', 'Desenvolveria um projeto social para atender uma comunidade.']],
  ['Qual dessas possibilidades profissionais mais desperta sua curiosidade?', ['Trabalhar com esporte, movimento e qualidade de vida.', 'Trabalhar com finanças, economia ou planejamento.', 'Trabalhar com segurança, políticas públicas ou administração pública.', 'Trabalhar com relações entre países, culturas e mercados internacionais.']],
  ['Se você tivesse que estudar profundamente um assunto, qual escolheria?', ['História, sociedade, filosofia ou comportamento humano.', 'Biologia, química, física ou funcionamento da natureza.', 'Matemática, estatística, dados ou raciocínio lógico.', 'Idiomas, comunicação, cultura ou relações internacionais.']],
  ['Em uma empresa, qual setor você teria mais curiosidade de conhecer?', ['Recursos Humanos e desenvolvimento de pessoas.', 'Financeiro, planejamento e controladoria.', 'Tecnologia, sistemas e análise de dados.', 'Marketing, comercial e relacionamento com clientes.']],
  ['Qual frase mais combina com o profissional que você gostaria de ser?', ['Quero contribuir para o desenvolvimento das pessoas.', 'Quero liderar, empreender e alcançar grandes resultados.', 'Quero trabalhar com inovação e construir soluções para o futuro.', 'Quero compreender a sociedade e contribuir para transformá-la.']],
  ['Se você pudesse desenvolver uma segunda grande habilidade, escolheria:', ['Falar outros idiomas e compreender diferentes culturas.', 'Trabalhar com criatividade, imagem, música ou comunicação.', 'Desenvolver disciplina física e conhecimentos relacionados ao esporte.', 'Compreender leis, governo, segurança e funcionamento das instituições.']],
  ['Para finalizar: qual dessas conquistas faria você se sentir mais realizado profissionalmente?', ['Ser reconhecido por ensinar, orientar e transformar vidas por meio da educação.', 'Administrar uma organização ou construir um negócio de sucesso.', 'Desenvolver uma solução tecnológica inovadora.', 'Trabalhar em uma profissão que gere impacto positivo na sociedade.']],
];
const VOC_N = VOC_Q.length;
const VOC_LETRAS = ['A', 'B', 'C', 'D'];
const VOC_UFS = [['AC', 'Acre'], ['AL', 'Alagoas'], ['AP', 'Amapá'], ['AM', 'Amazonas'], ['BA', 'Bahia'], ['CE', 'Ceará'], ['DF', 'Distrito Federal'], ['ES', 'Espírito Santo'],
  ['GO', 'Goiás'], ['MA', 'Maranhão'], ['MT', 'Mato Grosso'], ['MS', 'Mato Grosso do Sul'], ['MG', 'Minas Gerais'], ['PA', 'Pará'], ['PB', 'Paraíba'], ['PR', 'Paraná'],
  ['PE', 'Pernambuco'], ['PI', 'Piauí'], ['RJ', 'Rio de Janeiro'], ['RN', 'Rio Grande do Norte'], ['RS', 'Rio Grande do Sul'], ['RO', 'Rondônia'], ['RR', 'Roraima'],
  ['SC', 'Santa Catarina'], ['SP', 'São Paulo'], ['SE', 'Sergipe'], ['TO', 'Tocantins']];
const VOC_STATUS = { 'Novo': '#0a84ff', 'Contato realizado': '#f08a00', 'Em negociação': '#af52de', 'Matriculado': '#28a745', 'Não interessado': '#8e8e93' };

const vocErr = (err) => {
  console.error(err);
  const m = String(err?.message || err || '');
  if (/voc_|does not exist|could not find the (table|function)/i.test(m)) return 'O teste vocacional ainda não foi ativado no banco. Rode o script supabase/40-teste-vocacional.sql no Supabase.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sem conexão. Verifique a internet e tente de novo.';
  if (/^[A-ZÉÁÍÓÚ].{8,140}\.$/.test(m) && !/permission|violates|syntax/i.test(m)) return m; // mensagens do próprio teste (em português)
  return 'Não foi possível concluir agora. Tente de novo em instantes.';
};
const vocUuid = () => (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
const vocFone = (d = '') => { d = String(d).replace(/\D/g, '').slice(0, 11); if (d.length < 3) return d; return `(${d.slice(0, 2)}) ${d.length > 10 ? d.slice(2, 7) + '-' + d.slice(7) : d.slice(2, 6) + (d.length > 6 ? '-' + d.slice(6) : '')}`; };
const vocPrimeiro = (n = '') => String(n).trim().split(/\s+/)[0] || '';
const vocQuando = (iso) => { if (!iso) return '—'; const d = new Date(iso), p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const vocRm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- estado do teste (guardado na aba: recarregar a página não perde as respostas) ---------- */
const VOC_KEY = 'hc:voc:teste', VOC_ULT = 'hc:voc:ultimo';
const vocNovo = () => ({ etapa: 'intro', q: 0, resp: Array(VOC_N).fill(null), dados: { uf: 'MA' }, requestId: vocUuid(), inicio: 0 });
let VOC = (() => { try { const s = JSON.parse(sessionStorage.getItem(VOC_KEY)); if (s?.resp?.length === VOC_N) return s; } catch {} return vocNovo(); })();
const vocSave = () => { try { sessionStorage.setItem(VOC_KEY, JSON.stringify(VOC)); } catch {} };

/* municípios do IBGE (guardados 24 h no aparelho) */
async function vocMunicipios(uf) {
  const k = `hc:voc:mun:${uf}`;
  try { const c = JSON.parse(localStorage.getItem(k)); if (c && Date.now() - c.t < 864e5) return c.l; } catch {}
  const r = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`);
  if (!r.ok) throw new Error('ibge');
  const l = (await r.json()).map((m) => [m.id, m.nome]).sort((a, b) => a[1].localeCompare(b[1], 'pt'));
  try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), l })); } catch {}
  return l;
}

/* troca de tela com um deslize curto (só opacidade e posição) */
function vocSwap(box, html, dir = 1) {
  box.innerHTML = html; paintIcons(box);
  if (!vocRm()) box.firstElementChild?.animate([{ opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.28, .11, .32, 1)' });
}

/* =========================================================
   PÁGINA DO TESTE
   ========================================================= */
function vocPage(view) {
  view.innerHTML = '<div class="wrap voc"><div class="voc-stage" id="voc-stage"></div></div>';
  vocDraw(1);
}
function vocDraw(dir) {
  const box = document.getElementById('voc-stage'); if (!box) return;
  if (VOC.etapa === 'dados') return vocDados(box, dir);
  if (VOC.etapa === 'q') return vocPergunta(box, dir);
  if (VOC.etapa === 'envio') return vocEnviar(box);
  return vocIntro(box, dir);
}

/* ---------- 1. abertura ---------- */
function vocIntro(box, dir) {
  const ult = localStorage.getItem(VOC_ULT);
  const andamento = VOC.resp.some((r) => r != null);
  vocSwap(box, `
    <div class="voc-intro">
      <section class="voc-hero">
        <div class="voc-hero-txt">
          <p class="voc-kicker"><span>Faveni · HC</span>Teste vocacional</p>
          <h1>Descubra qual graduação combina com você!</h1>
          <p class="voc-sub">Responda algumas perguntas rápidas e descubra quais cursos mais combinam com suas habilidades, interesses e objetivos profissionais.</p>
          <p class="voc-hl"><i data-icon="clock"></i>São apenas alguns minutos para conhecer melhor o seu futuro profissional.</p>
          <div class="voc-hero-act">
            <button type="button" class="voc-cta" data-go="${andamento ? 'q' : 'dados'}">${andamento ? `Continuar do ponto em que parei` : 'Começar meu teste'}<i data-icon="right"></i></button>
            ${andamento ? '<button type="button" class="voc-link" data-reset>Começar do zero</button>' : ''}
          </div>
          <small class="voc-note">Teste gratuito • Resultado imediato</small>
        </div>
        <div class="voc-hero-art" aria-hidden="true">
          <span class="voc-cap">${icon('cap')}</span>
          <div class="voc-mini" style="--c:#0a84ff;--d:0"><b>92%</b><span><strong>Pedagogia</strong><small>Licenciatura</small></span></div>
          <div class="voc-mini" style="--c:#5e5ce6;--d:1"><b>89%</b><span><strong>Ciência de Dados</strong><small>Tecnólogo</small></span></div>
          <div class="voc-mini" style="--c:#ff375f;--d:2"><b>86%</b><span><strong>Marketing</strong><small>Tecnólogo</small></span></div>
        </div>
      </section>
      <section class="voc-steps" aria-label="Como funciona">
        <div><span style="--c:#0a84ff">1</span><strong>Seus dados</strong><small>Nome, WhatsApp e cidade. Não pedimos CPF.</small></div>
        <div><span style="--c:#af52de">2</span><strong>18 perguntas</strong><small>Uma por tela, com 4 alternativas. Dá para voltar.</small></div>
        <div><span style="--c:#28a745">3</span><strong>Seu resultado</strong><small>Seu perfil e os 3 cursos que mais combinam com você.</small></div>
      </section>
      ${ult ? `<a class="voc-ult" href="#teste-vocacional/resultado/${esc(ult)}"><i data-icon="star"></i><span><strong>Ver meu último resultado</strong><small>O teste que você fez neste aparelho</small></span><i data-icon="right"></i></a>` : ''}
    </div>`, dir);
  box.querySelector('[data-go]').addEventListener('click', (e) => {
    VOC.etapa = e.currentTarget.dataset.go;
    if (VOC.etapa === 'q' && !vocDadosOk()) VOC.etapa = 'dados';
    vocSave(); vocDraw(1); window.scrollTo({ top: 0 });
  });
  box.querySelector('[data-reset]')?.addEventListener('click', () => { VOC = vocNovo(); vocSave(); vocDraw(-1); });
}

/* ---------- 2. identificação ---------- */
const vocDadosOk = (d = VOC.dados) => d.nome && d.whatsapp && d.email && d.uf && d.municipio && d.consentimento;
function vocDados(box, dir) {
  const d = VOC.dados, p = typeof auth !== 'undefined' ? auth.profile : null;
  if (!d.nome && p?.name) d.nome = p.name;
  if (!d.email && (p?.email || (typeof auth !== 'undefined' && auth.user?.email))) d.email = p?.email || auth.user.email;
  vocSwap(box, `
    <form class="voc-card voc-form" novalidate autocomplete="on">
      <button type="button" class="voc-back" data-back><i data-icon="left"></i>Voltar</button>
      <p class="voc-kicker dark"><span>Passo 1 de 2</span>Seus dados</p>
      <h2>Antes de começar, conte quem é você.</h2>
      <p class="voc-muted">Usamos esses dados só para mostrar seu resultado e para uma consultora do polo falar com você. <b>Não pedimos CPF.</b></p>
      <div class="voc-fields">
        <label class="voc-f full"><span>Nome completo</span><input name="nome" autocomplete="name" maxlength="120" placeholder="Ex.: Maria da Silva Souza" value="${esc(d.nome || '')}" required></label>
        <label class="voc-f"><span>WhatsApp com DDD</span><input name="whatsapp" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="(98) 98888-7777" value="${esc(vocFone(d.whatsapp || ''))}" required></label>
        <label class="voc-f"><span>E-mail</span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="160" placeholder="voce@email.com" value="${esc(d.email || '')}" required></label>
        <label class="voc-f"><span>Estado</span><select name="uf" required><option value="">Escolha o estado</option>${VOC_UFS.map(([s, n]) => `<option value="${s}"${d.uf === s ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="voc-f"><span>Município</span><select name="municipio" required disabled><option value="">Escolha o estado primeiro</option></select><em class="voc-mun-msg" aria-live="polite"></em></label>
        <label class="voc-hp" aria-hidden="true">Site<input name="site" tabindex="-1" autocomplete="off"></label>
      </div>
      <label class="voc-check"><input type="checkbox" name="consentimento"${d.consentimento ? ' checked' : ''}><span class="voc-box">${icon('check')}</span>
        <span>Autorizo o HC Instituto Educacional e o Polo Faveni de Humberto de Campos a guardar meus dados e minhas respostas para me mostrar o resultado e entrar em contato pelo WhatsApp sobre cursos. <a href="#privacidade" target="_blank" rel="noopener">Política de Privacidade</a></span></label>
      <p class="voc-msg" role="alert"></p>
      <button type="submit" class="voc-cta full">Continuar para as perguntas<i data-icon="right"></i></button>
    </form>`, dir);
  const f = box.querySelector('form'), mun = f.elements.municipio, msg = f.querySelector('.voc-msg'), mmsg = f.querySelector('.voc-mun-msg');
  const carregar = async () => {
    const uf = f.elements.uf.value;
    mun.innerHTML = `<option value="">${uf ? 'Carregando municípios…' : 'Escolha o estado primeiro'}</option>`; mun.disabled = true; mmsg.innerHTML = '';
    if (!uf) return;
    try {
      const l = await vocMunicipios(uf);
      if (f.elements.uf.value !== uf) return;
      mun.innerHTML = `<option value="">Escolha o município</option>` + l.map(([id, n]) => `<option value="${id}"${String(d.municipioId) === String(id) && d.uf === uf ? ' selected' : ''}>${esc(n)}</option>`).join('');
      mun.disabled = false;
    } catch {
      mun.innerHTML = '<option value="">Não foi possível carregar</option>';
      mmsg.innerHTML = 'Sem conexão com a lista de municípios. <button type="button" data-retry>Tentar de novo</button>';
    }
  };
  f.elements.uf.addEventListener('change', () => { d.municipio = ''; d.municipioId = ''; carregar(); });
  f.addEventListener('click', (e) => { if (e.target.closest('[data-retry]')) carregar(); });
  f.elements.whatsapp.addEventListener('input', (e) => { e.target.value = vocFone(e.target.value); });
  box.querySelector('[data-back]').addEventListener('click', () => { VOC.etapa = 'intro'; vocSave(); vocDraw(-1); });
  carregar();
  f.addEventListener('submit', (e) => {
    e.preventDefault(); msg.textContent = '';
    const v = (n) => f.elements[n].value.trim();
    const nome = v('nome').replace(/\s+/g, ' '), fone = v('whatsapp').replace(/\D/g, ''), email = v('email').toLowerCase();
    const bad = (el, t) => { msg.textContent = t; f.elements[el]?.focus(); };
    if (nome.length < 3 || !/\S+\s+\S+/.test(nome)) return bad('nome', 'Digite seu nome e sobrenome.');
    if (!/^[1-9][0-9]9?[0-9]{8}$/.test(fone)) return bad('whatsapp', 'Digite o WhatsApp com DDD, ex.: (98) 98888-7777.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad('email', 'Digite um e-mail válido.');
    if (!v('uf')) return bad('uf', 'Escolha o estado.');
    if (!v('municipio')) return bad('municipio', 'Escolha o município.');
    if (!f.elements.consentimento.checked) return bad('consentimento', 'Para continuar, marque a autorização de uso dos dados.');
    Object.assign(d, { nome, whatsapp: fone, email, uf: v('uf'), municipioId: v('municipio'), municipio: mun.selectedOptions[0].textContent, consentimento: true, site: v('site') });
    VOC.etapa = 'q'; if (!VOC.inicio) VOC.inicio = Date.now();
    vocSave(); vocDraw(1); window.scrollTo({ top: 0 });
  });
}

/* ---------- 3. perguntas ---------- */
function vocPergunta(box, dir) {
  const i = Math.min(Math.max(0, VOC.q), VOC_N - 1), [txt, ops] = VOC_Q[i], sel = VOC.resp[i];
  const feitas = VOC.resp.filter((r) => r != null).length, ultima = i === VOC_N - 1;
  vocSwap(box, `
    <div class="voc-card voc-q">
      <header class="voc-qhead">
        <button type="button" class="voc-round" data-prev aria-label="Voltar"><i data-icon="left"></i></button>
        <div class="voc-prog"><span>Pergunta <b>${i + 1}</b> de ${VOC_N}</span><span class="voc-bar"><i style="width:${(feitas / VOC_N) * 100}%"></i></span></div>
      </header>
      <h2 class="voc-qt">${esc(txt)}</h2>
      <div class="voc-opts" role="radiogroup" aria-label="${esc(txt)}">
        ${ops.map((o, k) => `<button type="button" class="voc-opt${sel === k ? ' on' : ''}" role="radio" aria-checked="${sel === k}" data-k="${k}">
          <span class="voc-letter">${VOC_LETRAS[k]}</span><span class="voc-opt-t">${esc(o)}</span><span class="voc-tick">${icon('check')}</span></button>`).join('')}
      </div>
      <footer class="voc-qfoot">
        ${ultima ? `<button type="button" class="voc-cta full" data-fim ${VOC.resp.every((r) => r != null) ? '' : 'disabled'}>Ver meu resultado<i data-icon="right"></i></button>`
          : `<button type="button" class="voc-next" data-next ${sel == null ? 'disabled' : ''}>Próxima<i data-icon="right"></i></button>`}
      </footer>
    </div>`, dir);
  let t;
  box.querySelector('.voc-opts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    VOC.resp[i] = +b.dataset.k; vocSave();
    box.querySelectorAll('.voc-opt').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
    box.querySelector('.voc-bar i').style.width = `${(VOC.resp.filter((r) => r != null).length / VOC_N) * 100}%`;
    const n = box.querySelector('[data-next]'); if (n) n.disabled = false;
    const fim = box.querySelector('[data-fim]'); if (fim) fim.disabled = !VOC.resp.every((r) => r != null);
    clearTimeout(t);
    if (!ultima) t = setTimeout(() => { if (VOC.q === i) { VOC.q = i + 1; vocSave(); vocDraw(1); } }, 330);
  });
  box.querySelector('[data-prev]').addEventListener('click', () => {
    clearTimeout(t);
    if (i === 0) VOC.etapa = 'dados'; else VOC.q = i - 1;
    vocSave(); vocDraw(-1);
  });
  box.querySelector('[data-next]')?.addEventListener('click', () => { clearTimeout(t); VOC.q = i + 1; vocSave(); vocDraw(1); });
  box.querySelector('[data-fim]')?.addEventListener('click', () => {
    const falta = VOC.resp.findIndex((r) => r == null);
    if (falta >= 0) { VOC.q = falta; vocSave(); return vocDraw(-1); }
    VOC.etapa = 'envio'; vocSave(); vocDraw(1);
  });
}

/* ---------- 4. envio (o banco calcula o resultado) ---------- */
async function vocEnviar(box) {
  vocSwap(box, `<div class="voc-card voc-wait"><span class="voc-spin" aria-hidden="true"></span><h2>Calculando seu resultado…</h2><p class="voc-muted">Estamos comparando suas respostas com os cursos.</p></div>`);
  const d = VOC.dados;
  const espera = Math.max(0, 15500 - (Date.now() - VOC.inicio)); // o banco recusa testes feitos em menos de 15 s
  if (espera) await new Promise((r) => setTimeout(r, Math.min(espera, 15500)));
  const min = new Promise((r) => setTimeout(r, 900)); // tempo mínimo para a tela de cálculo não piscar
  try {
    if (typeof sb === 'undefined' || !sb) throw new Error('Failed to fetch');
    const { data, error } = await sb.rpc('voc_enviar', { p: {
      requestId: VOC.requestId, nome: d.nome, whatsapp: d.whatsapp, email: d.email, uf: d.uf, municipio: d.municipio, municipioId: d.municipioId,
      consentimento: !!d.consentimento, site: d.site || '', respostas: VOC.resp, inicio: VOC.inicio } });
    if (error) throw error;
    await min;
    try { localStorage.setItem(VOC_ULT, data.token); } catch {}
    VOC = vocNovo(); vocSave();
    vocResultadoTela(box, data, true);
    history.replaceState(null, '', `#teste-vocacional/resultado/${data.token}`);
  } catch (err) {
    await min;
    if (!document.getElementById('voc-stage')) return;
    vocSwap(box, `<div class="voc-card voc-wait"><span class="voc-erro">${icon('alert')}</span><h2>Não foi possível enviar.</h2><p class="voc-muted">${esc(vocErr(err))}</p>
      <p class="voc-muted small">Suas respostas continuam guardadas.</p>
      <div class="voc-row"><button type="button" class="voc-cta" data-retry>Tentar de novo</button><button type="button" class="voc-link" data-rev>Revisar respostas</button></div></div>`);
    box.querySelector('[data-retry]').addEventListener('click', () => vocEnviar(box));
    box.querySelector('[data-rev]').addEventListener('click', () => { VOC.etapa = 'q'; VOC.q = VOC_N - 1; vocSave(); vocDraw(-1); });
  }
}

/* ---------- 5. resultado ---------- */
function vocMsgZap(r) {
  const cs = (r.cursos || []).map((c) => c.nome);
  return `Olá! Fiz o Teste Vocacional Faveni HC. Meu nome é ${r.nome}. Meu perfil foi ${VOC_DIMS[r.perfil]?.nome || r.perfil} e minhas principais recomendações foram ${cs.slice(0, -1).join(', ')} e ${cs[cs.length - 1]}. Gostaria de receber mais informações sobre minha graduação.`;
}
/* por que o curso combina: as dimensões fortes do curso em que a pessoa mais pontuou */
function vocPorque(c, pts) {
  const ds = VOC_ORDEM.filter((k) => +(c.pesos?.[k] || 0) >= 6 && +(pts?.[k] || 0) > 0).sort((a, b) => pts[b] - pts[a]).slice(0, 2).map((k) => VOC_DIMS[k].curto.toLowerCase());
  return ds.length ? `Combina com o seu lado de ${ds.join(' e ')}.` : 'Combina com o conjunto das suas respostas.';
}
const vocRing = (v, cor) => { const R = 26, C = 2 * Math.PI * R; return `<svg class="voc-ring" viewBox="0 0 64 64" style="--c:${cor}"><circle cx="32" cy="32" r="${R}" class="bg"/><circle cx="32" cy="32" r="${R}" class="fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" data-off="${(C * (1 - v / 100)).toFixed(1)}"/></svg><b>${v}%</b>`; };
function vocResultadoTela(box, r, novo = false) {
  const P = VOC_DIMS[r.perfil] || VOC_DIMS.EDU, pts = r.pontos || {}, mx = Math.max(1, ...Object.values(pts).map(Number));
  const top = VOC_ORDEM.filter((k) => pts[k] > 0).sort((a, b) => pts[b] - pts[a] || VOC_ORDEM.indexOf(a) - VOC_ORDEM.indexOf(b)).slice(0, 4);
  const zap = `https://wa.me/${r.consultora_fone}?text=${encodeURIComponent(vocMsgZap(r))}`;
  vocSwap(box, `
    <div class="voc-res">
      <section class="voc-res-hero" style="--c:${P.cor}">
        <p class="voc-kicker"><span>Faveni · HC</span>${novo ? 'Pronto!' : 'Resultado do teste vocacional'}</p>
        <h1>${esc(vocPrimeiro(r.nome))}, seu perfil é <em>${esc(P.nome)}</em></h1>
        <p class="voc-sub">${esc(P.desc)}</p>
        <div class="voc-dims">${top.map((k) => `<div style="--c:${VOC_DIMS[k].cor}"><span>${esc(VOC_DIMS[k].curto)}</span><b><i data-w="${Math.round((pts[k] / mx) * 100)}"></i></b></div>`).join('')}</div>
      </section>
      <h2 class="voc-h2">Os 3 cursos que mais combinam com você</h2>
      <div class="voc-cursos">${(r.cursos || []).map((c, k) => `
        <article class="voc-curso" style="--c:${P.cor}">
          <span class="voc-rank">${k + 1}º</span>
          <div class="voc-ring-box">${vocRing(+c.afinidade || 0, k ? '#8e8e93' : P.cor)}</div>
          <h3>${esc(c.nome)}</h3>
          <p class="voc-pills"><span>${esc(c.tipo)}</span><span>${esc(c.modalidade)}</span></p>
          <p class="voc-why">${esc(vocPorque(c, pts))}</p>
        </article>`).join('')}</div>
      <p class="voc-disc">O percentual é um índice de afinidade calculado a partir das suas respostas. Ele ajuda a orientar a escolha, mas não é uma garantia nem um diagnóstico.</p>
      <section class="voc-falar">
        <div class="voc-falar-t"><span class="voc-av">${esc((r.consultora || '?')[0])}</span><div><strong>Fale com ${esc(r.consultora)}</strong><small>Consultora do Polo Faveni de Humberto de Campos</small></div></div>
        <div class="voc-falar-b">
          <a class="voc-zap" href="${esc(zap)}" target="_blank" rel="noopener">${icon('whatsapp')}Quero saber mais sobre meu curso</a>
          <a class="voc-zap soft" href="${esc(zap)}" target="_blank" rel="noopener">${icon('chat')}Falar com um consultor</a>
        </div>
      </section>
      <div class="voc-row center">
        <button type="button" class="voc-link" data-copy><i data-icon="link"></i>Copiar link do resultado</button>
        <button type="button" class="voc-link" data-redo><i data-icon="refresh"></i>Refazer o teste</button>
      </div>
    </div>`);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    box.querySelectorAll('.voc-ring .fg').forEach((c) => { c.style.strokeDashoffset = c.dataset.off; });
    box.querySelectorAll('.voc-dims i').forEach((b) => { b.style.width = b.dataset.w + '%'; });
  }));
  box.querySelector('[data-copy]').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}#teste-vocacional/resultado/${r.token}`;
    try { await navigator.clipboard.writeText(url); toast('Link copiado. Ele vale por 90 dias.'); } catch { prompt('Copie o link do seu resultado:', url); }
  });
  box.querySelector('[data-redo]').addEventListener('click', () => { VOC = vocNovo(); VOC.etapa = 'dados'; vocSave(); location.hash = '#teste-vocacional'; });
}
async function vocResultadoLink(view, token) {
  view.innerHTML = '<div class="wrap voc"><div class="voc-stage" id="voc-stage"><div class="voc-card voc-wait"><span class="voc-spin"></span><h2>Abrindo o resultado…</h2></div></div></div>';
  const box = document.getElementById('voc-stage');
  try {
    if (!/^[0-9a-f-]{36}$/i.test(token || '')) throw new Error('link');
    const { data, error } = await sb.rpc('voc_resultado', { p_token: token });
    if (error) throw error;
    if (!data) throw new Error('link');
    if (document.getElementById('voc-stage') === box) vocResultadoTela(box, data);
  } catch (err) {
    box.innerHTML = `<div class="voc-card voc-wait"><span class="voc-erro">${icon('alert')}</span><h2>Resultado não encontrado.</h2>
      <p class="voc-muted">${String(err?.message) === 'link' ? 'O link está incompleto ou já passou dos 90 dias de validade.' : esc(vocErr(err))}</p>
      <div class="voc-row"><a class="voc-cta" href="#teste-vocacional">Fazer o teste</a></div></div>`;
  }
}

/* =========================================================
   ÁREA COMERCIAL (#comercial)
   ========================================================= */
const CM = { ready: false, testes: [], equipe: [], cursos: null, q: '', st: '', per: 'mes', data: '' };
// barra de cima: as funções do setor comercial (por enquanto só o Teste vocacional; as próximas entram aqui)
const CM_NAV = [['vocacional', 'Teste vocacional', 'cap', '#4aa3ff', '#0a5fd7']];
// dentro do Teste vocacional
const CM_SUB = [['', 'Testes recebidos', 'users'], ['conversao', 'Conversão e relatórios', 'report'], ['cursos', 'Cursos', 'cap']];
async function cmLoad() {
  const [t, e] = await Promise.all([secFetchAll('voc_testes', '*', 'created_at'), sb.rpc('voc_equipe')]);
  if (e.error) throw e.error;
  Object.assign(CM, { testes: t.reverse(), equipe: e.data || [], ready: true });
}
const cmNome = (id) => CM.equipe.find((x) => x.id === id)?.nome || (id ? 'Equipe' : '—');
const cmPill = (s) => `<span class="sc-pill" style="--c:${VOC_STATUS[s] || '#6e6e73'}"><i></i>${esc(s)}</span>`;
const cmDia = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const cmContar = (arr) => { const m = new Map(); arr.forEach((x) => m.set(x, (m.get(x) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'pt')); };

function cmShell(view, tab, title, sub, body) { // tab = parte do Teste vocacional; title fica no cartão da parte
  view.innerHTML = `
  <div class="wrap sc cm">
    <header class="sc-head">
      <div><p class="page-kicker">Setor comercial</p><h1 class="page-title">Comercial</h1><p class="page-sub">As ferramentas do comercial num lugar só. Escolha uma na barra abaixo.</p></div>
      <div class="sc-head-act"><button type="button" class="btn-soft" data-recarregar><i data-icon="refresh"></i>Atualizar</button></div>
    </header>
    <nav class="sc-nav ap-pills" role="tablist" aria-label="Seções do comercial">
      <span class="ap-pill-ind" aria-hidden="true"></span>
      ${CM_NAV.map(([r, t, ico, a, b]) => `<a href="#comercial/${r}" data-t="${r}" role="tab" aria-selected="${r === 'vocacional'}" class="ap-pill ${r === 'vocacional' ? 'on' : ''}" style="--a:${a};--b:${b}"><i data-icon="${ico}"></i><span>${t}</span></a>`).join('')}
    </nav>
    <div class="cm-subbar">
      <nav class="cm-seg" aria-label="Partes do teste vocacional">
        ${CM_SUB.map(([r, t, ico]) => `<a href="#comercial/vocacional${r ? '/' + r : ''}" class="${tab === r ? 'on' : ''}"${tab === r ? ' aria-current="page"' : ''}><i data-icon="${ico}"></i><span>${t}</span></a>`).join('')}
      </nav>
      <a class="btn-soft" href="#teste-vocacional" target="_blank" rel="noopener"><i data-icon="external"></i>Abrir o teste</a>
    </div>
    <div class="cm-parte"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>
    <div class="sc-body">${body}</div>
  </div>`;
  paintIcons(view);
  const nav = view.querySelector('.sc-nav'), ind = nav.querySelector('.ap-pill-ind'), on = nav.querySelector('.ap-pill.on');
  const move = () => { if (!on) return; ind.style.transition = 'none'; ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`;
    ind.style.setProperty('--a', on.style.getPropertyValue('--a')); ind.style.setProperty('--b', on.style.getPropertyValue('--b')); };
  move(); document.fonts?.ready.then(move); new ResizeObserver(move).observe(nav);
  view.querySelector('[data-recarregar]').addEventListener('click', () => { CM.ready = false; CM.cursos = null; route(); });
}

/* ---------- testes recebidos ---------- */
function cmTestes(view) {
  const T = CM.testes, hoje = secToday();
  const doMes = T.filter((t) => cmDia(t.created_at).slice(0, 7) === hoje.slice(0, 7)).length;
  const perfil = cmContar(T.map((t) => t.perfil))[0], curso = cmContar(T.flatMap((t) => (t.cursos || []).map((c) => c.nome)))[0];
  const stat = (n, t, cor = '') => `<div class="cm-stat"${cor ? ` style="--c:${cor}"` : ''}><b>${n}</b><small>${t}</small></div>`;
  const body = `
    <div class="cm-stats">
      ${stat(T.length.toLocaleString('pt-BR'), 'testes no total')}
      ${stat(T.filter((t) => cmDia(t.created_at) === hoje).length, 'hoje')}
      ${stat(doMes, 'neste mês')}
      ${stat(T.filter((t) => t.status === 'Matriculado').length, 'matrículas', '#28a745')}
      ${stat(perfil ? esc(VOC_DIMS[perfil[0]]?.curto || perfil[0]) : '—', 'perfil mais frequente', perfil ? VOC_DIMS[perfil[0]]?.cor : '')}
      ${stat(curso ? esc(curso[0]) : '—', 'curso mais recomendado')}
    </div>
    <div class="sc-tools">
      <label class="sc-search"><i data-icon="search"></i><input type="search" id="cm-q" placeholder="Buscar por nome, WhatsApp ou e-mail" value="${esc(CM.q)}" autocomplete="off"></label>
      <button type="button" class="btn-soft" data-xlsx><i data-icon="report"></i>Baixar planilha</button>
    </div>
    <div class="sc-chips" role="tablist">
      <button type="button" data-st="" class="${!CM.st ? 'on' : ''}">Todos <em>${T.length}</em></button>
      ${Object.entries(VOC_STATUS).map(([s, c]) => `<button type="button" data-st="${esc(s)}" style="--c:${c}" class="${CM.st === s ? 'on' : ''}"><i></i>${s} <em>${T.filter((t) => t.status === s).length}</em></button>`).join('')}
    </div>
    <p class="sc-result" id="cm-count"></p>
    <div class="sc-list" id="cm-list"></div>
    <button type="button" class="btn-soft sc-more" id="cm-more" hidden>Mostrar mais</button>`;
  cmShell(view, '', 'Testes recebidos', 'Cada teste vocacional feito no site chega aqui. Toque para ver as respostas e registrar o atendimento.', body);
  let lim = 60;
  const filtrados = () => {
    const q = secFold(CM.q.trim()), qd = q.replace(/\D/g, '');
    return T.filter((t) => (!CM.st || t.status === CM.st) && (!q || secFold(t.nome).includes(q) || t.email.includes(q) || (qd.length >= 3 && t.whatsapp.includes(qd))));
  };
  const draw = () => {
    const l = filtrados();
    $('#cm-count').textContent = `${l.length.toLocaleString('pt-BR')} ${l.length === 1 ? 'teste' : 'testes'}`;
    $('#cm-list').innerHTML = l.slice(0, lim).map((t) => { const P = VOC_DIMS[t.perfil] || {}; return `
      <button type="button" class="sc-item cm-item" data-id="${t.id}">
        <span class="sc-av" style="background:${P.cor || '#8e8e93'};color:#fff">${esc(initials(t.nome))}</span>
        <span class="sc-item-t"><b>${esc(t.nome)}</b><small>${vocQuando(t.created_at)} · ${esc(t.municipio)}/${esc(t.uf)} · ${esc(vocFone(t.whatsapp))}</small></span>
        <span class="sc-item-c"><small><b style="color:${P.cor || 'inherit'}">${esc(P.curto || t.perfil)}</b> · ${esc(t.cursos?.[0]?.nome || '')}</small>${cmPill(t.status)}</span>
        <i data-icon="right" class="sc-go"></i></button>`; }).join('')
      || `<div class="sc-none"><p>${T.length ? 'Nenhum teste encontrado com esse filtro.' : 'Nenhum teste recebido ainda. Quando alguém fizer o teste vocacional, ele aparece aqui.'}</p></div>`;
    paintIcons($('#cm-list'));
    $('#cm-more').hidden = l.length <= lim;
  };
  $('#cm-q').addEventListener('input', (e) => { CM.q = e.target.value; lim = 60; draw(); });
  $('#cm-more').addEventListener('click', () => { lim += 60; draw(); });
  view.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => { CM.st = b.dataset.st; lim = 60; view.querySelectorAll('[data-st]').forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
  $('#cm-list').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) cmFicha(CM.testes.find((t) => t.id === b.dataset.id), draw); });
  view.querySelector('[data-xlsx]').addEventListener('click', () => {
    const l = filtrados();
    secCsv('testes-vocacionais', ['Data', 'Nome', 'WhatsApp', 'E-mail', 'Município', 'UF', 'Perfil', 'Curso 1', '% 1', 'Curso 2', '% 2', 'Curso 3', '% 3', 'Consultora (rodízio)', 'Status', 'Última mudança por', 'Última mudança em', '1º atendimento', 'Notas'],
      l.map((t) => [vocQuando(t.created_at), t.nome, vocFone(t.whatsapp), t.email, t.municipio, t.uf, VOC_DIMS[t.perfil]?.nome || t.perfil,
        ...[0, 1, 2].flatMap((k) => [t.cursos?.[k]?.nome || '', t.cursos?.[k] ? +t.cursos[k].afinidade : '']),
        t.consultora, t.status, t.status_por ? cmNome(t.status_por) : '', t.status_em ? vocQuando(t.status_em) : '', t.primeiro_atendimento ? vocQuando(t.primeiro_atendimento) : '', t.notas || '']));
  });
  draw();
}

/* ficha de um teste: dados, resultado, respostas, status e notas */
function cmFicha(t, after) {
  if (!t) return;
  const P = VOC_DIMS[t.perfil] || {};
  const zapPessoa = `https://wa.me/55${t.whatsapp}?text=${encodeURIComponent(`Olá, ${vocPrimeiro(t.nome)}! Aqui é do Polo Faveni HC. Vi que você fez o nosso teste vocacional e seu perfil foi ${P.nome || t.perfil}. Posso te ajudar com informações sobre ${t.cursos?.[0]?.nome || 'os cursos'}?`)}`;
  const html = `
    <div class="cm-ficha">
      <div class="cm-top">
        <span class="sc-av" style="background:${P.cor || '#8e8e93'};color:#fff">${esc(initials(t.nome))}</span>
        <div><strong>${esc(t.nome)}</strong><small>Teste feito em ${vocQuando(t.created_at)}</small></div>
      </div>
      <div class="cm-info">
        <a href="${esc(zapPessoa)}" target="_blank" rel="noopener" class="cm-zap">${icon('whatsapp')}<span><small>WhatsApp</small>${esc(vocFone(t.whatsapp))}</span></a>
        <a href="mailto:${esc(t.email)}">${icon('mail')}<span><small>E-mail</small>${esc(t.email)}</span></a>
        <div>${icon('map')}<span><small>Cidade</small>${esc(t.municipio)}/${esc(t.uf)}</span></div>
        <div>${icon('user')}<span><small>Consultora do rodízio</small>${esc(t.consultora)} · ${esc(vocFone(String(t.consultora_fone).slice(2)))}</span></div>
      </div>
      <h4>Resultado</h4>
      <p class="cm-perfil" style="--c:${P.cor || '#8e8e93'}"><b>${esc(P.nome || t.perfil)}</b></p>
      <ol class="cm-cursos">${(t.cursos || []).map((c) => `<li><span>${esc(c.nome)}<small>${esc(c.tipo)} · ${esc(c.modalidade)}</small></span><b>${+c.afinidade}%</b></li>`).join('')}</ol>
      <div class="cm-pts">${VOC_ORDEM.map((k) => `<span style="--c:${VOC_DIMS[k].cor}" title="${esc(VOC_DIMS[k].nome)}">${k}<b>${t.pontos?.[k] ?? 0}</b></span>`).join('')}</div>
      <h4>Atendimento</h4>
      <div class="sc-cols c2">
        ${secField('Status', `<select name="status">${Object.keys(VOC_STATUS).map((s) => `<option${s === t.status ? ' selected' : ''}>${s}</option>`).join('')}</select>`)}
        <div class="cm-quem"><small>Última mudança de status</small>${t.status_em ? `${esc(cmNome(t.status_por))} · ${vocQuando(t.status_em)}` : 'Ainda não mudou'}<small>1º atendimento: ${t.primeiro_atendimento ? vocQuando(t.primeiro_atendimento) : '—'}</small></div>
        ${secField('Notas do comercial', `<textarea name="notas" rows="3" maxlength="10000" placeholder="Ex.: ligou dia 05, quer começar em fevereiro">${esc(t.notas || '')}</textarea>`, 'full')}
      </div>
      <details class="cm-resp"><summary>Respostas do teste (18)</summary><ol>${VOC_Q.map(([q, ops], i) => { const k = t.respostas?.[i]; return `<li><small>${esc(q)}</small><b>${k != null ? `${VOC_LETRAS[k]}. ${esc(ops[k])}` : '—'}</b></li>`; }).join('')}</ol></details>
    </div>`;
  secSheet('Teste vocacional', html, { wide: true, saveLabel: 'Salvar atendimento', onSave: async (form) => {
    const status = form.elements.status.value, notas = form.elements.notas.value;
    const { error } = await sb.rpc('voc_atualizar', { p_id: t.id, p_status: status, p_notas: notas });
    if (error) throw error;
    const agora = new Date().toISOString(), mudou = status !== t.status;
    if (mudou) { if (t.status === 'Novo' && !t.primeiro_atendimento) t.primeiro_atendimento = agora; t.status_por = auth.user?.id; t.status_em = agora; if (!CM.equipe.some((x) => x.id === auth.user?.id)) CM.equipe.push({ id: auth.user?.id, nome: auth.profile?.name || 'Você' }); }
    Object.assign(t, { status, notas });
    toast('Atendimento salvo.');
    cmTestes(document.getElementById('view'));
  } });
}

/* ---------- conversão e relatórios ---------- */
async function cmConversao(view) {
  if (!CM.data) CM.data = secToday();
  const T = CM.testes;
  const barras = (lista, cor) => { const mx = Math.max(1, ...lista.map((x) => x[1])); return lista.map(([n, v]) => `<li><span>${esc(n)}</span><b><i style="width:${(v / mx) * 100}%;background:${typeof cor === 'function' ? cor(n) : cor}"></i></b><em>${v}</em></li>`).join('') || '<li class="cm-vazio">Sem dados ainda.</li>'; };
  const perfis = cmContar(T.map((t) => t.perfil)).map(([k, v]) => [VOC_DIMS[k]?.nome || k, v]);
  const cursos = cmContar(T.flatMap((t) => (t.cursos || []).map((c) => c.nome))).slice(0, 10);
  const meses = cmContar(T.map((t) => cmDia(t.created_at).slice(0, 7))).sort((a, b) => a[0].localeCompare(b[0])).slice(-12).map(([m, v]) => [`${MESES[+m.slice(5) - 1].slice(0, 3)}/${m.slice(2, 4)}`, v]);
  const corPerfil = (n) => Object.values(VOC_DIMS).find((d) => d.nome === n)?.cor || '#8e8e93';
  const body = `
    <section class="sc-block">
      <h3><i data-icon="trophy"></i>Conversão por consultor</h3>
      <div class="cm-per">
        <div class="sc-chips">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map(([v, t]) => `<button type="button" data-per="${v}" class="${CM.per === v ? 'on' : ''}">${t}</button>`).join('')}</div>
        <label class="cm-data"><span>Data de referência</span><input type="date" id="cm-data" value="${CM.data}" max="${secToday()}"></label>
      </div>
      <div id="cm-conv"><div class="sc-loading"><span></span>Calculando…</div></div>
      <p class="cm-regra">Conta os contatos cujo <b>1º atendimento</b> (saída de “Novo”) caiu no período, no horário de Brasília, agrupados por quem fez a última mudança de status. Matrículas = desses contatos, os que estão hoje como “Matriculado”. Não é o número de matrículas feitas no período.</p>
    </section>
    <div class="cm-rel">
      <section class="sc-block"><h3><i data-icon="star"></i>Perfis mais frequentes</h3><ul class="cm-bars">${barras(perfis, corPerfil)}</ul></section>
      <section class="sc-block"><h3><i data-icon="cap"></i>Cursos mais recomendados</h3><ul class="cm-bars">${barras(cursos, '#0a84ff')}</ul></section>
      <section class="sc-block"><h3><i data-icon="calendar"></i>Testes por mês</h3><ul class="cm-bars">${barras(meses, '#34c759')}</ul></section>
    </div>`;
  cmShell(view, 'conversao', 'Conversão e relatórios', 'Atendimentos, matrículas e o que o teste mais recomenda.', body);
  const conv = async () => {
    const box = $('#cm-conv'); if (!box) return;
    const { data, error } = await sb.rpc('voc_conversao', { p_periodo: CM.per, p_data: CM.data });
    if (!$('#cm-conv')) return;
    if (error) { box.innerHTML = `<p class="cm-vazio">${esc(vocErr(error))}</p>`; return; }
    const L = data.linhas || [], at = L.reduce((s, x) => s + +x.atendidos, 0), mt = L.reduce((s, x) => s + +x.matriculas, 0);
    const pc = (m, a) => (a ? `${Math.round((m / a) * 1000) / 10}%`.replace('.', ',') : '0%');
    const de = data.inicio.split('-').reverse().join('/'), ate = data.fim.split('-').reverse().join('/');
    box.innerHTML = `<p class="cm-periodo">Período: <b>${de === ate ? de : `${de} a ${ate}`}</b></p>
      <div class="cm-tab"><table><thead><tr><th>Consultor</th><th>Contatos atendidos</th><th>Matrículas</th><th>Conversão</th></tr></thead>
      <tbody>${L.map((x) => `<tr><td>${esc(x.nome)}</td><td>${x.atendidos}</td><td>${x.matriculas}</td><td><b>${pc(+x.matriculas, +x.atendidos)}</b></td></tr>`).join('') || '<tr><td colspan="4" class="cm-vazio">Ninguém da equipe comercial ainda.</td></tr>'}</tbody>
      <tfoot><tr><td>Total</td><td>${at}</td><td>${mt}</td><td><b>${pc(mt, at)}</b></td></tr></tfoot></table></div>`;
  };
  view.querySelectorAll('[data-per]').forEach((b) => b.addEventListener('click', () => { CM.per = b.dataset.per; view.querySelectorAll('[data-per]').forEach((x) => x.classList.toggle('on', x === b)); conv(); }));
  $('#cm-data').addEventListener('change', (e) => { if (e.target.value) { CM.data = e.target.value; conv(); } });
  conv();
}

/* ---------- cursos (ativar/desativar e pesos: só administradores mudam) ---------- */
async function cmCursos(view) {
  const adm = window.HC_isAdmin?.();
  if (!CM.cursos) {
    view.innerHTML = '<div class="wrap sc"><div class="sc-loading"><span></span>Carregando os cursos…</div></div>';
    try { CM.cursos = await secFetchAll('voc_cursos', '*', 'id'); } catch (err) { toast(vocErr(err)); CM.cursos = []; }
    if (!location.hash.startsWith('#comercial/vocacional/cursos')) return;
  }
  const body = `
    <div class="sc-tools"><label class="sc-search"><i data-icon="search"></i><input type="search" id="cm-cq" placeholder="Buscar curso" autocomplete="off"></label></div>
    <p class="sc-result">${CM.cursos.filter((c) => c.ativo).length} de ${CM.cursos.length} cursos ativos no teste${adm ? '' : ' · só administradores mudam os cursos'}</p>
    <div class="sc-list" id="cm-clist"></div>`;
  cmShell(view, 'cursos', 'Cursos do teste', 'Os cursos que o teste pode recomendar e o peso de cada perfil (0 a 10). Terapia Ocupacional nunca é recomendada.', body);
  const draw = () => {
    const q = secFold($('#cm-cq').value.trim());
    $('#cm-clist').innerHTML = CM.cursos.filter((c) => !q || secFold(c.nome).includes(q)).map((c) => `
      <div class="sc-item cm-curso${c.ativo ? '' : ' off'}" data-c="${c.id}">
        <span class="sc-item-t"><b>${esc(c.nome)}</b><small>${esc(c.tipo)} · ${esc(c.modalidade)}</small></span>
        <span class="cm-pesos">${VOC_ORDEM.filter((k) => +c.pesos[k] > 0).sort((a, b) => c.pesos[b] - c.pesos[a]).map((k) => `<span style="--c:${VOC_DIMS[k].cor}">${k} ${c.pesos[k]}</span>`).join('')}</span>
        ${adm ? `<button type="button" class="sc-mini" data-pesos>Pesos</button><label class="cm-sw" title="${c.ativo ? 'Ativo' : 'Inativo'}"><input type="checkbox" data-ativo ${c.ativo ? 'checked' : ''}><i></i></label>` : (c.ativo ? '' : '<small class="sc-faint">Inativo</small>')}
      </div>`).join('') || '<div class="sc-none"><p>Nenhum curso encontrado.</p></div>';
  };
  $('#cm-cq').addEventListener('input', draw);
  $('#cm-clist').addEventListener('change', async (e) => {
    const inp = e.target.closest('[data-ativo]'); if (!inp) return;
    const c = CM.cursos.find((x) => x.id === +inp.closest('[data-c]').dataset.c);
    const { error } = await sb.from('voc_cursos').update({ ativo: inp.checked }).eq('id', c.id);
    if (error) { inp.checked = !inp.checked; return toast(vocErr(error)); }
    c.ativo = inp.checked; toast(c.ativo ? 'Curso ativado.' : 'Curso desativado. Os resultados já gravados não mudam.'); cmCursos(view);
  });
  $('#cm-clist').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pesos]'); if (!b) return;
    const c = CM.cursos.find((x) => x.id === +b.closest('[data-c]').dataset.c);
    secSheet(`Pesos · ${c.nome}`, `<p class="cm-regra">De 0 a 10: quanto o curso combina com cada perfil. Mudanças valem para os próximos testes.</p>
      <div class="sc-cols c2">${VOC_ORDEM.map((k) => secField(VOC_DIMS[k].nome, `<input type="number" name="${k}" min="0" max="10" step="1" value="${+c.pesos[k] || 0}" inputmode="numeric">`)).join('')}</div>`,
    { onSave: async (form, msg) => {
      const pesos = Object.fromEntries(VOC_ORDEM.map((k) => [k, Math.round(+form.elements[k].value)]));
      if (Object.values(pesos).some((v) => !(v >= 0 && v <= 10))) { msg('Use números de 0 a 10.'); return false; }
      if (!Object.values(pesos).some((v) => v > 0)) { msg('Defina pelo menos um peso maior que zero.'); return false; }
      const { error } = await sb.from('voc_cursos').update({ pesos }).eq('id', c.id);
      if (error) { msg(vocErr(error)); return false; }
      c.pesos = pesos; toast('Pesos salvos.'); draw();
    } });
  });
  draw();
}

/* ---------- rotas ---------- */
let cmLastR = '';
window.HC_ROUTES = Object.assign(window.HC_ROUTES || {}, {
  'teste-vocacional': (view, r = 'teste-vocacional') => {
    const p = r.split('/');
    if (p[1] === 'resultado') return vocResultadoLink(view, p[2]);
    vocPage(view);
  },
  comercial: async (view, r = 'comercial') => {
    // endereço antigo ou desconhecido (#comercial/cursos...): vai para o Teste vocacional
    if (r.split('/')[1] && r.split('/')[1] !== 'vocacional') { r = 'comercial/vocacional'; history.replaceState(null, '', '#' + r); }
    const fresh = !cmLastR.startsWith('comercial'); cmLastR = r;
    const tab = r.split('/')[2] || '';
    if (!CM.ready || fresh) {
      view.innerHTML = '<div class="wrap sc"><div class="sc-loading"><span></span>Carregando o comercial…</div></div>';
      try { await cmLoad(); } catch (err) {
        view.innerHTML = `<div class="wrap sc"><section class="soon">${pageHead('Comercial', 'Quase lá.', esc(vocErr(err)))}<button type="button" class="btn-dark" onclick="cmLastR='';route()">Tentar de novo</button></section></div>`;
        return;
      }
      if ((location.hash || '').slice(1) !== r) return;
    }
    if (tab === 'conversao') return cmConversao(view);
    if (tab === 'cursos') return cmCursos(view);
    cmTestes(view);
  },
});
addEventListener('hashchange', () => { if (!location.hash.startsWith('#comercial')) cmLastR = ''; });
if (/^#(teste-vocacional|comercial)/.test(location.hash)) route(); // abriu direto aqui antes deste arquivo carregar
