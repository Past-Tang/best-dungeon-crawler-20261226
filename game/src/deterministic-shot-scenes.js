// Deterministic 45-degree diamond-isometric gameplay staging behind ?shot=combat|reliquary|catacomb|colossus.
import { createCatalogItem } from './gear-and-loot-catalog.js';
import { refreshHeroDerivedStats, performAimedWeaponAttack, triggerHeroDashRoll } from './hero-combat-controller.js';
import { syncHeroEquippedWeaponMesh } from './hero-character-rig.js';
import { spawnMonsterInstance } from './monster-bestiary.js';
import { spawnFloorLootEntity } from './floor-loot-and-inventory.js';

export function stageDeterministicScreenshot(shotName, controller) {
  const { loadFloorAndRoom, enterRoom, state, scene, vfx, audio, cameraRig, hud, stepWorld } = controller;

  if (shotName === 'reliquary') {
    // Shot 2: Left 34% Armory & 12-Slot Backpack Panel + Right 66% 45-deg Isometric Torchlit Reliquary & Anvil Forge Shrine
    loadFloorAndRoom(1, 2);
    state.floorGraph.rooms[2].chestOpened = true;
    // Add a North Shrine portcullis archway so the Reliquary visibly connects onward in 45-deg view!
    state.floorGraph.rooms[2].doors.north = {
      direction: 'north',
      targetRoomId: 3,
      targetKind: 'shrine',
      targetTitle: 'Alchemical Shrine',
      rewardLabel: 'ALCHEMICAL SHRINE',
      rewardIcon: '✦',
      unlocked: true,
    };
    enterRoom(2, null);

    const { floorGraph, hero, heroRig, floorLoots } = state;
    floorGraph.rooms[0].explored = true;
    floorGraph.rooms[0].cleared = true;
    floorGraph.rooms[1].explored = true;
    floorGraph.rooms[1].cleared = true;
    floorGraph.rooms[2].explored = true;
    floorGraph.rooms[2].cleared = true;
    floorGraph.rooms[3].discovered = true;
    if (state.roomScene.chestFixture) {
      state.roomScene.chestFixture.lidPivot.rotation.x = -1.12;
    }

    hero.equipment.weapon = createCatalogItem('stormglass_glaive', 1);
    hero.equipment.offhand = createCatalogItem('jade_ward_aegis', 1);
    hero.equipment.charm = createCatalogItem('astrolabe_crit_signet', 1);
    hero.backpack = [
      createCatalogItem('astral_frostfire_staff', 1),
      createCatalogItem('sunforged_broadsword', 1),
      createCatalogItem('emberheart_cuirass', 2),
      createCatalogItem('prism_mirror_targe', 2),
      createCatalogItem('ruby_sun_vial', 1),
      createCatalogItem('vanguard_mantle', 1),
      createCatalogItem('sunking_halberd', 3),
    ];
    refreshHeroDerivedStats(hero);
    syncHeroEquippedWeaponMesh(heroRig, hero.equipment.weapon);
    hero.hp = 164;
    hero.ward = 96;
    hero.gold = 290;
    hero.vials = 4;
    hero.x = -0.75;
    hero.z = 0.85;
    state.aimPoint = { x: 0.85, z: -0.95 };

    // Nearest high-value loot gets the single crisp [E] prompt cleanly separated from the gilded chest!
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('astral_frostfire_staff', 1), 0.75, 1.95);
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('ruby_sun_vial', 1), -2.15, 2.25);
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('gold_coin_cache', 1, 22), 2.55, 2.15);

    state.drawerOpen = true;
    hud.setDrawerOpen(true);

    vfx.spawnShockwaveRing(hero.x, hero.z, 1.95, 0x29e7ff, 0.5);
    vfx.spawnHitSparks(0.4, 0.95, -1.9, 0xffd24c, 10);
    for (let i = 0; i < 4; i += 1) stepWorld(1 / 60);
    return;
  }

  if (shotName === 'catacomb') {
    // Shot 3: 45-deg Isometric Floor II Jade Chasm Bridge & Catacombs — Magma-Bronze Gargoyle & Violet Lich-Priest vs Frostfire Staff Tri-Bolts!
    loadFloorAndRoom(2, 4);
    const { floorGraph, hero, heroRig, floorLoots, monsters } = state;
    for (const id of [0, 1, 2, 3, 4]) {
      floorGraph.rooms[id].explored = true;
      if (id < 4) floorGraph.rooms[id].cleared = true;
    }
    floorGraph.rooms[5].discovered = true;
    floorGraph.rooms[6].discovered = true;

    hero.equipment.weapon = createCatalogItem('astral_frostfire_staff', 2);
    hero.equipment.offhand = createCatalogItem('prism_mirror_targe', 2);
    hero.equipment.charm = createCatalogItem('astrolabe_crit_signet', 2);
    hero.backpack = [
      createCatalogItem('stormglass_glaive', 2),
      createCatalogItem('sunforged_broadsword', 1),
      createCatalogItem('ruby_sun_vial', 2),
    ];
    refreshHeroDerivedStats(hero);
    syncHeroEquippedWeaponMesh(heroRig, hero.equipment.weapon);
    hero.hp = 148;
    hero.ward = 74;
    hero.gold = 435;
    hero.x = -1.35;
    hero.z = 2.35;
    state.aimPoint = { x: 1.05, z: -1.25 };

    for (const m of monsters) scene.remove(m.rig.root);
    monsters.length = 0;

    // High-contrast Magma-Bronze Gargoyle Executioner telegraphing crimson ground slam
    const gargoyle = spawnMonsterInstance(scene, 'obsidian_gargoyle', 1.85, -1.55, 2);
    gargoyle.hp = Math.round(gargoyle.maxHp * 0.72);
    gargoyle.windupKind = 'gargoyle_slam';
    gargoyle.windupDuration = 0.85;
    gargoyle.windupTimer = 0.42;
    gargoyle.targetX = 0.75;
    gargoyle.targetZ = 0.35;
    vfx.spawnTelegraphCircle(0.75, 0.35, 2.05, 0.85, 0xff3b5c);

    // Royal-Violet Arcane Lich-Priest on upper-left flank
    const lich = spawnMonsterInstance(scene, 'arcane_lich', -2.05, -1.65, 2);
    lich.hp = Math.round(lich.maxHp * 0.76);

    // Vibrant Jade Mire-Slime & Crypt Bone-Knight
    const slime = spawnMonsterInstance(scene, 'plague_slime', -0.15, -1.85, 2);
    slime.hp = Math.round(slime.maxHp * 0.64);
    const boneKnight = spawnMonsterInstance(scene, 'cinder_marauder', 2.65, 1.35, 2);
    monsters.push(gargoyle, lich, slime, boneKnight);

    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('jade_ward_aegis', 2), -2.45, 2.15);
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('ruby_sun_vial', 2), 2.15, 2.85);

    triggerHeroDashRoll(hero, 0.3, -0.5, state.aimPoint, vfx, audio);
    for (let i = 0; i < 4; i += 1) stepWorld(1 / 60);
    vfx.spawnShockwaveRing(-0.45, -1.85, 2.0, 0x6ceeff, 0.45);
    vfx.spawnFloatingDamageText(-0.45, 1.95, -1.85, '-58 SHATTER!', 'dmg-chain');
    vfx.spawnFloatingDamageText(1.65, 2.65, -1.55, '-44 CRIT!', 'dmg-crit');

    hero.attackCooldown = 0;
    performAimedWeaponAttack({
      hero,
      aimPoint: state.aimPoint,
      monsters,
      roomScene: state.roomScene,
      vfx,
      audio,
      cameraRig,
      rng: state.rng,
      onPropBroken: () => {},
      onMonsterKilled: () => {},
    });
    for (let i = 0; i < 3; i += 1) stepWorld(1 / 60);
    for (const m of monsters) m.hitFlashTimer = 0.001;
    stepWorld(1 / 60);
    return;
  }

  if (shotName === 'colossus') {
    // Shot 4: 45-deg Isometric Floor III Grand Astrolabe Boss Arena — Vaelgor Brass Bell-Colossus, 6 shadow-casting braziers & Legendary drop!
    loadFloorAndRoom(3, 4);
    const { floorGraph, hero, heroRig, floorLoots, monsters } = state;
    for (const r of floorGraph.rooms) {
      r.explored = true;
      if (r.id !== 4) r.cleared = true;
    }

    hero.equipment.weapon = createCatalogItem('stormglass_glaive', 3);
    hero.equipment.offhand = createCatalogItem('prism_mirror_targe', 3);
    hero.equipment.charm = createCatalogItem('emberheart_cuirass', 3);
    hero.backpack = [
      createCatalogItem('astral_frostfire_staff', 3),
      createCatalogItem('sunforged_broadsword', 2),
    ];
    refreshHeroDerivedStats(hero);
    syncHeroEquippedWeaponMesh(heroRig, hero.equipment.weapon);
    hero.hp = 186;
    hero.ward = 82;
    hero.gold = 780;
    hero.x = -0.85;
    hero.z = 1.45;
    state.aimPoint = { x: 0.25, z: -1.45 };

    for (const m of monsters) scene.remove(m.rig.root);
    monsters.length = 0;
    const boss = spawnMonsterInstance(scene, 'vaelgor_colossus', 0.15, -1.55, 3);
    boss.hp = 1380;
    boss.phase = 2;
    boss.droppedPhaseLoot = true;

    const guardA = spawnMonsterInstance(scene, 'arcane_lich', -3.15, -0.55, 3);
    guardA.hp = Math.round(guardA.maxHp * 0.68);
    const guardB = spawnMonsterInstance(scene, 'ember_hound', 2.85, -0.15, 3);
    guardB.hp = Math.round(guardB.maxHp * 0.72);
    monsters.push(boss, guardA, guardB);

    // Legendary golden drop gets the 1 crisp [E] prompt; Ruby Vial gleams cleanly beside!
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('sunking_halberd', 3), 1.85, 2.05);
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('ruby_sun_vial', 3), -2.45, 2.65);

    vfx.spawnShockwaveRing(boss.x, boss.z, 4.1, 0xffaa2b, 0.6);
    vfx.spawnTelegraphCircle(boss.x, boss.z + 0.4, 3.4, 0.9, 0xff8c26);
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2 + 0.35;
      vfx.spawnEnemyProjectile({
        x: boss.x + Math.sin(ang) * 2.0,
        z: boss.z + Math.cos(ang) * 2.0,
        vx: Math.sin(ang) * 4.5,
        vz: Math.cos(ang) * 4.5,
        damage: 20,
        colorHex: 0xd975ff,
        radius: 0.38,
        ttl: 2.0,
      });
    }

    performAimedWeaponAttack({
      hero,
      aimPoint: state.aimPoint,
      monsters,
      roomScene: state.roomScene,
      vfx,
      audio,
      cameraRig,
      rng: state.rng,
      onPropBroken: () => {},
      onMonsterKilled: () => {},
    });
    vfx.spawnChainLightningBolt(boss.x, boss.z, guardB.x, guardB.z, 0x45f2ff);
    for (let i = 0; i < 3; i += 1) stepWorld(1 / 60);
    for (const m of monsters) m.hitFlashTimer = 0.001;
    stepWorld(1 / 60);
    return;
  }

  // Default / Cover Shot 1 (?shot=combat): 45-deg Diamond-Isometric Vaulted Crossroads Chamber!
  // Connected North Portcullis Treasure Vault + West Portcullis Shrine + East/South Stone Bridges,
  // dynamic torch shadows, Solenne cleaving Crypt Bone-Knights & Mire-Slime, oil-urn fire patch, and 1 crisp [E] loot prompt!
  loadFloorAndRoom(1, 3);
  if (state.room.doors.north) {
    state.room.doors.north.targetKind = 'reliquary';
    state.room.doors.north.targetIsExit = false;
    state.room.doors.north.rewardLabel = 'WEAPON RELIQUARY';
    state.room.doors.north.rewardIcon = '⚒️';
  }
  state.room.doors.west = {
    direction: 'west',
    targetRoomId: 2,
    targetKind: 'shrine',
    targetTitle: 'Alchemical Shrine',
    rewardLabel: 'ALCHEMICAL SHRINE',
    rewardIcon: '✦',
    unlocked: false,
  };
  enterRoom(3, null);

  const { floorGraph, hero, heroRig, floorLoots, monsters } = state;
  floorGraph.rooms[0].explored = true;
  floorGraph.rooms[0].cleared = true;
  floorGraph.rooms[1].explored = true;
  floorGraph.rooms[1].cleared = true;
  floorGraph.rooms[2].explored = true;
  floorGraph.rooms[2].cleared = true;
  floorGraph.rooms[3].explored = true;
  floorGraph.rooms[4].discovered = true;
  floorGraph.rooms[5].discovered = true;

  hero.equipment.weapon = createCatalogItem('sunforged_broadsword', 1);
  hero.equipment.offhand = createCatalogItem('sun_lantern_buckler', 1);
  hero.equipment.charm = createCatalogItem('astrolabe_crit_signet', 1);
  hero.backpack = [
    createCatalogItem('stormglass_glaive', 1),
    createCatalogItem('astral_frostfire_staff', 1),
    createCatalogItem('ruby_sun_vial', 1),
  ];
  refreshHeroDerivedStats(hero);
  syncHeroEquippedWeaponMesh(heroRig, hero.equipment.weapon);
  hero.hp = 132;
  hero.maxHp = 150;
  hero.ward = 84;
  hero.gold = 185;
  hero.vials = 3;
  hero.x = -0.55;
  hero.z = 0.85;
  state.aimPoint = { x: 1.05, z: -0.75 };

  for (const m of monsters) scene.remove(m.rig.root);
  monsters.length = 0;
  const m1 = spawnMonsterInstance(scene, 'cinder_marauder', 0.95, -0.75, 1);
  m1.hp = 54;
  const m2 = spawnMonsterInstance(scene, 'ember_hound', 1.95, 0.55, 1);
  m2.hp = 46;
  const m3 = spawnMonsterInstance(scene, 'plague_slime', -2.15, -0.95, 1);
  m3.hp = 68;
  const m4 = spawnMonsterInstance(scene, 'cinder_marauder', 2.45, -1.75, 1);
  m4.hp = 70;
  monsters.push(m1, m2, m3, m4);

  // 3 sculpted 3D floor loot drops: Stormglass Glaive gets the 1 clean [E] prompt; Gold & Ruby Vial gleam clutter-free!
  spawnFloorLootEntity(scene, floorLoots, createCatalogItem('stormglass_glaive', 1), -2.35, 1.75);
  spawnFloorLootEntity(scene, floorLoots, createCatalogItem('ruby_sun_vial', 1), 2.35, 2.35);
  spawnFloorLootEntity(scene, floorLoots, createCatalogItem('gold_coin_cache', 1, 6), 0.15, 2.95);

  vfx.spawnIgnitedFireZone(2.25, -1.05, 1.7, 4.2);
  vfx.spawnHitSparks(2.25, 0.75, -1.05, 0xff8c24, 14);

  performAimedWeaponAttack({
    hero,
    aimPoint: state.aimPoint,
    monsters: state.monsters,
    roomScene: state.roomScene,
    vfx,
    audio,
    cameraRig,
    rng: state.rng,
    onPropBroken: () => {},
    onMonsterKilled: () => {},
  });
  vfx.spawnFloatingDamageText(0.95, 2.25, -0.75, '-48 CRIT!', 'dmg-crit');
  vfx.spawnFloatingDamageText(2.55, 2.2, -1.75, '-22 BURN!', 'dmg-crit');
  for (let i = 0; i < 2; i += 1) stepWorld(1 / 60);
  for (const m of state.monsters) m.hitFlashTimer = 0.001;
  stepWorld(1 / 60);
}
