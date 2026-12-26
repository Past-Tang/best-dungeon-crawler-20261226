// Deterministic gameplay scene staging behind ?shot=combat|reliquary|catacomb|colossus for reproducible real-engine renders.
import { createCatalogItem } from './gear-and-loot-catalog.js';
import { refreshHeroDerivedStats, performAimedWeaponAttack, triggerHeroDashRoll } from './hero-combat-controller.js';
import { syncHeroEquippedWeaponMesh } from './hero-character-rig.js';
import { spawnMonsterInstance } from './monster-bestiary.js';
import { spawnFloorLootEntity } from './floor-loot-and-inventory.js';

export function stageDeterministicScreenshot(shotName, controller) {
  const { loadFloorAndRoom, enterRoom, state, scene, vfx, audio, cameraRig, hud, stepWorld } = controller;

  if (shotName === 'reliquary') {
    // Shot 2: Left 36% Equipment & 12-Slot Inventory Drawer + Right 64% Torchlit Weapon Reliquary Treasure Room
    loadFloorAndRoom(1, 2);
    const { floorGraph, hero, heroRig, floorLoots } = state;
    floorGraph.rooms[0].explored = true;
    floorGraph.rooms[0].cleared = true;
    floorGraph.rooms[1].explored = true;
    floorGraph.rooms[1].cleared = true;
    floorGraph.rooms[2].explored = true;
    floorGraph.rooms[2].cleared = true;
    floorGraph.rooms[2].chestOpened = true;
    floorGraph.rooms[3].discovered = true;
    if (state.roomScene.chestFixture) {
      state.roomScene.chestFixture.lidPivot.rotation.x = -1.1;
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
    hero.x = -1.15;
    hero.z = 0.75;
    state.aimPoint = { x: 0.85, z: -0.35 };

    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('astral_frostfire_staff', 1), 1.95, 0.95);
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('emberheart_cuirass', 1), -0.35, 2.55);
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('gold_coin_cache', 1, 22), 2.85, 2.35);

    state.drawerOpen = true;
    hud.setDrawerOpen(true);

    // Subtle Stormglass lightning aura ring around Solenne without obscuring the Reliquary chest & floor loot
    vfx.spawnShockwaveRing(hero.x, hero.z, 2.35, 0x29e7ff, 0.5);
    vfx.spawnHitSparks(0.4, 0.95, -1.9, 0xffd24c, 10);
    for (let i = 0; i < 4; i += 1) stepWorld(1 / 60);
    return;
  }

  if (shotName === 'catacomb') {
    // Shot 3: Floor II Alchemical Jade Catacombs — emerald acid canals, Gargoyle crimson slam telegraph & 3 Astral Staff bolts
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
    hero.x = -2.35;
    hero.z = 2.65;
    state.aimPoint = { x: 1.45, z: -1.35 };

    // Clear default spawns and stage distinct readable Floor II monster pack
    for (const m of monsters) scene.remove(m.rig.root);
    monsters.length = 0;
    const gargoyle = spawnMonsterInstance(scene, 'obsidian_gargoyle', 2.25, -1.75, 2);
    gargoyle.hp = Math.round(gargoyle.maxHp * 0.72);
    gargoyle.windupKind = 'gargoyle_slam';
    gargoyle.windupDuration = 0.85;
    gargoyle.windupTimer = 0.42;
    gargoyle.targetX = 0.95;
    gargoyle.targetZ = 0.35;
    vfx.spawnTelegraphCircle(0.95, 0.35, 2.25, 0.85, 0xff3b5c);

    const slimeA = spawnMonsterInstance(scene, 'plague_slime', -1.85, -1.55, 2);
    slimeA.hp = Math.round(slimeA.maxHp * 0.64);
    const slimeB = spawnMonsterInstance(scene, 'plague_slime', 0.45, -2.55, 2);
    slimeB.hp = Math.round(slimeB.maxHp * 0.8);
    const marauder = spawnMonsterInstance(scene, 'cinder_marauder', 3.45, 0.95, 2);
    monsters.push(gargoyle, slimeA, slimeB, marauder);

    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('jade_ward_aegis', 2), -3.55, 2.45);
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('ruby_sun_vial', 2), 2.55, 2.75);

    triggerHeroDashRoll(hero, 0.6, -0.4, state.aimPoint, vfx, audio);
    for (let i = 0; i < 4; i += 1) stepWorld(1 / 60);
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
    vfx.spawnShockwaveRing(0.45, -1.85, 2.1, 0x6ceeff, 0.45);
    vfx.spawnFloatingDamageText(0.45, 1.9, -1.85, '-58 SHATTER!', 'dmg-chain');
    vfx.spawnFloatingDamageText(2.05, 2.55, -1.65, '-42 CRIT!', 'dmg-crit');
    for (let i = 0; i < 4; i += 1) stepWorld(1 / 60);
    // Fire a second crisp tri-bolt volley so 3 crystalline bolts are clearly visible in mid-flight!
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
    for (const m of monsters) {
      m.hitFlashTimer = 0.001;
    }
    stepWorld(1 / 60);
    return;
  }

  if (shotName === 'colossus') {
    // Shot 4: Floor III Sanctum of Vaelgor, The Brass Bell-Colossus — Boss HP bar, shockwave ring, Legendary floor drop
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
    hero.x = -1.75;
    hero.z = 1.35;
    state.aimPoint = { x: 0.15, z: -1.65 };

    for (const m of monsters) scene.remove(m.rig.root);
    monsters.length = 0;
    const boss = spawnMonsterInstance(scene, 'vaelgor_colossus', 0.15, -1.85, 3);
    boss.hp = 1380;
    boss.phase = 2;
    boss.droppedPhaseLoot = true;

    const guardA = spawnMonsterInstance(scene, 'cinder_marauder', -3.45, -0.65, 3);
    guardA.hp = Math.round(guardA.maxHp * 0.65);
    const guardB = spawnMonsterInstance(scene, 'ember_hound', 3.35, -0.25, 3);
    guardB.hp = Math.round(guardB.maxHp * 0.72);
    monsters.push(boss, guardA, guardB);

    // Legendary golden drop shining on the Astrolabe rune-circle floor
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('sunking_halberd', 3), 2.35, 2.05);
    spawnFloorLootEntity(scene, floorLoots, createCatalogItem('ruby_sun_vial', 3), -2.75, 2.85);

    vfx.spawnShockwaveRing(boss.x, boss.z, 4.2, 0xffaa2b, 0.6);
    vfx.spawnTelegraphCircle(boss.x, boss.z + 0.6, 3.5, 0.9, 0xff8c26);
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2 + 0.35;
      vfx.spawnEnemyProjectile({
        x: boss.x + Math.sin(ang) * 2.1,
        z: boss.z + Math.cos(ang) * 2.1,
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
    for (const m of monsters) {
      m.hitFlashTimer = 0.001;
    }
    stepWorld(1 / 60);
    return;
  }

  // Default / Cover Shot 1 (?shot=combat): Dramatic torchlight & real cast shadows across chiseled flagstones,
  // visible Weapon Reliquary chest waiting beyond the North iron-portcullis archway, shattering oil urn fire-zone, & 3 loot beams!
  loadFloorAndRoom(1, 3);
  if (state.room.doors.north) {
    state.room.doors.north.targetKind = 'reliquary';
    state.room.doors.north.targetIsExit = false;
    state.room.doors.north.rewardLabel = 'WEAPON RELIQUARY';
    state.room.doors.north.rewardIcon = '⚒️';
  }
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
  hero.x = -0.95;
  hero.z = 0.75;
  state.aimPoint = { x: 0.95, z: -0.75 };

  for (const m of monsters) scene.remove(m.rig.root);
  monsters.length = 0;
  const m1 = spawnMonsterInstance(scene, 'cinder_marauder', 0.85, -0.85, 1);
  m1.hp = 54;
  const m2 = spawnMonsterInstance(scene, 'ember_hound', 2.15, 0.35, 1);
  m2.hp = 46;
  const m3 = spawnMonsterInstance(scene, 'plague_slime', -2.45, -1.15, 1);
  m3.hp = 68;
  const m4 = spawnMonsterInstance(scene, 'cinder_marauder', 2.95, -1.95, 1);
  m4.hp = 72;
  monsters.push(m1, m2, m3, m4);

  // 3 distinct glowing floor loot drops with vertical rarity light-pillars
  spawnFloorLootEntity(scene, floorLoots, createCatalogItem('stormglass_glaive', 1), -3.35, 1.85);
  spawnFloorLootEntity(scene, floorLoots, createCatalogItem('ruby_sun_vial', 1), 2.85, 2.35);
  spawnFloorLootEntity(scene, floorLoots, createCatalogItem('gold_coin_cache', 1, 6), -0.45, 2.95);

  // Shattered Alchemical Oil Urn blazing fire-zone burning & exposing foes on the right flank!
  vfx.spawnIgnitedFireZone(2.35, -0.75, 1.75, 4.2);
  vfx.spawnHitSparks(2.35, 0.75, -0.75, 0xff8c24, 14);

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
  vfx.spawnFloatingDamageText(0.85, 2.25, -0.85, '-48 CRIT!', 'dmg-crit');
  vfx.spawnFloatingDamageText(2.75, 2.2, -1.75, '-22 BURN!', 'dmg-crit');
  for (let i = 0; i < 2; i += 1) stepWorld(1 / 60);
  for (const m of state.monsters) {
    m.hitFlashTimer = 0.001;
  }
  stepWorld(1 / 60);
}
