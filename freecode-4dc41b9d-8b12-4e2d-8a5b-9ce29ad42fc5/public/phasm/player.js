// First-person player controller, collision sliding, closet hiding, and 3D handheld equipment
import * as THREE from 'three';
import { TOOLS } from './data.js';

export class PlayerController {
  constructor(camera, scene, house, audio) {
    this.camera = camera;
    this.scene = scene;
    this.house = house;
    this.audio = audio;

    this.pos = new THREE.Vector3(0, 1.65, 13.8);
    this.yaw = 0; // looking along -z
    this.pitch = 0;
    this.radius = 0.38;

    this.stamina = 100;
    this.activeToolIndex = 0;
    this.flashlightOn = true;
    this.isHiding = false;
    this.currentCloset = null;

    this.bobTimer = 0;
    this.stepTimer = 0;

    // Input state
    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.pointerLocked = false;
    this.dragging = false;
    this.lastDrag = { x: 0, y: 0 };

    // Attach camera to scene so handheld items & flashlights move with camera
    this.scene.add(this.camera);

    this._buildLightsAndHandhelds();
    this._bindInputs();
    this.reset();
  }

  get activeTool() {
    return TOOLS[this.activeToolIndex].id;
  }

  setHouse(house) {
    this.house = house;
  }

  reset() {
    const sp = this.house?.map?.spawn || [0, 1.65, 13.8];
    this.pos.set(sp[0], sp[1], sp[2]);
    this.yaw = 0;
    this.pitch = 0;
    this.stamina = 100;
    this.activeToolIndex = 0;
    this.flashlightOn = true;
    this.isHiding = false;
    this.currentCloset = null;
    this._syncToolVisuals();
    this._applyCamera();
  }

  _buildLightsAndHandhelds() {
    // Main Flashlight (SpotLight attached to camera)
    this.flashlight = new THREE.SpotLight(0xfff4df, 6.5, 22, Math.PI / 5.2, 0.45, 1.35);
    this.flashlight.position.set(0.18, -0.14, -0.15);
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, -0.05, -6);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // UV Spotlight (purple glow when UV tool is equipped)
    this.uvLight = new THREE.SpotLight(0x8c3dff, 0, 11, Math.PI / 4.2, 0.55, 1.4);
    this.uvLight.position.set(0.18, -0.14, -0.15);
    this.camera.add(this.uvLight);
    this.uvLight.target = this.flashlightTarget;

    // Subtle personal fill light so the player isn't 100% blind right next to walls
    this.personalLight = new THREE.PointLight(0x4a5e78, 0.42, 4.2);
    this.camera.add(this.personalLight);

    // 3D Handheld Tool Anchor (bottom-right of viewport)
    this.handGroup = new THREE.Group();
    this.handGroup.position.set(0.32, -0.28, -0.52);
    this.camera.add(this.handGroup);

    const bodyDark = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.65, metalness: 0.35 });
    const accentGray = new THREE.MeshStandardMaterial({ color: 0x4b535e, roughness: 0.5, metalness: 0.4 });

    // 1. Flashlight model + subtle volumetric light beam cone
    const gFlash = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.24, 12), bodyDark);
    cyl.rotation.x = Math.PI / 2;
    gFlash.add(cyl);
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.032, 0.04, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff5d6 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.z = -0.13;
    gFlash.add(lens);
    this.flashBeam = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 3.6, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfff3d4,
        transparent: true,
        opacity: 0.045,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.flashBeam.rotation.x = Math.PI / 2;
    this.flashBeam.position.z = -1.95;
    gFlash.add(this.flashBeam);
    this.handGroup.add(gFlash);

    // 2. EMF Reader model with 5 glowing LEDs!
    const gEmf = new THREE.Group();
    const emfBox = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.2), bodyDark);
    gEmf.add(emfBox);
    this.emfLeds = [];
    const ledColors = [0x2ecc71, 0xa3e635, 0xfacc15, 0xf97316, 0xef4444];
    for (let i = 0; i < 5; i++) {
      const m = new THREE.MeshBasicMaterial({ color: 0x1b2026 });
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), m);
      led.position.set(-0.036 + i * 0.018, 0.026, -0.03);
      gEmf.add(led);
      this.emfLeds.push({ mat: m, color: ledColors[i] });
    }
    this.handGroup.add(gEmf);

    // 3. Thermometer model
    const gThermo = new THREE.Group();
    const tBody = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.18), accentGray);
    gThermo.add(tBody);
    const tScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.05, 0.035),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    tScreen.position.set(0, 0.029, 0.01);
    tScreen.rotation.x = -Math.PI / 2;
    gThermo.add(tScreen);
    this.handGroup.add(gThermo);

    // 4. UV Light model + violet volumetric beam cone
    const gUv = new THREE.Group();
    const uCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.23, 12), bodyDark);
    uCyl.rotation.x = Math.PI / 2;
    gUv.add(uCyl);
    const uLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.032, 0.04, 12),
      new THREE.MeshBasicMaterial({ color: 0xa855f7 })
    );
    uLens.rotation.x = Math.PI / 2;
    uLens.position.z = -0.125;
    gUv.add(uLens);
    const uvBeam = new THREE.Mesh(
      new THREE.ConeGeometry(0.82, 3.2, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.065,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    uvBeam.rotation.x = Math.PI / 2;
    uvBeam.position.z = -1.75;
    gUv.add(uvBeam);
    this.handGroup.add(gUv);

    // 5. Spirit Box model
    const gRadio = new THREE.Group();
    const rBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.065), bodyDark);
    gRadio.add(rBody);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.16, 6), accentGray);
    ant.position.set(0.045, 0.11, 0);
    gRadio.add(ant);
    this.radioLedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const rLed = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), this.radioLedMat);
    rLed.position.set(-0.035, 0.02, 0.034);
    gRadio.add(rLed);
    this.handGroup.add(gRadio);

    // 6. Video Camera (hidden in hand because viewfinder covers screen)
    const gCam = new THREE.Group();
    this.handGroup.add(gCam);

    this.toolModels = {
      flashlight: gFlash,
      emf: gEmf,
      thermo: gThermo,
      uv: gUv,
      spiritbox: gRadio,
      camera: gCam,
    };
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.dragging = false;
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === document.getElementById('scene');
    });

    window.addEventListener('mousemove', (e) => {
      if (this.pointerLocked) {
        this.yaw -= e.movementX * 0.0022;
        this.pitch = Math.max(-1.15, Math.min(1.15, this.pitch - e.movementY * 0.0022));
      } else if (this.dragging) {
        const dx = e.clientX - this.lastDrag.x;
        const dy = e.clientY - this.lastDrag.y;
        this.lastDrag = { x: e.clientX, y: e.clientY };
        this.yaw -= dx * 0.0045;
        this.pitch = Math.max(-1.15, Math.min(1.15, this.pitch - dy * 0.0045));
      }
    });

    const canvas = document.getElementById('scene');
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.dragging = true;
        this.lastDrag = { x: e.clientX, y: e.clientY };
      }
    });
    window.addEventListener('mouseup', () => {
      this.dragging = false;
    });
  }

  selectTool(index) {
    const next = ((index % TOOLS.length) + TOOLS.length) % TOOLS.length;
    if (next !== this.activeToolIndex) {
      this.activeToolIndex = next;
      this.audio.playClick(true);
      this._syncToolVisuals();
    }
  }

  toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    this.audio.playClick(false);
    this._syncToolVisuals();
  }

  toggleCloset(closet) {
    if (this.isHiding) {
      this.isHiding = false;
      this.pos.copy(this.currentCloset.exitPos);
      this.currentCloset = null;
      this.audio.playDoor(false);
    } else if (closet) {
      this.isHiding = true;
      this.currentCloset = closet;
      this.pos.copy(closet.hidePos);
      this.yaw = closet.lookYaw;
      this.pitch = 0;
      this.audio.playDoor(false);
    }
    this._syncToolVisuals();
    this._applyCamera();
  }

  _syncToolVisuals() {
    for (const [id, mesh] of Object.entries(this.toolModels)) {
      mesh.visible = !this.isHiding && id === this.activeTool;
    }
    if (this.flashBeam) this.flashBeam.visible = this.flashlightOn;
    const showUv = !this.isHiding && this.activeTool === 'uv';
    this.uvLight.intensity = showUv ? 5.2 : 0;
    this.flashlight.intensity = this.flashlightOn ? (showUv ? 1.5 : 6.8) : 0;
  }

  updateEmfLeds(level) {
    for (let i = 0; i < this.emfLeds.length; i++) {
      const lit = i < level;
      this.emfLeds[i].mat.color.setHex(lit ? this.emfLeds[i].color : 0x1b2026);
    }
  }

  flashRadioLed(success) {
    this.radioLedMat.color.setHex(success ? 0x22c55e : 0xf97316);
    setTimeout(() => {
      this.radioLedMat.color.setHex(0xef4444);
    }, 1200);
  }

  _collides(x, z) {
    const r = this.radius;
    for (const c of this.house.colliders) {
      if (c.active === false) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  _applyCamera(bobY = 0) {
    this.camera.position.set(this.pos.x, this.pos.y + bobY, this.pos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  update(dt, time, isHunting) {
    // Keyboard look fallback (ArrowLeft / ArrowRight or Q / E? Keep E for interact, use Arrows!)
    if (this.keys.has('ArrowLeft')) this.yaw += 2.1 * dt;
    if (this.keys.has('ArrowRight')) this.yaw -= 2.1 * dt;

    // Flicker flashlight violently during hunts!
    if (this.flashlightOn) {
      const base = this.activeTool === 'uv' ? 1.5 : 6.8;
      if (isHunting) {
        const pulse = Math.sin(time * 52) * Math.cos(time * 31);
        this.flashlight.intensity = pulse > -0.1 ? base : 0.15;
      } else {
        this.flashlight.intensity = base;
      }
    } else {
      this.flashlight.intensity = 0;
    }

    if (this.isHiding) {
      this._applyCamera(0);
      return;
    }

    // Movement vector
    let forward = 0;
    let right = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD')) right += 1;
    if (this.keys.has('KeyA')) right -= 1;

    forward += this.touchMove.y;
    right += this.touchMove.x;

    const moving = Math.hypot(forward, right) > 0.05;
    const wantsSprint = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && moving && this.stamina > 4;
    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - 28 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 16 * dt);
    }

    let bobY = 0;
    if (moving) {
      const len = Math.hypot(forward, right);
      forward /= len;
      right /= len;

      const speed = wantsSprint ? 5.2 : 3.2;
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);

      const dx = (-sin * forward + cos * right) * speed * dt;
      const dz = (-cos * forward - sin * right) * speed * dt;

      // Slide along X and Z independently for smooth wall collision
      if (!this._collides(this.pos.x + dx, this.pos.z)) {
        this.pos.x += dx;
      }
      if (!this._collides(this.pos.x, this.pos.z + dz)) {
        this.pos.z += dz;
      }

      this.bobTimer += dt * (wantsSprint ? 12 : 8);
      bobY = Math.sin(this.bobTimer) * (wantsSprint ? 0.05 : 0.03);
      this.handGroup.position.y = -0.28 + Math.sin(this.bobTimer) * 0.012;
      this.handGroup.position.x = 0.32 + Math.cos(this.bobTimer * 0.5) * 0.01;

      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = wantsSprint ? 0.32 : 0.48;
        this.audio.playFootstep(wantsSprint);
      }
    } else {
      this.handGroup.position.y += (-0.28 - this.handGroup.position.y) * Math.min(1, dt * 8);
      this.handGroup.position.x += (0.32 - this.handGroup.position.x) * Math.min(1, dt * 8);
    }

    this._applyCamera(bobY);
  }

  getNearestInteractable() {
    let best = null;
    let bestDist = Infinity;
    for (const item of this.house.interactables) {
      const d = this.pos.distanceTo(item.pos);
      if (d <= item.radius && d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  }
}
