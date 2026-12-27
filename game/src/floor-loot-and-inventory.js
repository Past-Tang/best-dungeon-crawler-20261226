// 3D glowing floor loot entities with vertical rarity light-pillars, proximity pickup, and 12-slot backpack gear swapping.
import * as THREE from '../vendor/three.min.js';
import { RARITY_COLORS } from './gear-and-loot-catalog.js';
import { refreshHeroDerivedStats, quaffSunVialFlask } from './hero-combat-controller.js';
import { syncHeroEquippedWeaponMesh } from './hero-character-rig.js';

function buildLootItem3DMesh(item, beamHex) {
  const holder = new THREE.Group();

  if (item.slot === 'gold') {
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffd23f,
      emissive: 0xc97b10,
      emissiveIntensity: 0.5,
      metalness: 0.85,
      roughness: 0.2,
    });
    const offsets = [
      [0, 0.12, 0],
      [-0.18, 0.09, 0.12],
      [0.18, 0.1, -0.08],
      [0.05, 0.22, 0.05],
    ];
    for (const [ox, oy, oz] of offsets) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), coinMat);
      stack.position.set(ox, oy, oz);
      holder.add(stack);
    }
    return holder;
  }

  if (item.slot === 'consumable') {
    const rubyMat = new THREE.MeshStandardMaterial({
      color: 0xff2e59,
      emissive: 0xb80d38,
      emissiveIntensity: 0.75,
      roughness: 0.16,
      metalness: 0.2,
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcf4d, metalness: 0.8, roughness: 0.25 });
    const flask = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), rubyMat);
    flask.position.y = 0.26;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.18, 8), goldMat);
    neck.position.y = 0.5;
    holder.add(flask, neck);
    return holder;
  }

  const glowMat = new THREE.MeshStandardMaterial({
    color: beamHex,
    emissive: beamHex,
    emissiveIntensity: 0.78,
    metalness: 0.55,
    roughness: 0.2,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0b23a, metalness: 0.8, roughness: 0.25 });

  if (item.slot === 'weapon') {
    const weaponTilt = new THREE.Group();
    weaponTilt.rotation.z = -0.62;
    weaponTilt.position.y = 0.48;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.96, 8), brassMat);
    const head =
      item.id === 'astral_frostfire_staff'
        ? new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat)
        : new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 5), glowMat);
    head.position.y = 0.52;
    weaponTilt.add(shaft, head);
    holder.add(weaponTilt);
    return holder;
  }

  if (item.slot === 'offhand') {
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 14), glowMat);
    shield.rotation.x = Math.PI / 3;
    shield.position.y = 0.42;
    holder.add(shield);
    return holder;
  }

  // Charm / Armor relic
  const relic = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 10, 20), glowMat);
  relic.position.y = 0.45;
  holder.add(relic);
  return holder;
}

export function spawnFloorLootEntity(scene, floorLoots, item, x, z) {
  const rarityInfo = RARITY_COLORS[item.rarity] || RARITY_COLORS.uncommon;
  const beamHex = item.slot === 'gold' ? 0xffcc33 : rarityInfo.beamHex;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Ground glowing double rarity halo + bold 1.4x sculpted 3D loot item mesh so loot reads visually without DOM clutter!
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.66, 28),
    new THREE.MeshBasicMaterial({ color: beamHex, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.026;
  ring.userData.noShadow = true;

  const innerDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshBasicMaterial({ color: beamHex, transparent: true, opacity: 0.24, side: THREE.DoubleSide }),
  );
  innerDisc.rotation.x = -Math.PI / 2;
  innerDisc.position.y = 0.022;
  innerDisc.userData.noShadow = true;
  group.add(ring, innerDisc);

  const beamHeight = item.rarity === 'legendary' ? 2.85 : 2.25;
  const beamMat = new THREE.MeshBasicMaterial({
    color: beamHex,
    transparent: true,
    opacity: item.slot === 'gold' ? 0.24 : 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.34, beamHeight, 14, 1, true), beamMat);
  beam.position.y = beamHeight * 0.5;
  beam.userData.noShadow = true;
  group.add(beam);

  const itemMesh = buildLootItem3DMesh(item, beamHex);
  itemMesh.scale.setScalar(1.42);
  group.add(itemMesh);

  scene.add(group);
  const entity = {
    uid: item.uid,
    item,
    x,
    z,
    rarityCss: rarityInfo.css,
    beamHex,
    group,
    ring,
    beamMat,
    itemMesh,
    collected: false,
  };
  floorLoots.push(entity);
  return entity;
}

export function updateFloorLootBeams(floorLoots, hero, scene, simTime, vfx, audio) {
  for (let i = floorLoots.length - 1; i >= 0; i -= 1) {
    const loot = floorLoots[i];
    if (loot.collected) continue;

    loot.itemMesh.rotation.y = simTime * 2.1 + i;
    loot.itemMesh.position.y = Math.sin(simTime * 3.4 + i) * 0.08;
    loot.ring.rotation.z = -simTime * 1.4;
    loot.beamMat.opacity = (loot.item.slot === 'gold' ? 0.22 : 0.32) + Math.sin(simTime * 4.5 + i) * 0.06;

    // Auto-collect gold coins only when walking directly over them
    if (loot.item.slot === 'gold' && Math.hypot(hero.x - loot.x, hero.z - loot.z) < 0.78) {
      loot.collected = true;
      hero.gold += loot.item.goldAmount || 40;
      scene.remove(loot.group);
      floorLoots.splice(i, 1);
      vfx.spawnFloatingDamageText(loot.x, 1.35, loot.z, `+${loot.item.goldAmount} G`, 'dmg-crit');
      audio.playLootChime();
    }
  }
}

export function pickupOrEquipNearestLoot(hero, heroRig, floorLoots, scene, vfx, audio) {
  let nearestIdx = -1;
  let nearestDist = 2.45;
  for (let i = 0; i < floorLoots.length; i += 1) {
    const loot = floorLoots[i];
    if (loot.collected) continue;
    const d = Math.hypot(hero.x - loot.x, hero.z - loot.z);
    if (d < nearestDist) {
      nearestDist = d;
      nearestIdx = i;
    }
  }
  if (nearestIdx === -1) return null;

  const loot = floorLoots[nearestIdx];
  const item = loot.item;

  if (item.slot === 'gold') {
    hero.gold += item.goldAmount || 40;
    vfx.spawnFloatingDamageText(hero.x, 1.9, hero.z, `+${item.goldAmount} GOLD`, 'dmg-crit');
  } else if (item.slot === 'consumable') {
    if (hero.vials < 5) {
      hero.vials += 1;
    } else if (hero.backpack.length < 12) {
      hero.backpack.push(item);
    } else {
      return null;
    }
    vfx.spawnFloatingDamageText(hero.x, 1.9, hero.z, '+1 RUBY VIAL', 'dmg-heal');
  } else {
    // Gear item: auto-equip if slot empty or stronger weapon/rarity, moving old item to backpack
    const current = hero.equipment[item.slot];
    const rankMap = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };
    const shouldAutoEquip =
      !current ||
      (rankMap[item.rarity] || 2) > (rankMap[current.rarity] || 2) ||
      (item.slot === 'weapon' && item.baseDamage > current.baseDamage);

    if (shouldAutoEquip) {
      if (current && hero.backpack.length < 12) {
        hero.backpack.push(current);
      } else if (current && hero.backpack.length >= 12) {
        return null;
      }
      hero.equipment[item.slot] = item;
      refreshHeroDerivedStats(hero);
      syncHeroEquippedWeaponMesh(heroRig, hero.equipment.weapon);
      vfx.spawnFloatingDamageText(hero.x, 2.05, hero.z, `EQUIPPED ${item.shortName.toUpperCase()}!`, 'dmg-chain');
    } else if (hero.backpack.length < 12) {
      hero.backpack.push(item);
      vfx.spawnFloatingDamageText(hero.x, 1.95, hero.z, `+${item.shortName}`, 'dmg-heal');
    } else {
      vfx.spawnFloatingDamageText(hero.x, 1.95, hero.z, 'BACKPACK FULL [I]', 'dmg-hero');
      return null;
    }
  }

  loot.collected = true;
  scene.remove(loot.group);
  floorLoots.splice(nearestIdx, 1);
  audio.playLootChime();
  return item;
}

export function equipInventorySlotItem(hero, heroRig, bagIndex, vfx, audio) {
  if (bagIndex < 0 || bagIndex >= hero.backpack.length) return false;
  const item = hero.backpack[bagIndex];
  if (!item) return false;

  if (item.slot === 'consumable') {
    if (hero.hp < hero.maxHp || hero.ward < hero.maxWard) {
      hero.backpack.splice(bagIndex, 1);
      hero.vials += 1;
      return quaffSunVialFlask(hero, vfx, audio);
    }
    return false;
  }

  if (item.slot === 'weapon' || item.slot === 'offhand' || item.slot === 'charm') {
    const previous = hero.equipment[item.slot];
    hero.equipment[item.slot] = item;
    if (previous) hero.backpack[bagIndex] = previous;
    else hero.backpack.splice(bagIndex, 1);

    refreshHeroDerivedStats(hero);
    syncHeroEquippedWeaponMesh(heroRig, hero.equipment.weapon);
    vfx.spawnShockwaveRing(hero.x, hero.z, 1.65, item.bladeHex || 0x38e8ff, 0.3);
    vfx.spawnFloatingDamageText(hero.x, 2.0, hero.z, `EQUIPPED ${item.shortName}!`, 'dmg-chain');
    audio.playLootChime();
    return true;
  }
  return false;
}

export function clearRoomFloorLootMeshes(scene, floorLoots) {
  const uncollectedItems = [];
  for (const loot of floorLoots) {
    if (!loot.collected) {
      uncollectedItems.push({ item: loot.item, x: loot.x, z: loot.z });
    }
    scene.remove(loot.group);
  }
  floorLoots.length = 0;
  return uncollectedItems;
}
