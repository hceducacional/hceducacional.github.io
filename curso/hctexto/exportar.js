/* =========================================================
   HC TEXTO — BAIXAR O DOCUMENTO (Word .docx e PDF)
   HC_exportar.word(doc, nome, { fontes }) e HC_exportar.pdf(doc, nome, { fontes })
     fontes = as fontes anotadas no painel Pesquisar: o que não estiver na folha entra no fim, com os créditos das imagens
     doc  = ed.json() (o documento do editor HC Texto)
     nome = nome do arquivo (sem extensão), o mesmo do documento
   As bibliotecas só são baixadas quando o aluno clica (import dinâmico):
     curso/vendor/docx.js e curso/vendor/pdfmake.js (gerados por scripts/vendor-export.sh)
   Mantém título, tamanhos, cores, negrito/itálico/sublinhado, marca-texto, alinhamento,
   listas, tabela e imagens com legenda (as imagens viram JPEG para caber nos dois formatos).
   ========================================================= */
(() => {
  const V = () => window.HC_V || '';
  const lib = {};
  const carrega = (k) => lib[k] ||= import(new URL(`curso/vendor/${k}.js?v=${V()}`, location.href).href).catch((e) => { lib[k] = null; throw e; });

  const TAM = 12;
  const pt = (v) => parseFloat(v) || TAM;
  const hex = (c) => {
    if (!c) return null;
    c = String(c).trim();
    let m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
    if (m) { let h = m[1]; if (h.length === 3) h = h.split('').map((x) => x + x).join(''); return h.toLowerCase(); }
    m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/i.exec(c);
    if (m) return [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, '0')).join('');
    return null;
  };
  const nomeArquivo = (n) => (String(n || 'Documento').replace(/[\\/:*?"<>|]+/g, '').trim() || 'Documento').slice(0, 80);

  /* texto com as marcas → lista de pedaços { t, b, i, u, cor, realce, tam, fonte } */
  function pedacos(no) {
    const out = [];
    (no?.content || []).forEach((n) => {
      if (n.type === 'hardBreak') { out.push({ quebra: true }); return; }
      if (n.type !== 'text') return;
      const m = {}; (n.marks || []).forEach((k) => { m[k.type] = k.attrs || {}; });
      const ts = m.textStyle || {};
      out.push({ t: n.text, b: !!m.bold, i: !!m.italic, u: !!m.underline, cor: hex(ts.color), realce: m.highlight ? hex(m.highlight.color || '#fef08a') : null, tam: pt(ts.fontSize), fonte: ts.fontFamily || null });
    });
    return out;
  }

  /* imagem → JPEG (pdfmake não lê WebP; o Word aceita JPEG em qualquer versão) */
  async function imagem(src) {
    /* imagem colada pelo aluno: vem do próprio aparelho (HC_imgLocal) */
    let blob = window.HC_imgLocal?.ehLocal(src) ? await window.HC_imgLocal.blob(src) : null;
    if (!blob) {
      const r = await fetch(src, { mode: 'cors' });
      if (!r.ok) throw new Error('imagem');
      blob = await r.blob();
    }
    const bmp = await createImageBitmap(blob);
    const max = 1200, k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', 0.86);
    const bin = atob(url.split(',')[1]), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { url, bytes, w: c.width, h: c.height };
  }
  async function imagens(doc) {
    const mapa = new Map();
    const srcs = [];
    (doc.content || []).forEach((n) => { if (n.type === 'figura' && n.attrs?.src && !srcs.includes(n.attrs.src)) srcs.push(n.attrs.src); });
    await Promise.all(srcs.map(async (s) => { try { mapa.set(s, await imagem(s)); } catch {} }));
    return mapa;
  }

  /* créditos automáticos: tudo o que foi usado (fontes anotadas e autores das imagens) precisa estar no arquivo.
     O que o aluno já pôs na folha (passo "Inserir minhas fontes") fica como está; o que faltar entra no fim. */
  const legivel = (u) => { try { return decodeURI(u || ''); } catch { return u || ''; } };
  const textoDe = (n) => (n.text || '') + (n.content || []).map(textoDe).join(' ');
  function comCreditos(doc, fontes = []) {
    const todo = textoDe(doc).replace(/\s+/g, ' ');
    const tem = (t) => !!t && todo.includes(String(t).replace(/\s+/g, ' ').trim());
    const imgs = (doc.content || []).filter((n) => n.type === 'figura' && (n.attrs?.credito || n.attrs?.link)).map((n) => n.attrs);
    const itens = [
      ...fontes.filter((f) => f?.url && !tem(legivel(f.url))).map((f) => `${f.titulo} (Wikipédia): ${legivel(f.url)}`),
      ...imgs.map((a, i) => (tem(a.credito) || tem(legivel(a.link)) ? null : `Imagem ${i + 1}${a.titulo ? ' – ' + a.titulo : ''}: ${a.credito}${a.link ? ' – ' + legivel(a.link) : ''}`)).filter(Boolean),
    ];
    if (!itens.length) return doc;
    const jaTemFontes = (doc.content || []).some((n) => /^\s*fontes\s*:?\s*$/i.test(textoDe(n)));
    const t = (texto, marks = []) => ({ type: 'text', text: texto, marks });
    return { ...doc, content: [...(doc.content || []),
      { type: 'paragraph', content: [] },
      { type: 'paragraph', content: [t(jaTemFontes ? 'Outros créditos:' : 'Fontes e créditos:', [{ type: 'bold' }])] },
      { type: 'bulletList', content: itens.map((x) => ({ type: 'listItem', content: [{ type: 'paragraph', content: [t(x, [{ type: 'textStyle', attrs: { fontSize: '10pt' } }])] }] })) },
    ] };
  }

  function baixa(blob, nome) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* ================= WORD ================= */
  async function word(doc, nome, o = {}) {
    doc = comCreditos(doc, o.fontes);
    const [D, imgs] = await Promise.all([carrega('docx'), imagens(doc)]);
    const AL = { left: D.AlignmentType.LEFT, center: D.AlignmentType.CENTER, right: D.AlignmentType.RIGHT, justify: D.AlignmentType.JUSTIFIED };
    const LARG = 605; /* largura útil da página A4 com margens de 2,5 cm, em pixels (96 ppp) */
    const runs = (no, extra = {}) => {
      const ps = pedacos(no);
      if (!ps.length) return [new D.TextRun({ text: '', size: TAM * 2 })];
      return ps.map((p) => (p.quebra ? new D.TextRun({ break: 1 }) : new D.TextRun({
        text: p.t, bold: p.b || extra.b, italics: p.i || extra.i, underline: p.u ? {} : undefined,
        color: p.cor || undefined, size: Math.round((extra.tam || p.tam) * 2), font: p.fonte || 'Arial',
        shading: p.realce ? { type: D.ShadingType.CLEAR, color: 'auto', fill: p.realce } : undefined,
      })));
    };
    const par = (no, extra) => new D.Paragraph({ alignment: AL[no?.attrs?.textAlign] || AL.left, spacing: { after: 120, line: 300 }, children: runs(no, extra) });
    const filhos = [];
    let numeradas = 0;
    for (const n of doc.content || []) {
      if (n.type === 'paragraph') filhos.push(par(n));
      else if (n.type === 'bulletList') {
        (n.content || []).forEach((li) => (li.content || []).forEach((p) => {
          if (p.type === 'paragraph') filhos.push(new D.Paragraph({ numbering: { reference: 'marcadores', level: 0 }, alignment: AL[p.attrs?.textAlign] || AL.left, spacing: { after: 60 }, children: runs(p) }));
        }));
      } else if (n.type === 'orderedList') {
        const inst = ++numeradas;
        (n.content || []).forEach((li) => (li.content || []).forEach((p) => {
          if (p.type === 'paragraph') filhos.push(new D.Paragraph({ numbering: { reference: 'numeros', level: 0, instance: inst }, alignment: AL[p.attrs?.textAlign] || AL.left, spacing: { after: 60 }, children: runs(p) }));
        }));
      } else if (n.type === 'table') {
        const linhas = (n.content || []).map((tr) => new D.TableRow({
          children: (tr.content || []).map((td) => new D.TableCell({
            shading: td.type === 'tableHeader' ? { type: D.ShadingType.CLEAR, color: 'auto', fill: 'eef2ff' } : undefined,
            margins: { top: 80, bottom: 80, left: 120, right: 120 },
            children: (td.content || []).filter((p) => p.type === 'paragraph').map((p) => par(p, td.type === 'tableHeader' ? { b: true } : undefined)),
          })),
        }));
        if (linhas.length) filhos.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: linhas }), new D.Paragraph({ children: [] }));
      } else if (n.type === 'figura') {
        const im = imgs.get(n.attrs?.src);
        if (im) {
          const w = Math.round(LARG * Math.min(100, Math.max(15, +n.attrs.largura || 60)) / 100), h = Math.round(w * im.h / im.w);
          filhos.push(new D.Paragraph({ alignment: AL.center, spacing: { before: 120, after: 60 }, children: [new D.ImageRun({ type: 'jpg', data: im.bytes, transformation: { width: w, height: h } })] }));
        }
        if ((n.content || []).length) filhos.push(new D.Paragraph({ alignment: AL.center, spacing: { after: 200 }, children: runs(n, { tam: 10 }) }));
      }
    }
    const d = new D.Document({
      creator: 'HC Texto', title: nome,
      styles: { default: { document: { run: { font: 'Arial', size: TAM * 2 } } } },
      numbering: { config: [{ reference: 'marcadores', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '•', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
        { reference: 'numeros', levels: [{ level: 0, format: D.LevelFormat.DECIMAL, text: '%1.', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] }] },
      sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1418, right: 1418 } } }, children: filhos }],
    });
    baixa(await D.Packer.toBlob(d), `${nomeArquivo(nome)}.docx`);
  }

  /* ================= PDF ================= */
  async function pdf(doc, nome, o = {}) {
    doc = comCreditos(doc, o.fontes);
    const [M, imgs] = await Promise.all([carrega('pdfmake'), imagens(doc)]);
    const pdfMake = M.default || M;
    const LARG = 483; /* A4 (595 pt) menos as margens de 56 pt */
    const textos = (no, extra = {}) => {
      const ps = pedacos(no);
      if (!ps.length) return [{ text: ' ' }];
      return ps.map((p) => (p.quebra ? { text: '\n' } : {
        text: p.t, bold: p.b || extra.b, italics: p.i || extra.i, decoration: p.u ? 'underline' : undefined,
        color: p.cor ? `#${p.cor}` : undefined, fontSize: extra.tam || p.tam, background: p.realce ? `#${p.realce}` : undefined,
      }));
    };
    const par = (no, extra) => ({ text: textos(no, extra), alignment: no?.attrs?.textAlign || 'left', margin: [0, 0, 0, 6], lineHeight: 1.2 });
    const corpo = [];
    for (const n of doc.content || []) {
      if (n.type === 'paragraph') corpo.push(par(n));
      else if (n.type === 'bulletList') {
        corpo.push({ ul: (n.content || []).map((li) => ({ stack: (li.content || []).filter((p) => p.type === 'paragraph').map((p) => ({ ...par(p), margin: [0, 0, 0, 3] })) })), margin: [0, 0, 0, 8] });
      } else if (n.type === 'orderedList') {
        corpo.push({ ol: (n.content || []).map((li) => ({ stack: (li.content || []).filter((p) => p.type === 'paragraph').map((p) => ({ ...par(p), margin: [0, 0, 0, 3] })) })), margin: [0, 0, 0, 8] });
      } else if (n.type === 'table') {
        const body = (n.content || []).map((tr) => (tr.content || []).map((td) => ({
          stack: (td.content || []).filter((p) => p.type === 'paragraph').map((p) => ({ ...par(p, td.type === 'tableHeader' ? { b: true } : undefined), margin: [0, 0, 0, 0] })),
          fillColor: td.type === 'tableHeader' ? '#eef2ff' : undefined,
        })));
        const cols = body[0]?.length || 0;
        if (cols) corpo.push({ table: { headerRows: 1, widths: Array(cols).fill('*'), body: body.map((l) => { while (l.length < cols) l.push({ text: '' }); return l.slice(0, cols); }) },
          layout: { hLineColor: () => '#cbd5e1', vLineColor: () => '#cbd5e1', paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 4, paddingBottom: () => 4 }, margin: [0, 4, 0, 12] });
      } else if (n.type === 'figura') {
        const im = imgs.get(n.attrs?.src);
        if (im) corpo.push({ image: im.url, width: Math.round(LARG * Math.min(100, Math.max(15, +n.attrs.largura || 60)) / 100), alignment: 'center', margin: [0, 6, 0, 4] });
        if ((n.content || []).length) corpo.push({ text: textos(n, { tam: 10 }), alignment: 'center', margin: [0, 0, 0, 12] });
      }
    }
    const def = { pageSize: 'A4', pageMargins: [56, 56, 56, 56], info: { title: nome, creator: 'HC Texto' }, defaultStyle: { fontSize: TAM, color: '#000000' }, content: corpo };
    await new Promise((ok, erro) => {
      try { pdfMake.createPdf(def).getBlob((b) => { baixa(b, `${nomeArquivo(nome)}.pdf`); ok(); }); } catch (e) { erro(e); }
    });
  }

  window.HC_exportar = { word, pdf, comCreditos };
})();
