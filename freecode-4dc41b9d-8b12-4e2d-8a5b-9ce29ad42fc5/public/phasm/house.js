// 6-Map High-Detail 3D Haunted Location Builder — Ornate Textures, Chandeliers, Portraits, Moonbeams, Grand Piano, Campfire, Prison Bars & More
import * as THREE from 'three';
import { getRoomInMap } from './maps.js';

function makeWoodTexture(base = '#3a2a1e', grain = '#24170f') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.035)';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = grain;
    ctx.fillRect(0, y + 30, 256, 2);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.09)';
      ctx.fillRect(0, y + 4 + i * 4, 256, 1);
    }
    const seamX = ((y * 3) % 190) + 30;
    ctx.fillStyle = grain;
    ctx.fillRect(seamX, y, 2, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  return tex;
}

function makeMarbleTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#2b2533' : '#4a4354';
      ctx.fillRect(x * 128, y * 128, 128, 128);
      // Marble veins
      ctx.strokeStyle = 'rgba(220, 200, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x * 128 + 10, y * 128 + 20);
      ctx.bezierCurveTo(x * 128 + 50, y * 128 + 60, x * 128 + 80, y * 128 + 30, x * 128 + 120, y * 128 + 110);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function makeConcreteTexture(base = '#34373c') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  for (let x = 0; x < 256; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function makeWallTexture(base = '#333842', pattern = 'damask') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);

  if (pattern === 'damask') {
    for (let x = 0; x < 128; x += 16) {
      ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.1)';
      ctx.fillRect(x, 0, 8, 128);
    }
    ctx.strokeStyle = 'rgba(255, 225, 190, 0.07)';
    ctx.lineWidth = 1.5;
    for (let y = 16; y < 96; y += 28) {
      for (let x = 16; x < 128; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, y - 8); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 8); ctx.lineTo(x - 8, y); ctx.closePath();
        ctx.stroke();
      }
    }
  } else if (pattern === 'timber') {
    for (let y = 0; y < 128; y += 20) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y, 128, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(0, y + 2, 128, 16);
    }
  } else if (pattern === 'clinic') {
    ctx.fillStyle = 'rgba(180, 235, 235, 0.08)';
    ctx.fillRect(0, 68, 128, 60);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    for (let y = 68; y < 128; y += 16) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
    }
    for (let x = 0; x < 128; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, 68); ctx.lineTo(x, 128); ctx.stroke();
    }
  } else {
    // Concrete blocks
    ctx.strokeStyle = 'rgba(0,0,0,0.32)';
    for (let y = 0; y < 128; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
      const off = (y / 24) % 2 === 0 ? 0 : 16;
      for (let x = off; x < 128; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 24); ctx.stroke();
      }
    }
  }

  // Crown molding + baseboard wainscoting
  ctx.fillStyle = 'rgba(10, 10, 12, 0.52)';
  ctx.fillRect(0, 0, 128, 7);
  ctx.fillStyle = 'rgba(10, 9, 9, 0.6)';
  ctx.fillRect(0, 103, 128, 25);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 102, 128, 2);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeRugTexture(color = '#5c232d') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(235, 195, 110, 0.55)';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 200, 200);
  // Center medallion
  ctx.fillStyle = 'rgba(20, 10, 15, 0.35)';
  ctx.beginPath();
  ctx.ellipse(128, 128, 52, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  return new THREE.CanvasTexture(c);
}

function makeStainedGlassTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#4c1d95');
  grad.addColorStop(0.5, '#9d174d');
  grad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 128); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(128, 64); ctx.stroke();
  ctx.beginPath(); ctx.arc(64, 64, 28, 0, Math.PI * 2); ctx.stroke();
  return new THREE.CanvasTexture(c);
}

function makePortraitTexture(seed = 0) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 160;
  const ctx = c.getContext('2d');
  const bg = ctx.createRadialGradient(64, 60, 10, 64, 80, 95);
  bg.addColorStop(0, seed % 2 === 0 ? '#2b222c' : '#1e272b');
  bg.addColorStop(1, '#090a0e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 160);
  // Shadowy Victorian silhouette
  ctx.fillStyle = '#0c0d12';
  ctx.beginPath(); ctx.ellipse(64, 138, 42, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(64, 64, 22, 28, 0, 0, Math.PI * 2); ctx.fill();
  // Faint eerie pale eyes
  ctx.fillStyle = 'rgba(215, 240, 255, 0.72)';
  ctx.fillRect(54, 60, 4, 3);
  ctx.fillRect(70, 60, 4, 3);
  return new THREE.CanvasTexture(c);
}

function makeTileTexture(c1 = '#485257', c2 = '#23292d') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x * 64, y * 64, 64, 64);
      ctx.strokeStyle = 'rgba(0,0,0,0.38)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * 64, y * 64, 64, 64);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function makeSignTexture(text, subtext, accent = '#38e2b0') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c1017';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#f0f7ff';
  ctx.font = 'bold 40px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase(), 256, 50);
  ctx.fillStyle = accent;
  ctx.font = 'bold 19px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(subtext.toUpperCase(), 256, 94);
  return new THREE.CanvasTexture(c);
}

function makeVanMonitorTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#061412';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(56, 226, 176, 0.25)';
  for (let x = 0; x < 256; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke(); }
  for (let y = 0; y < 128; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }
  ctx.strokeStyle = '#38e2b0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  [98, 92, 95, 72, 88, 45, 76, 30, 62, 55, 40].forEach((py, i) => {
    const px = 12 + i * 23;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.fillStyle = '#7dffb2';
  ctx.font = 'bold 14px ui-monospace, monospace';
  ctx.fillText('EMF ACTIVITY  [LIVE]', 12, 20);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('PRESS [E] FOR REPORT', 12, 116);
  return new THREE.CanvasTexture(c);
}

function makePentagramTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255, 65, 85, 0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(128, 128, 108, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(128, 128, 96, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i <= 5; i++) {
    const idx = (i * 2) % 5;
    const ang = (idx * Math.PI * 2) / 5 - Math.PI / 2;
    const x = 128 + Math.cos(ang) * 94;
    const y = 128 + Math.sin(ang) * 94;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  return new THREE.CanvasTexture(c);
}

function makeUVHandprintTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  const glow = ctx.createRadialGradient(64, 72, 6, 64, 68, 52);
  glow.addColorStop(0, 'rgba(80, 255, 145, 0.96)');
  glow.addColorStop(0.65, 'rgba(40, 255, 110, 0.45)');
  glow.addColorStop(1, 'rgba(20, 255, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#8affba';
  ctx.beginPath(); ctx.ellipse(64, 82, 20, 23, 0, 0, Math.PI * 2); ctx.fill();
  const fingers = [
    { x: 38, y: 74, w: 7, h: 20, a: -0.65 },
    { x: 47, y: 48, w: 6.5, h: 26, a: -0.22 },
    { x: 60, y: 41, w: 6.5, h: 30, a: -0.04 },
    { x: 74, y: 45, w: 6.5, h: 27, a: 0.14 },
    { x: 86, y: 55, w: 6, h: 22, a: 0.34 },
  ];
  for (const f of fingers) {
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a);
    ctx.beginPath(); ctx.ellipse(0, 0, f.w, f.h / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  return new THREE.CanvasTexture(c);
}

export function buildLocation(scene, map) {
  const root = new THREE.Group();
  scene.add(root);

  const pal = map.palette;
  const baseSkyColor = new THREE.Color(pal.sky);
  scene.background = baseSkyColor.clone();
  scene.fog = new THREE.FogExp2(pal.fog, pal.fogDensity);

  const colliders = [];
  const interactables = [];
  const roomLights = new Map();
  const closets = [];
  const uvPrints = [];
  const flickeringProps = [];
  const candleLights = [];
  const pendulums = [];
  const flameMeshes = [];

  const H = 3.7;
  const T = 0.28;

  const woodTex = makeWoodTexture(pal.floorBase, pal.floorGrain);
  const wallTex = makeWallTexture(pal.wallBase, pal.wallPattern);
  const tileTex = makeTileTexture(
    pal.floorType === 'tile' ? '#465457' : '#50565c',
    pal.floorType === 'tile' ? '#253033' : '#262b30'
  );
  const floorTex =
    pal.floorType === 'marble' ? makeMarbleTexture()
    : pal.floorType === 'concrete' ? makeConcreteTexture(pal.floorBase)
    : pal.floorType === 'tile' ? tileTex
    : woodTex;
  const rugTex = makeRugTexture(pal.carpet);
  const uvTex = makeUVHandprintTexture();

  const mats = {
    wall: new THREE.MeshStandardMaterial({ map: wallTex, bumpMap: wallTex, bumpScale: 0.03, roughness: 0.88 }),
    exterior: new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.95 }),
    roof: new THREE.MeshStandardMaterial({ color: map.id === 'bleasdale' ? 0x2a1f16 : map.id === 'ravenhurst' ? 0x1a1226 : 0x171b22, roughness: 0.9 }),
    ceiling: new THREE.MeshStandardMaterial({ color: pal.ceiling, roughness: 0.95 }),
    mainFloor: new THREE.MeshStandardMaterial({
      map: floorTex,
      bumpMap: floorTex,
      bumpScale: 0.02,
      roughness: pal.floorType === 'marble' ? 0.25 : pal.floorType === 'tile' ? 0.5 : 0.82,
    }),
    tileFloor: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.48 }),
    carpet: new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94 }),
    porch: new THREE.MeshStandardMaterial({ color: 0x2b2018, roughness: 0.9 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x353a42, roughness: 0.92 }),
    marbleCol: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.1 }),
    grass: new THREE.MeshStandardMaterial({ color: map.id === 'woodwind' ? 0x0d1b11 : 0x0b130e, roughness: 1.0 }),
    darkWood: new THREE.MeshStandardMaterial({ color: pal.accentWood, roughness: 0.76 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.35, metalness: 0.75 }),
    pianoBlack: new THREE.MeshStandardMaterial({ color: 0x0d0e12, roughness: 0.12, metalness: 0.35 }),
    furniture: new THREE.MeshStandardMaterial({ color: 0x403530, roughness: 0.82 }),
    fabric: new THREE.MeshStandardMaterial({ color: 0x4b2835, roughness: 0.94 }),
    linen: new THREE.MeshStandardMaterial({ color: 0xc2ccd4, roughness: 0.9 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x74808a, roughness: 0.32, metalness: 0.75 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.45, metalness: 0.82 }),
    door: new THREE.MeshStandardMaterial({ color: 0x4a2e1d, roughness: 0.76 }),
    vanBody: new THREE.MeshStandardMaterial({ color: 0x202731, roughness: 0.5, metalness: 0.35 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x203854, emissive: 0x386191, emissiveIntensity: 0.65, roughness: 0.12 }),
    stainedGlass: new THREE.MeshStandardMaterial({
      map: makeStainedGlassTexture(),
      emissiveMap: makeStainedGlassTexture(),
      emissive: new THREE.Color(0xc084fc),
      emissiveIntensity: 0.85,
      roughness: 0.2,
    }),
  };

  function addBox(w, h, d, x, y, z, mat, solid = true, tag = 'wall') {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    root.add(mesh);
    if (solid) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        tag,
      });
    }
    return mesh;
  }

  // === SKY, STARFIELD, MOON & RAIN ===
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 70;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = 14 + r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  root.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcbe4ff, size: 0.36, fog: false })));

  const moonColor = map.id === 'ironworks' ? 0xffb4b4 : map.id === 'bleasdale' ? 0xffe4b5 : 0xdbeafe;
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.9, 18, 18),
    new THREE.MeshBasicMaterial({ color: moonColor, fog: false })
  );
  moonMesh.position.set(-20, 32, -38);
  root.add(moonMesh);

  const hemi = new THREE.HemisphereLight(0x3a5178, 0x0b0e14, 0.58);
  root.add(hemi);
  const moonLight = new THREE.DirectionalLight(0x88b2ea, 0.48);
  moonLight.position.set(-18, 28, 20);
  root.add(moonLight);

  // Falling rain / mist particles
  const pCount = 360;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 40;
    pPos[i * 3 + 1] = 0.3 + Math.random() * 8.0;
    pPos[i * 3 + 2] = -16 + Math.random() * 38;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  root.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xb6d0ea, size: 0.055, transparent: true, opacity: 0.38, depthWrite: false })));

  // === GROUND, FLOORS, CEILINGS & ROOFS ===
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(135, 135), mats.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.06;
  root.add(ground);

  const bw = map.bounds.maxX - map.bounds.minX;
  const bd = map.bounds.maxZ - map.bounds.minZ;
  const bcx = (map.bounds.minX + map.bounds.maxX) / 2;
  const bcz = (map.bounds.minZ + map.bounds.maxZ) / 2;

  addBox(bw, 0.1, bd, bcx, -0.05, bcz, mats.mainFloor, false);

  let beaconMat = null;
  if (map.openAir) {
    // Camp Woodwind: open-air starry forest! Glowing festoon string lights overhead!
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe094 });
    for (let sx = -10; sx <= 10; sx += 2.5) {
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), bulbMat);
      b1.position.set(sx, 3.6 + Math.abs(sx) * 0.04, 4);
      const b2 = b1.clone();
      b2.position.z = -5;
      root.add(b1, b2);
    }
    // Camp gate timber arch
    addBox(0.35, 4.4, 0.35, -3.5, 2.2, 14.3, mats.darkWood, true);
    addBox(0.35, 4.4, 0.35, 3.5, 2.2, 14.3, mats.darkWood, true);
    addBox(7.8, 0.38, 0.38, 0, 4.35, 14.3, mats.darkWood, false);
  } else {
    addBox(bw + 0.5, 0.18, bd + 0.5, bcx, H + 0.09, bcz, mats.ceiling, false);
    if (map.id === 'blackwood' || map.id === 'ironworks') {
      addBox(bw + 0.8, 1.2, 0.42, bcx, H + 0.7, map.bounds.maxZ + 0.1, mats.stone, false);
      addBox(bw + 0.8, 1.2, 0.42, bcx, H + 0.7, map.bounds.minZ - 0.1, mats.stone, false);
      addBox(2.4, 1.4, 1.8, -6.5, H + 0.8, 2, mats.metal, false);
      addBox(2.4, 1.4, 1.8, 6.5, H + 0.8, -2, mats.metal, false);
      beaconMat = new THREE.MeshBasicMaterial({ color: 0xff223a });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), beaconMat);
      beacon.position.set(0, H + 1.65, map.bounds.maxZ);
      root.add(beacon);
      const exitMat = new THREE.MeshBasicMaterial({ color: 0xff3b52 });
      [3.8, -9.8].forEach((ez) => {
        const ex = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.1), exitMat);
        ex.position.set(0, H - 0.35, ez);
        root.add(ex);
      });
    } else if (map.id === 'ravenhurst') {
      // Gothic Manor steep mansard roof + twin corner spires!
      const roofCone = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.76, 4.6, 4), mats.roof);
      roofCone.position.set(bcx, H + 2.4, bcz);
      roofCone.rotation.y = Math.PI / 4;
      root.add(roofCone);
      [-12.5, 12.5].forEach((tx) => {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 3.6, 8), mats.stone);
        tower.position.set(tx, H + 1.8, 8.5);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.8, 8), mats.roof);
        spire.position.set(tx, H + 5.4, 8.5);
        root.add(tower, spire);
      });
    } else {
      const roofPeak = map.id === 'bleasdale' ? 4.3 : 3.5;
      const roofCone = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.74, roofPeak, 4), mats.roof);
      roofCone.position.set(bcx, H + roofPeak / 2 + 0.1, bcz);
      roofCone.rotation.y = Math.PI / 4;
      root.add(roofCone);
      addBox(1.3, 3.7, 1.3, bw * 0.28, H + 2.1, bcz - 2, mats.stone, false);
    }
  }

  if (map.id === 'bleasdale') {
    for (let bz = -8; bz <= 8; bz += 4) {
      addBox(bw - 0.4, 0.22, 0.26, bcx, H - 0.12, bz, mats.darkWood, false);
    }
  }

  // Illuminated Location Signboard
  const signTex = makeSignTexture(map.name, map.subtitle, map.accent);
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 1.28, 0.18),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.82,
      roughness: 0.35,
    })
  );
  signMesh.position.set(0, H + 0.9, 14.48);
  root.add(signMesh);

  // Per-room tile & patterned Persian/velvet rugs
  for (const r of map.rooms) {
    if (r.safe) continue;
    const rw = r.maxX - r.minX;
    const rd = r.maxZ - r.minZ;
    const rcx = (r.minX + r.maxX) / 2;
    const rcz = (r.minZ + r.maxZ) / 2;
    if (r.tile && pal.floorType !== 'tile') {
      addBox(rw - 0.1, 0.02, rd - 0.1, rcx, 0.01, rcz, mats.tileFloor, false);
    }
    if (r.rug) {
      addBox(rw * 0.65, 0.025, rd * 0.6, rcx, 0.015, rcz, mats.carpet, false);
    }
  }

  // === PORCH, RAILINGS, SWAYING LANTERN & STONE PATH ===
  if (!map.openAir) {
    addBox(12.8, 0.16, 4.6, 0, -0.06, 12.3, mats.porch, false);
    addBox(12.8, 0.18, 4.6, 0, H, 12.3, mats.exterior, false);
    addBox(0.24, H, 0.24, -6.0, H / 2, 14.3, mats.darkWood, true);
    addBox(0.24, H, 0.24, 6.0, H / 2, 14.3, mats.darkWood, true);
    addBox(4.0, 0.1, 0.12, -3.9, 0.92, 14.3, mats.darkWood, true);
    addBox(4.0, 0.1, 0.12, 3.9, 0.92, 14.3, mats.darkWood, true);
  }
  for (let sz = 14.8; sz <= 16.0; sz += 0.6) {
    addBox(2.2, 0.04, 0.42, 0, -0.02, sz, mats.stone, false);
  }

  // Swaying Hanging Porch Lantern
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0, H - 0.05, 13.6);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 6), mats.iron);
  chain.position.y = -0.28;
  const lanternGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.09, 0.24, 8),
    new THREE.MeshBasicMaterial({ color: pal.porchColor })
  );
  lanternGlow.position.y = -0.64;
  lanternPivot.add(chain, lanternGlow);
  root.add(lanternPivot);

  // Wrought-Iron Yard Fence & Gate Pillars
  for (let fx = map.bounds.minX; fx <= map.bounds.maxX; fx += 2.2) {
    if (Math.abs(fx) < 3.4) continue;
    addBox(0.08, 1.35, 0.08, fx, 0.675, 18.6, mats.iron, false);
  }
  addBox(bw, 0.08, 0.08, 0, 1.25, 18.6, mats.iron, false);
  [-3.6, 3.6].forEach((gx) => {
    addBox(0.58, 1.9, 0.58, gx, 0.95, 18.6, mats.stone, false);
  });

  colliders.push({ minX: map.bounds.minX - 2, maxX: map.bounds.maxX + 2, minZ: 18.4, maxZ: 19.6, tag: 'boundary' });
  colliders.push({ minX: map.bounds.minX - 2, maxX: map.bounds.minX - 0.6, minZ: 9.8, maxZ: 19, tag: 'boundary' });
  colliders.push({ minX: map.bounds.maxX + 0.6, maxX: map.bounds.maxX + 2, minZ: 9.8, maxZ: 19, tag: 'boundary' });

  // === WALLS ===
  const wallH = map.openAir ? 2.5 : H;
  for (const [x1, x2, z] of map.wallsX) {
    addBox(Math.abs(x2 - x1), wallH, T, (x1 + x2) / 2, wallH / 2, z, mats.wall, true);
  }
  for (const [x, z1, z2] of map.wallsZ) {
    addBox(T, wallH, Math.abs(z2 - z1), x, wallH / 2, (z1 + z2) / 2, mats.wall, true);
  }
  if (!map.openAir) {
    addBox(2.2, 1.1, T, map.doorX, H - 0.55, map.doorZ, mats.wall, false);
  }

  // === GLOWING WINDOWS + VOLUMETRIC MOONBEAM SHAFTS ===
  const beamMat = new THREE.MeshBasicMaterial({
    color: map.id === 'ravenhurst' ? 0xc084fc : 0x8bb8f0,
    transparent: true,
    opacity: 0.045,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (const win of map.windows || []) {
    const wg = new THREE.Group();
    wg.position.set(...win.pos);
    wg.rotation.y = win.rotY;
    wg.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.52, 0.08), mats.darkWood));
    wg.add(new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.28, 0.1), win.stained ? mats.stainedGlass : mats.glass));
    wg.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.3, 0.13), mats.darkWood));
    wg.add(new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.07, 0.13), mats.darkWood));
    // Volumetric moonbeam slanting inward
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.6, 10, 1, true), beamMat);
    beam.position.set(0, -0.8, -1.6);
    beam.rotation.x = Math.PI / 3;
    wg.add(beam);
    root.add(wg);
  }

  // === CREEPY FRAMED OIL PORTRAITS ===
  (map.portraits || []).forEach((pt, idx) => {
    const pg = new THREE.Group();
    pg.position.set(...pt.pos);
    pg.rotation.y = pt.rotY;
    pg.add(new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.12, 0.07), mats.gold));
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.94),
      new THREE.MeshStandardMaterial({ map: makePortraitTexture(idx), roughness: 0.7 })
    );
    art.position.z = 0.04;
    pg.add(art);
    root.add(pg);
  });

  // === OCCULT SUMMONING CIRCLE + CANDLES ===
  const circleZ = map.bounds.minZ + 3.2;
  const circlePos = [0, 0.03, circleZ];
  const pentagram = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 2.15),
    new THREE.MeshBasicMaterial({
      map: makePentagramTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  pentagram.rotation.x = -Math.PI / 2;
  pentagram.position.set(...circlePos);
  root.add(pentagram);

  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const cx = circlePos[0] + Math.cos(a) * 1.05;
    const cz = circlePos[2] + Math.sin(a) * 1.05;
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.22, 6), mats.linen);
    wax.position.set(cx, 0.11, cz);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffa834 }));
    flame.position.set(cx, 0.24, cz);
    root.add(wax, flame);
  }
  const circleLight = new THREE.PointLight(0xff5a2b, 1.4, 5.8);
  circleLight.position.set(circlePos[0], 0.65, circlePos[2]);
  root.add(circleLight);
  candleLights.push(circleLight);

  // === FRONT DOOR ===
  const doorPivot = new THREE.Group();
  doorPivot.position.set(map.doorX - 1.1, 0, map.doorZ);
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.16, 2.55, 0.12), map.id === 'ironworks' ? mats.metal : mats.door);
  doorMesh.position.set(1.08, 1.275, 0);
  doorPivot.add(doorMesh);
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mats.gold);
  handle.position.set(1.9, 1.2, 0.1);
  doorPivot.add(handle);
  const handle2 = handle.clone();
  handle2.position.z = -0.1;
  doorPivot.add(handle2);
  root.add(doorPivot);

  const doorCollider = {
    minX: map.doorX - 1.1,
    maxX: map.doorX + 1.1,
    minZ: map.doorZ - 0.15,
    maxZ: map.doorZ + 0.15,
    tag: 'front_door',
    active: true,
  };
  colliders.push(doorCollider);

  const frontDoor = {
    pivot: doorPivot,
    open: false,
    locked: false,
    angle: 0,
    collider: doorCollider,
    setOpen(open) {
      if (this.locked && open) return false;
      this.open = open;
      this.collider.active = !open;
      return true;
    },
    setLocked(locked) {
      this.locked = locked;
      if (locked) {
        this.open = false;
        this.collider.active = true;
      }
    },
    update(dt) {
      const target = this.open ? -Math.PI * 0.48 : 0;
      this.angle += (target - this.angle) * Math.min(1, dt * 8);
      this.pivot.rotation.y = this.angle;
    },
  };

  interactables.push({
    id: 'front_door',
    type: 'door',
    pos: new THREE.Vector3(map.doorX, 1.3, map.doorZ),
    radius: 2.5,
    getLabel: () => (frontDoor.locked ? 'Front Door LOCKED (Hunt!)' : frontDoor.open ? '[E] Close Entrance' : '[E] Open Entrance'),
    data: frontDoor,
  });

  // === ROOM LIGHTS, CHANDELIERS & SWITCHES ===
  for (const room of map.rooms) {
    const [lx, ly, lz] = room.lightPos;
    const isPorch = !!room.safe;
    const baseIntensity = isPorch ? 3.8 : 4.8;
    const light = new THREE.PointLight(
      isPorch ? pal.porchColor : pal.lightColor,
      isPorch ? baseIntensity : 0,
      16.5,
      1.42
    );
    light.position.set(lx, ly, lz);
    root.add(light);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: isPorch ? pal.porchColor : pal.lightColor,
      emissiveIntensity: isPorch ? 1.4 : 0,
      roughness: 0.3,
    });

    if (!isPorch && pal.fixture === 'chandelier') {
      const ch = new THREE.Group();
      ch.position.set(lx, ly + 0.15, lz);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 8, 18), mats.gold);
      ring.rotation.x = Math.PI / 2;
      ch.add(ring);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), bulbMat);
        b.position.set(Math.cos(a) * 0.45, 0.08, Math.sin(a) * 0.45);
        ch.add(b);
      }
      root.add(ch);
    } else if (!isPorch && pal.fixture === 'fluorescent') {
      const f = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.24), bulbMat);
      f.position.set(lx, ly + 0.22, lz);
      root.add(f);
    } else if (!isPorch && pal.fixture === 'cage') {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.26, 8), bulbMat);
      f.position.set(lx, ly + 0.15, lz);
      root.add(f);
    } else if (!map.openAir) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.16, 10), bulbMat);
      f.position.set(lx, ly + 0.2, lz);
      root.add(f);
    }

    roomLights.set(room.id, { light, bulbMat, on: isPorch, baseIntensity });

    if (room.switchPos) {
      const [sx, sy, sz] = room.switchPos;
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.22, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xd4dce4, emissive: 0x264454, emissiveIntensity: 0.55 })
      );
      plate.position.set(sx, sy, sz);
      root.add(plate);

      interactables.push({
        id: `switch_${room.id}`,
        type: 'switch',
        pos: new THREE.Vector3(sx, sy, sz),
        radius: 2.35,
        getLabel: () => {
          const st = roomLights.get(room.id);
          return `[E] ${room.name} Light (${st.on ? 'OFF' : 'ON'})`;
        },
        data: { roomId: room.id },
      });
    }
  }

  // === HIDING CLOSETS / WARDROBES / LOCKERS / OUTHOUSES ===
  for (const c of map.closets) {
    const group = new THREE.Group();
    group.position.set(c.x, 0, c.z);
    group.rotation.y = c.rotY;

    const closetMat = map.id === 'blackwood' || map.id === 'ironworks' ? mats.metal : mats.darkWood;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.55, 0.95), closetMat);
    body.position.set(0, 1.275, 0);
    group.add(body);

    const slatMat = new THREE.MeshStandardMaterial({ color: 0x16110d, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.04), slatMat);
      slat.position.set(0, 0.55 + i * 0.28, 0.49);
      group.add(slat);
    }
    root.add(group);

    colliders.push({
      minX: c.x - 0.55,
      maxX: c.x + 0.55,
      minZ: c.z - 0.72,
      maxZ: c.z + 0.72,
      tag: 'closet',
    });

    const closetObj = {
      ...c,
      hidePos: new THREE.Vector3(c.x, 1.65, c.z),
      exitPos: new THREE.Vector3(c.exitX, 1.65, c.exitZ),
      lookYaw: c.rotY,
    };
    closets.push(closetObj);

    interactables.push({
      id: c.id,
      type: 'closet',
      pos: new THREE.Vector3(c.x, 1.3, c.z),
      radius: 2.35,
      getLabel: () => `[E] Hide in ${c.name}`,
      data: closetObj,
    });
  }

  // === HERO PROPS & DETAILED FURNITURE ===
  const bookColors = [0x8b1e2d, 0x1f5c3a, 0x243b6b, 0x9c6b1e, 0x522563];
  for (const p of map.props) {
    if (p.type === 'piano') {
      // Grand Piano!
      addBox(1.85, 0.42, 2.2, p.x, 0.92, p.z, mats.pianoBlack, true, 'prop');
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 2.0), mats.pianoBlack);
      lid.position.set(p.x - 0.18, 1.38, p.z);
      lid.rotation.z = 0.34;
      root.add(lid);
      // White keyboard strip
      addBox(1.55, 0.08, 0.28, p.x, 0.88, p.z + 1.15, mats.linen, false);
      // Legs & bench
      [[-0.75, -0.85], [0.75, -0.85], [-0.75, 0.85], [0.75, 0.85]].forEach(([dx, dz]) => {
        addBox(0.12, 0.72, 0.12, p.x + dx, 0.36, p.z + dz, mats.pianoBlack, false);
      });
      addBox(1.1, 0.48, 0.42, p.x, 0.24, p.z + 1.72, mats.pianoBlack, true, 'prop');
    } else if (p.type === 'column') {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, H, 14), mats.marbleCol);
      col.position.set(p.x, H / 2, p.z);
      root.add(col);
      addBox(0.76, 0.24, 0.76, p.x, 0.12, p.z, mats.marbleCol, true, 'prop');
      addBox(0.76, 0.24, 0.76, p.x, H - 0.12, p.z, mats.marbleCol, false);
    } else if (p.type === 'clock') {
      // Grandfather Clock with swinging pendulum!
      addBox(0.72, 2.45, 0.48, p.x, 1.225, p.z, mats.darkWood, true, 'prop');
      const dial = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: 0xffe9ba }));
      dial.position.set(p.x, 2.02, p.z + 0.25);
      root.add(dial);
      const pend = new THREE.Group();
      pend.position.set(p.x, 1.55, p.z + 0.25);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6), mats.gold);
      rod.position.y = -0.32;
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mats.gold);
      bob.position.y = -0.66;
      pend.add(rod, bob);
      root.add(pend);
      pendulums.push(pend);
    } else if (p.type === 'campfire') {
      // Stone ring + crossed logs + animated flame cones + log benches!
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mats.stone);
        st.position.set(p.x + Math.cos(a) * 0.82, 0.14, p.z + Math.sin(a) * 0.82);
        root.add(st);
      }
      const flame1 = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 0.95, 7),
        new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.9 })
      );
      flame1.position.set(p.x, 0.5, p.z);
      const flame2 = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.65, 7),
        new THREE.MeshBasicMaterial({ color: 0xffd147, transparent: true, opacity: 0.95 })
      );
      flame2.position.set(p.x, 0.42, p.z);
      root.add(flame1, flame2);
      flameMeshes.push(flame1, flame2);
      const fireLight = new THREE.PointLight(0xff7722, 3.2, 11);
      fireLight.position.set(p.x, 1.1, p.z);
      root.add(fireLight);
      candleLights.push(fireLight);
      // Surrounding log benches
      addBox(1.9, 0.42, 0.45, p.x, 0.21, p.z + 2.1, mats.darkWood, true, 'prop');
      addBox(1.9, 0.42, 0.45, p.x, 0.21, p.z - 2.1, mats.darkWood, true, 'prop');
      colliders.push({ minX: p.x - 0.8, maxX: p.x + 0.8, minZ: p.z - 0.8, maxZ: p.z + 0.8, tag: 'prop' });
    } else if (p.type === 'tent') {
      const tMat = new THREE.MeshStandardMaterial({ color: p.color || 0xd97706, roughness: 0.92 });
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.85, 4), tMat);
      tent.position.set(p.x, 0.925, p.z);
      tent.rotation.y = Math.PI / 4;
      root.add(tent);
      colliders.push({ minX: p.x - 1.1, maxX: p.x + 1.1, minZ: p.z - 1.1, maxZ: p.z + 1.1, tag: 'prop' });
    } else if (p.type === 'cell_bars') {
      // Actual see-through vertical iron prison bars!
      for (let bz = -2.2; bz <= 2.2; bz += 0.36) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, H, 6), mats.iron);
        bar.position.set(p.x, H / 2, p.z + bz);
        root.add(bar);
      }
      addBox(0.12, 0.14, 4.6, p.x, 1.2, p.z, mats.iron, false);
      addBox(0.12, 0.14, 4.6, p.x, 2.5, p.z, mats.iron, false);
    } else if (p.type === 'bookshelf') {
      const sg = new THREE.Group();
      sg.position.set(p.x, 0, p.z);
      sg.rotation.y = p.rotY || 0;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.5, 0.52), mats.darkWood);
      frame.position.y = 1.25;
      sg.add(frame);
      for (let row = 0; row < 4; row++) {
        for (let b = 0; b < 8; b++) {
          const bMat = new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % bookColors.length], roughness: 0.85 });
          const book = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.3), bMat);
          book.position.set(-0.9 + b * 0.25, 0.45 + row * 0.54, 0.16);
          sg.add(book);
        }
      }
      root.add(sg);
      colliders.push({ minX: p.x - 0.65, maxX: p.x + 0.65, minZ: p.z - 0.65, maxZ: p.z + 0.65, tag: 'prop' });
    } else if (p.type === 'sofa') {
      addBox(3.1, 0.55, 1.05, p.x, 0.28, p.z, mats.fabric, true, 'prop');
      addBox(3.1, 0.65, 0.26, p.x, 0.85, p.z + 0.4, mats.fabric, false);
      addBox(0.28, 0.5, 1.05, p.x - 1.42, 0.55, p.z, mats.fabric, false);
      addBox(0.28, 0.5, 1.05, p.x + 1.42, 0.55, p.z, mats.fabric, false);
    } else if (p.type === 'table') {
      addBox(p.w || 2.0, p.h || 0.8, p.d || 1.0, p.x, (p.h || 0.8) / 2, p.z, mats.darkWood, true, 'prop');
    } else if (p.type === 'tv') {
      addBox(1.5, 0.78, 0.55, p.x, 0.39, p.z, mats.darkWood, true, 'prop');
      const tvMat = new THREE.MeshStandardMaterial({ color: 0x101820, emissive: 0x527aa0, emissiveIntensity: 0.45, roughness: 0.18 });
      const tv = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.8, 0.14), tvMat);
      tv.position.set(p.x, 1.2, p.z);
      root.add(tv);
      flickeringProps.push(tvMat);
    } else if (p.type === 'dining') {
      addBox(3.4, 0.85, 1.5, p.x, 0.425, p.z, mats.darkWood, true, 'prop');
      // Gold candelabra centerpiece
      addBox(0.14, 0.32, 0.14, p.x, 1.01, p.z, mats.gold, false);
      const cf = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffb84d }));
      cf.position.set(p.x, 1.22, p.z);
      root.add(cf);
      [-1.3, 1.3].forEach((dx) => {
        addBox(0.55, 0.95, 0.55, p.x + dx, 0.475, p.z - 1.2, mats.furniture, true, 'prop');
        addBox(0.55, 0.95, 0.55, p.x + dx, 0.475, p.z + 1.2, mats.furniture, true, 'prop');
      });
    } else if (p.type === 'kitchen') {
      addBox(6.8, 0.95, 0.9, p.x, 0.475, p.z, mats.furniture, true, 'prop');
      addBox(1.0, 2.15, 1.0, p.x + 2.9, 1.075, p.z + 1.8, mats.metal, true, 'prop');
    } else if (p.type === 'bed') {
      addBox(2.4, 0.55, 2.9, p.x, 0.275, p.z, mats.darkWood, true, 'prop');
      addBox(2.25, 0.24, 2.7, p.x, 0.65, p.z, mats.fabric, false);
      addBox(0.85, 0.18, 0.45, p.x - 0.55, 0.82, p.z - 1.05, mats.linen, false);
      addBox(0.85, 0.18, 0.45, p.x + 0.55, 0.82, p.z - 1.05, mats.linen, false);
      addBox(2.4, 1.25, 0.16, p.x, 0.65, p.z - 1.45, mats.darkWood, false);
    } else if (p.type === 'desk') {
      addBox(2.2, 0.82, 0.95, p.x, 0.41, p.z, mats.darkWood, true, 'prop');
      const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe4aa, emissive: 0xffb347, emissiveIntensity: 0.78 });
      const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 10), lampMat);
      lamp.position.set(p.x + 0.7, 1.05, p.z - 0.15);
      root.add(lamp);
      flickeringProps.push(lampMat);
    } else if (p.type === 'fireplace') {
      addBox(2.8, 2.8, 0.9, p.x, 1.4, p.z, mats.stone, true, 'prop');
      const emberMat = new THREE.MeshStandardMaterial({ color: 0xff6b2b, emissive: 0xff4500, emissiveIntensity: 0.95 });
      const ember = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 0.3), emberMat);
      ember.position.set(p.x, 0.35, p.z + 0.38);
      root.add(ember);
      const fireLight = new THREE.PointLight(0xff6b2b, 1.8, 7.2);
      fireLight.position.set(p.x, 0.85, p.z + 0.8);
      root.add(fireLight);
      candleLights.push(fireLight);
    } else if (p.type === 'crates') {
      addBox(1.1, 1.1, 1.1, p.x, 0.55, p.z, mats.darkWood, true, 'prop');
      addBox(0.95, 0.95, 0.95, p.x + 1.15, 0.475, p.z + 0.25, mats.furniture, true, 'prop');
      addBox(0.85, 0.85, 0.85, p.x + 0.4, 1.45, p.z + 0.1, mats.darkWood, false);
    } else if (p.type === 'hosp_bed') {
      addBox(2.2, 0.52, 1.05, p.x, 0.26, p.z, mats.metal, true, 'prop');
      addBox(2.05, 0.22, 0.92, p.x, 0.62, p.z, mats.linen, false);
      addBox(0.1, 1.05, 1.05, p.x - 1.08, 0.55, p.z, mats.metal, false);
    } else if (p.type === 'morgue_table') {
      addBox(2.5, 0.95, 1.1, p.x, 0.475, p.z, mats.metal, true, 'prop');
      addBox(1.8, 0.18, 0.75, p.x, 1.04, p.z, mats.linen, false);
    } else if (p.type === 'therapy_chair') {
      addBox(1.1, 0.9, 1.1, p.x, 0.45, p.z, mats.metal, true, 'prop');
      const consoleMat = new THREE.MeshStandardMaterial({ color: 0x0d2830, emissive: 0x22d3ee, emissiveIntensity: 0.85 });
      const con = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.35, 0.45), consoleMat);
      con.position.set(p.x + 1.8, 0.675, p.z - 0.4);
      root.add(con);
      flickeringProps.push(consoleMat);
    }
  }

  // === INVESTIGATION VAN ===
  addBox(5.4, 2.55, 2.6, 0, 1.45, map.vanZ, mats.vanBody, true, 'van');
  addBox(1.4, 1.65, 2.4, 3.3, 1.05, map.vanZ, mats.vanBody, false);
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12);
  wheelGeo.rotateX(Math.PI / 2);
  [[-1.8, map.vanZ - 1.25], [2.4, map.vanZ - 1.25], [-1.8, map.vanZ + 1.25], [2.4, map.vanZ + 1.25]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, mats.iron);
    w.position.set(wx, 0.42, wz);
    root.add(w);
  });
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  [-0.75, 0.75].forEach((dz) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.36), hlMat);
    hl.position.set(4.02, 0.88, map.vanZ + dz);
    root.add(hl);
  });
  const monTex = makeVanMonitorTexture();
  const monitor = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.92, 0.1),
    new THREE.MeshStandardMaterial({ map: monTex, emissiveMap: monTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.95, roughness: 0.2 })
  );
  monitor.position.set(0, 1.65, map.vanZ - 1.32);
  root.add(monitor);
  const vanLight = new THREE.PointLight(0x38e2b0, 2.1, 8.2);
  vanLight.position.set(0, 2.0, map.vanZ - 1.85);
  root.add(vanLight);

  interactables.push({
    id: 'van_terminal',
    type: 'van',
    pos: new THREE.Vector3(0, 1.4, map.vanZ - 1.3),
    radius: 3.3,
    getLabel: () => '[E] Open Investigation Report (Van)',
    data: {},
  });

  // Exterior pine trees (extra dense around Camp Woodwind!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x1b1510, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x0b1c13, roughness: 1 });
  const treeCoords = [
    [-17.5, 14], [-16.8, 3], [-17.5, -8], [17.5, 13], [16.8, 2], [17.5, -8], [-11, 19.5], [11.5, 19.5],
    ...(map.openAir ? [[-16, -15], [-6, -16], [6, -16], [16, -15], [-16, 10], [16, 10]] : []),
  ];
  for (const [tx, tz] of treeCoords) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 3.2, 6), trunkMat);
    trunk.position.set(tx, 1.6, tz);
    root.add(trunk);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.1, 6.6, 7), leafMat);
    cone.position.set(tx, 5.2, tz);
    root.add(cone);
  }

  // === UV HANDPRINT DECALS ===
  for (const room of map.rooms) {
    if (!room.uvSpots) continue;
    for (const spot of room.uvSpots) {
      const mat = new THREE.MeshBasicMaterial({
        map: uvTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), mat);
      mesh.position.set(...spot.pos);
      mesh.rotation.y = spot.rotY;
      root.add(mesh);
      uvPrints.push({ mesh, mat, roomId: room.id, active: false, timer: 0 });
    }
  }

  let lightningTimer = 10 + Math.random() * 14;
  let flashTimer = 0;

  function setRoomLight(roomId, on) {
    const entry = roomLights.get(roomId);
    if (!entry) return;
    entry.on = on;
    entry.light.intensity = on ? entry.baseIntensity : 0;
    entry.bulbMat.emissiveIntensity = on ? 1.45 : 0;
  }

  function isRoomLightOn(roomId) {
    const entry = roomLights.get(roomId);
    return entry ? entry.on : false;
  }

  function flickerLights(intensityFactor, time) {
    for (const [id, entry] of roomLights.entries()) {
      if (id === 'porch') continue;
      if (entry.on) {
        const pulse = Math.sin(time * 43 + entry.light.position.x) * Math.cos(time * 29);
        entry.light.intensity = pulse > -0.15 ? entry.baseIntensity * intensityFactor : 0.08;
        entry.bulbMat.emissiveIntensity = pulse > -0.15 ? 1.15 : 0.05;
      }
    }
    for (const m of flickeringProps) {
      m.emissiveIntensity = Math.random() > 0.4 ? 1.0 : 0.05;
    }
  }

  function restoreLights() {
    for (const [id, entry] of roomLights.entries()) {
      if (id === 'porch') continue;
      entry.light.intensity = entry.on ? entry.baseIntensity : 0;
      entry.bulbMat.emissiveIntensity = entry.on ? 1.45 : 0;
    }
    for (const m of flickeringProps) {
      m.emissiveIntensity = 0.5;
    }
  }

  function updateAtmosphere(dt, time, onThunder) {
    const arr = pGeo.attributes.position.array;
    for (let i = 0; i < pCount; i++) {
      arr[i * 3 + 1] -= dt * 0.85;
      if (arr[i * 3 + 1] < 0.2) arr[i * 3 + 1] = 8.0;
    }
    pGeo.attributes.position.needsUpdate = true;

    lanternPivot.rotation.z = Math.sin(time * 1.4) * 0.08;

    for (const cl of candleLights) {
      cl.intensity = 1.6 + Math.sin(time * 13) * 0.24 + Math.cos(time * 21) * 0.16;
    }
    for (const fm of flameMeshes) {
      fm.scale.y = 0.85 + Math.sin(time * 18 + fm.position.y) * 0.2;
      fm.scale.x = 0.92 + Math.cos(time * 14) * 0.1;
    }
    for (const pd of pendulums) {
      pd.rotation.z = Math.sin(time * 2.2) * 0.22;
    }

    if (beaconMat) {
      beaconMat.color.setHex(Math.sin(time * 3.5) > 0 ? 0xff223a : 0x3b070e);
    }

    lightningTimer -= dt;
    if (lightningTimer <= 0) {
      lightningTimer = 15 + Math.random() * 18;
      flashTimer = 0.35;
      onThunder?.();
    }
    if (flashTimer > 0) {
      flashTimer -= dt;
      const pulse = flashTimer > 0.22 || (flashTimer > 0.05 && flashTimer < 0.13) ? 1 : 0;
      moonLight.intensity = pulse ? 3.2 : 0.48;
      scene.background.setHex(pulse ? 0x26354d : pal.sky);
    } else {
      moonLight.intensity = 0.48;
      scene.background.copy(baseSkyColor);
    }
  }

  function dispose() {
    scene.remove(root);
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  return {
    map,
    root,
    colliders,
    interactables,
    roomLights,
    closets,
    uvPrints,
    frontDoor,
    getRoomAt: (x, z) => getRoomInMap(map, x, z),
    setRoomLight,
    isRoomLightOn,
    flickerLights,
    restoreLights,
    updateAtmosphere,
    dispose,
  };
}
