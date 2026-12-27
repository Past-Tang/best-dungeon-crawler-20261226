// Monster movement, flanking, crimson ground-slam telegraphs, mortar orbs, 3-phase Colossus boss logic, and damage resolution.
import { applyDamageToHero } from './hero-combat-controller.js';
import { addCameraHitShake } from './isometric-camera-rig.js';
import { spawnMonsterInstance } from './monster-bestiary.js';

export function applyDamageToMonster(params) {
  const {
    monster,
    damage,
    isCrit,
    knockX = 0,
    knockZ = 0,
    vfx,
    audio,
    cameraRig,
    onMonsterKilled,
    tag = '',
    popStyle = '',
  } = params;
  if (!monster || !monster.alive) return;

  const exposeMult = monster.exposedTimer > 0 ? 1.25 : 1.0;
  const finalDamage = Math.round(damage * exposeMult);
  monster.hp = Math.max(0, monster.hp - finalDamage);
  monster.hitFlashTimer = 0.055;
  const resist = monster.isBoss ? 0.15 : monster.isElite ? 0.45 : 1.0;
  monster.knockVx += knockX * resist;
  monster.knockVz += knockZ * resist;

  const suffix = tag || (monster.exposedTimer > 0 ? 'EXPOSED!' : '');
  const text = suffix ? `-${finalDamage} ${suffix}` : `-${finalDamage}`;
  const cssClass = popStyle || (isCrit ? 'dmg-crit' : '');
  vfx.spawnFloatingDamageText(monster.x, monster.hpBarHeight + 0.18, monster.z, text, cssClass);
  vfx.spawnHitSparks(monster.x, 0.95, monster.z, isCrit ? 0xffcc3b : monster.accentHex, isCrit ? 11 : 6);
  audio.playMonsterHit(isCrit);
  addCameraHitShake(cameraRig, isCrit ? 0.24 : 0.12);
  vfx.triggerHitStop(isCrit ? 0.045 : 0.022);

  if (monster.hp <= 0) {
    monster.alive = false;
    vfx.spawnShockwaveRing(monster.x, monster.z, monster.isBoss ? 3.8 : 1.35, monster.accentHex, 0.38);
    vfx.spawnHitSparks(monster.x, 0.85, monster.z, monster.accentHex, monster.isBoss ? 28 : 14);
    if (onMonsterKilled) onMonsterKilled(monster);
  }
}

function updateMonsterHitFlash(monster, dt) {
  if (monster.hitFlashTimer > 0) {
    monster.hitFlashTimer = Math.max(0, monster.hitFlashTimer - dt);
    const active = monster.hitFlashTimer > 0;
    for (const mat of monster.rig.hitMaterials) {
      if (!mat.emissive) continue;
      if (active) {
        if (mat.userData.origEmissive === undefined) {
          mat.userData.origEmissive = mat.emissive.getHex();
          mat.userData.origIntensity = mat.emissiveIntensity;
        }
        mat.emissive.setHex(0xff9d3b);
        mat.emissiveIntensity = 0.42;
      } else if (mat.userData.origEmissive !== undefined) {
        mat.emissive.setHex(mat.userData.origEmissive);
        mat.emissiveIntensity = mat.userData.origIntensity;
      }
    }
  }
}

export function updateColossusBossPhases(boss, context) {
  const { hero, monsters, scene, vfx, audio, dt, simTime, onPhaseLootDrop } = context;
  const hpRatio = boss.hp / boss.maxHp;
  if (hpRatio < 0.38) boss.phase = 3;
  else if (hpRatio < 0.72) boss.phase = 2;
  else boss.phase = 1;

  if (boss.phase >= 2 && !boss.droppedPhaseLoot && onPhaseLootDrop) {
    boss.droppedPhaseLoot = true;
    onPhaseLootDrop(boss);
  }

  if (boss.rig.bossAura) {
    boss.rig.bossAura.rotation.z = simTime * 1.1;
  }

  if (boss.windupTimer > 0) {
    boss.windupTimer -= dt;
    boss.rig.weaponPivot.rotation.x = -0.95;
    if (boss.windupTimer <= 0) {
      boss.rig.weaponPivot.rotation.x = 0.55;
      if (boss.windupKind === 'colossus_slam') {
        const slamR = 3.6;
        vfx.spawnShockwaveRing(boss.targetX, boss.targetZ, slamR, 0xffaa2b, 0.55);
        vfx.spawnHitSparks(boss.targetX, 0.4, boss.targetZ, 0xff5436, 20);
        audio.playBossBellSlam();
        if (Math.hypot(hero.x - boss.targetX, hero.z - boss.targetZ) <= slamR) {
          applyDamageToHero(hero, boss.damage, vfx, audio);
        }
        // Phase 2+ radial astral orbs
        if (boss.phase >= 2) {
          const orbCount = boss.phase === 3 ? 8 : 6;
          for (let i = 0; i < orbCount; i += 1) {
            const ang = (i / orbCount) * Math.PI * 2 + simTime * 0.4;
            vfx.spawnEnemyProjectile({
              x: boss.x + Math.sin(ang) * 1.1,
              z: boss.z + Math.cos(ang) * 1.1,
              vx: Math.sin(ang) * 6.4,
              vz: Math.cos(ang) * 6.4,
              damage: 20,
              colorHex: 0xd975ff,
              radius: 0.36,
              ttl: 2.3,
            });
          }
        }
        // Phase 3 minion summon if fewer than 3 guards alive
        if (boss.phase === 3 && monsters.filter((m) => m.alive && !m.isBoss).length < 2) {
          monsters.push(spawnMonsterInstance(scene, 'ember_hound', boss.x - 2.6, boss.z + 1.2, 3));
        }
      }
      boss.actionTimer = boss.phase === 3 ? 1.45 : 1.95;
    }
    return;
  }

  boss.rig.weaponPivot.rotation.x *= 0.85;
  const dx = hero.x - boss.x;
  const dz = hero.z - boss.z;
  const dist = Math.hypot(dx, dz) || 1;
  boss.facing = Math.atan2(dx, dz);

  if (dist > 2.5) {
    boss.x += (dx / dist) * boss.speed * dt;
    boss.z += (dz / dist) * boss.speed * dt;
  }

  boss.actionTimer -= dt;
  if (boss.actionTimer <= 0) {
    boss.windupKind = 'colossus_slam';
    boss.windupDuration = 0.92;
    boss.windupTimer = 0.92;
    boss.targetX = boss.x + (dx / dist) * Math.min(1.4, dist * 0.5);
    boss.targetZ = boss.z + (dz / dist) * Math.min(1.4, dist * 0.5);
    vfx.spawnTelegraphCircle(boss.targetX, boss.targetZ, 3.6, 0.92, 0xff9e2c);
  }
}

export function updateMonstersAndTelegraphs(context) {
  const { monsters, hero, room, scene, vfx, audio, dt, simTime, onPhaseLootDrop } = context;

  for (let i = 0; i < monsters.length; i += 1) {
    const m = monsters[i];
    if (!m.alive) continue;

    updateMonsterHitFlash(m, dt);
    if (m.exposedTimer > 0) m.exposedTimer = Math.max(0, m.exposedTimer - dt);

    // Apply decaying knockback impulse
    m.x += m.knockVx * dt;
    m.z += m.knockVz * dt;
    m.knockVx *= Math.pow(0.04, dt);
    m.knockVz *= Math.pow(0.04, dt);

    if (m.isBoss) {
      updateColossusBossPhases(m, { hero, monsters, scene, vfx, audio, dt, simTime, onPhaseLootDrop });
    } else if (m.windupTimer > 0) {
      m.windupTimer -= dt;
      if (m.rig.weaponPivot) m.rig.weaponPivot.rotation.x = -0.85;
      if (m.windupTimer <= 0) {
        if (m.rig.weaponPivot) m.rig.weaponPivot.rotation.x = 0.55;
        if (m.windupKind === 'gargoyle_slam') {
          vfx.spawnShockwaveRing(m.targetX, m.targetZ, 2.35, 0xff3b5c, 0.42);
          vfx.spawnHitSparks(m.targetX, 0.3, m.targetZ, 0xff5a7a, 14);
          audio.playBossBellSlam();
          if (Math.hypot(hero.x - m.targetX, hero.z - m.targetZ) <= 2.35) {
            applyDamageToHero(hero, m.damage, vfx, audio);
          }
        } else if (m.windupKind === 'lich_volley') {
          const baseAng = Math.atan2(m.targetX - m.x, m.targetZ - m.z);
          for (const spread of [-0.22, 0, 0.22]) {
            const ang = baseAng + spread;
            vfx.spawnEnemyProjectile({
              x: m.x + Math.sin(ang) * 0.5,
              z: m.z + Math.cos(ang) * 0.5,
              vx: Math.sin(ang) * 7.2,
              vz: Math.cos(ang) * 7.2,
              damage: m.damage,
              colorHex: 0xd975ff,
              radius: 0.36,
              ttl: 1.9,
            });
          }
        } else if (m.windupKind === 'slime_mortar') {
          const dx = m.targetX - m.x;
          const dz = m.targetZ - m.z;
          const len = Math.hypot(dx, dz) || 1;
          vfx.spawnEnemyProjectile({
            x: m.x,
            z: m.z,
            vx: (dx / len) * 6.8,
            vz: (dz / len) * 6.8,
            damage: m.damage,
            colorHex: 0x25f58e,
            radius: 0.34,
            ttl: 1.65,
          });
        } else if (m.windupKind === 'hound_pounce') {
          const dx = m.targetX - m.x;
          const dz = m.targetZ - m.z;
          const len = Math.hypot(dx, dz) || 1;
          m.knockVx = (dx / len) * 11.5;
          m.knockVz = (dz / len) * 11.5;
          if (Math.hypot(hero.x - m.x, hero.z - m.z) <= 1.85) {
            applyDamageToHero(hero, m.damage, vfx, audio);
          }
        } else {
          // Marauder bronze cleaver slash
          if (Math.hypot(hero.x - m.x, hero.z - m.z) <= m.attackRange + 0.45) {
            applyDamageToHero(hero, m.damage, vfx, audio);
          }
        }
        m.actionTimer = m.cooldown;
      }
    } else {
      if (m.rig.weaponPivot) m.rig.weaponPivot.rotation.x *= 0.85;
      const dx = hero.x - m.x;
      const dz = hero.z - m.z;
      const dist = Math.hypot(dx, dz) || 1;
      m.facing = Math.atan2(dx, dz);

      const desiredStop = m.kind === 'arcane_lich' ? 4.8 : m.kind === 'plague_slime' ? 3.5 : m.attackRange * 0.82;
      if (dist > desiredStop) {
        const flank = m.kind === 'ember_hound' ? Math.sin(simTime * 2.2 + i) * 0.45 : 0;
        const moveX = dx / dist - (dz / dist) * flank;
        const moveZ = dz / dist + (dx / dist) * flank;
        m.x += moveX * m.speed * dt;
        m.z += moveZ * m.speed * dt;
      }

      m.actionTimer -= dt;
      if (m.actionTimer <= 0 && dist <= m.attackRange + 0.6) {
        if (m.kind === 'obsidian_gargoyle') {
          m.windupKind = 'gargoyle_slam';
          m.windupDuration = 0.82;
          m.windupTimer = 0.82;
          m.targetX = hero.x;
          m.targetZ = hero.z;
          vfx.spawnTelegraphCircle(m.targetX, m.targetZ, 2.35, 0.82, 0xff3b5c);
        } else if (m.kind === 'arcane_lich') {
          m.windupKind = 'lich_volley';
          m.windupDuration = 0.6;
          m.windupTimer = 0.6;
          m.targetX = hero.x;
          m.targetZ = hero.z;
          vfx.spawnTelegraphCircle(m.x, m.z, 1.05, 0.6, 0xd478ff);
        } else if (m.kind === 'plague_slime') {
          m.windupKind = 'slime_mortar';
          m.windupDuration = 0.55;
          m.windupTimer = 0.55;
          m.targetX = hero.x;
          m.targetZ = hero.z;
          vfx.spawnTelegraphCircle(m.targetX, m.targetZ, 1.15, 0.55, 0x25f58e);
        } else if (m.kind === 'ember_hound') {
          m.windupKind = 'hound_pounce';
          m.windupDuration = 0.45;
          m.windupTimer = 0.45;
          m.targetX = hero.x;
          m.targetZ = hero.z;
          vfx.spawnTelegraphCircle(m.targetX, m.targetZ, 1.1, 0.45, 0xff772e);
        } else {
          m.windupKind = 'cleaver_swing';
          m.windupDuration = 0.38;
          m.windupTimer = 0.38;
        }
      }
    }

    // Soft monster-to-monster separation so silhouettes never stack on top of one another!
    for (let j = i + 1; j < monsters.length; j += 1) {
      const other = monsters[j];
      if (!other.alive) continue;
      const sx = m.x - other.x;
      const sz = m.z - other.z;
      const sDist = Math.hypot(sx, sz) || 0.01;
      const minSep = m.radius + other.radius + 0.32;
      if (sDist < minSep) {
        const push = (minSep - sDist) * 0.5;
        if (!m.isBoss) {
          m.x += (sx / sDist) * push;
          m.z += (sz / sDist) * push;
        }
        if (!other.isBoss) {
          other.x -= (sx / sDist) * push;
          other.z -= (sz / sDist) * push;
        }
      }
    }

    // Keep inside room bounds
    const maxX = room.halfW - m.radius - 0.35;
    const maxZ = room.halfD - m.radius - 0.35;
    m.x = Math.max(-maxX, Math.min(maxX, m.x));
    m.z = Math.max(-maxZ, Math.min(maxZ, m.z));

    m.rig.root.position.set(m.x, 0, m.z);
    m.rig.body.rotation.y = m.facing;
    if (m.kind === 'plague_slime') {
      const hop = Math.abs(Math.sin(simTime * 5.2 + i));
      m.rig.body.position.y = hop * 0.22;
      m.rig.body.scale.set(1 + (0.5 - hop) * 0.14, 0.92 + hop * 0.18, 1 + (0.5 - hop) * 0.14);
    } else {
      m.rig.body.position.y = Math.abs(Math.sin(simTime * 7.5 + i)) * 0.06;
    }
  }
}
