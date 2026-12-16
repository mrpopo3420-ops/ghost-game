// Ghost types, evidence definitions, house rooms, and difficulty presets

export const EVIDENCE = [
  { id: 'emf5', name: 'EMF Level 5', short: 'EMF 5', hint: 'EMF Reader spikes all the way to the red 5th LED.' },
  { id: 'freezing', name: 'Freezing Temps', short: 'Freezing', hint: 'Thermometer drops below 0°C (32°F) in the ghost room.' },
  { id: 'spiritbox', name: 'Spirit Box', short: 'Spirit Box', hint: 'Ask a question in the ghost room with the lights OFF.' },
  { id: 'uv', name: 'UV Fingerprints', short: 'UV Prints', hint: 'Shine the UV Light on doors & walls near ghost activity.' },
  { id: 'orbs', name: 'Ghost Orbs', short: 'Ghost Orbs', hint: 'View the ghost room through the Night Vision Video Camera.' },
];

export const GHOSTS = [
  {
    id: 'spirit',
    name: 'Spirit',
    evidence: ['emf5', 'spiritbox', 'uv'],
    huntThreshold: 50,
    activityRate: 1.0,
    speed: 2.9,
    trait: 'Balanced hunter • Standard 50% hunt threshold',
    desc: 'A classic, balanced apparition with no glaring weaknesses. Watch for standard hunt speed and steady activity.',
  },
  {
    id: 'wraith',
    name: 'Wraith',
    evidence: ['emf5', 'spiritbox', 'freezing'],
    huntThreshold: 50,
    activityRate: 1.1,
    speed: 3.05,
    trait: 'Can teleport near players to spike EMF',
    desc: 'A floating entity that occasionally teleports right behind an investigator, leaving sudden EMF spikes far from its room.',
  },
  {
    id: 'poltergeist',
    name: 'Poltergeist',
    evidence: ['spiritbox', 'uv', 'orbs'],
    huntThreshold: 50,
    activityRate: 1.55,
    speed: 2.95,
    trait: 'Hyperactive • Rapid knocks & light flickers',
    desc: 'A noisy, hyperactive ghost that constantly knocks objects, flips switches, and drains sanity with rapid bursts of activity.',
  },
  {
    id: 'banshee',
    name: 'Banshee',
    evidence: ['uv', 'orbs', 'freezing'],
    huntThreshold: 50,
    activityRate: 1.05,
    speed: 3.1,
    trait: 'Frequently roams toward investigators',
    desc: 'A relentless stalker that wanders out of its favorite room to follow investigators before striking in freezing silence.',
  },
  {
    id: 'demon',
    name: 'Demon',
    evidence: ['emf5', 'uv', 'freezing'],
    huntThreshold: 70,
    activityRate: 1.35,
    speed: 3.3,
    trait: 'Hunts as early as 70% sanity • Short cooldowns',
    desc: 'Extremely aggressive. Can initiate deadly hunts much earlier and more frequently than any other ghost.',
  },
  {
    id: 'shade',
    name: 'Shade',
    evidence: ['emf5', 'orbs', 'freezing'],
    huntThreshold: 35,
    activityRate: 0.68,
    speed: 2.8,
    trait: 'Shy in your room • Won’t hunt above 35% sanity',
    desc: 'A shy, elusive spirit. Barely interacts while you stand in its room and refuses to hunt until sanity drops very low.',
  },
  {
    id: 'revenant',
    name: 'Revenant',
    evidence: ['emf5', 'uv', 'orbs'],
    huntThreshold: 50,
    activityRate: 0.95,
    speed: 1.9,
    chaseSpeed: 4.25,
    trait: 'Slow while patrolling • Sprints fast when it sees you',
    desc: 'Deceptively slow when searching, but accelerates to terrifying speed the moment it locks onto an exposed investigator.',
  },
  {
    id: 'phantom',
    name: 'Phantom',
    evidence: ['emf5', 'spiritbox', 'orbs'],
    huntThreshold: 50,
    activityRate: 1.0,
    speed: 2.95,
    trait: 'Mostly invisible during hunts • Long blink gaps',
    desc: 'A flickering terror that stays invisible for long stretches during hunts, making it hard to track in the dark.',
  },
  {
    id: 'mare',
    name: 'Mare',
    evidence: ['spiritbox', 'orbs', 'freezing'],
    huntThreshold: 60,
    litHuntThreshold: 40,
    activityRate: 1.15,
    speed: 3.0,
    trait: 'Hunts at 60% in dark (40% lit) • Snaps lights OFF',
    desc: 'Source of all nightmares. Loves plunging rooms into darkness and hunts much earlier when the lights are off.',
  },
  {
    id: 'hantu',
    name: 'Hantu',
    evidence: ['spiritbox', 'uv', 'freezing'],
    huntThreshold: 50,
    activityRate: 1.05,
    speed: 2.65,
    coldSpeed: 3.85,
    trait: 'Moves much faster in cold / unlit rooms',
    desc: 'A frost-born entity that thrives in sub-zero air. Keep lights on to slow it down during a hunt.',
  },
  {
    id: 'mimic',
    name: 'The Mimic',
    evidence: ['spiritbox', 'uv', 'freezing'],
    fakeEvidence: ['orbs'],
    huntThreshold: 55,
    activityRate: 1.25,
    speed: 3.15,
    trait: 'Deceiver • Shows FAKE Ghost Orbs as a 4th clue!',
    desc: 'A cunning trickster that mimics other ghosts and always produces fake Ghost Orbs alongside its true evidence.',
  },
];

export const TOOLS = [
  { id: 'flashlight', key: '1', name: 'Flashlight', short: 'Light', desc: 'Illuminates dark rooms. Press [F] to toggle anytime.' },
  { id: 'emf', key: '2', name: 'EMF Reader', short: 'EMF', desc: 'Detects paranormal activity (Levels 1–5).' },
  { id: 'thermo', key: '3', name: 'Thermometer', short: 'Thermo', desc: 'Reads room temperature. Below 0°C = Freezing.' },
  { id: 'uv', key: '4', name: 'UV Light', short: 'UV', desc: 'Reveals glowing green handprints on doors & walls.' },
  { id: 'spiritbox', key: '5', name: 'Spirit Box', short: 'Radio', desc: 'Press [E] in a dark room to ask the ghost a question.' },
  { id: 'camera', key: '6', name: 'Video Camera', short: 'Cam NV', desc: 'Night Vision viewfinder that reveals floating Ghost Orbs.' },
];

export const DIFFICULTIES = {
  amateur: {
    label: 'Amateur',
    sanityDrain: 0.65,
    huntDuration: 15,
    huntCooldown: 38,
    graceTime: 20,
    hiddenEvidenceCount: 0,
    evidenceChanceMult: 1.0,
    roomChangeChance: 0,
    desc: 'All 3 evidences, slower sanity drain, 20s grace period, static ghost room.',
  },
  intermediate: {
    label: 'Intermediate',
    sanityDrain: 1.05,
    huntDuration: 19,
    huntCooldown: 26,
    graceTime: 8,
    hiddenEvidenceCount: 0,
    evidenceChanceMult: 0.78,
    roomChangeChance: 0.25,
    desc: 'All 3 evidences, subtler clues, roaming ghost can shift rooms.',
  },
  nightmare: {
    label: 'Nightmare',
    sanityDrain: 1.45,
    huntDuration: 24,
    huntCooldown: 18,
    graceTime: 0,
    hiddenEvidenceCount: 1,
    evidenceChanceMult: 0.65,
    roomChangeChance: 0.45,
    desc: '1 evidence HIDDEN! Deduce the ghost from behavior. Relentless hunts.',
  },
};

export const SPIRIT_QUESTIONS = [
  'Are you here?',
  'Give us a sign...',
  'Where are you?',
  'Are you friendly?',
  'How old are you?',
];

export const SPIRIT_REPLIES = [
  'BEHIND YOU',
  'GET OUT',
  'HERE...',
  'SO COLD',
  'CLOSE',
  'LEAVE',
  'WATCHING',
  'KILL',
];

// Room bounding boxes (x: min..max, z: min..max)
// House interior spans x: -12..12, z: -12..10. Porch/Van is z: 10..18.
export const ROOMS = [
  {
    id: 'porch',
    name: 'Front Porch (Safe Zone)',
    safe: true,
    minX: -12, maxX: 12, minZ: 10, maxZ: 19,
    lightPos: [0, 3.1, 12.2],
    switchPos: null,
    center: [0, 0, 14],
  },
  {
    id: 'foyer',
    name: 'Foyer',
    minX: -4, maxX: 4, minZ: 4, maxZ: 10,
    lightPos: [0, 3.3, 7],
    switchPos: [3.65, 1.4, 9.2],
    center: [0, 0, 7],
    uvSpots: [
      { pos: [-1.1, 1.45, 9.82], rotY: Math.PI },
      { pos: [3.82, 1.5, 6.2], rotY: -Math.PI / 2 },
    ],
  },
  {
    id: 'living',
    name: 'Living Room',
    minX: -12, maxX: -4, minZ: 2, maxZ: 10,
    lightPos: [-8, 3.3, 6],
    switchPos: [-4.35, 1.4, 8.6],
    center: [-8, 0, 6],
    uvSpots: [
      { pos: [-4.18, 1.5, 5.2], rotY: -Math.PI / 2 },
      { pos: [-11.82, 1.4, 6.5], rotY: Math.PI / 2 },
    ],
  },
  {
    id: 'dining',
    name: 'Dining Room',
    minX: 4, maxX: 12, minZ: 2, maxZ: 10,
    lightPos: [8, 3.3, 6],
    switchPos: [4.35, 1.4, 8.6],
    center: [8, 0, 6],
    uvSpots: [
      { pos: [4.18, 1.5, 5.2], rotY: Math.PI / 2 },
      { pos: [11.82, 1.45, 6.0], rotY: -Math.PI / 2 },
    ],
  },
  {
    id: 'hallway',
    name: 'Hallway',
    minX: -4, maxX: 4, minZ: -6, maxZ: 4,
    lightPos: [0, 3.3, -1],
    switchPos: [-3.65, 1.4, 3.4],
    center: [0, 0, -1],
    uvSpots: [
      { pos: [-3.82, 1.5, -1.5], rotY: Math.PI / 2 },
      { pos: [3.82, 1.4, -2.0], rotY: -Math.PI / 2 },
    ],
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    minX: 4, maxX: 12, minZ: -10, maxZ: 2,
    lightPos: [8, 3.3, -4],
    switchPos: [4.35, 1.4, 1.2],
    center: [8, 0, -4],
    uvSpots: [
      { pos: [4.18, 1.45, -3.5], rotY: Math.PI / 2 },
      { pos: [8.0, 1.4, -9.82], rotY: 0 },
    ],
  },
  {
    id: 'bedroom',
    name: 'Master Bedroom',
    minX: -12, maxX: -4, minZ: -10, maxZ: 2,
    lightPos: [-8, 3.3, -4],
    switchPos: [-4.35, 1.4, 1.2],
    center: [-8, 0, -4],
    uvSpots: [
      { pos: [-4.18, 1.45, -3.5], rotY: -Math.PI / 2 },
      { pos: [-8.0, 1.5, -9.82], rotY: 0 },
    ],
  },
  {
    id: 'study',
    name: 'Study',
    minX: -4, maxX: 4, minZ: -12, maxZ: -6,
    lightPos: [0, 3.3, -9],
    switchPos: [3.65, 1.4, -6.5],
    center: [0, 0, -9],
    uvSpots: [
      { pos: [-3.82, 1.45, -9.0], rotY: Math.PI / 2 },
      { pos: [0.0, 1.5, -11.82], rotY: 0 },
    ],
  },
];

export const INTERIOR_ROOMS = ROOMS.filter((r) => !r.safe);

export function getRoomAt(x, z) {
  for (const r of ROOMS) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return r;
    }
  }
  return ROOMS[0];
}
