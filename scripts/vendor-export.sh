#!/usr/bin/env bash
# Gera curso/vendor/docx.js e curso/vendor/pdfmake.js (ESM, minificados) para "Baixar Word" e "Baixar PDF"
# do Modo Guiado. Só são baixados quando o aluno clica no botão (import dinâmico).
# Uso: bash scripts/vendor-export.sh   (precisa de Node/npm; roda numa pasta temporária)
set -euo pipefail
SITE="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"; cd "$TMP"
npm init -y >/dev/null
npm i --silent docx@9 pdfmake@0.2 esbuild@0.24
cat > docx.js <<'JS'
export { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, HeadingLevel, LevelFormat, BorderStyle, ShadingType } from 'docx';
JS
cat > pdf.js <<'JS'
import pdfMake from 'pdfmake/build/pdfmake';
import vfs from 'pdfmake/build/vfs_fonts';
pdfMake.vfs = vfs.pdfMake ? vfs.pdfMake.vfs : vfs;
export default pdfMake;
JS
npx esbuild docx.js --bundle --format=esm --minify --target=chrome80 --legal-comments=none --define:global=globalThis --outfile="$SITE/curso/vendor/docx.js"
npx esbuild pdf.js --bundle --format=esm --minify --target=chrome80 --legal-comments=none --define:global=globalThis --outfile="$SITE/curso/vendor/pdfmake.js"
rm -rf "$TMP"
