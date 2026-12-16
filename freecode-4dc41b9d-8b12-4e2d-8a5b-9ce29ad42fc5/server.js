// Bun HTTP + WebSocket server for PHANTASM static files & live Party/Multiplayer rooms
import { readFileSync, existsSync, statSync } from 'fs';
import { join, extname } from 'path';

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = join(process.cwd(), 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const GHOST_IDS = [
  'spirit',
  'wraith',
  'poltergeist',
  'banshee',
  'demon',
  'shade',
  'revenant',
  'phantom',
  'mare',
  'hantu',
  'mimic',
];

// rooms: Map<code, { code, hostId, mapId, difficulty, status, players: Map<id, playerObj> }>
const rooms = new Map();
let nextClientId = 1;

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let tries = 0; tries < 50; tries++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!rooms.has(code)) return code;
  }
  return 'P' + Math.floor(100 + Math.random() * 899);
}

function send(ws, msg) {
  try {
    ws.send(JSON.stringify(msg));
  } catch {}
}

function broadcast(room, msg, excludeId = null) {
  const raw = JSON.stringify(msg);
  for (const [pid, p] of room.players.entries()) {
    if (pid === excludeId) continue;
    try {
      p.ws.send(raw);
    } catch {}
  }
}

function serializeParty(room) {
  return {
    type: 'party_state',
    code: room.code,
    hostId: room.hostId,
    mapId: room.mapId,
    difficulty: room.difficulty,
    status: room.status,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      ready: p.ready,
      alive: p.alive,
    })),
  };
}

function leaveCurrentRoom(ws) {
  const code = ws.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  ws.data.roomCode = null;
  if (!room) return;

  room.players.delete(ws.data.id);
  if (room.players.size === 0) {
    rooms.delete(code);
    return;
  }
  if (room.hostId === ws.data.id) {
    room.hostId = room.players.keys().next().value;
  }
  broadcast(room, { type: 'player_left', id: ws.data.id });
  broadcast(room, serializeParty(room));
}

const server = Bun.serve({
  hostname: '0.0.0.0',
  port: PORT,
  fetch(req, srv) {
    const url = new URL(req.url);
    if (url.pathname === '/ws') {
      const id = 'p' + nextClientId++;
      const upgraded = srv.upgrade(req, {
        data: { id, roomCode: null },
      });
      if (upgraded) return undefined;
      return new Response('WebSocket upgrade failed', { status: 400 });
    }

    let reqPath = decodeURIComponent(url.pathname);
    if (reqPath === '/') reqPath = '/index.html';
    const fullPath = join(PUBLIC_DIR, reqPath.replace(/^\/+/, ''));
    if (!fullPath.startsWith(PUBLIC_DIR) || !existsSync(fullPath) || statSync(fullPath).isDirectory()) {
      return new Response('Not Found', { status: 404 });
    }

    const ext = extname(fullPath).toLowerCase();
    const content = readFileSync(fullPath);
    return new Response(content, {
      headers: {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      },
    });
  },
  websocket: {
    open(ws) {
      send(ws, { type: 'welcome', id: ws.data.id });
    },
    message(ws, raw) {
      let msg;
      try {
        msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw));
      } catch {
        return;
      }

      const id = ws.data.id;

      if (msg.type === 'create_party') {
        leaveCurrentRoom(ws);
        const code = makeCode();
        const player = {
          id,
          ws,
          name: String(msg.name || 'Investigator').slice(0, 18),
          color: String(msg.color || '#38e2b0'),
          ready: true,
          alive: true,
        };
        const room = {
          code,
          hostId: id,
          mapId: String(msg.mapId || 'willow'),
          difficulty: String(msg.difficulty || 'intermediate'),
          status: 'lobby',
          players: new Map([[id, player]]),
        };
        rooms.set(code, room);
        ws.data.roomCode = code;
        send(ws, serializeParty(room));
        return;
      }

      if (msg.type === 'join_party') {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          send(ws, { type: 'error', message: `Party "${code}" not found.` });
          return;
        }
        if (room.players.size >= 4) {
          send(ws, { type: 'error', message: 'That party is full (max 4 investigators).' });
          return;
        }
        if (room.status === 'playing') {
          send(ws, { type: 'error', message: 'That party is already inside a contract.' });
          return;
        }
        leaveCurrentRoom(ws);
        const player = {
          id,
          ws,
          name: String(msg.name || 'Investigator').slice(0, 18),
          color: String(msg.color || '#f59e0b'),
          ready: false,
          alive: true,
        };
        room.players.set(id, player);
        ws.data.roomCode = code;
        broadcast(room, serializeParty(room));
        broadcast(room, {
          type: 'chat',
          system: true,
          text: `${player.name} joined the party.`,
        });
        return;
      }

      if (msg.type === 'leave_party') {
        leaveCurrentRoom(ws);
        send(ws, { type: 'left_party' });
        return;
      }

      const room = ws.data.roomCode ? rooms.get(ws.data.roomCode) : null;
      if (!room) return;
      const me = room.players.get(id);
      if (!me) return;

      if (msg.type === 'update_settings' && room.hostId === id) {
        if (msg.mapId) room.mapId = String(msg.mapId);
        if (msg.difficulty) room.difficulty = String(msg.difficulty);
        broadcast(room, serializeParty(room));
        return;
      }

      if (msg.type === 'toggle_ready') {
        me.ready = !me.ready;
        broadcast(room, serializeParty(room));
        return;
      }

      if (msg.type === 'chat') {
        const text = String(msg.text || '').trim().slice(0, 160);
        if (!text) return;
        broadcast(room, {
          type: 'chat',
          sender: me.name,
          color: me.color,
          text,
        });
        return;
      }

      if (msg.type === 'start_contract' && room.hostId === id) {
        room.status = 'playing';
        for (const p of room.players.values()) p.alive = true;
        const ghostId = GHOST_IDS[Math.floor(Math.random() * GHOST_IDS.length)];
        const ghostRoomIdx = Math.floor(Math.random() * 1000);
        const hiddenEvIdx = Math.floor(Math.random() * 3);
        broadcast(room, serializeParty(room));
        broadcast(room, {
          type: 'contract_started',
          mapId: room.mapId,
          difficulty: room.difficulty,
          ghostId,
          ghostRoomIdx,
          hiddenEvIdx,
        });
        return;
      }

      if (msg.type === 'return_lobby' && room.hostId === id) {
        room.status = 'lobby';
        broadcast(room, serializeParty(room));
        broadcast(room, { type: 'returned_lobby' });
        return;
      }

      if (msg.type === 'player_state') {
        broadcast(room, { ...msg, id, name: me.name, color: me.color }, id);
        return;
      }

      if (msg.type === 'world_event') {
        if (msg.event === 'player_died') me.alive = false;
        if (msg.event === 'submit_report') room.status = 'lobby';
        broadcast(room, { ...msg, senderId: id, senderName: me.name }, id);
      }
    },
    close(ws) {
      leaveCurrentRoom(ws);
    },
  },
});

console.log(`PHANTASM server listening on http://0.0.0.0:${server.port}`);
