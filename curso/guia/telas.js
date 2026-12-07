/* =========================================================
   TELAS DAS MINI-AULAS (HC_telas) — peças reutilizáveis do cursor-guia
   Cada passo do roteiro com "tela" mostra uma destas telas animadas:
     ideia     → título, cartões que entram um a um, frase em destaque e botão
     cartoes   → arrastar cartões para as caixas certas (ou clicar no cartão e depois na caixa)
     escolha   → escolher a melhor opção (ex.: qual busca é melhor)
     montagem  → um documento se montando de cima para baixo, com o nome de cada parte
     cores     → escolher uma combinação de 2 ou 3 cores (fica salva para o resto da atividade)
     pergunta  → pergunta rápida: { p, opcoes: ['…'], certa: n, explica, dicas: ['por opção'] }
     ligar     → ligar colunas: { pares: [{ a, b, porque }] } (toca na esquerda e depois no par da direita)
     ordenar   → pôr em ordem: { itens: ['1º', '2º', '3º'], dicas: ['por posição'] } (toca na ordem certa)
   Uso: HC_telas.mostrar(caixa, tela, aula)
     aula.pronto()      → a tela foi concluída (o guia confere e passa)
     aula.dica(texto)   → mostra uma dica calma no balão
     aula.erro(texto)   → o aluno errou: conta no relatório e sobe a ajuda (sem ele, vira dica)
     aula.valor(k, v)   → guarda uma escolha (ex.: a paleta de cores)
   Passo pronto para o roteiro: HC_telas.passo({ id, etapa, mensagem, tela }) já traz alvo, demonstração e validar.
   data-guia: aula-seguir · cartao-N · caixa-<id> · opcao-N · opcao-certa · paleta-N · ligar-a-N / ligar-b-N · ordenar-N
   Só transform e opacity nas animações.
   ========================================================= */
(() => {
  if (window.HC_telas) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SVG = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  /* ícones Lucide (ISC) usados nas telas: o roteiro escolhe pelo nome */
  const IC = {
    escola: SVG('<path d="M21.42 10.92a1 1 0 0 0-.02-1.84L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0z"/><path d="M22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>'),
    trabalho: SVG('<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>'),
    casa: SVG('<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    raio: SVG('<path d="M4 14a1 1 0 0 1-.8-1.6l9.9-10.2a.5.5 0 0 1 .9.5l-1.9 6A1 1 0 0 0 13 10h7a1 1 0 0 1 .8 1.6l-9.9 10.2a.5.5 0 0 1-.9-.5l1.9-6A1 1 0 0 0 11 14z"/>'),
    escudo: SVG('<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>'),
    livro: SVG('<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>'),
    ideia: SVG('<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/>'),
    lapis: SVG('<path d="M21.2 6.8a1 1 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8L2 21.4a.5.5 0 0 0 .6.6L7 20.7a2 2 0 0 0 .8-.5z"/><path d="m15 5 4 4"/>'),
    lupa: SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 2.2),
    check: SVG('<path d="M20 6 9 17l-5-5"/>', 2.8),
    x: SVG('<path d="M18 6 6 18M6 6l12 12"/>', 2.8),
    seta: SVG('<path d="M5 12h14M13 6l6 6-6 6"/>', 2.4),
    sol: SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>'),
    musica: SVG('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
    planeta: SVG('<circle cx="12" cy="12" r="3"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><path d="M10.4 21.9a10 10 0 0 0 9.9-15.4M13.5 2.1a10 10 0 0 0-9.8 15.4"/>'),
    pata: SVG('<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.8 1C6.5 17.5 4.5 16.8 4.5 16.8A3.5 3.5 0 0 1 5.5 10Z"/>'),
    robo: SVG('<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>'),
    jogo: SVG('<path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><rect width="20" height="12" x="2" y="6" rx="2"/>'),
    mais: SVG('<path d="M5 12h14M12 5v14"/>', 2.4),
    tabela: SVG('<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18"/>'),
    pdf: SVG('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M12 18v-6M9 15l3 3 3-3"/>'),
    doc: SVG('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>'),
    cadeado: SVG('<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>'),
    mao: SVG('<path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>'),
  };
  const CORES = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#059669', '#0891b2'];
  const topo = (t) => `
    ${t.kicker ? `<span class="tl-kicker">${esc(t.kicker)}</span>` : ''}
    <h2 class="tl-titulo">${esc(t.titulo)}</h2>
    ${t.texto ? `<p class="tl-texto">${t.texto}</p>` : ''}`;
  const botao = (t, rot = 'Entendi! Próximo') => `<button type="button" class="tl-seguir" data-guia="aula-seguir">${esc(t.botao || rot)}${IC.seta}</button>`;

  /* ---------- ideia ---------- */
  function ideia(caixa, t, aula) {
    caixa.innerHTML = `
      <div class="tl tl-ideia">
        ${topo(t)}
        <div class="tl-itens">${(t.itens || []).map((it, i) => `
          <div class="tl-item" style="--i:${i};--c:${it.cor || CORES[i % CORES.length]}">
            <span class="tl-item-ic">${IC[it.icone] || IC.ideia}</span>
            <b>${esc(it.t)}</b>${it.d ? `<small>${esc(it.d)}</small>` : ''}
          </div>`).join('')}</div>
        ${t.passos ? `<div class="tl-fluxo">${t.passos.map((p, i) => `${i ? `<span class="tl-fluxo-seta" style="--i:${i}">${IC.seta}</span>` : ''}<div class="tl-fluxo-p" style="--i:${i};--c:${p.cor || CORES[i % CORES.length]}"><span>${IC[p.icone] || IC.ideia}</span><b>${esc(p.t)}</b></div>`).join('')}</div>` : ''}
        ${t.destaque ? `<p class="tl-destaque" style="--i:${(t.itens || t.passos || []).length}">${t.destaque}</p>` : ''}
        ${botao(t)}
      </div>`;
    caixa.querySelector('[data-guia="aula-seguir"]').addEventListener('click', () => aula.pronto());
  }

  /* ---------- cartões para arrastar ---------- */
  function cartoes(caixa, t, aula) {
    const lista = t.cartoes.map((c, i) => ({ ...c, n: i + 1 }));
    caixa.innerHTML = `
      <div class="tl tl-cartoes">
        ${topo(t)}
        <div class="tl-monte">${lista.map((c) => `<button type="button" class="tl-cartao" data-guia="cartao-${c.n}" data-n="${c.n}" data-c="${c.c}" style="--i:${c.n - 1}"><span>${esc(c.t)}</span></button>`).join('')}</div>
        <div class="tl-caixas">${t.caixas.map((cx) => `
          <div class="tl-caixa ${cx.id}" data-guia="caixa-${cx.id}" data-cx="${cx.id}">
            <div class="tl-caixa-t"><span>${cx.id === 'ok' ? IC.check : IC.x}</span><b>${esc(cx.t)}</b></div>
            <div class="tl-caixa-l"></div>
            <p class="tl-caixa-v">Solte aqui</p>
          </div>`).join('')}</div>
        <p class="tl-ajuda">${IC.mao}Arraste cada cartão para a caixa certa, ou clique no cartão e depois na caixa.</p>
      </div>`;
    const monte = caixa.querySelector('.tl-monte');
    let escolhido = null;
    const solta = (card, cxEl) => {
      const c = lista[+card.dataset.n - 1];
      if (c.c !== cxEl.dataset.cx) {
        card.classList.remove('treme'); void card.offsetWidth; card.classList.add('treme');
        errou(aula, c.porque || 'Quase! Pense de novo: esse cartão vai na outra caixa.');
        return false;
      }
      card.classList.remove('sel', 'treme'); card.disabled = true; card.classList.add('certo');
      card.style.transform = '';
      cxEl.querySelector('.tl-caixa-l').append(card);
      cxEl.classList.add('tem');
      if (!monte.querySelector('.tl-cartao')) { caixa.querySelector('.tl-cartoes').classList.add('feito'); aula.pronto(); }
      return true;
    };
    /* clicar no cartão e depois na caixa */
    caixa.addEventListener('click', (e) => {
      if (arrastou) { arrastou = false; return; }
      const card = e.target.closest('.tl-monte .tl-cartao');
      if (card) { escolhido = card === escolhido ? null : card; monte.querySelectorAll('.tl-cartao').forEach((x) => x.classList.toggle('sel', x === escolhido)); return; }
      const cx = e.target.closest('.tl-caixa');
      if (cx && escolhido) { if (solta(escolhido, cx)) escolhido = null; }
    });
    /* arrastar com o mouse ou o dedo (só transform) */
    let arrastou = false;
    monte.addEventListener('pointerdown', (e) => {
      const card = e.target.closest('.tl-cartao'); if (!card || e.button > 0) return;
      const x0 = e.clientX, y0 = e.clientY; let mexeu = false, sobre = null;
      card.setPointerCapture(e.pointerId);
      const mv = (ev) => {
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (!mexeu && Math.hypot(dx, dy) < 6) return;
        if (!mexeu) { mexeu = true; card.classList.add('voando'); }
        card.style.transform = `translate3d(${dx}px,${dy}px,0) rotate(${Math.max(-6, Math.min(6, dx / 30))}deg)`;
        card.style.visibility = 'hidden';
        const alvo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.tl-caixa');
        card.style.visibility = '';
        if (alvo !== sobre) { sobre?.classList.remove('sobre'); sobre = alvo; sobre?.classList.add('sobre'); }
      };
      const up = () => {
        card.removeEventListener('pointermove', mv); card.removeEventListener('pointerup', up); card.removeEventListener('pointercancel', up);
        sobre?.classList.remove('sobre');
        if (!mexeu) return;
        arrastou = true; setTimeout(() => { arrastou = false; }, 0);
        card.classList.remove('voando');
        if (!(sobre && solta(card, sobre))) {
          card.animate([{ transform: card.style.transform }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.3,1.3,.5,1)' });
          card.style.transform = '';
        }
      };
      card.addEventListener('pointermove', mv); card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
    });
  }

  /* ---------- escolher a melhor opção ---------- */
  function escolha(caixa, t, aula) {
    caixa.innerHTML = `
      <div class="tl tl-escolha">
        ${topo(t)}
        ${t.pergunta ? `<span class="tl-pergunta">${esc(t.pergunta)}</span>` : ''}
        <div class="tl-opcoes">${t.opcoes.map((o, i) => `
          <button type="button" class="tl-opcao${t.busca ? ' busca' : ''}" data-guia="opcao-${i + 1}${o.certo ? ' opcao-certa' : ''}" data-i="${i}" style="--i:${i}">
            ${t.busca ? `<span class="tl-op-ic">${IC.lupa}</span>` : ''}<span class="tl-op-t">${esc(o.t)}</span><em></em>
          </button>`).join('')}</div>
        <p class="tl-porque" aria-live="polite"></p>
        ${botao(t, 'Próximo')}
      </div>`;
    const raiz = caixa.querySelector('.tl'), porque = caixa.querySelector('.tl-porque');
    caixa.querySelector('.tl-opcoes').addEventListener('click', (e) => {
      const b = e.target.closest('.tl-opcao'); if (!b || raiz.classList.contains('feito')) return;
      const o = t.opcoes[+b.dataset.i];
      if (!o.certo) {
        b.classList.remove('errada'); void b.offsetWidth; b.classList.add('errada');
        b.querySelector('em').innerHTML = IC.x;
        errou(aula, o.porque || 'Quase! Tente a outra opção.');
        return;
      }
      b.classList.add('certa'); b.querySelector('em').innerHTML = IC.check;
      porque.innerHTML = o.porque || ''; raiz.classList.add('feito');
    });
    caixa.querySelector('[data-guia="aula-seguir"]').addEventListener('click', () => {
      if (!raiz.classList.contains('feito')) return aula.dica('Primeiro escolha a melhor opção.');
      aula.pronto();
    });
  }

  /* ---------- documento se montando ---------- */
  function montagem(caixa, t, aula) {
    const P = t.partes;
    caixa.innerHTML = `
      <div class="tl tl-montagem">
        ${topo(t)}
        <div class="tl-mont">
          <div class="tl-folha" aria-hidden="true">
            ${P.map((p, i) => `<div class="tl-pd tl-pd-${p.tipo}" style="--i:${i}" data-parte="${i}">${desenhoParte(p)}</div>`).join('')}
          </div>
          <ol class="tl-legendas">${P.map((p, i) => `<li style="--i:${i};--c:${p.cor || CORES[i % CORES.length]}" data-parte="${i}"><span>${i + 1}</span><div><b>${esc(p.nome)}</b><small>${esc(p.d)}</small></div></li>`).join('')}</ol>
        </div>
        ${botao(t)}
      </div>`;
    caixa.querySelector('[data-guia="aula-seguir"]').addEventListener('click', () => aula.pronto());
  }
  function desenhoParte(p) {
    switch (p.tipo) {
      case 'titulo': return `<b style="color:${p.cor}">${esc(p.exemplo || 'Lençóis Maranhenses')}</b><small>por: Ana Souza</small>`;
      case 'subtitulo': return `<b style="color:${p.cor}">${esc(p.exemplo || 'O que é?')}</b>`;
      case 'texto': return '<i></i><i></i><i></i><i></i>';
      case 'imagem': return `<span class="tl-pd-img"><svg viewBox="0 0 120 64" aria-hidden="true"><rect width="120" height="64" fill="#bae6fd"/><circle cx="96" cy="16" r="8" fill="#fde047"/><path d="M0 46 Q30 28 60 44 T120 40 V64 H0z" fill="#fef3c7"/><path d="M34 54 Q56 46 78 54 Q56 60 34 54z" fill="#38bdf8"/></svg></span><em>Dunas e lagoas do parque</em>`;
      case 'fontes': return '<b>Fontes:</b><i></i><i></i><i></i>';
      default: return '';
    }
  }

  /* ---------- escolher as cores ---------- */
  function cores(caixa, t, aula) {
    caixa.innerHTML = `
      <div class="tl tl-cores">
        ${topo(t)}
        <div class="tl-cores-g">
          <div class="tl-paletas">${t.paletas.map((p, i) => `
            <button type="button" class="tl-paleta" data-guia="paleta-${i + 1}" data-i="${i}" style="--i:${i}">
              <span class="tl-pal-c">${p.cores.map((c) => `<i style="background:${c}"></i>`).join('')}</span><b>${esc(p.nome)}</b><small>${esc(p.d || '')}</small>
            </button>`).join('')}</div>
          <div class="tl-previa" aria-live="polite">
            <span class="tl-previa-k">Prévia</span>
            <div class="tl-previa-f">
              <b class="tl-pv-t">Meu tema</b><small class="tl-pv-n">por: Ana Souza</small>
              <b class="tl-pv-s">O que é?</b><i></i><i></i>
              <b class="tl-pv-s2">Curiosidades</b><i></i><i></i>
            </div>
          </div>
        </div>
        ${botao(t, 'Usar estas cores')}
      </div>`;
    const raiz = caixa.querySelector('.tl');
    let sel = null;
    const pinta = (i) => {
      const p = t.paletas[i]; sel = i;
      raiz.querySelectorAll('.tl-paleta').forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
      raiz.style.setProperty('--p1', p.cores[0]); raiz.style.setProperty('--p2', p.cores[1] || p.cores[0]); raiz.style.setProperty('--p3', p.cores[2] || p.cores[1] || p.cores[0]);
      raiz.classList.add('escolheu');
      aula.valor?.('paleta', { nome: p.nome, cores: p.cores });
    };
    raiz.querySelector('.tl-paletas').addEventListener('click', (e) => { const b = e.target.closest('.tl-paleta'); if (b) pinta(+b.dataset.i); });
    raiz.querySelector('[data-guia="aula-seguir"]').addEventListener('click', () => {
      if (sel == null) return aula.dica('Primeiro escolha uma combinação de cores.');
      aula.pronto();
    });
  }

  /* ---------- escolher o tema ---------- */
  function temas(caixa, t, aula) {
    caixa.innerHTML = `
      <div class="tl tl-temas">
        ${topo(t)}
        <div class="tl-temas-g">${t.temas.map((m, i) => `
          <button type="button" class="tl-tema" data-guia="tema-${i + 1}" data-t="${esc(m.t)}" style="--i:${i};--c1:${m.c[0]};--c2:${m.c[1]}">
            <span class="tl-tema-ic">${IC[m.icone] || IC.ideia}</span><b>${esc(m.t)}</b><em>${IC.check}</em>
          </button>`).join('')}
          <button type="button" class="tl-tema tl-tema-outro" data-guia="tema-outro" style="--i:${t.temas.length};--c1:#94a3b8;--c2:#475569">
            <span class="tl-tema-ic">${IC.mais}</span><b>Outro tema</b><em>${IC.check}</em>
          </button>
        </div>
        <label class="tl-outro" hidden><span>Qual é o seu tema?</span><input type="text" maxlength="60" placeholder="Escreva o tema" data-guia="tema-texto"></label>
        ${botao(t, 'Começar com este tema')}
      </div>`;
    const raiz = caixa.querySelector('.tl'), outro = raiz.querySelector('.tl-outro'), inp = outro.querySelector('input');
    let escolhido = t.atual || '';
    const marca = (b) => {
      raiz.querySelectorAll('.tl-tema').forEach((x) => x.classList.toggle('on', x === b));
      raiz.classList.toggle('escolheu', !!escolhido.trim());
    };
    if (escolhido) {
      const b = [...raiz.querySelectorAll('.tl-tema')].find((x) => x.dataset.t === escolhido) || raiz.querySelector('.tl-tema-outro');
      if (b.classList.contains('tl-tema-outro')) { outro.hidden = false; inp.value = escolhido; }
      marca(b);
    }
    raiz.querySelector('.tl-temas-g').addEventListener('click', (e) => {
      const b = e.target.closest('.tl-tema'); if (!b) return;
      const ehOutro = b.classList.contains('tl-tema-outro');
      outro.hidden = !ehOutro;
      escolhido = ehOutro ? inp.value : b.dataset.t;
      marca(b);
      if (ehOutro) inp.focus();
    });
    inp.addEventListener('input', () => { escolhido = inp.value; raiz.classList.toggle('escolheu', !!escolhido.trim()); });
    raiz.querySelector('[data-guia="aula-seguir"]').addEventListener('click', () => {
      if (escolhido.trim().length < 3) return aula.dica('Primeiro escolha um tema.');
      aula.valor?.('tema', escolhido.trim());
      aula.pronto();
    });
  }

  /* ---------- conclusão ---------- */
  function fim(caixa, t, aula) {
    const pecas = [...Array(26)].map((_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * 90}ms;--r:${(i * 53) % 360}deg;--c:${CORES[i % CORES.length]}"></i>`).join('');
    caixa.innerHTML = `
      <div class="tl tl-fim">
        <div class="tl-confete" aria-hidden="true">${pecas}</div>
        <span class="tl-fim-selo">${IC.check}</span>
        ${topo(t)}
        <div class="tl-fim-prof"><span>${IC.mao}</span><p>Chame o professor para conferir e liberar as suas <b>${esc(t.moedas || '1.000')} Moedas HC</b></p></div>
        <div class="tl-fim-acoes">
          <button type="button" class="tl-fim-b pdf" data-guia="baixar-pdf">${IC.pdf}<span>Baixar PDF</span></button>
          <button type="button" class="tl-fim-b word" data-guia="baixar-word">${IC.doc}<span>Baixar Word (.docx)</span></button>
          <button type="button" class="tl-fim-b ver" data-guia="ver-documento">${IC.livro}<span>Ver o meu documento</span></button>
        </div>
        <button type="button" class="tl-fim-libera" data-guia="liberar-moedas">${IC.cadeado}<span>${t.liberado ? 'Moedas liberadas! Ir ao Banco HC' : 'Professor: conferir e liberar as moedas'}</span></button>
        ${t.liberado ? '' : '<p class="tl-fim-nota">Baixe o PDF ou o Word antes: quando o professor liberar as moedas, o documento sai do site.</p>'}
      </div>`;
    caixa.querySelector('.tl-fim').addEventListener('click', (e) => {
      const b = e.target.closest('[data-guia]'); if (!b) return;
      aula.acao?.(b.dataset.guia, b);
    });
  }

  /* ---------- pergunta rápida (uma pergunta só, para ver se entendeu e não só clicou) ---------- */
  function pergunta(caixa, t, aula) {
    escolha(caixa, {
      kicker: t.kicker || 'Pergunta rápida', titulo: t.p || t.titulo, texto: t.texto, botao: t.botao || 'Próximo',
      opcoes: t.opcoes.map((o, i) => (typeof o === 'string'
        ? { t: o, certo: i === t.certa, porque: i === t.certa ? (t.explica || '') : (t.dicas?.[i] || t.dica || 'Quase! Leia de novo e pense com calma.') }
        : o)),
    }, aula);
    caixa.querySelector('.tl').classList.add('tl-pergunta-q');
  }

  /* ---------- ligar colunas ---------- */
  const embaralha = (a) => {
    const b = [...a];
    for (let k = b.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [b[k], b[j]] = [b[j], b[k]]; }
    /* nunca na mesma ordem do certo */
    if (b.length > 1 && b.every((x, k) => x === a[k])) b.push(b.shift());
    return b;
  };
  function ligar(caixa, t, aula) {
    const pares = t.pares.map((p, i) => ({ ...p, n: i + 1 }));
    const dir = embaralha(pares);
    caixa.innerHTML = `
      <div class="tl tl-ligar">
        ${topo(t)}
        <div class="tl-lg">
          <svg class="tl-lg-linhas" aria-hidden="true"></svg>
          <div class="tl-lg-col">${pares.map((p, i) => `<button type="button" class="tl-lg-it a" data-guia="ligar-a-${p.n}" data-n="${p.n}" style="--i:${i}"><span>${esc(p.a)}</span><i></i></button>`).join('')}</div>
          <div class="tl-lg-col">${dir.map((p, i) => `<button type="button" class="tl-lg-it b" data-guia="ligar-b-${p.n}" data-n="${p.n}" style="--i:${i}"><i></i><span>${esc(p.b)}</span></button>`).join('')}</div>
        </div>
        <p class="tl-ajuda">${IC.mao}${esc(t.ajuda || 'Toque num item da esquerda e depois no par dele na direita.')}</p>
        <p class="tl-porque" aria-live="polite"></p>
      </div>`;
    const raiz = caixa.querySelector('.tl'), lg = raiz.querySelector('.tl-lg'), svg = raiz.querySelector('.tl-lg-linhas'), porque = raiz.querySelector('.tl-porque');
    let sel = null, feitos = 0;
    const ligados = [];
    const desenha = () => {
      const R0 = lg.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${R0.width} ${R0.height}`);
      svg.innerHTML = ligados.map(([a, b, c]) => {
        const ra = a.querySelector('i').getBoundingClientRect(), rb = b.querySelector('i').getBoundingClientRect();
        const x1 = ra.left + ra.width / 2 - R0.left, y1 = ra.top + ra.height / 2 - R0.top, x2 = rb.left + rb.width / 2 - R0.left, y2 = rb.top + rb.height / 2 - R0.top;
        const mx = (x1 + x2) / 2;
        return `<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" stroke="${c}"/>`;
      }).join('');
    };
    const ro = new ResizeObserver(desenha); ro.observe(lg);
    lg.addEventListener('click', (e) => {
      const b = e.target.closest('.tl-lg-it'); if (!b || b.classList.contains('ok')) return;
      if (!sel || sel.classList.contains(b.classList.contains('a') ? 'a' : 'b')) {
        sel?.classList.remove('sel'); sel = sel === b ? null : b; sel?.classList.add('sel'); return;
      }
      const [x, y] = sel.classList.contains('a') ? [sel, b] : [b, sel];
      sel.classList.remove('sel'); sel = null;
      if (x.dataset.n !== y.dataset.n) {
        for (const el of [x, y]) { el.classList.remove('treme'); void el.offsetWidth; el.classList.add('treme'); }
        const p = pares[+x.dataset.n - 1];
        return errou(aula, p.dica || t.dica || `Quase! “${p.a}” não combina com isso. Tente outro.`);
      }
      const c = CORES[feitos % CORES.length]; feitos++;
      for (const el of [x, y]) { el.classList.add('ok'); el.style.setProperty('--c', c); }
      ligados.push([x, y, c]); desenha();
      const p = pares[+x.dataset.n - 1];
      if (p.porque) porque.textContent = p.porque;
      if (feitos === pares.length) { raiz.classList.add('feito'); if (t.explica) porque.textContent = t.explica; aula.pronto(); }
    });
  }

  /* ---------- ordenar itens (tocar na ordem certa) ---------- */
  function ordenar(caixa, t, aula) {
    const itens = t.itens.map((x, i) => ({ t: x, n: i + 1 }));
    caixa.innerHTML = `
      <div class="tl tl-ordenar">
        ${topo(t)}
        <ol class="tl-or-fila">${itens.map((x, i) => `<li style="--i:${i}"><span>${i + 1}º</span><div class="tl-or-vaga"></div></li>`).join('')}</ol>
        <div class="tl-or-monte">${embaralha(itens).map((x, i) => `<button type="button" class="tl-cartao tl-or-it" data-guia="ordenar-${x.n}" data-n="${x.n}" style="--i:${i}"><span>${esc(x.t)}</span></button>`).join('')}</div>
        <p class="tl-ajuda">${IC.mao}${esc(t.ajuda || 'Toque nos itens na ordem certa: primeiro o 1º, depois o 2º…')}</p>
        <p class="tl-porque" aria-live="polite"></p>
      </div>`;
    const raiz = caixa.querySelector('.tl'), vagas = raiz.querySelectorAll('.tl-or-vaga');
    let prox = 1;
    raiz.querySelector('.tl-or-monte').addEventListener('click', (e) => {
      const b = e.target.closest('.tl-or-it'); if (!b || b.disabled) return;
      if (+b.dataset.n !== prox) {
        b.classList.remove('treme'); void b.offsetWidth; b.classList.add('treme');
        return errou(aula, t.dicas?.[prox - 1] || (prox === 1 ? 'Quase! Pense: o que vem primeiro?' : `Quase! Esse não é o ${prox}º. O que vem depois de “${itens[prox - 2].t}”?`));
      }
      b.disabled = true; b.classList.remove('treme'); b.classList.add('certo');
      vagas[prox - 1].append(b); vagas[prox - 1].parentNode.classList.add('tem');
      prox++;
      if (prox > itens.length) { raiz.classList.add('feito'); raiz.querySelector('.tl-porque').textContent = t.explica || ''; aula.pronto(); }
    });
  }

  /* o aluno errou numa tela: conta como erro (sobe a ajuda e entra no relatório) */
  function errou(aula, msg) { (aula.erro || aula.dica)(msg); }

  /* passo pronto para o roteiro: alvo, demonstração e validar de cada tipo de tela */
  function passo(p) {
    const t = p.tela, tipo = t.tipo;
    const acao = { pergunta: 'responder', ligar: 'ligar', ordenar: 'ordenar', escolha: 'escolher_opcao' }[tipo] || 'livre';
    const base = { acao, validar: (c) => !!c.aula?.ok, ...p };
    if (p.alvo) return base;
    /* pergunta: a demonstração só passa pelas opções (lendo), sem entregar a resposta */
    if (tipo === 'pergunta') return { alvo: '[data-guia~="opcao-1"]', demonstracao: t.opcoes.map((_, k) => ({ mover: `[data-guia~="opcao-${k + 1}"]` })), ...base };
    if (tipo === 'escolha') return { alvo: '[data-guia~="opcao-certa"]', demonstracao: [{ mover: '[data-guia~="opcao-1"]' }, { mover: '[data-guia~="opcao-certa"]' }], ...base };
    if (tipo === 'ligar') return { alvo: '[data-guia="ligar-a-1"]', demonstracao: [{ clicar: '[data-guia="ligar-a-1"]' }, { clicar: '[data-guia="ligar-b-1"]' }], ...base };
    if (tipo === 'ordenar') return { alvo: '[data-guia="ordenar-1"]', demonstracao: [{ clicar: '[data-guia="ordenar-1"]' }, { clicar: '[data-guia="ordenar-2"]' }], ...base };
    if (tipo === 'cartoes') return { alvo: '[data-guia="cartao-1"]', ...base };
    return { alvo: '[data-guia="aula-seguir"]', ...base };
  }

  const TIPOS = { ideia, cartoes, escolha, montagem, cores, temas, fim, pergunta, ligar, ordenar };
  function mostrar(caixa, tela, aula) {
    const f = TIPOS[tela.tipo];
    if (!f) { caixa.innerHTML = ''; return; }
    caixa.classList.remove('tl-in'); void caixa.offsetWidth; caixa.classList.add('tl-in');
    f(caixa, tela, aula);
  }

  window.HC_telas = { mostrar, passo, tipos: TIPOS, icones: IC };
})();
