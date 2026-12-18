import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from '../server.mjs';

test('serve o portal e os recursos da vitrine localmente, sem sessão nem chamadas à API', async (t) => {
  const fetchApi = t.mock.fn();
  const server = createServer({ fetchApi });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = 'http://127.0.0.1:' + server.address().port;

  const home = await fetch(origin);
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-security-policy'), /connect-src 'self'/);
  const html = await home.text();
  assert.match(html, /id="api-key"/);
  assert.doesNotMatch(html, /data-demo-only/);
  assert.doesNotMatch(html, /rel="canonical"|dennerewerton\.github\.io|google-site-verification/);
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  for (const [, fragment] of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.has(fragment), 'Destino ausente: ' + fragment);
  }
  const links = [...html.matchAll(/href="(https:[^"]+)"/g)].map(match => new URL(match[1]));
  assert.ok(links.some(url => url.pathname === '/painel' && url.hash === '#integracao'));
  assert.ok(links.some(url => url.pathname === '/docs'));
  for (const url of links) assert.equal(url.origin, 'https://api.lobbito.com.br');

  const styles = await (await fetch(origin + '/styles.css')).text();
  const assets = new Set([...html.matchAll(/(?:href|src)="([^#":]+)"/g), ...styles.matchAll(/url\("([^"]+)"\)/g)]
    .map(match => match[1]));
  assert.ok(assets.has('demo.js') && assets.has('app.js'));
  for (const path of assets) {
    assert.doesNotMatch(path, /^\//, 'A demonstração local precisa de caminhos relativos');
    const response = await fetch(new URL(path, origin), { method: 'HEAD' });
    assert.equal(response.status, 200, path);
    assert.ok(Number(response.headers.get('content-length')) > 0, path);
    assert.equal(response.headers.get('set-cookie'), null);
  }
  for (const path of ['/server.mjs', '/lib/contract.mjs', '/data/lobbito-results.sqlite']) {
    assert.equal((await fetch(origin + path)).status, 404);
  }
  assert.equal(fetchApi.mock.callCount(), 0);
});

test('publica apenas a demonstração estática, sem formulário de chave nem acesso ao servidor', async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), 'lobbito-pages-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const script = fileURLToPath(new URL('../scripts/build-pages.mjs', import.meta.url));
  const build = value => execFileSync(process.execPath, [script], {
    cwd, env: { ...process.env, GOOGLE_SITE_VERIFICATION: value },
  });
  build('');
  const site = join(cwd, '_site');
  const html = await readFile(join(site, 'index.html'), 'utf8');
  assert.ok(!html.includes('google-site-verification'));
  const css = await readFile(join(site, 'styles.css'), 'utf8');
  assert.match(html, /<html [^>]*data-demo-only/);
  assert.match(html, /connect-src 'none'/);
  assert.doesNotMatch(html, /id="(?:api-key|connection-form)"|lbt_live_/);
  assert.match(html, /href="https:\/\/api\.lobbito\.com\.br\/painel#integracao"/);
  const assets = [...html.matchAll(/(?:href|src)="([^#":]+)"/g), ...css.matchAll(/url\("([^"]+)"\)/g)];
  const expected = new Set(['index.html', 'sitemap.xml', 'compartilhar.jpg', 'LICENSE-manrope.txt', 'LICENSE-barlowcondensed.txt']);
  for (const [, path] of assets) expected.add(path);
  assert.deepEqual(new Set(await readdir(site)), expected);

  await t.test('inclui a verificação do Google apenas no site configurado', async () => {
    build('meu-site_123');
    const verified = await readFile(join(site, 'index.html'), 'utf8');
    const tag = '<meta name="google-site-verification" content="meu-site_123">';
    assert.ok(verified.match(/<head>[\s\S]*?<\/head>/)[0].includes(tag));
    assert.equal(verified.split('google-site-verification').length, 2);
  });

  await t.test('identifica a demonstração por uma única URL, inclusive no mapa do site', async () => {
    const url = 'https://dennerewerton.github.io/FF-Salas-API/';
    const sitemap = await readFile(join(site, 'sitemap.xml'), 'utf8');
    assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]), [url]);
    assert.deepEqual([...html.matchAll(/rel="canonical" href="([^"]+)"/g)].map(match => match[1]), [url]);
    assert.ok(html.includes(`property="og:url" content="${url}"`));
    assert.ok(html.includes(`property="og:image" content="${url}compartilhar.jpg"`));
    assert.doesNotMatch(html, /noindex|nofollow/i);
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.+)<\/script>/)[1]);
    assert.equal(data.url, url);
    assert.equal(data.relatedLink, 'https://api.lobbito.com.br/');
    assert.equal(data.mainEntity['@type'], 'WebApplication');
    assert.equal(data.name, html.match(/<title>([^<]+)<\/title>/)[1]);
  });

  await t.test('oferece conteúdo e acesso à Lobbito no HTML antes de executar JavaScript', () => {
    const guide = html.match(/<section class="integration-guide"[\s\S]+?(?=<section class="resources")/)[0];
    assert.doesNotMatch(guide, /\s(?:hidden|data-view)\b/);
    assert.match(guide, /bot de salas FF/i);
    assert.match(guide, /criação de salas automáticas/i);
    assert.match(guide, /consulta de ID Free Fire/i);
    const destinations = [...guide.matchAll(/<a href="([^"]+)"/g)].map(match => new URL(match[1]));
    assert.ok(destinations.some(url => url.hash === '#perfis'));
    assert.ok(destinations.some(url => url.hash === '#salas'));
    for (const url of destinations) assert.equal(url.origin, 'https://api.lobbito.com.br');
  });
});
