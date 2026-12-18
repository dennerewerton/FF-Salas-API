import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Inclua apenas os arquivos que o navegador usa e as licenças das fontes.
const assets = [
  'app.js', 'demo.js', 'styles.css', 'lobbito.svg', 'favicon.ico',
  'capa.webp', 'arena.jpg', 'manrope.woff2', 'barlow-condensed.woff2',
];
const source = new URL('../public/', import.meta.url);
const site = '_site';
const original = await readFile(new URL('index.html', source), 'utf8');
const html = original
  .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-demo-only>')
  .replace('<head>', `<head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`)
  .replace(/<form id="connection-form"[^>]*>[\s\S]*?<\/form>/, '');

if (!html.includes('data-demo-only') || html.includes('id="api-key"') || html.includes('id="connection-form"')) {
  throw new Error('A página pública deve conter somente a demonstração, sem formulário de chave.');
}
await mkdir(site, { recursive: true });
for (const file of assets) await copyFile(new URL(file, source), join(site, file));
for (const file of ['LICENSE-barlowcondensed.txt', 'LICENSE-manrope.txt']) {
  await copyFile(new URL('../docs/' + file, import.meta.url), join(site, file));
}
await writeFile(join(site, 'index.html'), html);
