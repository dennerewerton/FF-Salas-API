import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../public/demo.js';

const { createDemoApi, presets } = globalThis.LobbitoDemo;

test('a demonstração simula a partida sem gerar credenciais', async () => {
  const demo = createDemoApi([{ id: '2x2' }]);
  assert.equal((await demo('/session')).account.plan.name, 'Simulado');
  assert.equal(presets['br-squad'].capacity, 48);
  const { room } = await demo('/rooms', { method: 'POST', body: { mode: presets['cs-duplas'].mode } });
  assert.equal(room.status, 'CREATING');
  const path = '/rooms/' + room.id;
  const ready = await demo(path);
  assert.equal(ready.status, 'WAITING_PLAYERS');
  assert.equal(ready.roomId, undefined);
  assert.equal(ready.password, undefined);
  assert.equal((await demo(path + '/start', { method: 'POST' })).room.status, 'IN_PROGRESS');
  assert.equal((await demo(path)).result.status, 'CONFIRMED');
});

test('a consulta de perfil usa só dados fictícios da região BR e valida o UID', async () => {
  const demo = createDemoApi([]);
  const player = await demo('/players/123456789');
  assert.equal(player.uid, '123456789');
  assert.equal(player.region, 'BR');
  assert.match(player.nickname, /Demo/);
  assert.match(player.signature, /fictício/);
  assert.ok(player.guild.memberCount <= player.guild.capacity);
  for (const mode of ['solo', 'duo', 'squad']) {
    assert.ok(player.stats[mode].games >= player.stats[mode].wins);
    assert.ok(player.stats[mode].kills > 0);
  }
  await assert.rejects(demo('/players/012345678'), { code: 'demo_state' });
});

test('o histórico e a caixa de resultados mantêm as partidas da sessão em ordem', async () => {
  const demo = createDemoApi([]);
  const [sample] = (await demo('/results')).data;
  assert.equal(sample.room.status, 'FINISHED');
  assert.equal(sample.room.result.winnerTeamId, sample.room.result.teams[0].teamId);
  assert.ok(sample.room.result.players[0].damage > 0);
  assert.equal((await demo('/session')).attempt, undefined);
  const createRoom = async mode => {
    const { room } = await demo('/rooms', { method: 'POST', body: { mode, password: '8888' } });
    const path = '/rooms/' + room.id;
    const ready = await demo(path);
    assert.equal(ready.password, undefined);
    return path;
  };
  const first = await createRoom('2x2');
  const second = await createRoom('br-squad');
  await demo(second + '/cancel', { method: 'POST' });
  await demo(first + '/start', { method: 'POST' });
  const finished = await demo(first);
  assert.equal(finished.result.winner, 'A');
  assert.equal((await demo(second)).status, 'CANCELLED');
  assert.deepEqual((await demo('/rooms')).data, [await demo(second), finished, sample.room]);
  const inbox = await demo('/results');
  assert.deepEqual(inbox.data.map(entry => entry.room), [finished, sample.room]);
  assert.equal(inbox.lastResultAt, inbox.data[0].receivedAt);
  assert.equal((await createDemoApi([])('/rooms')).data.length, 1);
});

test('desativar o resultado não gera uma nova notificação simulada', async () => {
  const demo = createDemoApi([]);
  const previous = await demo('/results');
  const { room } = await demo('/rooms', { method: 'POST', body: { mode: 'br-solo', autoResult: false } });
  const path = '/rooms/' + room.id;
  await demo(path);
  await demo(path + '/start', { method: 'POST' });
  const finished = await demo(path);
  assert.equal(finished.status, 'FINISHED');
  assert.equal(finished.result, undefined);
  assert.deepEqual(await demo('/results'), previous);
});
