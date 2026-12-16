// Ghost AI, evidence generation, Ghost Orbs, EMF hotspots, Spirit Box, and Hunts (Multi-Map & Multiplayer aware)
import * as THREE from 'three';
import { GHOSTS, SPIRIT_REPLIES } from './data.js';

function createGhostMesh() {
  const group = new THREE.Group();

  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0xd6e6f5,
    emissive: 0x3b6088,
    emissiveIntensity: 0.72,
    transparent: true,
    opacity: 0.76,
    roughness: 0.8,
  });

  // Shrouded floating lower cloak
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.55, 12, 1, true), cloakMat);
  body.position.y = 0.95;
  group.add(body);

  // Shoulders / torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.4, 0.72, 10), cloakMat);
  torso.position.y = 1.38;
  group.add(torso);

  // Reached-out spectral arms
  const armGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.65, 8);
  const armL = new THREE.Mesh(armGeo, cloakMat);
  armL.position.set(-0.32, 1.45, 0.25);
  armL.rotation.x = Math.PI / 2.6;
  const armR = armL.clone();
  armR.position.x = 0.32;
  group.add(armL, armR);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 12), cloakMat);
  head.position.y = 1.88;
  group.add(head);

  // Glowing hollow eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b5c });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), eyeMat);
  eyeL.position.set(-0.08, 1.9, 0.2);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  group.add(eyeL, eyeR);

  const aura = new THREE.PointLight(0x88b4ff, 2.0, 6.2);
  aura.position.set(0, 1.5, 0);
  group.add(aura);

  group.visible = false;
  return { group, cloakMat, aura };
}

export class GhostSystem {
  constructor(scene, house, audio) {
    this.scene = scene;
    this.house = house;
    this.audio = audio;

    this.entity = createGhostMesh();
    scene.add(this.entity.group);

    this.orbs = [];
    this._createOrbs();
  }

  setHouse(house) {
    this.house = house;
  }

  _createOrbs() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(235, 255, 245, 1)');
    g.addColorStop(0.4, 'rgba(130, 255, 195, 0.72)');
    g.addColorStop(1, 'rgba(56, 226, 176, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const orbTex = new THREE.CanvasTexture(c);

    const orbMat = new THREE.SpriteMaterial({
      map: orbTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Sprite(orbMat.clone());
      m.scale.set(0.16, 0.16, 1);
      m.visible = false;
      this.scene.add(m);
      this.orbs.push({
        mesh: m,
        offset: new THREE.Vector3(
          (Math.random() - 0.5) * 4.8,
          1.0 + Math.random() * 1.8,
          (Math.random() - 0.5) * 4.8
        ),
        speed: 0.35 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  reset(difficultyCfg, forcedGhostId = null, forcedRoomIdx = null, forcedHiddenEvIdx = null) {
    this.diff = difficultyCfg;
    const interiorRooms = this.house.map.rooms.filter((r) => !r.safe);

    this.type = forcedGhostId
      ? GHOSTS.find((g) => g.id === forcedGhostId) || GHOSTS[0]
      : GHOSTS[Math.floor(Math.random() * GHOSTS.length)];

    this.room =
      typeof forcedRoomIdx === 'number'
        ? interiorRooms[forcedRoomIdx % interiorRooms.length]
        : interiorRooms[Math.floor(Math.random() * interiorRooms.length)];

    // Nightmare hides 1 piece of true evidence so players must deduce from behavior
    this.hiddenEvidence = null;
    if (difficultyCfg.hiddenEvidenceCount > 0) {
      const idx =
        typeof forcedHiddenEvIdx === 'number'
          ? forcedHiddenEvIdx % this.type.evidence.length
          : Math.floor(Math.random() * this.type.evidence.length);
      this.hiddenEvidence = this.type.evidence[idx];
    }

    // Gradual room temperatures (ghost room cools over time instead of instant freezing)
    this.roomTemps = new Map();
    for (const r of this.house.map.rooms) {
      this.roomTemps.set(r.id, r.safe ? 14.5 : 16.5 + Math.random() * 2.2);
    }

    this.pos = new THREE.Vector3(this.room.center[0], 0, this.room.center[2]);
    this.roamPos = this.pos.clone();
    this.entity.group.position.copy(this.pos);
    this.entity.group.visible = false;

    this.emfHotspots = [];
    this.interactionTimer = 5.0;
    this.roamTimer = 14 + Math.random() * 10;
    this.roomShiftTimer = 50 + Math.random() * 25;
    this.huntState = 'idle';
    this.huntTimer = 0;
    this.huntCooldown = Math.max(12, difficultyCfg.graceTime || 0);
    this.patrolTarget = null;
    this.eventFlashTimer = 0;

    for (const uv of this.house.uvPrints) {
      uv.active = false;
      uv.timer = 0;
      uv.mat.opacity = 0;
    }

    this._spawnInteraction(true);
  }

  hasEvidence(evId) {
    return this.type.evidence.includes(evId);
  }

  hasVisibleEvidence(evId) {
    if (this.type.fakeEvidence && this.type.fakeEvidence.includes(evId)) return true;
    return this.type.evidence.includes(evId) && evId !== this.hiddenEvidence;
  }

  getRoomTemperature(roomId, time) {
    const base = this.roomTemps?.get(roomId) ?? 17.5;
    const jitter = Math.sin(time * 0.85 + roomId.length * 1.7) * 0.55;
    return base + jitter;
  }

  getEmfLevelAt(playerPos) {
    let maxLevel = 1;
    if (this.huntState === 'hunting') {
      const dist = playerPos.distanceTo(this.pos);
      if (dist < 10) return Math.min(4, 2 + Math.floor((10 - dist) / 3));
    }
    for (const h of this.emfHotspots) {
      const d = playerPos.distanceTo(h.pos);
      if (d < 2.7) maxLevel = Math.max(maxLevel, h.level);
      else if (d < 4.8) maxLevel = Math.max(maxLevel, Math.max(2, h.level - 2));
    }
    return maxLevel;
  }

  trySpiritBox(playerPos) {
    const room = this.house.getRoomAt(playerPos.x, playerPos.z);
    const inGhostRoom = room.id === this.room.id;
    const lightOn = this.house.isRoomLightOn(room.id);

    if (lightOn && !room.safe) {
      this.audio.playSpiritBoxStatic(false);
      return { responded: false, reason: 'Static only — turn the room light OFF!' };
    }

    const nearGhost = playerPos.distanceTo(this.roamPos) < 6.0;
    const chance = 0.52 * (this.diff?.evidenceChanceMult ?? 1);
    if ((!inGhostRoom && !nearGhost) || !this.hasVisibleEvidence('spiritbox') || Math.random() > chance) {
      this.audio.playSpiritBoxStatic(false);
      return { responded: false, reason: 'Only white noise...' };
    }

    const reply = SPIRIT_REPLIES[Math.floor(Math.random() * SPIRIT_REPLIES.length)];
    this.audio.playSpiritBoxStatic(true);
    const emf5Chance = 0.25 * (this.diff?.evidenceChanceMult ?? 1);
    const emfLvl = this.hasVisibleEvidence('emf5') && Math.random() < emf5Chance ? 5 : 3;
    this._addEmfHotspot(playerPos.clone(), emfLvl, 10);
    return { responded: true, reply };
  }

  _addEmfHotspot(pos, level, duration = 11) {
    this.emfHotspots.push({ pos, level, timer: duration });
    if (this.emfHotspots.length > 6) this.emfHotspots.shift();
  }

  _spawnInteraction(silent = false, targetRoom = null) {
    const r = targetRoom || this.room;
    const ix = r.minX + 1.2 + Math.random() * Math.max(0.5, r.maxX - r.minX - 2.4);
    const iz = r.minZ + 1.2 + Math.random() * Math.max(0.5, r.maxZ - r.minZ - 2.4);
    const spot = new THREE.Vector3(ix, 1.2, iz);
    this.roamPos.set(ix, 0, iz);

    const emfMult = this.diff?.evidenceChanceMult ?? 1;
    let level = 2 + Math.floor(Math.random() * 2);
    if (!silent && this.hasVisibleEvidence('emf5') && Math.random() < 0.28 * emfMult) level = 5;
    else if (Math.random() < 0.24) level = 4;
    this._addEmfHotspot(spot, level, 11);

    if (!silent && this.hasVisibleEvidence('uv') && Math.random() < 0.58) {
      const candidates = this.house.uvPrints.filter((u) => u.roomId === r.id);
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        pick.active = true;
        pick.timer = 26;
      }
    }

    if (!silent) {
      this.audio.playGhostKnock();
      const lightOffChance = this.type.id === 'mare' ? 0.78 : this.type.id === 'poltergeist' ? 0.55 : 0.32;
      if (Math.random() < lightOffChance && this.house.isRoomLightOn(r.id)) {
        this.house.setRoomLight(r.id, false);
      }
      if (Math.random() < 0.22 && this.huntState === 'idle') {
        this.pos.set(ix, 0, iz);
        this.entity.group.position.copy(this.pos);
        this.eventFlashTimer = 1.0;
      }
    }
  }

  startHunt() {
    this.huntState = 'hunting';
    this.huntTimer = this.diff.huntDuration;
    this.pos.set(this.room.center[0], 0, this.room.center[2]);
    this.entity.group.position.copy(this.pos);
    this.entity.group.visible = true;
    this.patrolTarget = null;
    this.house.frontDoor.setLocked(true);
    this.audio.playHuntStart();
  }

  endHunt() {
    this.huntState = 'idle';
    const cdMult = this.type.id === 'demon' ? 0.65 : 1.0;
    this.huntCooldown = this.diff.huntCooldown * cdMult;
    this.entity.group.visible = false;
    this.house.frontDoor.setLocked(false);
    this.house.restoreLights();
  }

  applyRemoteHuntPos(x, z, rotY) {
    this.pos.set(x, 0, z);
    this.entity.group.position.x = x;
    this.entity.group.position.z = z;
    this.entity.group.rotation.y = rotY;
  }

  update(dt, time, player, sanity, isNightVision, isAuthority = true) {
    // Gradual room cooling / warming
    if (this.roomTemps) {
      const hasFreezing = this.hasVisibleEvidence('freezing');
      for (const r of this.house.map.rooms) {
        if (r.safe) continue;
        const cur = this.roomTemps.get(r.id) ?? 17.5;
        let target = 17.5;
        let rate = 0.32;
        if (r.id === this.room.id) {
          target = hasFreezing ? -3.4 : 1.1;
          rate = hasFreezing ? 0.38 : 0.34;
        } else {
          const distToGhostRoom = Math.hypot(
            r.center[0] - this.room.center[0],
            r.center[2] - this.room.center[2]
          );
          if (distToGhostRoom < 10.5) {
            target = 11.2;
            rate = 0.22;
          }
        }
        const next = cur + Math.sign(target - cur) * Math.min(Math.abs(target - cur), rate * dt);
        this.roomTemps.set(r.id, next);
      }
    }

    for (let i = this.emfHotspots.length - 1; i >= 0; i--) {
      this.emfHotspots[i].timer -= dt;
      if (this.emfHotspots[i].timer <= 0) this.emfHotspots.splice(i, 1);
    }

    // UV handprints
    const uvActive = player.activeTool === 'uv' && !player.isHiding;
    const camDir = new THREE.Vector3();
    player.camera.getWorldDirection(camDir);
    for (const uv of this.house.uvPrints) {
      if (uv.active) {
        uv.timer -= dt;
        if (uv.timer <= 0) uv.active = false;
      }
      if (uv.active && uvActive) {
        const toPrint = uv.mesh.position.clone().sub(player.camera.position);
        const dist = toPrint.length();
        const dot = toPrint.normalize().dot(camDir);
        if (dist < 6.0 && dot > 0.76) {
          const strength = Math.min(1, ((dot - 0.76) / 0.22) * (1 - dist / 6.5));
          uv.mat.opacity = Math.max(0, strength * 0.9);
        } else {
          uv.mat.opacity = 0;
        }
      } else {
        uv.mat.opacity = 0;
      }
    }

    // Subtle, drifting Ghost Orbs (including The Mimic's fake orbs!)
    const showOrbs = isNightVision && this.hasVisibleEvidence('orbs');
    for (const orb of this.orbs) {
      orb.mesh.visible = showOrbs;
      if (showOrbs) {
        const t = time * orb.speed + orb.phase;
        const fade = Math.max(0.08, Math.sin(time * 0.65 + orb.phase * 1.7) * 0.55 + 0.35);
        orb.mesh.material.opacity = fade * 0.68;
        orb.mesh.position.set(
          this.room.center[0] + orb.offset.x + Math.sin(t) * 0.95,
          orb.offset.y + Math.cos(t * 1.1) * 0.35,
          this.room.center[2] + orb.offset.z + Math.cos(t * 0.7) * 0.95
        );
      }
    }

    const playerRoom = this.house.getRoomAt(player.pos.x, player.pos.z);
    const playerInside = !playerRoom.safe;
    const interiorRooms = this.house.map.rooms.filter((r) => !r.safe);

    // Periodic interactions (with Shade shyness & occasional roaming interactions)
    this.interactionTimer -= dt * this.type.activityRate;
    if (this.interactionTimer <= 0) {
      this.interactionTimer = 6.0 + Math.random() * 6.5;
      const skipForShade = this.type.id === 'shade' && playerRoom.id === this.room.id && Math.random() < 0.75;
      if (!skipForShade && this.huntState === 'idle') {
        this._spawnInteraction(!playerInside);
      }
    }

    // Ghost roaming (Wraith teleports, Banshee stalks, others wander nearby)
    if (this.huntState === 'idle' && playerInside) {
      this.roamTimer -= dt;
      if (this.roamTimer <= 0) {
        this.roamTimer = (this.type.id === 'banshee' || this.type.id === 'wraith' ? 11 : 18) + Math.random() * 12;
        if (this.type.id === 'wraith' && Math.random() < 0.45) {
          // Wraith teleports near player and drops a surprise EMF spike
          const emf5Chance = 0.25 * (this.diff?.evidenceChanceMult ?? 1);
          const lvl = this.hasVisibleEvidence('emf5') && Math.random() < emf5Chance ? 5 : 2;
          this.roamPos.copy(player.pos);
          this._addEmfHotspot(player.pos.clone(), lvl, 10);
          this.audio.playGhostKnock();
        } else if (this.type.id === 'banshee' && Math.random() < 0.55) {
          this._spawnInteraction(false, playerRoom);
        } else if (Math.random() < 0.35 && interiorRooms.length > 1) {
          const randRoom = interiorRooms[Math.floor(Math.random() * interiorRooms.length)];
          this._spawnInteraction(false, randRoom);
        }
      }

      // Favorite room shifting on Intermediate / Nightmare
      if (isAuthority && (this.diff?.roomChangeChance ?? 0) > 0) {
        this.roomShiftTimer -= dt;
        if (this.roomShiftTimer <= 0) {
          this.roomShiftTimer = 50 + Math.random() * 25;
          if (Math.random() < this.diff.roomChangeChance && interiorRooms.length > 1) {
            const others = interiorRooms.filter((r) => r.id !== this.room.id);
            this.room = others[Math.floor(Math.random() * others.length)];
            this.roamPos.set(this.room.center[0], 0, this.room.center[2]);
          }
        }
      }
    }

    if (this.eventFlashTimer > 0 && this.huntState === 'idle') {
      this.eventFlashTimer -= dt;
      this.entity.group.visible = Math.sin(time * 35) > -0.2;
      this.entity.group.lookAt(player.pos.x, 0, player.pos.z);
      if (this.eventFlashTimer <= 0) this.entity.group.visible = false;
    }

    if (this.huntState === 'idle') {
      if (this.huntCooldown > 0) this.huntCooldown -= dt;
      // Mare hunts earlier when its room light is OFF, later when ON
      let threshold = this.type.huntThreshold;
      if (this.type.id === 'mare' && this.house.isRoomLightOn(this.room.id)) {
        threshold = this.type.litHuntThreshold || 40;
      }
      if (isAuthority && playerInside && this.huntCooldown <= 0 && sanity <= threshold) {
        const deficit = (threshold - sanity) / 50;
        const chance = (0.045 + deficit * 0.15) * dt;
        if (Math.random() < chance) {
          this.startHunt();
          return { event: 'hunt_started', ghostDist: 99 };
        }
      }
      return { event: null, ghostDist: 99 };
    }

    // === ACTIVE HUNT ===
    this.house.flickerLights(0.85, time);
    // Phantom blinks mostly invisible during hunts!
    if (this.type.id === 'phantom') {
      this.entity.group.visible = Math.sin(time * 8.5) > 0.52;
    } else {
      this.entity.group.visible = Math.sin(time * 18) > -0.35;
    }
    this.entity.group.position.y = Math.sin(time * 4) * 0.08;

    const distToPlayer = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
    const electronicsOn = player.flashlightOn || player.activeTool === 'emf' || player.activeTool === 'spiritbox';
    const playerDetected =
      playerInside && (!player.isHiding || electronicsOn) && distToPlayer < (electronicsOn ? 11.5 : 6.5);

    if (isAuthority) {
      this.huntTimer -= dt;
      let targetX, targetZ;
      if (playerDetected) {
        targetX = player.pos.x;
        targetZ = player.pos.z;
      } else {
        if (!this.patrolTarget || Math.hypot(this.patrolTarget[0] - this.pos.x, this.patrolTarget[1] - this.pos.z) < 1.0) {
          const nextRoom = interiorRooms[Math.floor(Math.random() * interiorRooms.length)];
          this.patrolTarget = [nextRoom.center[0], nextRoom.center[2]];
        }
        targetX = this.patrolTarget[0];
        targetZ = this.patrolTarget[1];
      }

      const dx = targetX - this.pos.x;
      const dz = targetZ - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.1) {
        // Unique ghost hunt speeds (Revenant slow patrol / fast chase, Hantu fast in cold/unlit rooms)
        let spd = this.type.speed * (playerDetected ? 1.08 : 0.85);
        if (this.type.id === 'revenant') {
          spd = playerDetected ? this.type.chaseSpeed : this.type.speed;
        } else if (this.type.id === 'hantu') {
          const ghostRoomNow = this.house.getRoomAt(this.pos.x, this.pos.z);
          const roomTemp = this.roomTemps?.get(ghostRoomNow.id) ?? 15;
          const isColdOrDark = roomTemp < 6 || !this.house.isRoomLightOn(ghostRoomNow.id);
          spd = isColdOrDark ? this.type.coldSpeed : this.type.speed;
        }

        this.pos.x += (dx / d) * spd * dt;
        this.pos.z += (dz / d) * spd * dt;
        const b = this.house.map.bounds;
        this.pos.x = Math.max(b.minX + 0.8, Math.min(b.maxX - 0.8, this.pos.x));
        this.pos.z = Math.max(b.minZ + 0.8, Math.min(b.maxZ - 0.7, this.pos.z));
        this.entity.group.position.x = this.pos.x;
        this.entity.group.position.z = this.pos.z;
        this.entity.group.rotation.y = Math.atan2(dx, dz);
      }

      if (this.huntTimer <= 0) {
        this.endHunt();
        return { event: 'hunt_ended', ghostDist: distToPlayer };
      }
    }

    if (playerDetected && distToPlayer < 1.15) {
      return { event: 'player_caught', ghostDist: distToPlayer };
    }

    return { event: null, ghostDist: distToPlayer };
  }
}
