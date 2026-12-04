#!/usr/bin/env python3
"""Copia as imagens do conteúdo (bucket "site" do Supabase) para assets/conteudo/s/,
já reduzidas, e atualiza a lista IMG_LOCAL no app.js.

O site passa a mostrar a cópia daqui (GitHub Pages, sem custo de tráfego) no lugar
do arquivo do Supabase, o que corta a "saída em cache" do plano grátis.
Imagem nova enviada em Configurações continua vindo do Supabase até rodar este
script de novo (antes de publicar).

Uso:  python3 -I scripts/otimizar_imagens.py
"""
import io, json, os, re, sys, urllib.request
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASTA = os.path.join(RAIZ, 'assets', 'conteudo', 's')
BASE = 'https://xeqmgwzkwzhmkpvrguln.supabase.co'
CHAVE = 'sb_publishable_9QJGNIIWRj1_iQ76EkBAOQ_kDY38zYC'  # chave pública (a mesma do auth.js)
RE_URL = re.compile(BASE.replace('.', r'\.') + r'/storage/v1/object/public/site/\d{4}-\d{2}/([0-9a-f-]{36})\.(\w+)')
QUALIDADE = 82


def baixar(url, cab=None):
    req = urllib.request.Request(url, headers=cab or {})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def limite(w, h):
    """maior largura útil: faixas deitadas 1920, fotos em pé 1200, quadradas 1000"""
    if w > h * 1.2:
        return 1920
    if h > w * 1.2:
        return 1200
    return 1000


def otimizar(dados):
    im = Image.open(io.BytesIO(dados))
    w, h = im.size
    alfa = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
    im = im.convert('RGBA' if alfa else 'RGB')
    mw = limite(w, h)
    if w > mw:
        im = im.resize((mw, round(h * mw / w)), Image.LANCZOS)
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=QUALIDADE, method=6)
    return b.getvalue()


def main():
    textos = [open(os.path.join(RAIZ, 'content.js'), encoding='utf-8').read()]
    try:
        textos.append(baixar(BASE + '/rest/v1/site_content?select=data', {'apikey': CHAVE}).decode('utf-8'))
    except Exception as e:
        print('aviso: não consegui ler o conteúdo ao vivo (' + str(e) + '); usando só o content.js')
    achados = {}
    for t in textos:
        for m in RE_URL.finditer(t):
            achados[m.group(1)] = m.group(0)
    os.makedirs(PASTA, exist_ok=True)
    mapa, antes, depois = {}, 0, 0
    for uid, url in sorted(achados.items()):
        pronto = [f for f in os.listdir(PASTA) if f.startswith(uid + '.')]
        if pronto:  # já otimizada antes
            mapa[uid] = pronto[0].rsplit('.', 1)[1]
            continue
        try:
            dados = baixar(url)
        except Exception as e:
            print('falhou', uid, e)
            continue
        ext_orig = url.rsplit('.', 1)[1].lower()
        try:
            novo, ext = otimizar(dados), 'webp'
        except Exception:
            novo, ext = dados, ext_orig
        if len(novo) >= len(dados):  # já era leve: guarda como está
            novo, ext = dados, ext_orig
        with open(os.path.join(PASTA, uid + '.' + ext), 'wb') as f:
            f.write(novo)
        mapa[uid] = ext
        antes += len(dados)
        depois += len(novo)
        print(f'{uid[:8]}  {len(dados) // 1024:>5} KB -> {len(novo) // 1024:>5} KB')
    # apaga cópias de imagens que saíram do conteúdo
    for f in os.listdir(PASTA):
        if f.split('.')[0] not in mapa:
            os.remove(os.path.join(PASTA, f))
    linha = 'const IMG_LOCAL = ' + json.dumps(dict(sorted(mapa.items())), separators=(',', ':')) + ';'
    app = os.path.join(RAIZ, 'app.js')
    src = open(app, encoding='utf-8').read()
    novo_src, n = re.subn(r'const IMG_LOCAL = \{.*?\};', lambda _: linha, src, count=1)
    if n != 1:
        sys.exit('não achei "const IMG_LOCAL = {...};" no app.js')
    if novo_src != src:
        open(app, 'w', encoding='utf-8').write(novo_src)
    print(f'{len(mapa)} imagens no site; novas: {antes // 1024} KB -> {depois // 1024} KB')


if __name__ == '__main__':
    main()
