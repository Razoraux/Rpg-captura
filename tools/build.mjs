// Gera dist/jogo.html: o jogo inteiro num único arquivo (CSS e JS embutidos).
// Uso: node tools/build.mjs   (precisa do esbuild: npx baixa na primeira vez)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
mkdirSync(resolve(root, 'dist'), { recursive: true });
const js = execFileSync('npx', ['--yes', 'esbuild@0.24.0', resolve(root, 'src/main.js'), '--bundle', '--format=iife', '--minify', '--target=es2020'], { cwd: root, maxBuffer: 64 * 1024 * 1024 }).toString();
const css = readFileSync(resolve(root, 'style.css'), 'utf8');
const icon = 'data:image/svg+xml;base64,' + Buffer.from(readFileSync(resolve(root, 'icon.svg'))).toString('base64');
let html = readFileSync(resolve(root, 'index.html'), 'utf8');
html = html
  .replace(/<link rel="manifest"[^>]*>\n?/, '')
  .replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="${icon}">`)
  .replace(/<link rel="stylesheet" href="style.css">/, () => `<style>\n${css}\n</style>`)
  .replace(/<script type="module" src="src\/main.js"><\/script>/, () => `<script>window.__NO_SW__ = true;</script>\n<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`);
writeFileSync(resolve(root, 'dist/jogo.html'), html);
console.log('dist/jogo.html', (html.length / 1024).toFixed(0), 'KB');
