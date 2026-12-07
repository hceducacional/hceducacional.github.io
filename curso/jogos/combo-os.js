/* =========================================================
   Overclock Match — mini evento "Ordem de Serviço" (aba Arquivos do mapa)
   O jogador é o técnico: cada ordem pede uma quantidade de UM tipo de peça (sorteado). As peças daquele
   tipo que ele limpa nas partidas são entregues na ordem; ao completar, ele recebe o pagamento em moedas
   HC e abre a próxima ordem, que pede mais peças (de outro tipo, sorteado) e paga mais.
   Enquanto a ordem completa não é recebida, as peças param de contar.
   Guardado no aparelho e na conta (tabela informatica_progresso, linha "evento-JC-01-os"):
   { n: número da ordem, t: tipo da peça (0–5), tem: peças entregues }. Ao juntar aparelho e conta,
   fica a ordem mais adiantada (e, na mesma ordem, a que tem mais peças).
   ========================================================= */
window.HC_comboOS = (() => {
  const ID = 'evento-JC-01-os';
  /* quantas peças a ordem n pede e quanto paga (moedas HC); uma fase inteira paga até ~50 moedas */
  const PEDE = (n) => Math.min(500, 50 + (n - 1) * 25);       // 50, 75, 100 … até 500
  const PAGA = (n) => Math.min(300, 40 + (n - 1) * 15);       // 40, 55, 70 … até 300
  const TIPOS = 6;
  const uid = () => (typeof auth !== 'undefined' && auth?.user?.id) || 'anon';
  const lsKey = () => `hc:info:${uid()}:${ID}`;
  const online = () => uid() !== 'anon' && typeof sb !== 'undefined' && sb;
  const sorteia = (menos = -1) => { let t; do t = Math.floor(Math.random() * TIPOS); while (t === menos); return t; };
  const valido = (e) => e && Number.isInteger(e.n) && e.n >= 1 && Number.isInteger(e.t) && e.t >= 0 && e.t < TIPOS && e.tem >= 0;
  const melhor = (a, b) => (!valido(a) ? b : !valido(b) ? a : a.n !== b.n ? (a.n > b.n ? a : b) : (a.tem >= b.tem ? a : b));
  let st = null;
  const local = () => { try { return JSON.parse(localStorage.getItem(lsKey()) || 'null'); } catch { return null; } };
  const estado = () => (st ||= melhor(local(), null) || { n: 1, t: sorteia(), tem: 0 });
  const ouvintes = new Set();
  function salva() {
    const d = { ...estado(), savedAt: Date.now() };
    try { localStorage.setItem(lsKey(), JSON.stringify(d)); } catch {}
    if (online()) sb.from('informatica_progresso').upsert({ user_id: auth.user.id, licao: ID, dados: d, updated_at: new Date().toISOString() })
      .then(({ error }) => { if (error) console.info('Ordem de Serviço salva só neste aparelho:', error.message); });
    ouvintes.forEach((f) => { try { f(); } catch {} });
  }
  async function carregar() {
    const antes = JSON.stringify(estado());
    if (online()) {
      try {
        const res = await Promise.race([
          sb.from('informatica_progresso').select('dados').eq('user_id', auth.user.id).eq('licao', ID).maybeSingle(),
          new Promise((ok) => setTimeout(() => ok({ data: null }), 2500)),
        ]);
        const remoto = res?.data?.dados;
        st = melhor(estado(), remoto);
        if (!valido(remoto) || remoto.n !== st.n || remoto.tem !== st.tem) salva();
      } catch {}
    }
    if (!local()) salva();
    if (JSON.stringify(estado()) !== antes) ouvintes.forEach((f) => { try { f(); } catch {} });
    return estado();
  }
  const pronto = () => estado().tem >= PEDE(estado().n);
  /* entrega as peças do tipo pedido que o jogador limpou numa partida */
  function soma(qtd) {
    const e = estado(), pede = PEDE(e.n), de = e.tem;
    qtd = Math.max(0, Math.floor(+qtd || 0));
    if (!qtd || de >= pede) return { n: e.n, t: e.t, de, ate: de, pede, completou: false };
    e.tem = Math.min(pede, de + qtd); salva();
    return { n: e.n, t: e.t, de, ate: e.tem, pede, completou: e.tem >= pede };
  }
  /* recebe o pagamento da ordem completa e abre a próxima */
  function receber() {
    if (!pronto()) return 0;
    const e = estado(), v = PAGA(e.n);
    window.HC_cash?.add(v, `jogo-JC-01:ordem-${e.n}`);
    st = { n: e.n + 1, t: sorteia(e.t), tem: 0 }; salva();
    return v;
  }
  return { estado: () => ({ ...estado(), pede: PEDE(estado().n), paga: PAGA(estado().n) }), carregar, soma, pronto, receber, PEDE, PAGA, ouvir: (f) => { ouvintes.add(f); return () => ouvintes.delete(f); } };
})();
