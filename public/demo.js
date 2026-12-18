'use strict';

// O script clássico também funciona ao abrir o ZIP extraído pelo protocolo file:.
globalThis.LobbitoDemo = (() => {
  const presets = Object.freeze({
    'cs-duplas': { family: 'cs', mode: '2x2', minutes: 10, gloo: '', headshots: '' },
    'cs-capa': { family: 'cs', mode: '4x4', minutes: 10, gloo: 'true', headshots: 'true' },
    'br-squad': { family: 'br', mode: 'br-squad', minutes: 15, capacity: 48 },
  });

  function demoProfile(uid) {
    return {
      uid, region: 'BR', nickname: 'Lobo Demo', level: 64, likes: 2180, rankingPoints: 3290,
      signature: 'Perfil fictício para demonstração da API Lobbito.',
      guild: { name: 'Lobos Demo', id: '900000001', level: 5, memberCount: 32, capacity: 40, captainId: '900000002' },
      stats: {
        solo: { games: 84, wins: 10, kills: 205 },
        duo: { games: 160, wins: 37, kills: 418 },
        squad: { games: 321, wins: 91, kills: 874 },
      },
    };
  }

  function demoResult(mode) {
    if (!mode.startsWith('br-')) return { status: 'CONFIRMED', winner: 'A' };
    return {
      status: 'CONFIRMED', winnerTeamId: 1,
      teams: [{ teamId: 1, placement: 1 }, { teamId: 2, placement: 2 }, { teamId: 3, placement: 3 }],
      players: [
        { accountId: '123456789', teamId: 1, kills: 2, deaths: 0, damage: 485 },
        { accountId: '234567891', teamId: 2, kills: 0, deaths: 1, damage: 172 },
        { accountId: '345678912', teamId: 3, kills: 0, deaths: 1, damage: 86 },
      ],
    };
  }

  function createDemoApi(catalog) {
    const account = { name: 'Conta de demonstração', plan: { name: 'Simulado' } };
    const sample = {
      id: 'demo_sample', name: 'Treino Solo · Demo', mode: 'br-solo', status: 'FINISHED',
      createdAt: new Date(Date.now() - 20 * 60_000).toISOString(), autoResult: true, result: demoResult('br-solo'),
    };
    const rooms = new Map([[sample.id, sample]]);
    const results = [{ room: sample, receivedAt: new Date(Date.now() - 5 * 60_000).toISOString() }];
    let sequence = 0;
    return async (path, { method = 'GET', body } = {}) => {
      if (path === '/session' && method === 'DELETE') return { connected: false };
      if (path === '/session') {
        const room = rooms.get(`demo_${sequence}`);
        return { connected: true, account, attempt: room && { room, pending: room.status === 'CREATING' } };
      }
      if (path === '/account') return account;
      if (path === '/modes') return { modes: catalog, characters: [], petCatalogs: {} };
      const profile = path.match(/^\/players\/([1-9]\d{5,12})$/);
      if (profile && method === 'GET') return demoProfile(profile[1]);
      if (path === '/results') {
        return { configured: true, accountId: 'Demonstração', lastResultAt: results[0].receivedAt, data: [...results] };
      }
      if (path === '/rooms' && method === 'GET') return { data: [...rooms.values()].reverse(), nextCursor: null };
      if (path === '/rooms' && method === 'POST') {
        const room = { id: `demo_${++sequence}`, name: `Sala simulada ${sequence}`, mode: body.mode, status: 'CREATING',
          createdAt: new Date().toISOString(), autoStart: Boolean(body.autoStart), autoResult: body.autoResult ?? true };
        rooms.set(room.id, room);
        return { room };
      }
      const route = path.match(/^\/rooms\/([^/]+)(?:\/(start|cancel))?$/);
      let room = route && rooms.get(route[1]);
      if (room && !route[2] && method === 'GET') {
        if (room.status === 'CREATING') {
          room = { ...room, status: 'WAITING_PLAYERS', joinDeadline: new Date(Date.now() + 10 * 60_000).toISOString() };
        } else if (room.status === 'IN_PROGRESS') {
          room = { ...room, status: 'FINISHED' };
          if (room.autoResult) {
            room.result = demoResult(room.mode);
            results.unshift({ room, receivedAt: new Date().toISOString() });
          }
        }
        rooms.set(room.id, room);
        return room;
      }
      if (room?.status === 'WAITING_PLAYERS' && method === 'POST' && route[2]) {
        room = { ...room, status: route[2] === 'start' ? 'IN_PROGRESS' : 'CANCELLED' };
        rooms.set(room.id, room);
        return { room };
      }
      throw Object.assign(new Error('A ação está indisponível nesta etapa da demonstração.'), { code: 'demo_state' });
    };
  }

  return Object.freeze({ createDemoApi, presets });
})();
