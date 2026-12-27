// High-contrast sculpted 3D monster rigs designed to read at a glance at 1280x800, 768x480, and 256x160:
// Crypt Bone-Knights (crowned horned skull, crimson cape, kite shield, cyan undead glow), Alchemical Mire-Slimes,
// Clockwork Cinder-Stalkers, Magma-Bronze Gargoyle Executioners, Arcane Lich-Priests, and Vaelgor Brass Bell-Colossus.
import * as THREE from '../vendor/three.min.js';
import { createContactShadowDisc, enableShadowRecursive } from './torchlight-room-builder.js';

export const MONSTER_ARCHETYPES = {
  cinder_marauder: { kind: 'cinder_marauder', name: 'Crypt Bone-Knight', maxHp: 82, damage: 16, speed: 3.1, radius: 0.5, attackRange: 1.5, cooldown: 1.35, hpBarHeight: 2.15, accentHex: 0x5cf2ff },
  ember_hound: { kind: 'ember_hound', name: 'Clockwork Cinder-Stalker', maxHp: 64, damage: 15, speed: 4.35, radius: 0.48, attackRange: 2.35, cooldown: 1.45, hpBarHeight: 1.55, accentHex: 0xff7a29 },
  plague_slime: { kind: 'plague_slime', name: 'Alchemical Mire-Slime', maxHp: 88, damage: 17, speed: 2.35, radius: 0.6, attackRange: 5.8, cooldown: 1.9, hpBarHeight: 1.72, accentHex: 0x28fa92 },
  arcane_lich: { kind: 'arcane_lich', name: 'Arcane Lich-Priest', maxHp: 105, damage: 21, speed: 2.45, radius: 0.52, attackRange: 7.2, cooldown: 1.85, hpBarHeight: 2.32, accentHex: 0xd478ff },
  obsidian_gargoyle: { kind: 'obsidian_gargoyle', name: 'Crimson Gargoyle Executioner', isElite: true, maxHp: 185, damage: 26, speed: 2.68, radius: 0.72, attackRange: 2.75, cooldown: 2.1, hpBarHeight: 2.58, accentHex: 0xff4b2b },
  vaelgor_colossus: { kind: 'vaelgor_colossus', name: 'VAELGOR, THE BRASS BELL-COLOSSUS', isBoss: true, isElite: true, maxHp: 2200, damage: 32, speed: 2.2, radius: 1.3, attackRange: 3.6, cooldown: 2.25, hpBarHeight: 3.95, accentHex: 0xffbe3b },
};

export function createMonsterMeshByKind(kind) {
  if (kind === 'vaelgor_colossus') return createColossusBossRig();

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hitMaterials = [];
  const trackMat = (mat) => {
    hitMaterials.push(mat);
    return mat;
  };

  if (kind === 'cinder_marauder') {
    // Crypt Bone-Knight: angular horned/crowned war-skull (never a round sphere!), broad crimson cape & pauldrons, cyan spectral core, kite shield & broadsword
    const boneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4ebd4, roughness: 0.36, metalness: 0.14 }));
    const crimsonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb81d38, roughness: 0.52, metalness: 0.18 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xebb03c, metalness: 0.82, roughness: 0.24 }));
    const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe4ecfc, metalness: 0.88, roughness: 0.16 }));
    const spectralCyan = new THREE.MeshBasicMaterial({ color: 0x5ef6ff });

    for (const lx of [-0.16, 0.16]) {
      const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.56, 7), steelMat);
      greave.position.set(lx, 0.28, 0);
      body.add(greave);
    }
    const kilt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.42, 10), crimsonMat);
    kilt.position.y = 0.58;
    const ribArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.52, 8), boneMat);
    ribArmor.position.y = 1.0;
    const spectralCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), spectralCyan);
    spectralCore.position.set(0, 1.02, 0.08);
    spectralCore.userData.noShadow = true;

    // Broad sweeping crimson war-cape
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.07), crimsonMat);
    cape.position.set(0, 0.88, -0.24);
    cape.rotation.x = 0.26;

    // Broad crimson-gold spiked pauldrons
    for (const sx of [-0.38, 0.38]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.32), crimsonMat);
      pauldron.position.set(sx, 1.22, 0);
      pauldron.rotation.z = sx < 0 ? 0.22 : -0.22;
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 5), boneMat);
      horn.position.set(sx * 1.18, 1.38, 0);
      horn.rotation.z = sx < 0 ? 0.45 : -0.45;
      body.add(pauldron, horn);
    }

    // Angular faceted skull + jagged golden war-crown + twin swept horns
    const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21, 0), boneMat);
    skull.position.set(0, 1.5, 0.03);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.16, 7), goldMat);
    crown.position.set(0, 1.66, 0.02);
    for (const sx of [-1, 1]) {
      const helmHorn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.44, 6), boneMat);
      helmHorn.position.set(sx * 0.24, 1.78, -0.04);
      helmHorn.rotation.z = -sx * 0.55;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 6), spectralCyan);
      eye.position.set(sx * 0.08, 1.5, 0.2);
      eye.userData.noShadow = true;
      body.add(helmHorn, eye);
    }

    // Tall Heraldic Crimson-and-Gold Kite Shield
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(-0.44, 0.96, 0.18);
    shieldGroup.rotation.y = 0.35;
    const kiteTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.46), crimsonMat);
    kiteTop.position.y = 0.14;
    const kiteTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 4), goldMat);
    kiteTip.rotation.x = Math.PI;
    kiteTip.rotation.y = Math.PI / 4;
    kiteTip.scale.set(0.32, 1, 1);
    kiteTip.position.y = -0.24;
    shieldGroup.add(kiteTop, kiteTip);

    // Wide gleaming silver broadsword
    const swordArm = new THREE.Group();
    swordArm.position.set(0.44, 1.04, 0.14);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.44), goldMat);
    guard.position.set(0, 0.1, 0.18);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.04, 0.22), steelMat);
    blade.position.set(0, 0.54, 0.36);
    blade.rotation.x = 0.48;
    swordArm.add(guard, blade);

    const undeadRim = new THREE.Mesh(
      new THREE.RingGeometry(0.44, 0.56, 20),
      new THREE.MeshBasicMaterial({ color: 0x4ae8ff, transparent: true, opacity: 0.48, side: THREE.DoubleSide }),
    );
    undeadRim.rotation.x = -Math.PI / 2;
    undeadRim.position.y = 0.022;
    undeadRim.userData.noShadow = true;
    root.add(undeadRim);

    body.add(kilt, ribArmor, spectralCore, cape, skull, crown, shieldGroup, swordArm);
    enableShadowRecursive(body, true, true);
    root.add(createContactShadowDisc(0.62, 0.46));
    return { root, body, weaponPivot: swordArm, hitMaterials };
  }

  if (kind === 'ember_hound') {
    // High-contrast Burnished Copper-Gold Clockwork Stalker with blazing magma furnace spine
    const copperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe68432, metalness: 0.76, roughness: 0.24 }));
    const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x343e59, metalness: 0.8, roughness: 0.32 }));
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xffa629 });

    const shoulderHull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.6, 10), copperMat);
    shoulderHull.rotation.x = Math.PI / 2;
    shoulderHull.position.set(0, 0.6, 0.22);
    const hindHull = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.56, 10), copperMat);
    hindHull.rotation.x = Math.PI / 2;
    hindHull.position.set(0, 0.56, -0.28);
    const furnaceCore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.46, 10), lavaMat);
    furnaceCore.rotation.x = Math.PI / 2;
    furnaceCore.position.set(0, 0.58, -0.02);
    furnaceCore.userData.noShadow = true;

    for (const ex of [-0.18, 0.18]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.46, 7), ironMat);
      pipe.rotation.x = -0.45;
      pipe.position.set(ex, 0.92, -0.1);
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 6), lavaMat);
      plume.position.set(ex, 1.14, -0.2);
      plume.userData.noShadow = true;
      body.add(pipe, plume);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.7, 0.58);
    const skull = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.58, 7), copperMat);
    skull.rotation.x = Math.PI / 2;
    const jawGlow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.3), lavaMat);
    jawGlow.position.set(0, -0.08, 0.1);
    jawGlow.userData.noShadow = true;
    headPivot.add(skull, jawGlow);

    for (const lx of [-0.26, 0.26]) {
      for (const lz of [-0.34, 0.34]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.52, 7), ironMat);
        leg.position.set(lx, 0.26, lz);
        body.add(leg);
      }
    }
    body.add(shoulderHull, hindHull, furnaceCore, headPivot);
    enableShadowRecursive(body, true, true);
    root.add(createContactShadowDisc(0.64, 0.45));
    return { root, body, weaponPivot: headPivot, hitMaterials };
  }

  if (kind === 'plague_slime') {
    // Vibrant Translucent Jade-Emerald Mire-Slime with blazing golden-yellow core & bright floor puddle aura ring!
    const gelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1dfa8e,
        emissive: 0x0db85e,
        emissiveIntensity: 0.58,
        transparent: true,
        opacity: 0.8,
        roughness: 0.08,
        metalness: 0.1,
      }),
    );

    const mainDome = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 14), gelMat);
    mainDome.scale.set(1.1, 0.94, 1.08);
    mainDome.position.y = 0.48;
    const puddleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.76, 0.22, 16), gelMat);
    puddleBase.position.y = 0.11;
    body.add(mainDome, puddleBase);

    for (let p = 0; p < 5; p += 1) {
      const ang = (p / 5) * Math.PI * 2 + 0.4;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), gelMat);
      lobe.scale.set(1.1, 0.72, 1.1);
      lobe.position.set(Math.cos(ang) * 0.48, 0.18, Math.sin(ang) * 0.48);
      body.add(lobe);
    }

    const innerGroup = new THREE.Group();
    innerGroup.position.y = 0.5;
    const yellowCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: 0xffe84d }));
    yellowCore.userData.noShadow = true;
    const boneSkull = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.17, 0),
      new THREE.MeshStandardMaterial({ color: 0xf5ecd4, roughness: 0.4 }),
    );
    boneSkull.position.set(-0.14, 0.08, 0.08);
    innerGroup.add(yellowCore, boneSkull);

    const puddleAura = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.82, 24),
      new THREE.MeshBasicMaterial({ color: 0x6dff6e, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    );
    puddleAura.rotation.x = -Math.PI / 2;
    puddleAura.position.y = 0.022;
    puddleAura.userData.noShadow = true;
    root.add(puddleAura);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff88c });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x092418 });
    for (const ex of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
      eye.position.set(ex, 0.58, 0.5);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), pupilMat);
      pupil.position.set(ex, 0.58, 0.56);
      body.add(eye, pupil);
    }

    body.add(innerGroup);
    enableShadowRecursive(body, true, true);
    root.add(createContactShadowDisc(0.76, 0.44));
    return { root, body, weaponPivot: innerGroup, hitMaterials };
  }

  if (kind === 'arcane_lich') {
    // Arcane Lich-Priest: levitating royal-violet & burnished-gold hooded wraith with astral halo & open grimoire tome!
    const robeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7b2cbf, emissive: 0x3b0d75, emissiveIntensity: 0.45, roughness: 0.42 }),
    );
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf5bc42, metalness: 0.84, roughness: 0.22 }));
    const astralMat = new THREE.MeshBasicMaterial({ color: 0x7df5ff });

    const lowerRobe = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.32, 10), robeMat);
    lowerRobe.position.y = 0.82;
    const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.46, 10), goldMat);
    mantle.position.y = 1.38;
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.54, 8), robeMat);
    hood.position.y = 1.84;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.042, 8, 20), goldMat);
    halo.position.set(0, 1.82, -0.14);

    for (const sx of [-0.08, 0.08]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), astralMat);
      eye.position.set(sx, 1.74, 0.18);
      eye.userData.noShadow = true;
      body.add(eye);
    }

    // Floating open Astral Tome in front
    const tomePivot = new THREE.Group();
    tomePivot.position.set(0.36, 1.34, 0.38);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.28), goldMat);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.24), astralMat);
    pages.position.y = 0.04;
    pages.userData.noShadow = true;
    tomePivot.add(cover, pages);

    const runeCircle = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.64, 24),
      new THREE.MeshBasicMaterial({ color: 0xd978ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
    );
    runeCircle.rotation.x = -Math.PI / 2;
    runeCircle.position.y = 0.025;
    runeCircle.userData.noShadow = true;
    root.add(runeCircle);

    body.add(lowerRobe, mantle, hood, halo, tomePivot);
    enableShadowRecursive(body, true, true);
    root.add(createContactShadowDisc(0.62, 0.4));
    return { root, body, weaponPivot: tomePivot, hitMaterials };
  }

  // Crimson Gargoyle Executioner (High-contrast Magma-Bronze Stone, fiery wing veins, blazing horns & double-bitted greataxe!)
  const bronzeStone = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc27038, emissive: 0x451608, emissiveIntensity: 0.32, roughness: 0.36, metalness: 0.48 }),
  );
  const magmaWing = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9e2c1e,
      emissive: 0xff4b1f,
      emissiveIntensity: 0.62,
      roughness: 0.42,
      side: THREE.DoubleSide,
    }),
  );
  const magmaCore = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff6233, emissive: 0xff3b14, emissiveIntensity: 1.15, roughness: 0.18 }),
  );
  const goldTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0xffc447, metalness: 0.85, roughness: 0.2 }));

  for (const lx of [-0.24, 0.24]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.66, 8), bronzeStone);
    leg.position.set(lx, 0.33, 0);
    body.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.34, 1.02, 10), bronzeStone);
  torso.position.y = 1.06;
  const fissureA = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.18), magmaCore);
  fissureA.rotation.z = 0.45;
  fissureA.position.set(0, 1.16, 0.38);
  const fissureB = fissureA.clone();
  fissureB.rotation.z = -0.45;
  fissureB.position.y = 0.98;

  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), bronzeStone);
  head.position.y = 1.74;
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.64, 7), goldTrim);
    horn.position.set(sx * 0.26, 2.08, -0.06);
    horn.rotation.z = -sx * 0.45;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffee66 }));
    eye.position.set(sx * 0.11, 1.76, 0.25);
    eye.userData.noShadow = true;
    body.add(horn, eye);

    // High-contrast spread magma-veined wing
    const wing = new THREE.Group();
    wing.position.set(sx * 0.38, 1.38, -0.18);
    wing.rotation.y = -sx * 0.28;
    const topSpar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 1.28, 6), goldTrim);
    topSpar.rotation.z = -sx * 1.18;
    topSpar.position.set(sx * 0.58, 0.26, 0);
    const web = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.24, 4), magmaWing);
    web.scale.set(1, 1, 0.15);
    web.rotation.z = -sx * 1.05;
    web.position.set(sx * 0.62, -0.04, -0.04);
    wing.add(topSpar, web);
    body.add(wing);
  }

  const axePivot = new THREE.Group();
  axePivot.position.set(0.56, 1.12, 0.22);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.95, 8), goldTrim);
  pole.position.y = 0.46;
  for (const dir of [-1, 1]) {
    const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 12, 1, false, 0, Math.PI), magmaCore);
    bit.rotation.z = Math.PI / 2;
    bit.rotation.y = dir > 0 ? 0 : Math.PI;
    bit.position.set(0, 1.18, dir * 0.09);
    axePivot.add(bit);
  }
  axePivot.add(pole);

  const gargoyleGlow = new THREE.PointLight(0xff5e2b, 2.8, 5.5, 1.6);
  gargoyleGlow.position.set(0, 1.6, 0.35);
  root.add(gargoyleGlow);

  body.add(torso, fissureA, fissureB, head, axePivot);
  enableShadowRecursive(body, true, true);
  root.add(createContactShadowDisc(0.92, 0.54));
  return { root, body, weaponPivot: axePivot, hitMaterials };
}

export function createColossusBossRig() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hitMaterials = [];
  const track = (m) => {
    hitMaterials.push(m);
    return m;
  };

  const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xf2b83d, metalness: 0.84, roughness: 0.2 }));
  const obsidianMat = track(new THREE.MeshStandardMaterial({ color: 0x342854, metalness: 0.62, roughness: 0.34 }));
  const amethystMat = track(
    new THREE.MeshStandardMaterial({ color: 0xdf80ff, emissive: 0xa638ff, emissiveIntensity: 0.96, roughness: 0.16 }),
  );
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xffb033 });

  const bellSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.25, 1.4, 16), brassMat);
  bellSkirt.position.y = 0.72;
  const skirtBand = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.085, 8, 24), obsidianMat);
  skirtBand.rotation.x = Math.PI / 2;
  skirtBand.position.y = 0.24;

  const upperChest = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.74, 1.2, 14), obsidianMat);
  upperChest.position.y = 1.85;
  const furnaceCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), amethystMat);
  furnaceCore.position.set(0, 1.86, 0.7);
  for (let gx = -0.32; gx <= 0.33; gx += 0.16) {
    const grateBar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.64, 6), brassMat);
    grateBar.position.set(gx, 1.86, 0.9);
    body.add(grateBar);
  }

  for (const sx of [-1.2, 1.2]) {
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.58, 0.78, 12), brassMat);
    bell.position.set(sx, 2.2, 0);
    bell.rotation.z = sx < 0 ? 0.24 : -0.24;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), amethystMat);
    clapper.position.set(sx * 1.05, 1.76, 0);
    body.add(bell, clapper);
  }

  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.68, 12), brassMat);
  helm.position.y = 2.78;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.15, 0.25), fireMat);
  visor.position.set(0, 2.8, 0.38);
  visor.userData.noShadow = true;
  for (let h = -2; h <= 2; h += 1) {
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.11, h === 0 ? 0.78 : 0.6, 6), brassMat);
    spire.position.set(h * 0.22, 3.26, 0.04);
    spire.rotation.z = -h * 0.22;
    body.add(spire);
  }

  const maulPivot = new THREE.Group();
  maulPivot.position.set(1.26, 1.92, 0.26);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 2.8, 10), obsidianMat);
  shaft.position.y = 0.48;
  const hammerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.16, 10), brassMat);
  hammerHead.rotation.x = Math.PI / 2;
  hammerHead.position.y = 1.78;
  const maulFlame = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), fireMat);
  maulFlame.position.y = 2.28;
  maulFlame.userData.noShadow = true;
  maulPivot.add(shaft, hammerHead, maulFlame);

  const bossAura = new THREE.Mesh(
    new THREE.RingGeometry(1.34, 1.62, 36),
    new THREE.MeshBasicMaterial({ color: 0xffb833, transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
  );
  bossAura.rotation.x = -Math.PI / 2;
  bossAura.position.y = 0.03;
  bossAura.userData.noShadow = true;
  root.add(bossAura);

  const bossLight = new THREE.PointLight(0xffa438, 4.2, 11.0, 1.5);
  bossLight.position.set(0, 2.6, 0.9);
  root.add(bossLight);

  body.add(bellSkirt, skirtBand, upperChest, furnaceCore, helm, visor, maulPivot);
  enableShadowRecursive(body, true, true);
  root.add(createContactShadowDisc(1.52, 0.56));
  return { root, body, weaponPivot: maulPivot, hitMaterials, bossAura };
}

let nextMonsterId = 1;
export function resetMonsterIdCounter() { nextMonsterId = 1; }

export function spawnMonsterInstance(scene, kind, x, z, floorNumber = 1, scaleOverride = 1) {
  const spec = MONSTER_ARCHETYPES[kind] || MONSTER_ARCHETYPES.cinder_marauder;
  const floorMult = spec.isBoss ? 1 : 1 + (floorNumber - 1) * 0.36;
  const rig = createMonsterMeshByKind(kind);
  rig.root.position.set(x, 0, z);
  if (scaleOverride !== 1) rig.root.scale.setScalar(scaleOverride);
  scene.add(rig.root);

  const maxHp = Math.round(spec.maxHp * floorMult * (scaleOverride < 1 ? 0.52 : 1));
  return {
    id: `mob_${nextMonsterId++}`,
    ...spec,
    maxHp,
    hp: maxHp,
    damage: Math.round(spec.damage * (spec.isBoss ? 1 : 1 + (floorNumber - 1) * 0.24)),
    x,
    z,
    vx: 0,
    vz: 0,
    knockVx: 0,
    knockVz: 0,
    facing: 0,
    actionTimer: 0.45 + (nextMonsterId % 4) * 0.22,
    windupTimer: 0,
    windupDuration: 0,
    windupKind: null,
    targetX: x,
    targetZ: z,
    hitFlashTimer: 0,
    exposedTimer: 0,
    burnTickTimer: 0,
    phase: 1,
    droppedPhaseLoot: false,
    isMiniSlime: scaleOverride < 1,
    alive: true,
    rig,
  };
}

export function spawnRoomMonsterPack(scene, room, floorNumber) {
  if (room.cleared) return [];
  return room.layout.monsterSpawns.map((s) => spawnMonsterInstance(scene, s.kind, s.x, s.z, floorNumber));
}
