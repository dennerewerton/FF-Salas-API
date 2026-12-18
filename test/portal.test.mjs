import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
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
