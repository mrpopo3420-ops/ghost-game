// WebSocket Party & Multiplayer Client + 3D Teammate Avatars
import * as THREE from 'three';

function makeNameplateTexture(name, color) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(10, 14, 22, 0.78)';
  ctx.fillRect(10, 12, 236, 40);
  ctx.strokeStyle = color || '#38e2b0';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 12, 236, 40);
  ctx.fillStyle = '#eef6ff';
  ctx.font = 'bold 24px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 16), 128, 33);
  return new THREE.CanvasTexture(c);
}

function createTeammateMesh(name, color) {
  const group = new THREE.Group();
  const jacketMat = new THREE.MeshStandardMaterial({ color: color || '#38e2b0', roughness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9b89c, roughness: 0.85 });

  // Legs
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.75, 8), darkMat);
  legs.position.y = 0.375;
  group.add(legs);

  // Torso jacket
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.72, 10), jacketMat);
  torso.position.y = 1.1;
  group.add(torso);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 12), skinMat);
  head.position.y = 1.66;
  group.add(head);

  // Teammate flashlight beam
  const light = new THREE.SpotLight(0xfff1d6, 3.6, 14, Math.PI / 5, 0.5, 1.4);
  light.position.set(0.2, 1.3, -0.2);
  const target = new THREE.Object3D();
  target.position.set(0.2, 1.2, -5);
  group.add(light, target);
  light.target = target;

  // Floating nameplate sprite
  const spriteMat = new THREE.SpriteMaterial({
    map: makeNameplateTexture(name, color),
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.position.y = 2.15;
  sprite.scale.set(1.25, 0.32, 1);
  group.add(sprite);

  return { group, light };
}

export class MultiplayerClient {
  constructor(scene, handlers) {
    this.scene = scene;
    this.handlers = handlers;
    this.ws = null;
    this.connected = false;
    this.myId = null;
    this.party = null; // { code, hostId, mapId, difficulty, status, players }
    this.remotes = new Map(); // id -> { meshObj, targetPos, targetYaw, alive }
    this.sendTimer = 0;
  }

  get isInParty() {
    return !!this.party;
  }

  get isHost() {
    return !this.party || this.party.hostId === this.myId;
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${location.host}/ws`);
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.connected = true;
      this.handlers.onConnectionChange?.(true);
    });

    ws.addEventListener('close', () => {
      this.connected = false;
      this.party = null;
      this.clearRemotes();
      this.handlers.onConnectionChange?.(false);
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      this._handleMessage(msg);
    });
  }

  _send(msg) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  createParty({ name, color, mapId, difficulty }) {
    this.connect();
    const go = () => this._send({ type: 'create_party', name, color, mapId, difficulty });
    if (this.connected) go();
    else this.ws.addEventListener('open', go, { once: true });
  }

  joinParty({ code, name, color }) {
    this.connect();
    const go = () => this._send({ type: 'join_party', code, name, color });
    if (this.connected) go();
    else this.ws.addEventListener('open', go, { once: true });
  }

  leaveParty() {
    this._send({ type: 'leave_party' });
    this.party = null;
    this.clearRemotes();
    this.handlers.onPartyState?.(null);
  }

  updateSettings({ mapId, difficulty }) {
    this._send({ type: 'update_settings', mapId, difficulty });
  }

  toggleReady() {
    this._send({ type: 'toggle_ready' });
  }

  sendChat(text) {
    this._send({ type: 'chat', text });
  }

  startContract() {
    this._send({ type: 'start_contract' });
  }

  returnToLobby() {
    this._send({ type: 'return_lobby' });
  }

  sendWorldEvent(event, payload = {}) {
    if (!this.party) return;
    this._send({ type: 'world_event', event, ...payload });
  }

  sendPlayerState(dt, player, alive) {
    if (!this.party) return;
    this.sendTimer -= dt;
    if (this.sendTimer > 0) return;
    this.sendTimer = 0.065; // ~15Hz smooth sync
    this._send({
      type: 'player_state',
      x: Number(player.pos.x.toFixed(2)),
      y: Number(player.pos.y.toFixed(2)),
      z: Number(player.pos.z.toFixed(2)),
      yaw: Number(player.yaw.toFixed(3)),
      flashlightOn: player.flashlightOn,
      hiding: player.isHiding,
      alive,
    });
  }

  _handleMessage(msg) {
    if (msg.type === 'welcome') {
      this.myId = msg.id;
    } else if (msg.type === 'party_state') {
      this.party = msg;
      this.handlers.onPartyState?.(msg);
    } else if (msg.type === 'left_party') {
      this.party = null;
      this.clearRemotes();
      this.handlers.onPartyState?.(null);
    } else if (msg.type === 'error') {
      this.handlers.onError?.(msg.message);
    } else if (msg.type === 'chat') {
      this.handlers.onChat?.(msg);
    } else if (msg.type === 'contract_started') {
      this.clearRemotes();
      this.handlers.onContractStarted?.(msg);
    } else if (msg.type === 'returned_lobby') {
      this.clearRemotes();
      this.handlers.onReturnedLobby?.();
    } else if (msg.type === 'player_left') {
      this._removeRemote(msg.id);
    } else if (msg.type === 'player_state') {
      this._updateRemote(msg);
    } else if (msg.type === 'world_event') {
      this.handlers.onWorldEvent?.(msg);
    }
  }

  _updateRemote(msg) {
    let r = this.remotes.get(msg.id);
    if (!r) {
      const meshObj = createTeammateMesh(msg.name || 'Investigator', msg.color);
      meshObj.group.position.set(msg.x, 0, msg.z);
      this.scene.add(meshObj.group);
      r = {
        meshObj,
        targetPos: new THREE.Vector3(msg.x, 0, msg.z),
        targetYaw: msg.yaw || 0,
      };
      this.remotes.set(msg.id, r);
    }
    r.targetPos.set(msg.x, 0, msg.z);
    r.targetYaw = msg.yaw || 0;
    r.meshObj.group.visible = msg.alive !== false && !msg.hiding;
    r.meshObj.light.intensity = msg.flashlightOn ? 3.6 : 0;
  }

  _removeRemote(id) {
    const r = this.remotes.get(id);
    if (!r) return;
    this.scene.remove(r.meshObj.group);
    this.remotes.delete(id);
  }

  clearRemotes() {
    for (const id of Array.from(this.remotes.keys())) {
      this._removeRemote(id);
    }
  }

  update(dt) {
    const t = Math.min(1, dt * 12);
    for (const r of this.remotes.values()) {
      r.meshObj.group.position.lerp(r.targetPos, t);
      r.meshObj.group.rotation.y = r.targetYaw;
    }
  }
}
