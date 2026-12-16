// PHANTASM — Main Game Loop, Multi-Map Loader & Live Multiplayer Sync
import * as THREE from 'three';
import { DIFFICULTIES, GHOSTS, SPIRIT_QUESTIONS } from './phasm/data.js';
import { getMapById, getNextMapId } from './phasm/maps.js';
import { SoundEngine } from './phasm/audio.js';
import { buildLocation } from './phasm/house.js';
import { GhostSystem } from './phasm/ghost.js';
import { PlayerController } from './phasm/player.js';
import { MultiplayerClient } from './phasm/network.js';
import { GameUI } from './phasm/ui.js';

const canvas = document.getElementById('scene');
const uiRoot = document.getElementById('ui');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 95);

const audio = new SoundEngine();

let currentMapId = 'willow';
let house = buildLocation(scene, getMapById(currentMapId));
const ghost = new GhostSystem(scene, house, audio);
const player = new PlayerController(camera, scene, house, audio);

let state = 'menu'; // 'menu' | 'playing' | 'ended'
let diffCfg = DIFFICULTIES.intermediate;
let sanity = 100;
let alive = true;
let elapsedSec = 0;
let emfBeepTimer = 0;
let heartbeatTimer = 0;
let ghostSyncTimer = 0;
let spiritCooldown = 0;
let spiritLog = { responded: false, text: 'Turn the room light OFF, then press [E] to speak.' };

function loadMap(mapId) {
  const nextMap = getMapById(mapId);
  if (house && house.map.id === nextMap.id) return;
  if (house) house.dispose();
  currentMapId = nextMap.id;
  house = buildLocation(scene, nextMap);
  ghost.setHouse(house);
  player.setHouse(house);
}

const net = new MultiplayerClient(scene, {
  onPartyState(party) {
    ui.setPartyState(party, net.myId);
    if (party && party.mapId && state === 'menu') {
      loadMap(party.mapId);
    }
  },
  onError(msg) {
    ui.showPartyError(msg);
  },
  onChat(msg) {
    ui.appendChat(msg);
  },
  onContractStarted(msg) {
    audio.unlock();
    diffCfg = DIFFICULTIES[msg.difficulty] || DIFFICULTIES.intermediate;
    startNewContract(msg.mapId, msg.ghostId, msg.ghostRoomIdx, msg.hiddenEvIdx);
  },
  onReturnedLobby() {
    state = 'menu';
    ui.showMainMenu('party');
  },
  onWorldEvent(msg) {
    if (state !== 'playing') return;
    if (msg.event === 'door') {
      house.frontDoor.setOpen(msg.open);
      audio.playDoor(false);
    } else if (msg.event === 'light') {
      house.setRoomLight(msg.roomId, msg.on);
      audio.playClick(false);
    } else if (msg.event === 'hunt_start') {
      ghost.startHunt();
      ui.showToast('⚠ GHOST HUNT STARTED! Hide & turn off your flashlight [F]!', 4.0);
    } else if (msg.event === 'hunt_end') {
      ghost.endHunt();
      ui.showToast('The hunt has ended. Front door unlocked.', 3.0);
    } else if (msg.event === 'ghost_pos') {
      ghost.applyRemoteHuntPos(msg.x, msg.z, msg.rotY);
    } else if (msg.event === 'spirit_reply') {
      ui.showToast(`${msg.senderName} got a Spirit Box reply: "${msg.reply}"!`, 3.5);
    } else if (msg.event === 'player_died') {
      ui.showToast(`☠ ${msg.senderName} was caught by the ghost!`, 4.0);
    } else if (msg.event === 'submit_report') {
      finishContract(alive, msg.ghostId, false);
    }
  },
});

const ui = new GameUI(uiRoot, {
  onPreviewMap(mapId) {
    loadMap(mapId);
  },
  onStartSolo(mapId, diffId) {
    audio.unlock();
    if (net.isInParty) net.leaveParty();
    diffCfg = DIFFICULTIES[diffId] || DIFFICULTIES.intermediate;
    startNewContract(mapId);
  },
  onCreateParty(opts) {
    audio.unlock();
    net.createParty(opts);
  },
  onJoinParty(opts) {
    audio.unlock();
    net.joinParty(opts);
  },
  onLeaveParty() {
    net.leaveParty();
  },
  onUpdatePartySettings(opts) {
    net.updateSettings(opts);
  },
  onToggleReady() {
    net.toggleReady();
  },
  onSendChat(text) {
    net.sendChat(text);
  },
  onStartPartyContract() {
    audio.unlock();
    net.startContract();
  },
  onSelectTool(idx) {
    if (state === 'playing') player.selectTool(idx);
  },
  onToggleFlashlight() {
    if (state === 'playing') player.toggleFlashlight();
  },
  onToggleMute() {
    audio.setMuted(!audio.muted);
    return audio.muted;
  },
  onSubmitReport(ghostId) {
    if (state !== 'playing') return;
    if (net.isInParty) net.sendWorldEvent('submit_report', { ghostId });
    finishContract(alive, ghostId, false);
  },
  onNextContract() {
    const nextId = getNextMapId(currentMapId);
    if (net.isInParty) {
      if (net.isHost) {
        net.updateSettings({ mapId: nextId, difficulty: net.party.difficulty });
        setTimeout(() => net.startContract(), 120);
      }
    } else {
      startNewContract(nextId);
    }
  },
  onReturnMenu() {
    state = 'menu';
    if (net.isInParty) {
      if (net.isHost) net.returnToLobby();
      ui.showMainMenu('party');
    } else {
      ui.showMainMenu('solo');
    }
  },
});

function startNewContract(mapId, forcedGhostId = null, forcedRoomIdx = null, forcedHiddenEvIdx = null) {
  loadMap(mapId);
  state = 'playing';
  sanity = 100;
  alive = true;
  elapsedSec = 0;
  emfBeepTimer = 0;
  heartbeatTimer = 0;
  spiritCooldown = 0;
  spiritLog = { responded: false, text: 'Turn the room light OFF, then press [E] to speak.' };

  for (const [id] of house.roomLights.entries()) {
    house.setRoomLight(id, id === 'porch');
  }
  house.frontDoor.setLocked(false);
  house.frontDoor.setOpen(false);

  ghost.reset(diffCfg, forcedGhostId, forcedRoomIdx, forcedHiddenEvIdx);
  player.reset();
  ui.resetJournal(house.map.name);
  ui.showPlaying(house.map.name, net.isInParty);
  const startMsg =
    diffCfg.hiddenEvidenceCount > 0
      ? `NIGHTMARE at ${house.map.name}: 1 evidence is HIDDEN! Deduce the ghost from its behavior!`
      : `Welcome to ${house.map.name}. Sweep rooms, gather 3 evidences & survive!`;
  ui.showToast(startMsg, 4.8);

  if (canvas.requestPointerLock) {
    try {
      canvas.requestPointerLock();
    } catch {}
  }
}

function finishContract(survived, guessedGhostId = null) {
  state = 'ended';
  const actualGhost = ghost.type;
  const correct = survived && guessedGhostId === actualGhost.id;
  const guessObj = GHOSTS.find((g) => g.id === guessedGhostId);

  if (!survived) audio.playDeathScare();
  else audio.playReportChime(correct);

  ui.showDebrief({
    survived,
    correct,
    guessName: guessObj ? guessObj.name : 'None',
    actualGhost,
    hiddenEvidence: ghost.hiddenEvidence,
    ghostRoom: ghost.room,
    map: house.map,
    elapsedSec,
    isMultiplayer: net.isInParty,
    isHost: net.isHost,
  });
}

function handleInteract() {
  if (state !== 'playing' || ui.journalOpen || ui.chatOpen) return;

  if (player.isHiding) {
    player.toggleCloset(null);
    return;
  }

  const near = player.getNearestInteractable();
  if (near) {
    if (near.type === 'door') {
      const nextOpen = !house.frontDoor.open;
      const ok = house.frontDoor.setOpen(nextOpen);
      audio.playDoor(!ok);
      if (!ok) ui.showToast('The front door is LOCKED during a Ghost Hunt! Hide!', 2.6);
      else net.sendWorldEvent('door', { open: nextOpen });
      return;
    }
    if (near.type === 'switch') {
      const rid = near.data.roomId;
      const nextOn = !house.isRoomLightOn(rid);
      house.setRoomLight(rid, nextOn);
      audio.playClick(false);
      net.sendWorldEvent('light', { roomId: rid, on: nextOn });
      return;
    }
    if (near.type === 'closet') {
      player.toggleCloset(near.data);
      if (player.flashlightOn) {
        ui.showToast('Tip: Press [F] to turn OFF your flashlight while hiding!', 2.8);
      }
      return;
    }
    if (near.type === 'van') {
      ui.toggleJournal(true);
      return;
    }
  }

  if (player.activeTool === 'spiritbox' && spiritCooldown <= 0) {
    spiritCooldown = 1.6;
    const q = SPIRIT_QUESTIONS[Math.floor(Math.random() * SPIRIT_QUESTIONS.length)];
    const res = ghost.trySpiritBox(player.pos);
    player.flashRadioLed(res.responded);
    if (res.responded) {
      spiritLog = { responded: true, text: `You: "${q}" → GHOST: "${res.reply}"` };
      ui.showToast(`Spirit Box response: "${res.reply}"!`, 3.2);
      net.sendWorldEvent('spirit_reply', { reply: res.reply });
    } else {
      spiritLog = { responded: false, text: `You: "${q}" → ${res.reason}` };
    }
  }
}

window.addEventListener('keydown', (e) => {
  if (state !== 'playing') return;

  if (ui.chatOpen) {
    if (e.code === 'Escape') ui.toggleInGameChat(false);
    return;
  }

  if (e.code === 'KeyT' && net.isInParty && !ui.journalOpen) {
    e.preventDefault();
    ui.toggleInGameChat(true);
    return;
  }

  if (e.code === 'KeyJ' || e.code === 'Tab') {
    e.preventDefault();
    ui.toggleJournal();
    return;
  }
  if (ui.journalOpen) {
    if (e.code === 'Escape') ui.toggleJournal(false);
    return;
  }

  if (e.code === 'KeyF') {
    player.toggleFlashlight();
  } else if (e.code === 'KeyE') {
    handleInteract();
  } else if (e.code === 'KeyM') {
    const muted = !audio.muted;
    audio.setMuted(muted);
    ui.els.btnMute.textContent = muted ? '[M] Muted' : '[M] Audio';
  } else if (e.code >= 'Digit1' && e.code <= 'Digit6') {
    player.selectTool(Number(e.code.slice(-1)) - 1);
  }
});

window.addEventListener('wheel', (e) => {
  if (state !== 'playing' || ui.journalOpen || ui.chatOpen) return;
  if (Math.abs(e.deltaY) > 4) {
    player.selectTool(player.activeToolIndex + (e.deltaY > 0 ? 1 : -1));
  }
});

canvas.addEventListener('click', () => {
  if (state === 'playing' && !ui.journalOpen && !ui.chatOpen && !player.pointerLocked && canvas.requestPointerLock) {
    audio.unlock();
    try {
      canvas.requestPointerLock();
    } catch {}
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const time = now / 1000;

  house.frontDoor.update(dt);
  house.updateAtmosphere(dt, time, () => audio.playThunder());
  net.update(dt);

  if (state === 'playing' && !ui.journalOpen && !ui.chatOpen) {
    elapsedSec += dt;
    if (spiritCooldown > 0) spiritCooldown -= dt;

    const room = house.getRoomAt(player.pos.x, player.pos.z);
    const isHunting = ghost.huntState === 'hunting';
    const isNightVision = player.activeTool === 'camera' && !player.isHiding;

    if (!room.safe) {
      const lightOn = house.isRoomLightOn(room.id);
      const drainRate = diffCfg.sanityDrain * (lightOn ? 0.25 : 1.0) * (isHunting ? 1.8 : 1.0);
      sanity = Math.max(0, sanity - drainRate * dt);
    }

    player.update(dt, time, isHunting);
    net.sendPlayerState(dt, player, alive);

    const ghostRes = ghost.update(dt, time, player, sanity, isNightVision, net.isHost);

    if (ghostRes.event === 'hunt_started') {
      ui.showToast('⚠ GHOST HUNT STARTED! Hide & turn off your light [F]!', 4.2);
      net.sendWorldEvent('hunt_start');
    } else if (ghostRes.event === 'hunt_ended') {
      ui.showToast('The hunt has ended. Front door unlocked.', 3.2);
      net.sendWorldEvent('hunt_end');
    } else if (ghostRes.event === 'player_caught') {
      alive = false;
      net.sendWorldEvent('player_died');
      finishContract(false);
      renderer.render(scene, camera);
      return;
    }

    // Host syncs ghost position during active hunts
    if (net.isInParty && net.isHost && ghost.huntState === 'hunting') {
      ghostSyncTimer -= dt;
      if (ghostSyncTimer <= 0) {
        ghostSyncTimer = 0.08;
        net.sendWorldEvent('ghost_pos', {
          x: Number(ghost.pos.x.toFixed(2)),
          z: Number(ghost.pos.z.toFixed(2)),
          rotY: Number(ghost.entity.group.rotation.y.toFixed(2)),
        });
      }
    }

    const emfLevel = ghost.getEmfLevelAt(player.pos);
    player.updateEmfLeds(emfLevel);
    if (player.activeTool === 'emf' && !player.isHiding && emfLevel >= 2) {
      emfBeepTimer -= dt;
      if (emfBeepTimer <= 0) {
        emfBeepTimer = Math.max(0.16, 0.9 - emfLevel * 0.14);
        audio.playEmfBeep(emfLevel);
      }
    }

    if (isHunting || sanity < 35) {
      heartbeatTimer -= dt;
      if (heartbeatTimer <= 0) {
        const proximity = isHunting ? Math.max(0.3, 1 - (ghostRes.ghostDist || 12) / 14) : 0.25;
        heartbeatTimer = Math.max(0.42, 1.15 - proximity * 0.65);
        audio.playHeartbeat(proximity);
      }
    }

    renderer.toneMappingExposure = isNightVision ? 2.15 : 1.08;

    let interactLabel = '';
    if (player.isHiding) interactLabel = '[E] Exit Hiding';
    else {
      const near = player.getNearestInteractable();
      if (near) interactLabel = near.getLabel();
      else if (player.activeTool === 'spiritbox') interactLabel = '[E] Ask Spirit Box a question';
    }

    const tempC = ghost.getRoomTemperature(room.id, time);

    ui.updateHud({
      dt,
      roomName: room.name,
      sanity,
      stamina: player.stamina,
      isHunting,
      isHiding: player.isHiding,
      flashlightOn: player.flashlightOn,
      activeToolIndex: player.activeToolIndex,
      emfLevel,
      tempC,
      spiritLog,
      interactLabel,
      elapsedSec,
    });
  } else if (state === 'menu') {
    camera.position.set(Math.sin(time * 0.22) * 4.5, 2.5, 16.0);
    camera.lookAt(0, 2.0, 5.5);
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
