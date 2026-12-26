// Hero movement, collision sliding, invulnerable dash-roll, aimed weapon combos, special skills, and flask healing.
import { computeHeroGearStats, createCatalogItem } from './gear-and-loot-catalog.js';
import { damageDestructibleProp, igniteNearestUnlitBrazier } from './torchlight-room-builder.js';
import { applyDamageToMonster } from './monster-ai-director.js';

export function createInitialHeroState() {
  const equipment = {
    weapon: createCatalogItem('sunforged_broadsword', 1),
    offhand: createCatalogItem('sun_lantern_buckler', 1),
    charm: createCatalogItem('vanguard_mantle', 1),
  };
  const stats = computeHeroGearStats(equipment);

  return {
    x: 0,
    z: 3.1,
    vx: 0,
    vz: 0,
    radius: 0.44,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    ward: stats.maxWard,
    maxWard: stats.maxWard,
    gold: 125,
    vials: 3,
    equipment,
    backpack: [
      createCatalogItem('ruby_sun_vial', 1),
    ],
    stats,
    attackCooldown: 0,
    specialCooldown: 0,
    dashCooldown: 0,
    dashTimer: 0,
    dashDirX: 0,
    dashDirZ: -1,
    invulnTimer: 0,
    acidTickTimer: 0,
    swingTimer: 0,
    swingDuration: 0.24,
    comboDir: 1,
    alive: true,
    kills: 0,
  };
}

export function refreshHeroDerivedStats(hero) {
  const prevMax = hero.maxHp || 150;
  const nextStats = computeHeroGearStats(hero.equipment);
  hero.stats = nextStats;
  hero.maxHp = nextStats.maxHp;
  hero.maxWard = nextStats.maxWard;
  const delta = hero.maxHp - prevMax;
  if (delta > 0) hero.hp = Math.min(hero.maxHp, hero.hp + delta);
  else hero.hp = Math.min(hero.maxHp, hero.hp);
}

function clampHeroToRoomAndPillars(hero, room) {
  const marginX = room.halfW - 0.72;
  const marginZ = room.halfD - 0.72;
  hero.x = Math.max(-marginX, Math.min(marginX, hero.x));
  hero.z = Math.max(-marginZ, Math.min(marginZ, hero.z));

  for (const p of room.layout.pillars) {
    const dx = hero.x - p.x;
    const dz = hero.z - p.z;
    const dist = Math.hypot(dx, dz);
    const minDist = hero.radius + p.radius;
    if (dist < minDist && dist > 0.0001) {
      hero.x = p.x + (dx / dist) * minDist;
      hero.z = p.z + (dz / dist) * minDist;
    }
  }
}

export function triggerHeroDashRoll(hero, moveX, moveZ, aimPoint, vfx, audio) {
  if (!hero.alive || hero.dashCooldown > 0 || hero.dashTimer > 0) return false;
  let dx = moveX;
  let dz = moveZ;
  if (Math.hypot(dx, dz) < 0.1) {
    dx = aimPoint.x - hero.x;
    dz = aimPoint.z - hero.z;
  }
  const len = Math.hypot(dx, dz) || 1;
  hero.dashDirX = dx / len;
  hero.dashDirZ = dz / len;
  hero.dashTimer = 0.2;
  hero.dashCooldown = 0.85;
  hero.invulnTimer = 0.34;

  vfx.spawnDashAfterimage(hero.x, hero.z, hero.stats.weapon.bladeHex);
  audio.playDashWhoosh();
  return true;
}

export function updateHeroMovementAndDash(hero, moveVec, room, roomScene, dt, vfx, audio) {
  if (!hero.alive) return;

  hero.attackCooldown = Math.max(0, hero.attackCooldown - dt);
  hero.specialCooldown = Math.max(0, hero.specialCooldown - dt);
  hero.dashCooldown = Math.max(0, hero.dashCooldown - dt);
  hero.invulnTimer = Math.max(0, hero.invulnTimer - dt);
  hero.swingTimer = Math.max(0, hero.swingTimer - dt);
  hero.acidTickTimer = Math.max(0, hero.acidTickTimer - dt);
  hero.ward = Math.min(hero.maxWard, hero.ward + dt * 7.5);

  if (hero.dashTimer > 0) {
    const prevTimer = hero.dashTimer;
    hero.dashTimer = Math.max(0, hero.dashTimer - dt);
    const dashSpeed = 16.5;
    hero.vx = hero.dashDirX * dashSpeed;
    hero.vz = hero.dashDirZ * dashSpeed;
    hero.x += hero.vx * dt;
    hero.z += hero.vz * dt;
    if (Math.floor(prevTimer * 30) !== Math.floor(hero.dashTimer * 30)) {
      vfx.spawnDashAfterimage(hero.x, hero.z, hero.stats.weapon.bladeHex);
    }
  } else {
    const len = Math.hypot(moveVec.x, moveVec.z);
    const nx = len > 0.01 ? moveVec.x / len : 0;
    const nz = len > 0.01 ? moveVec.z / len : 0;
    hero.vx = nx * hero.stats.moveSpeed;
    hero.vz = nz * hero.stats.moveSpeed;
    hero.x += hero.vx * dt;
    hero.z += hero.vz * dt;
  }

  clampHeroToRoomAndPillars(hero, room);

  // Environmental Floor II acid canal & spike grate checks
  if (hero.invulnTimer <= 0 && hero.acidTickTimer <= 0 && roomScene) {
    for (const pool of room.layout.acidPools) {
      if (Math.abs(hero.x - pool.x) < pool.w * 0.46 && Math.abs(hero.z - pool.z) < pool.d * 0.46) {
        hero.acidTickTimer = 0.65;
        applyDamageToHero(hero, 9, vfx, audio, 'ACID');
        break;
      }
    }
    for (const sf of roomScene.spikeFixtures) {
      if (sf.active && Math.hypot(hero.x - sf.spec.x, hero.z - sf.spec.z) < sf.spec.radius) {
        hero.acidTickTimer = 0.7;
        applyDamageToHero(hero, 14, vfx, audio, 'SPIKES');
        break;
      }
    }
  }
}

export function applyDamageToHero(hero, rawDamage, vfx, audio, tag = '') {
  if (!hero.alive || hero.invulnTimer > 0) return 0;

  if (hero.stats.blockChance > 0 && tag !== 'ACID' && vfx.rng.chance(hero.stats.blockChance)) {
    vfx.spawnFloatingDamageText(hero.x, 1.85, hero.z, 'BLOCKED!', 'dmg-chain');
    audio.playShieldBlock();
    hero.invulnTimer = 0.22;
    return 0;
  }

  const mitigated = Math.max(4, Math.round(rawDamage - hero.stats.armor * 0.45));
  hero.hp = Math.max(0, hero.hp - mitigated);
  hero.invulnTimer = 0.35;
  vfx.spawnFloatingDamageText(
    hero.x,
    1.85,
    hero.z,
    tag ? `-${mitigated} ${tag}` : `-${mitigated}`,
    'dmg-hero',
  );
  vfx.spawnHitSparks(hero.x, 0.9, hero.z, 0xff4b6e, 7);
  audio.playHeroHurt();

  if (hero.hp <= 0) {
    hero.alive = false;
  }
  return mitigated;
}

function smashNearbyProps(hero, aimAngle, range, arcRad, roomScene, monsters, onPropBroken, vfx, audio) {
  if (!roomScene) return;
  const ignitedBrazier = igniteNearestUnlitBrazier(
    roomScene,
    hero.x + Math.sin(aimAngle) * 1.35,
    hero.z + Math.cos(aimAngle) * 1.35,
    range + 0.6,
  );
  if (ignitedBrazier) {
    hero.ward = Math.min(hero.maxWard, hero.ward + 18);
    vfx.spawnShockwaveRing(ignitedBrazier.x, ignitedBrazier.z, 3.1, 0xffaa33, 0.45);
    vfx.spawnFloatingDamageText(ignitedBrazier.x, 1.85, ignitedBrazier.z, 'BRAZIER LIT · FOES EXPOSED!', 'dmg-crit');
    audio.playSpecialNova();
    for (const m of monsters) {
      if (m.alive && Math.hypot(m.x - ignitedBrazier.x, m.z - ignitedBrazier.z) <= 3.5) {
        m.exposedTimer = 4.5;
      }
    }
  }

  for (const [propId, entry] of roomScene.propEntries.entries()) {
    const dx = entry.prop.x - hero.x;
    const dz = entry.prop.z - hero.z;
    const dist = Math.hypot(dx, dz);
    if (dist > range + 0.65) continue;
    const angle = Math.atan2(dx, dz);
    const diff = Math.atan2(Math.sin(angle - aimAngle), Math.cos(angle - aimAngle));
    if (Math.abs(diff) <= arcRad * 0.58 || dist < 1.2) {
      const broken = damageDestructibleProp(roomScene, propId, 30);
      if (broken) {
        if (broken.isOilUrn) {
          vfx.spawnIgnitedFireZone(broken.x, broken.z, 2.05, 4.4);
          vfx.spawnHitSparks(broken.x, 0.6, broken.z, 0xff7b24, 16);
          vfx.spawnFloatingDamageText(broken.x, 1.55, broken.z, 'OIL URN IGNITED!', 'dmg-crit');
          audio.playSpecialNova();
        } else {
          vfx.spawnHitSparks(broken.x, 0.5, broken.z, 0xffb957, 10);
          audio.playBarrelSmash();
        }
        onPropBroken(broken);
      }
    }
  }
}

export function performAimedWeaponAttack(context) {
  const { hero, aimPoint, monsters, roomScene, vfx, audio, cameraRig, rng, onPropBroken, onMonsterKilled } = context;
  if (!hero.alive || hero.attackCooldown > 0) return false;

  const weapon = hero.stats.weapon;
  hero.attackCooldown = weapon.cooldown;
  hero.swingDuration = Math.min(0.28, weapon.cooldown * 0.85);
  hero.swingTimer = hero.swingDuration;
  hero.comboDir *= -1;

  const aimDx = aimPoint.x - hero.x;
  const aimDz = aimPoint.z - hero.z;
  const aimAngle = Math.atan2(aimDx, aimDz);

  // Ranged Tri-Bolt Staff Volley
  if (weapon.attackStyle === 'tri_bolt') {
    const count = weapon.boltCount || 3;
    const spreadRad = ((weapon.spreadDeg || 18) * Math.PI) / 180;
    for (let i = 0; i < count; i += 1) {
      const offset = (i - (count - 1) / 2) * (spreadRad / Math.max(1, count - 1));
      const ang = aimAngle + offset;
      vfx.spawnHeroProjectile({
        x: hero.x + Math.sin(ang) * 0.65,
        z: hero.z + Math.cos(ang) * 0.65,
        vx: Math.sin(ang) * weapon.projectileSpeed,
        vz: Math.cos(ang) * weapon.projectileSpeed,
        damage: hero.stats.attackPower,
        critChance: hero.stats.critChance,
        critMultiplier: hero.stats.critMultiplier,
        knockback: weapon.knockback,
        colorHex: weapon.bladeHex,
        accentHex: weapon.glowHex,
        radius: 0.34,
        ttl: 0.72,
        kind: 'astral_bolt',
      });
    }
    smashNearbyProps(hero, aimAngle, 2.2, Math.PI, roomScene, monsters, onPropBroken, vfx, audio);
    audio.playSpellVolley();
    return true;
  }

  // Melee Cleave / 360 Stormglass Vortex / Legendary Solar Wave
  const arcRad = ((weapon.arcDeg || 145) * Math.PI) / 180;
  vfx.spawnMeleeSlashArc({
    x: hero.x,
    z: hero.z,
    aimAngle,
    arcRad,
    range: weapon.range,
    primaryHex: weapon.bladeHex,
    secondaryHex: weapon.glowHex,
    comboDir: hero.comboDir,
  });
  audio.playSwordSwing(weapon.attackStyle);

  if (weapon.attackStyle === 'wave_cleave') {
    vfx.spawnHeroProjectile({
      x: hero.x + Math.sin(aimAngle) * 0.85,
      z: hero.z + Math.cos(aimAngle) * 0.85,
      vx: Math.sin(aimAngle) * (weapon.projectileSpeed || 13.5),
      vz: Math.cos(aimAngle) * (weapon.projectileSpeed || 13.5),
      damage: Math.round(hero.stats.attackPower * 0.78),
      critChance: hero.stats.critChance,
      critMultiplier: hero.stats.critMultiplier,
      knockback: 3.0,
      colorHex: 0xffcc33,
      accentHex: 0xff5a2e,
      radius: 0.75,
      ttl: 0.58,
      pierce: 3,
      kind: 'solar_wave',
    });
  }

  smashNearbyProps(hero, aimAngle, weapon.range, arcRad, roomScene, monsters, onPropBroken, vfx, audio);

  const hitMonsters = [];
  for (const m of monsters) {
    if (!m.alive) continue;
    const dx = m.x - hero.x;
    const dz = m.z - hero.z;
    const dist = Math.hypot(dx, dz);
    if (dist > weapon.range + m.radius) continue;
    const ang = Math.atan2(dx, dz);
    const diff = Math.atan2(Math.sin(ang - aimAngle), Math.cos(ang - aimAngle));
    if (weapon.arcDeg >= 350 || Math.abs(diff) <= arcRad * 0.56 || dist < 0.95) {
      const isCrit = rng.chance(hero.stats.critChance);
      const dmg = Math.round(
        hero.stats.attackPower * (isCrit ? hero.stats.critMultiplier : 1) * rng.range(0.94, 1.08),
      );
      applyDamageToMonster({
        monster: m,
        damage: dmg,
        isCrit,
        knockX: dist > 0.01 ? (dx / dist) * weapon.knockback : 0,
        knockZ: dist > 0.01 ? (dz / dist) * weapon.knockback : 0,
        vfx,
        audio,
        cameraRig,
        onMonsterKilled,
        tag: isCrit ? 'CRIT!' : '',
      });
      hitMonsters.push(m);
    }
  }

  // Stormglass Twin-Glaive Chain-Lightning Jumps!
  if (weapon.attackStyle === 'vortex_chain' && hitMonsters.length > 0) {
    const origin = hitMonsters[0];
    const candidates = monsters
      .filter((m) => m.alive && !hitMonsters.includes(m))
      .sort((a, b) => Math.hypot(a.x - origin.x, a.z - origin.z) - Math.hypot(b.x - origin.x, b.z - origin.z))
      .slice(0, weapon.chainTargets || 3);

    let prev = origin;
    for (const target of candidates) {
      if (Math.hypot(target.x - prev.x, target.z - prev.z) > 6.2) break;
      const chainDmg = Math.round(hero.stats.attackPower * (weapon.chainRatio || 0.68));
      vfx.spawnChainLightningBolt(prev.x, prev.z, target.x, target.z, 0x38efff);
      applyDamageToMonster({
        monster: target,
        damage: chainDmg,
        isCrit: false,
        knockX: 0,
        knockZ: 0,
        vfx,
        audio,
        cameraRig,
        onMonsterKilled,
        tag: 'CHAIN!',
        popStyle: 'dmg-chain',
      });
      prev = target;
    }
  }

  return hitMonsters.length > 0;
}

export function castWeaponSpecialSkill(context) {
  const { hero, aimPoint, monsters, vfx, audio, cameraRig, onMonsterKilled } = context;
  const weapon = hero.stats.weapon;
  if (!hero.alive || hero.specialCooldown > 0 || hero.ward < (weapon.wardCost || 22)) return false;

  hero.ward -= weapon.wardCost || 22;
  hero.specialCooldown = weapon.specialCooldown || 2.8;
  hero.swingDuration = 0.32;
  hero.swingTimer = 0.32;

  const centerX =
    weapon.attackStyle === 'tri_bolt'
      ? hero.x + Math.max(-5.5, Math.min(5.5, aimPoint.x - hero.x))
      : hero.x + Math.sin(Math.atan2(aimPoint.x - hero.x, aimPoint.z - hero.z)) * 1.4;
  const centerZ =
    weapon.attackStyle === 'tri_bolt'
      ? hero.z + Math.max(-4.5, Math.min(4.5, aimPoint.z - hero.z))
      : hero.z + Math.cos(Math.atan2(aimPoint.x - hero.x, aimPoint.z - hero.z)) * 1.4;
  const blastRadius = weapon.attackStyle === 'wave_cleave' ? 4.2 : 3.4;

  vfx.spawnShockwaveRing(centerX, centerZ, blastRadius, weapon.bladeHex, 0.44);
  vfx.spawnHitSparks(centerX, 0.6, centerZ, weapon.glowHex, 16);
  audio.playSpecialNova();

  for (const m of monsters) {
    if (!m.alive) continue;
    const dx = m.x - centerX;
    const dz = m.z - centerZ;
    const dist = Math.hypot(dx, dz);
    if (dist <= blastRadius + m.radius) {
      const dmg = Math.round(hero.stats.attackPower * 1.62);
      if (weapon.attackStyle === 'vortex_chain') {
        vfx.spawnChainLightningBolt(hero.x, hero.z, m.x, m.z, 0x4df2ff);
      }
      applyDamageToMonster({
        monster: m,
        damage: dmg,
        isCrit: true,
        knockX: dist > 0.01 ? (dx / dist) * 4.8 : 0,
        knockZ: dist > 0.01 ? (dz / dist) * 4.8 : 0,
        vfx,
        audio,
        cameraRig,
        onMonsterKilled,
        tag: weapon.attackStyle === 'tri_bolt' ? 'SHATTER!' : 'NOVA!',
      });
    }
  }
  return true;
}

export function quaffSunVialFlask(hero, vfx, audio) {
  if (!hero.alive) return false;
  let usedBagIndex = -1;
  if (hero.vials <= 0) {
    usedBagIndex = hero.backpack.findIndex((it) => it && it.id === 'ruby_sun_vial');
    if (usedBagIndex === -1) return false;
  }
  if (hero.hp >= hero.maxHp && hero.ward >= hero.maxWard) return false;

  if (usedBagIndex >= 0) hero.backpack.splice(usedBagIndex, 1);
  else hero.vials -= 1;

  const healed = Math.min(65, hero.maxHp - hero.hp);
  hero.hp = Math.min(hero.maxHp, hero.hp + 65);
  hero.ward = Math.min(hero.maxWard, hero.ward + 35);
  vfx.spawnShockwaveRing(hero.x, hero.z, 1.8, 0x3bf59d, 0.35);
  vfx.spawnFloatingDamageText(hero.x, 1.95, hero.z, `+${Math.max(15, healed)} HP`, 'dmg-heal');
  audio.playPotionChime();
  return true;
}
