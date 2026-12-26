// 3D melee cleave arcs, chain-lightning bolts, staff projectiles, danger telegraphs, floating damage numbers, and WebAudio synth.
import * as THREE from '../vendor/three.min.js';
import { applyDamageToMonster } from './monster-ai-director.js';
import { applyDamageToHero } from './hero-combat-controller.js';
import { getRadialGlowTexture } from './procedural-dungeon-textures.js';

export function createCombatVfxManager(scene, rng) {
  const root = new THREE.Group();
  scene.add(root);

  const slashArcs = [];
  const chainBolts = [];
  const heroProjectiles = [];
  const enemyProjectiles = [];
  const telegraphCircles = [];
  const shockwaveRings = [];
  const dashGhosts = [];
  const fireZones = [];
  const sparks = [];
  const floatingTexts = [];
  let hitStopTimer = 0;

  function buildTaperedArcGeometry(arcRad, range, minInnerRatio, maxInnerRatio, segments = 32) {
    const positions = [];
    const indices = [];
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const theta = -arcRad * 0.5 + arcRad * t;
      // Taper smoothly from sharp trailing tail to broad blazing leading edge
      const taper = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92);
      const innerR = range * (maxInnerRatio - (maxInnerRatio - minInnerRatio) * taper);
      const outerR = range * (0.9 + 0.12 * taper);
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      positions.push(c * innerR, 0, s * innerR);
      positions.push(c * outerR, 0.04 * taper, s * outerR);
      if (i < segments) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  function triggerHitStop(duration = 0.035) {
    hitStopTimer = Math.max(hitStopTimer, duration);
  }

  function consumeHitStop(dt) {
    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - dt);
      return true;
    }
    return false;
  }

  function spawnMeleeSlashArc({ x, z, aimAngle, arcRad, range, primaryHex, secondaryHex, comboDir = 1 }) {
    const group = new THREE.Group();
    group.position.set(x, 0.84, z);
    // Custom tapered geom has theta=0 along +X; rotating around +Y by (aimAngle - PI/2) maps +X to (sin(aimAngle), 0, cos(aimAngle))
    group.rotation.y = aimAngle - Math.PI / 2;
    if (comboDir < 0) group.scale.z = -1;

    const isFullSpin = arcRad >= 6.0;
    const outerMat = new THREE.MeshBasicMaterial({
      color: primaryHex,
      transparent: true,
      opacity: isFullSpin ? 0.58 : 0.82,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: secondaryHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const bodyGeom = buildTaperedArcGeometry(
      isFullSpin ? Math.PI * 1.72 : arcRad,
      range,
      isFullSpin ? 0.72 : 0.58,
      0.95,
      34,
    );
    const outerArc = new THREE.Mesh(bodyGeom, outerMat);

    const rimGeom = buildTaperedArcGeometry(
      isFullSpin ? Math.PI * 1.72 : arcRad * 0.96,
      range * 1.02,
      0.88,
      0.98,
      34,
    );
    const innerEdge = new THREE.Mesh(rimGeom, coreMat);
    innerEdge.position.y = 0.025;

    group.add(outerArc, innerEdge);
    root.add(group);
    slashArcs.push({ group, outerMat, coreMat, isFullSpin, age: 0, ttl: 0.25 });
  }

  function spawnIgnitedFireZone(x, z, radius = 2.0, duration = 4.2) {
    const group = new THREE.Group();
    group.position.set(x, 0.03, z);

    const glowTex = getRadialGlowTexture('rgba(255, 138, 24, 0.65)', 'rgba(210, 48, 12, 0.22)');
    const poolMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowDisc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.25, radius * 2.25), poolMat);
    glowDisc.rotation.x = -Math.PI / 2;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff8c24,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const scorchRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.86, radius * 0.96, 32), ringMat);
    scorchRing.rotation.x = -Math.PI / 2;
    scorchRing.position.y = 0.01;
    group.add(glowDisc, scorchRing);

    // Broken ceramic oil-urn shards + 10 multi-height dancing flame tongues
    const shardMat = new THREE.MeshStandardMaterial({ color: 0x8f2418, roughness: 0.4 });
    for (let s = 0; s < 5; s += 1) {
      const ang = s * 1.25;
      const shard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.14), shardMat);
      shard.position.set(Math.cos(ang) * radius * 0.45, 0.04, Math.sin(ang) * radius * 0.45);
      shard.rotation.y = ang;
      group.add(shard);
    }

    const flames = [];
    const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xff6e18, transparent: true, opacity: 0.88 });
    const flameCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe678 });
    for (let i = 0; i < 10; i += 1) {
      const ang = (i / 10) * Math.PI * 2 + (i % 2) * 0.25;
      const dist = i < 2 ? i * 0.22 : radius * (0.34 + (i % 3) * 0.18);
      const h = 0.48 + (i % 3) * 0.22;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.14 + (i % 2) * 0.05, h, 7),
        i % 3 === 0 ? flameCoreMat : flameOuterMat,
      );
      cone.position.set(Math.cos(ang) * dist, h * 0.48, Math.sin(ang) * dist);
      group.add(cone);
      flames.push({ cone, phase: i * 0.92 });
    }

    const fireLight = new THREE.PointLight(0xff8c24, 5.4, 8.8, 1.6);
    fireLight.position.set(0, 0.9, 0);
    group.add(fireLight);

    root.add(group);
    fireZones.push({ x, z, radius, group, ringMat: poolMat, flames, fireLight, age: 0, ttl: duration, tickAcc: 0.45 });
  }

  function spawnChainLightningBolt(x1, z1, x2, z2, colorHex = 0x38efff) {
    const group = new THREE.Group();
    const segments = 5;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
    });

    let px = x1;
    let pz = z1;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const perpX = -dz;
    const perpZ = dx;
    const pLen = Math.hypot(perpX, perpZ) || 1;

    for (let i = 1; i <= segments; i += 1) {
      const t = i / segments;
      const jitter = i < segments ? rng.range(-0.38, 0.38) : 0;
      const nx = x1 + dx * t + (perpX / pLen) * jitter;
      const nz = z1 + dz * t + (perpZ / pLen) * jitter;
      const segDx = nx - px;
      const segDz = nz - pz;
      const segLen = Math.hypot(segDx, segDz) || 0.05;

      const boltSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, segLen, 6), mat);
      boltSeg.position.set((px + nx) * 0.5, 0.95, (pz + nz) * 0.5);
      boltSeg.rotation.z = Math.PI / 2;
      boltSeg.rotation.y = -Math.atan2(segDz, segDx);
      group.add(boltSeg);
      px = nx;
      pz = nz;
    }

    root.add(group);
    chainBolts.push({ group, mat, age: 0, ttl: 0.26 });
  }

  function spawnHeroProjectile(spec) {
    const group = new THREE.Group();
    group.position.set(spec.x, 0.9, spec.z);
    const yaw = Math.atan2(spec.vx, spec.vz);
    group.rotation.y = yaw;

    if (spec.kind === 'solar_wave') {
      const wave = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 1.15, 18, 1, -1.1, 2.2),
        new THREE.MeshBasicMaterial({
          color: spec.colorHex,
          transparent: true,
          opacity: 0.94,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
      );
      wave.rotation.x = -Math.PI / 2;
      wave.rotation.z = -Math.PI / 2;
      group.add(wave);
    } else {
      const head = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.3, 0),
        new THREE.MeshBasicMaterial({ color: spec.colorHex }),
      );
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.42, 16),
        new THREE.MeshBasicMaterial({
          color: spec.accentHex || 0xd182ff,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        }),
      );
      halo.rotation.x = -Math.PI / 2;
      const tail = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 1.15, 8),
        new THREE.MeshBasicMaterial({
          color: spec.accentHex || 0xc67dff,
          transparent: true,
          opacity: 0.82,
        }),
      );
      tail.rotation.x = -Math.PI / 2;
      tail.position.z = -0.58;
      group.add(head, halo, tail);
    }

    root.add(group);
    heroProjectiles.push({
      ...spec,
      group,
      age: 0,
      pierceLeft: spec.pierce || 1,
      hitSet: new Set(),
    });
  }

  function spawnEnemyProjectile(spec) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(spec.radius * 0.72, 10, 8),
      new THREE.MeshBasicMaterial({ color: spec.colorHex }),
    );
    orb.position.set(spec.x, 0.82, spec.z);
    root.add(orb);
    enemyProjectiles.push({ ...spec, mesh: orb, age: 0 });
  }

  function spawnTelegraphCircle(x, z, radius, duration, colorHex = 0xff3b5c) {
    const group = new THREE.Group();
    group.position.set(x, 0.032, z);

    const rimMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const rim = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.1, radius - 0.14), radius, 36), rimMat);
    rim.rotation.x = -Math.PI / 2;

    const fillMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    });
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.scale.setScalar(0.15);

    group.add(rim, fill);
    root.add(group);
    telegraphCircles.push({ group, fill, rimMat, fillMat, age: 0, ttl: duration });
  }

  function spawnShockwaveRing(x, z, maxRadius, colorHex = 0xffba38, ttl = 0.4) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 1.0, 36), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.12, z);
    ring.scale.setScalar(0.25);
    root.add(ring);
    shockwaveRings.push({ ring, mat, maxRadius, age: 0, ttl });
  }

  function spawnDashAfterimage(x, z, colorHex = 0x38efff) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ghost = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.45, 10), mat);
    ghost.position.set(x, 0.75, z);
    root.add(ghost);
    dashGhosts.push({ mesh: ghost, mat, age: 0, ttl: 0.28 });
  }

  function spawnHitSparks(x, y, z, colorHex = 0xffcf4d, count = 8) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i += 1) {
      const ang = rng.range(0, Math.PI * 2);
      const spd = rng.range(2.2, 6.2);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), mat);
      cube.position.set(x, y, z);
      root.add(cube);
      sparks.push({
        mesh: cube,
        vx: Math.sin(ang) * spd,
        vy: rng.range(2.4, 5.4),
        vz: Math.cos(ang) * spd,
        age: 0,
        ttl: rng.range(0.22, 0.42),
      });
    }
  }

  function spawnFloatingDamageText(x, y, z, text, cssClass = '') {
    floatingTexts.push({
      x: x + rng.range(-0.22, 0.22),
      y,
      z,
      vy: 1.55,
      text,
      cssClass,
      age: 0,
      ttl: 0.78,
    });
  }

  function updateVfxAndProjectiles({ dt, monsters, hero, room, audio, cameraRig, onMonsterKilled }) {
    for (let i = slashArcs.length - 1; i >= 0; i -= 1) {
      const s = slashArcs[i];
      s.age += dt;
      const t = s.age / s.ttl;
      if (t >= 1) {
        root.remove(s.group);
        slashArcs.splice(i, 1);
      } else {
        s.outerMat.opacity = (1 - t) * (s.isFullSpin ? 0.46 : 0.74);
        s.coreMat.opacity = (1 - t) * (s.isFullSpin ? 0.78 : 0.92);
        s.group.scale.setScalar(1 + t * 0.08);
      }
    }

    for (let i = chainBolts.length - 1; i >= 0; i -= 1) {
      const b = chainBolts[i];
      b.age += dt;
      if (b.age >= b.ttl) {
        root.remove(b.group);
        chainBolts.splice(i, 1);
      } else {
        b.mat.opacity = 1 - b.age / b.ttl;
      }
    }

    for (let i = heroProjectiles.length - 1; i >= 0; i -= 1) {
      const p = heroProjectiles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.group.position.set(p.x, 0.9, p.z);

      let expired = p.age >= p.ttl || Math.abs(p.x) > room.halfW || Math.abs(p.z) > room.halfD;
      if (!expired) {
        for (const m of monsters) {
          if (!m.alive || p.hitSet.has(m.id)) continue;
          if (Math.hypot(m.x - p.x, m.z - p.z) <= p.radius + m.radius) {
            p.hitSet.add(m.id);
            const isCrit = rng.chance(p.critChance || 0.2);
            const dmg = Math.round(p.damage * (isCrit ? p.critMultiplier || 1.65 : 1));
            const spd = Math.hypot(p.vx, p.vz) || 1;
            applyDamageToMonster({
              monster: m,
              damage: dmg,
              isCrit,
              knockX: (p.vx / spd) * p.knockback,
              knockZ: (p.vz / spd) * p.knockback,
              vfx: api,
              audio,
              cameraRig,
              onMonsterKilled,
              tag: isCrit ? 'CRIT!' : '',
            });
            p.pierceLeft -= 1;
            if (p.pierceLeft <= 0) {
              expired = true;
              break;
            }
          }
        }
      }
      if (expired) {
        root.remove(p.group);
        heroProjectiles.splice(i, 1);
      }
    }

    for (let i = enemyProjectiles.length - 1; i >= 0; i -= 1) {
      const ep = enemyProjectiles[i];
      ep.age += dt;
      ep.x += ep.vx * dt;
      ep.z += ep.vz * dt;
      ep.mesh.position.set(ep.x, 0.82, ep.z);

      let remove = ep.age >= ep.ttl || Math.abs(ep.x) > room.halfW || Math.abs(ep.z) > room.halfD;
      if (!remove && hero.alive && Math.hypot(hero.x - ep.x, hero.z - ep.z) <= ep.radius + hero.radius) {
        applyDamageToHero(hero, ep.damage, api, audio);
        remove = true;
      }
      if (remove) {
        root.remove(ep.mesh);
        enemyProjectiles.splice(i, 1);
      }
    }

    for (let i = telegraphCircles.length - 1; i >= 0; i -= 1) {
      const tc = telegraphCircles[i];
      tc.age += dt;
      const t = Math.min(1, tc.age / tc.ttl);
      if (tc.age >= tc.ttl) {
        root.remove(tc.group);
        telegraphCircles.splice(i, 1);
      } else {
        tc.fill.scale.setScalar(0.15 + t * 0.85);
        tc.fillMat.opacity = 0.18 + t * 0.26;
      }
    }

    for (let i = shockwaveRings.length - 1; i >= 0; i -= 1) {
      const sw = shockwaveRings[i];
      sw.age += dt;
      const t = sw.age / sw.ttl;
      if (t >= 1) {
        root.remove(sw.ring);
        shockwaveRings.splice(i, 1);
      } else {
        sw.ring.scale.setScalar(0.3 + t * sw.maxRadius);
        sw.mat.opacity = (1 - t) * 0.92;
      }
    }

    for (let i = dashGhosts.length - 1; i >= 0; i -= 1) {
      const g = dashGhosts[i];
      g.age += dt;
      if (g.age >= g.ttl) {
        root.remove(g.mesh);
        dashGhosts.splice(i, 1);
      } else {
        g.mat.opacity = (1 - g.age / g.ttl) * 0.52;
      }
    }

    for (let i = fireZones.length - 1; i >= 0; i -= 1) {
      const fz = fireZones[i];
      fz.age += dt;
      if (fz.age >= fz.ttl) {
        root.remove(fz.group);
        fireZones.splice(i, 1);
        continue;
      }
      const fade = Math.min(1, (fz.ttl - fz.age) * 1.4);
      fz.ringMat.opacity = 0.78 * fade;
      fz.fireLight.intensity = 5.0 * fade * (1 + Math.sin(fz.age * 14) * 0.14);
      for (const fl of fz.flames) {
        fl.cone.scale.y = 0.82 + Math.sin(fz.age * 15 + fl.phase) * 0.28;
      }
      fz.tickAcc += dt;
      if (fz.tickAcc >= 0.55) {
        fz.tickAcc = 0;
        for (const m of monsters) {
          if (!m.alive) continue;
          if (Math.hypot(m.x - fz.x, m.z - fz.z) <= fz.radius + m.radius) {
            m.exposedTimer = 3.6;
            applyDamageToMonster({
              monster: m,
              damage: 18,
              isCrit: false,
              vfx: api,
              audio,
              cameraRig,
              onMonsterKilled,
              tag: 'BURN!',
              popStyle: 'dmg-crit',
            });
          }
        }
      }
    }

    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const sp = sparks[i];
      sp.age += dt;
      if (sp.age >= sp.ttl) {
        root.remove(sp.mesh);
        sparks.splice(i, 1);
      } else {
        sp.vy -= 12 * dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y = Math.max(0.05, sp.mesh.position.y + sp.vy * dt);
        sp.mesh.position.z += sp.vz * dt;
      }
    }

    for (let i = floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = floatingTexts[i];
      ft.age += dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.92;
      if (ft.age >= ft.ttl) floatingTexts.splice(i, 1);
    }
  }

  function clearTransientRoomVfx() {
    while (root.children.length > 0) root.remove(root.children[0]);
    slashArcs.length = 0;
    chainBolts.length = 0;
    heroProjectiles.length = 0;
    enemyProjectiles.length = 0;
    telegraphCircles.length = 0;
    shockwaveRings.length = 0;
    dashGhosts.length = 0;
    fireZones.length = 0;
    sparks.length = 0;
    floatingTexts.length = 0;
  }

  const api = {
    rng,
    floatingTexts,
    triggerHitStop,
    consumeHitStop,
    spawnMeleeSlashArc,
    spawnIgnitedFireZone,
    spawnChainLightningBolt,
    spawnHeroProjectile,
    spawnEnemyProjectile,
    spawnTelegraphCircle,
    spawnShockwaveRing,
    spawnDashAfterimage,
    spawnHitSparks,
    spawnFloatingDamageText,
    updateVfxAndProjectiles,
    clearTransientRoomVfx,
  };
  return api;
}

export function createDungeonAudioSynth() {
  let ctx = null;
  let muted = false;

  function ensureAudio() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) {
        try {
          ctx = new AudioCtor();
        } catch {
          ctx = null;
        }
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.12) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    unlockOnGesture: () => { ensureAudio(); },
    toggleMute: () => {
      muted = !muted;
      return muted;
    },
    playSwordSwing: (style) => {
      if (style === 'vortex_chain') tone(520, 190, 0.16, 'sawtooth', 0.09);
      else tone(310, 110, 0.14, 'triangle', 0.11);
    },
    playSpellVolley: () => {
      tone(680, 1120, 0.14, 'sine', 0.09);
    },
    playMonsterHit: (isCrit) => {
      tone(isCrit ? 240 : 165, 65, isCrit ? 0.16 : 0.1, 'square', isCrit ? 0.13 : 0.08);
    },
    playSpecialNova: () => {
      tone(220, 740, 0.28, 'sawtooth', 0.12);
    },
    playDashWhoosh: () => {
      tone(380, 140, 0.12, 'sine', 0.08);
    },
    playPotionChime: () => {
      tone(520, 880, 0.22, 'sine', 0.1);
    },
    playLootChime: () => {
      tone(640, 1040, 0.2, 'triangle', 0.1);
    },
    playShieldBlock: () => {
      tone(480, 260, 0.1, 'square', 0.09);
    },
    playBarrelSmash: () => {
      tone(150, 52, 0.15, 'sawtooth', 0.1);
    },
    playHeroHurt: () => {
      tone(190, 75, 0.18, 'sawtooth', 0.12);
    },
    playBossBellSlam: () => {
      tone(145, 48, 0.42, 'triangle', 0.16);
    },
    playDoorUnseal: () => {
      tone(440, 780, 0.3, 'triangle', 0.11);
    },
  };
}
