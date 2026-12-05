#!/usr/bin/env bash
# Gera curso/vendor/tiptap.js (TipTap 2 + extensões num arquivo único, ESM, minificado).
# Uso: bash scripts/vendor-build.sh   (precisa de Node/npm; roda numa pasta temporária)
set -euo pipefail
SITE="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"; cd "$TMP"
npm init -y >/dev/null
npm i --silent @tiptap/core@2 @tiptap/pm@2 @tiptap/starter-kit@2 @tiptap/extension-text-style@2 @tiptap/extension-color@2 \
  @tiptap/extension-highlight@2 @tiptap/extension-text-align@2 @tiptap/extension-underline@2 @tiptap/extension-font-family@2 \
  @tiptap/extension-table@2 @tiptap/extension-table-row@2 @tiptap/extension-table-cell@2 @tiptap/extension-table-header@2 \
  @tiptap/extension-placeholder@2 esbuild@0.24
cat > entry.js <<'JS'
export { Editor, Node, Mark, Extension, mergeAttributes } from '@tiptap/core';
export { default as StarterKit } from '@tiptap/starter-kit';
export { default as TextStyle } from '@tiptap/extension-text-style';
export { default as Color } from '@tiptap/extension-color';
export { default as Highlight } from '@tiptap/extension-highlight';
export { default as TextAlign } from '@tiptap/extension-text-align';
export { default as Underline } from '@tiptap/extension-underline';
export { default as FontFamily } from '@tiptap/extension-font-family';
export { default as Table } from '@tiptap/extension-table';
export { default as TableRow } from '@tiptap/extension-table-row';
export { default as TableCell } from '@tiptap/extension-table-cell';
export { default as TableHeader } from '@tiptap/extension-table-header';
export { default as Placeholder } from '@tiptap/extension-placeholder';
export { Plugin, PluginKey, NodeSelection, TextSelection } from '@tiptap/pm/state';
JS
npx esbuild entry.js --bundle --format=esm --minify --target=chrome80 --legal-comments=none --outfile="$SITE/curso/vendor/tiptap.js"
rm -rf "$TMP"
