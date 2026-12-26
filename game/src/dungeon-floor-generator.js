// Procedural multi-room dungeon floor graph, door reward routing, and per-room tile/hazard/prop layouts.

export const FLOOR_THEMES = {
  1: { floorNumber: 1, roman: 'I', title: 'Sunken Astrolabe Vaults', shortTitle: 'ASTROLABE VAULTS', stonePrimary: '#304067', stoneSecondary: '#3d5180', mortarColor: '#151d33', inlayColor: '#d9a441', wallColor: 0x35466e, trimColor: 0xc9963b, ambientHex: 0x6c82b8, brazierHex: 0xffa436, fogHex: 0x131a2e, hasAcidCanals: false },
  2: { floorNumber: 2, roman: 'II', title: 'Alchemical Jade Catacombs', shortTitle: 'JADE CATACOMBS', stonePrimary: '#264452', stoneSecondary: '#335a6b', mortarColor: '#102129', inlayColor: '#29f296', wallColor: 0x2b4b59, trimColor: 0x32d98b, ambientHex: 0x63999c, brazierHex: 0xff9e3d, fogHex: 0x0f1f26, hasAcidCanals: true },
  3: { floorNumber: 3, roman: 'III', title: 'Sanctum of the Sunken Colossus', shortTitle: 'COLOSSUS SANCTUM', stonePrimary: '#392d5c', stoneSecondary: '#4b3c78', mortarColor: '#18112b', inlayColor: '#ffbe42', wallColor: 0x413366, trimColor: 0xe8ab3c, ambientHex: 0x8674b8, brazierHex: 0xffaa38, fogHex: 0x171129, hasAcidCanals: false },
};

export const ROOM_TYPE_META = {
  entrance: { label: 'Vault Threshold', doorTag: 'THRESHOLD', icon: '🏛️', badgeColor: '#9ec5ff' },
  combat: { label: 'Brazier Chamber', doorTag: 'GUARD CHAMBER', icon: '⚔️', badgeColor: '#ffb35c' },
  reliquary: { label: 'Weapon Reliquary', doorTag: 'WEAPON RELIQUARY', icon: '⚒️', badgeColor: '#38e8ff' },
  shrine: { label: 'Alchemical Shrine', doorTag: 'ALCHEMICAL SHRINE', icon: '✦', badgeColor: '#39f59d' },
  elite: { label: 'Warden Sanctum', doorTag: 'DESCENT GATE', icon: '💀', badgeColor: '#ff6e8a' },
  boss: { label: 'Colossus Sanctum', doorTag: 'BOSS SANCTUM', icon: '♛', badgeColor: '#ffcc38' },
};

const OPPOSITE_DIR = { north: 'south', south: 'north', east: 'west', west: 'east' };

export function generateDungeonFloorGraph(floorNumber, rng) {
  const theme = FLOOR_THEMES[floorNumber] || FLOOR_THEMES[1];
  let blueprints;

  if (floorNumber === 1) {
    blueprints = [
      { id: 0, gx: 1, gy: 3, kind: 'entrance', title: 'Astrolabe Threshold' },
      { id: 1, gx: 1, gy: 2, kind: 'combat', title: 'Brazier Guardhall' },
      { id: 2, gx: 0, gy: 2, kind: 'reliquary', title: 'Stormglass Reliquary' },
      { id: 3, gx: 1, gy: 1, kind: 'combat', title: 'Astrolabe Vault Chamber' },
      { id: 4, gx: 2, gy: 1, kind: 'shrine', title: 'Sun-Vial Alchemical Shrine' },
      { id: 5, gx: 1, gy: 0, kind: 'elite', title: 'Vault Descent Gate', isFloorExit: true },
    ];
  } else if (floorNumber === 2) {
    blueprints = [
      { id: 0, gx: 1, gy: 3, kind: 'entrance', title: 'Catacomb Cistern' },
      { id: 1, gx: 1, gy: 2, kind: 'combat', title: 'Verdant Sluiceway' },
      { id: 2, gx: 2, gy: 2, kind: 'reliquary', title: 'Astral Staff Reliquary' },
      { id: 3, gx: 0, gy: 2, kind: 'shrine', title: 'Emerald Alembic Shrine' },
      { id: 4, gx: 1, gy: 1, kind: 'combat', title: 'Alchemical Jade Crossing' },
      { id: 5, gx: 2, gy: 1, kind: 'combat', title: 'Gargoyle Crucible' },
      { id: 6, gx: 1, gy: 0, kind: 'elite', title: 'Sanctum Stairway Gate', isFloorExit: true },
    ];
  } else {
    blueprints = [
      { id: 0, gx: 1, gy: 3, kind: 'entrance', title: 'Colossus Narthex' },
      { id: 1, gx: 1, gy: 2, kind: 'combat', title: 'Bell-Guard Gallery' },
      { id: 2, gx: 0, gy: 2, kind: 'reliquary', title: 'Sun-King Royal Armory' },
      { id: 3, gx: 2, gy: 2, kind: 'shrine', title: 'Font of Solar Ward' },
      { id: 4, gx: 1, gy: 1, kind: 'boss', title: 'Sanctum of Vaelgor', isBossRoom: true },
    ];
  }

  const rooms = blueprints.map((bp) => ({
    ...bp,
    floorNumber,
    halfW: bp.kind === 'boss' ? 9.0 : 8.2,
    halfD: bp.kind === 'boss' ? 6.8 : 6.0,
    explored: bp.id === 0,
    discovered: bp.id === 0,
    cleared: bp.kind === 'reliquary' || bp.kind === 'shrine',
    chestOpened: false,
    shrineUsed: false,
    doors: {},
    layout: null,
    savedLoot: [],
  }));

  const byCoord = new Map(rooms.map((r) => [`${r.gx},${r.gy}`, r]));
  const deltas = [
    { dir: 'north', dx: 0, dy: -1 },
    { dir: 'south', dx: 0, dy: 1 },
    { dir: 'east', dx: 1, dy: 0 },
    { dir: 'west', dx: -1, dy: 0 },
  ];

  for (const room of rooms) {
    for (const d of deltas) {
      const target = byCoord.get(`${room.gx + d.dx},${room.gy + d.dy}`);
      if (target) {
        const meta = ROOM_TYPE_META[target.kind] || ROOM_TYPE_META.combat;
        room.doors[d.dir] = {
          direction: d.dir,
          targetRoomId: target.id,
          targetKind: target.kind,
          targetIsExit: Boolean(target.isFloorExit),
          targetTitle: target.title,
          rewardLabel: meta.doorTag,
          rewardIcon: meta.icon,
          unlocked: room.cleared,
        };
      }
    }
    if (room.isFloorExit) {
      room.doors.north = {
        direction: 'north',
        targetRoomId: -1,
        isDescentPortal: true,
        targetKind: 'boss',
        targetTitle: `Floor ${floorNumber + 1}`,
        rewardLabel: `DESCEND TO FLOOR ${floorNumber + 1}`,
        rewardIcon: '⏬',
        unlocked: false,
      };
    }
    room.layout = buildRoomTileLayout(room, floorNumber, rng);
  }

  // Mark neighbors of starting room as discovered on minimap so the player sees next-door choices
  for (const door of Object.values(rooms[0].doors)) {
    if (door.targetRoomId >= 0) rooms[door.targetRoomId].discovered = true;
  }

  return {
    floorNumber,
    theme,
    rooms,
    currentRoomId: 0,
  };
}

export function buildRoomTileLayout(room, floorNumber, rng) {
  const hw = room.halfW;
  const hd = room.halfD;
  const pillars = [];
  const destructibles = [];
  const braziers = [];
  const acidPools = [];
  const spikeGrates = [];
  const monsterSpawns = [];

  // Corner & wall braziers casting warm torchlight across the indigo/jade/amethyst stone
  const brazierCoords = [
    { x: -hw + 1.15, z: -hd + 0.85, mount: 'wall' },
    { x: hw - 1.15, z: -hd + 0.85, mount: 'wall' },
    { x: -hw + 0.85, z: -0.9, mount: 'wall' },
    { x: -hw + 0.85, z: 2.6, mount: 'standing' },
    { x: hw - 1.0, z: 2.5, mount: 'standing' },
  ];
  if (room.kind === 'boss') {
    brazierCoords.push(
      { x: -4.2, z: -2.6, mount: 'pillar' },
      { x: 4.2, z: -2.6, mount: 'pillar' },
      { x: -4.2, z: 2.4, mount: 'pillar' },
      { x: 4.2, z: 2.4, mount: 'pillar' },
    );
  }
  brazierCoords.forEach((b, idx) => {
    braziers.push({ ...b, phase: idx * 1.37 + rng.range(0, 2) });
  });

  // Architectural pillars (kept clear of center lanes and doorways)
  if (room.kind !== 'boss' && room.kind !== 'reliquary') {
    pillars.push(
      { x: -4.4, z: -2.2, radius: 0.58 },
      { x: 4.4, z: -2.2, radius: 0.58 },
    );
  }

  // Floor II emerald alchemical acid canals and spike traps
  if (floorNumber === 2 && (room.kind === 'combat' || room.kind === 'elite')) {
    acidPools.push(
      { x: -4.3, z: 0.4, w: 3.4, d: 1.35 },
      { x: 4.3, z: 0.4, w: 3.4, d: 1.35 },
    );
    spikeGrates.push(
      { x: -2.1, z: -1.6, radius: 0.85, phase: 0.0 },
      { x: 2.3, z: 1.8, radius: 0.85, phase: 1.6 },
    );
  }

  // Smashable barrels and alchemical urns near room flanks
  const propCandidates = [
    { x: -hw + 1.8, z: -hd + 1.7, kind: 'barrel' },
    { x: -hw + 2.7, z: -hd + 1.5, kind: 'urn' },
    { x: hw - 1.9, z: -hd + 1.7, kind: 'barrel' },
    { x: hw - 1.8, z: 3.6, kind: 'urn' },
    { x: -hw + 1.9, z: 3.8, kind: 'barrel' },
  ];
  propCandidates.forEach((p, idx) => {
    if (idx < 3 || rng.chance(0.75)) {
      destructibles.push({
        id: `prop_${room.id}_${idx}`,
        x: p.x,
        z: p.z,
        kind: floorNumber === 2 && idx % 2 === 1 ? 'urn' : p.kind,
        hp: 22,
        broken: false,
      });
    }
  });

  // Treasure Reliquary & Alchemical Shrine centerpieces
  const chest =
    room.kind === 'reliquary'
      ? { x: 0.4, z: -2.1, opened: false, anvilX: 3.1, anvilZ: -1.8 }
      : null;
  const shrine =
    room.kind === 'shrine'
      ? { x: 0.0, z: -1.6, used: false }
      : null;

  // Monster pack spawns tailored to room depth & floor theme
  if (room.kind === 'entrance') {
    monsterSpawns.push(
      { kind: 'cinder_marauder', x: -2.2, z: -1.4 },
      { kind: 'cinder_marauder', x: 2.3, z: -1.8 },
      { kind: floorNumber >= 2 ? 'plague_slime' : 'ember_hound', x: 0.4, z: -2.9 },
    );
  } else if (room.kind === 'combat') {
    if (floorNumber === 1) {
      monsterSpawns.push(
        { kind: 'cinder_marauder', x: -2.6, z: -1.8 },
        { kind: 'cinder_marauder', x: 2.4, z: -1.3 },
        { kind: 'ember_hound', x: 3.4, z: 1.2 },
        { kind: 'plague_slime', x: -1.2, z: 1.6 },
      );
    } else if (floorNumber === 2) {
      monsterSpawns.push(
        { kind: 'plague_slime', x: -2.7, z: -1.9 },
        { kind: 'plague_slime', x: 1.9, z: 1.7 },
        { kind: 'obsidian_gargoyle', x: 2.5, z: -2.1 },
        { kind: 'cinder_marauder', x: -3.2, z: 2.0 },
        { kind: 'ember_hound', x: 3.8, z: -0.6 },
      );
    } else {
      monsterSpawns.push(
        { kind: 'obsidian_gargoyle', x: -2.5, z: -2.0 },
        { kind: 'obsidian_gargoyle', x: 2.6, z: -1.8 },
        { kind: 'ember_hound', x: -3.2, z: 1.4 },
        { kind: 'cinder_marauder', x: 2.2, z: 1.8 },
      );
    }
  } else if (room.kind === 'elite') {
    monsterSpawns.push(
      { kind: 'obsidian_gargoyle', x: 0.0, z: -2.3 },
      { kind: 'cinder_marauder', x: -2.9, z: -1.2 },
      { kind: 'ember_hound', x: 3.0, z: -1.1 },
      { kind: 'plague_slime', x: 0.2, z: 1.5 },
    );
  } else if (room.kind === 'boss') {
    monsterSpawns.push(
      { kind: 'vaelgor_colossus', x: 0.0, z: -2.2 },
      { kind: 'cinder_marauder', x: -3.8, z: -0.8 },
      { kind: 'ember_hound', x: 3.9, z: -0.6 },
    );
  }

  return {
    pillars,
    destructibles,
    braziers,
    acidPools,
    spikeGrates,
    chest,
    shrine,
    monsterSpawns,
  };
}

export function unlockConnectedRoomDoors(floorGraph, room) {
  room.cleared = true;
  for (const door of Object.values(room.doors)) {
    door.unlocked = true;
    if (door.targetRoomId >= 0) {
      floorGraph.rooms[door.targetRoomId].discovered = true;
    }
  }
}

export function getEntrySpawnForDirection(room, enteredFromDir) {
  const fromSide = OPPOSITE_DIR[enteredFromDir] || 'south';
  if (fromSide === 'north') return { x: 0, z: -room.halfD + 1.55 };
  if (fromSide === 'south') return { x: 0, z: room.halfD - 1.55 };
  if (fromSide === 'west') return { x: -room.halfW + 1.65, z: 0.2 };
  if (fromSide === 'east') return { x: room.halfW - 1.65, z: 0.2 };
  return { x: 0, z: 2.8 };
}
