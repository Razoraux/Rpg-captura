// Prepara uma cópia publicável como Artifact do claude.ai:
// a página sem doctype/html/head/body (o claude.ai adiciona) e os módulos JS ao lado.
// Uso: node tools/artifact.mjs <pasta-de-saida>
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2] || resolve(root, 'dist/artifact'));
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(resolve(root, 'src'), resolve(out, 'src'), { recursive: true });

const css = readFileSync(resolve(root, 'style.css'), 'utf8');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).trim();
const page = `<title>RPG de Captura de Monstros</title>
<meta name="theme-color" content="#16141e">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;600&display=swap">
<style>
html, body { height: 100%; }
${css}
</style>
${body.replace('<script type="module" src="src/main.js"></script>', '<script>window.__NO_SW__ = true;</script>\n<script type="module" src="src/main.js"></script>')}
`;
writeFileSync(resolve(out, 'index.html'), page);
console.log('ok', out);
