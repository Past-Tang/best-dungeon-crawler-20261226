// Multi-part sculpted 3D monster rigs (Bone-Reaver Skeletons, Glistening Dome Mire-Oozes, Clockwork Stalkers, Winged Gargoyles, Brass Bell-Colossus).
import * as THREE from '../vendor/three.min.js';
import { createContactShadowDisc, enableShadowRecursive } from './torchlight-room-builder.js';
import { getOakAndIronMaterial } from './procedural-dungeon-textures.js';

export const MONSTER_ARCHETYPES = {
  cinder_marauder: { kind: 'cinder_marauder', name: 'Bone-Reaver Marauder', maxHp: 78, damage: 16, speed: 3.05, radius: 0.48, attackRange: 1.45, cooldown: 1.35, hpBarHeight: 2.02, accentHex: 0xff8c2b },
  ember_hound: { kind: 'ember_hound', name: 'Clockwork Cinder-Stalker', maxHp: 62, damage: 15, speed: 4.35, radius: 0.48, attackRange: 2.35, cooldown: 1.45, hpBarHeight: 1.5, accentHex: 0xff6229 },
  plague_slime: { kind: 'plague_slime', name: 'Alchemical Mire-Ooze', maxHp: 86, damage: 17, speed: 2.35, radius: 0.58, attackRange: 5.8, cooldown: 1.9, hpBarHeight: 1.68, accentHex: 0x22f58d },
  obsidian_gargoyle: { kind: 'obsidian_gargoyle', name: 'Obsidian Gargoyle Warden', isElite: true, maxHp: 175, damage: 25, speed: 2.65, radius: 0.7, attackRange: 2.7, cooldown: 2.15, hpBarHeight: 2.5, accentHex: 0xff3b5c },
  vaelgor_colossus: { kind: 'vaelgor_colossus', name: 'VAELGOR, THE BRASS BELL-COLOSSUS', isBoss: true, isElite: true, maxHp: 2200, damage: 32, speed: 2.2, radius: 1.28, attackRange: 3.6, cooldown: 2.25, hpBarHeight: 3.9, accentHex: 0xffbe3b },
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
    // Sculpted Bone-Reaver Skeleton: cranium + jawbone, articulated ribcage + spine, horned iron pauldrons, riveted shield & curved scimitar
    const boneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0e6ce, roughness: 0.44, metalness: 0.1 }));
    const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x363e54, metalness: 0.78, roughness: 0.34 }));
    const kiltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7d1e2e, roughness: 0.75 }));
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff741c });

    for (const lx of [-0.15, 0.15]) {
      const legBone = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.54, 7), boneMat);
      legBone.position.set(lx, 0.27, 0);
      body.add(legBone);
    }
    const kilt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.36, 9), kiltMat);
    kilt.position.y = 0.55;
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.62, 7), boneMat);
    spine.position.set(0, 0.92, -0.06);
    const emberHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), emberMat);
    emberHeart.position.set(0, 0.94, 0.04);
    body.add(kilt, spine, emberHeart);

    // 3 individual curved bone rib rings
    for (let r = 0; r < 3; r += 1) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.22 - r * 0.02, 0.036, 6, 12, Math.PI * 1.45), boneMat);
      rib.rotation.x = Math.PI / 2;
      rib.rotation.z = -Math.PI * 0.22;
      rib.position.set(0, 0.8 + r * 0.13, 0.02);
      body.add(rib);
    }

    // Horned iron pauldrons
    for (const sx of [-0.33, 0.33]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 7), ironMat);
      pauldron.position.set(sx, 1.15, 0);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), boneMat);
      spike.position.set(sx * 1.18, 1.3, 0);
      spike.rotation.z = sx < 0 ? 0.45 : -0.45;
      body.add(pauldron, spike);
    }

    // Sculpted skull cranium + brow + distinct jawbone + blazing eye sockets
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 9), boneMat);
    cranium.scale.set(0.95, 1.05, 1.08);
    cranium.position.set(0, 1.46, 0.02);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.13, 0.22), boneMat);
    jaw.position.set(0, 1.29, 0.08);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.06, 0.12), ironMat);
    brow.position.set(0, 1.51, 0.18);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), emberMat);
    eyeL.position.set(-0.08, 1.45, 0.2);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;
    body.add(cranium, jaw, brow, eyeL, eyeR);

    // Riveted oak-and-iron bossed shield
    const shieldMat = getOakAndIronMaterial('barrel');
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 14), shieldMat);
    shield.rotation.z = Math.PI / 2;
    shield.position.set(-0.39, 0.94, 0.16);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), ironMat);
    boss.position.set(-0.43, 0.94, 0.16);
    body.add(shield, boss);

    // Curved jagged scimitar
    const cleaverArm = new THREE.Group();
    cleaverArm.position.set(0.39, 1.0, 0.12);
    const bladeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdfe6f5, metalness: 0.85, roughness: 0.2 }));
    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.52, 0.16), bladeMat);
    seg1.position.set(0, 0.24, 0.16);
    seg1.rotation.x = 0.38;
    const seg2 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.54, 4), bladeMat);
    seg2.scale.set(0.45, 1, 1.2);
    seg2.position.set(0, 0.64, 0.36);
    seg2.rotation.x = 0.72;
    cleaverArm.add(seg1, seg2);
    body.add(cleaverArm);

    enableShadowRecursive(body, true, true);
    root.add(createContactShadowDisc(0.6, 0.46));
    return { root, body, weaponPivot: cleaverArm, hitMaterials };
  }

  if (kind === 'ember_hound') {
    // Articulated Clockwork Cinder-Stalker: armored brass shoulder hull, glowing furnace ribs, 4 jointed leg claws, wolf-skull jaws & exhaust stacks
    const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1742e, metalness: 0.74, roughness: 0.28 }));
    const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c344a, metalness: 0.8, roughness: 0.34 }));
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff9424 });

    const shoulderHull = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.58, 10), brassMat);
    shoulderHull.rotation.x = Math.PI / 2;
    shoulderHull.position.set(0, 0.58, 0.22);
    const hindHull = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.54, 10), ironMat);
    hindHull.rotation.x = Math.PI / 2;
    hindHull.position.set(0, 0.54, -0.28);
    const furnaceCore = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.42, 10), lavaMat);
    furnaceCore.rotation.x = Math.PI / 2;
    furnaceCore.position.set(0, 0.56, -0.02);

    // Exhaust pipes
    for (const ex of [-0.18, 0.18]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.42, 7), ironMat);
      pipe.rotation.x = -0.45;
      pipe.position.set(ex, 0.88, -0.1);
      body.add(pipe);
    }

    // Wolf-helm head & glowing jaws
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.68, 0.56);
    const skull = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.56, 7), brassMat);
    skull.rotation.x = Math.PI / 2;
    const jawGlow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.28), lavaMat);
    jawGlow.position.set(0, -0.08, 0.08);
    for (const hx of [-0.14, 0.14]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 5), ironMat);
      ear.position.set(hx, 0.22, -0.12);
      ear.rotation.x = -0.35;
      headPivot.add(ear);
    }
    headPivot.add(skull, jawGlow);

    for (const lx of [-0.26, 0.26]) {
      for (const lz of [-0.34, 0.34]) {
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.32, 7), brassMat);
        thigh.position.set(lx, 0.36, lz);
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.28, 7), ironMat);
        shin.position.set(lx, 0.14, lz + 0.05);
        body.add(thigh, shin);
      }
    }
    body.add(shoulderHull, hindHull, furnaceCore, headPivot);
    enableShadowRecursive(body, true, true);
    root.add(createContactShadowDisc(0.64, 0.45));
    return { root, body, weaponPivot: headPivot, hitMaterials };
  }

  if (kind === 'plague_slime') {
    // Glistening Rounded Alchemical Mire-Ooze (NEVER a flat box!): organic gelatinous dome + puddle tendrils + suspended bone skull & crystals!
    const gelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x18ee86,
        emissive: 0x098c4a,
        emissiveIntensity: 0.48,
        transparent: true,
        opacity: 0.78,
        roughness: 0.08,
        metalness: 0.12,
      }),
    );

    const mainDome = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 14), gelMat);
    mainDome.scale.set(1.08, 0.92, 1.05);
    mainDome.position.y = 0.46;

    const puddleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.72, 0.22, 16), gelMat);
    puddleBase.position.y = 0.11;
    body.add(mainDome, puddleBase);

    // 5 organic pseudopod lobes around the base
    for (let p = 0; p < 5; p += 1) {
      const ang = (p / 5) * Math.PI * 2 + 0.4;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), gelMat);
      lobe.scale.set(1.1, 0.72, 1.1);
      lobe.position.set(Math.cos(ang) * 0.46, 0.18, Math.sin(ang) * 0.46);
      body.add(lobe);
    }

    // Suspended inner bone skull, glowing alchemical crystals & toxic bubbles visible inside the translucent ooze!
    const innerGroup = new THREE.Group();
    innerGroup.position.y = 0.48;
    const boneSkull = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 9, 8),
      new THREE.MeshStandardMaterial({ color: 0xeee5cc, roughness: 0.5 }),
    );
    boneSkull.rotation.z = 0.35;
    boneSkull.position.set(-0.06, 0.04, 0.06);
    const crystalA = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: 0xd9ff66 }),
    );
    crystalA.position.set(0.16, -0.04, -0.08);
    const bubbleMat = new THREE.MeshBasicMaterial({ color: 0x8cffc7 });
    for (const [bx, by, bz] of [
      [-0.22, 0.18, -0.14],
      [0.2, 0.22, 0.16],
      [0.04, -0.16, 0.24],
    ]) {
      const bub = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 7), bubbleMat);
      bub.position.set(bx, by, bz);
      innerGroup.add(bub);
    }
    innerGroup.add(boneSkull, crystalA);

    // Glowing amber-lime ooze eyes on front surface
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff57a });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0b2419 });
    for (const ex of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
      eye.position.set(ex, 0.56, 0.48);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), pupilMat);
      pupil.position.set(ex, 0.56, 0.54);
      body.add(eye, pupil);
    }

    body.add(innerGroup);
    enableShadowRecursive(body, true, true);
    root.add(createContactShadowDisc(0.74, 0.44));
    return { root, body, weaponPivot: innerGroup, hitMaterials };
  }

  // Obsidian Gargoyle Warden (Elite): chiseled ash-granite visage, glowing magma chest fissures, multi-spar bat-wings & double-bitted battleaxe
  const basaltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6e6494, roughness: 0.38, metalness: 0.42 }));
  const wingMembrane = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b3b6e,
      emissive: 0x42122b,
      emissiveIntensity: 0.35,
      roughness: 0.5,
      side: THREE.DoubleSide,
    }),
  );
  const magmaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff4266, emissive: 0xff2248, emissiveIntensity: 1.05, roughness: 0.2 }),
  );
  const goldTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0b640, metalness: 0.84, roughness: 0.22 }));

  for (const lx of [-0.22, 0.22]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.62, 8), basaltMat);
    leg.position.set(lx, 0.31, 0);
    body.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.32, 0.96, 10), basaltMat);
  torso.position.y = 1.02;
  // Glowing magma fissures across chest
  const fissureA = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.16), magmaMat);
  fissureA.rotation.z = 0.45;
  fissureA.position.set(0, 1.12, 0.36);
  const fissureB = fissureA.clone();
  fissureB.rotation.z = -0.45;
  fissureB.position.y = 0.96;

  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), basaltMat);
  head.position.y = 1.68;
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.56, 7), goldTrim);
    horn.position.set(sx * 0.24, 1.98, -0.06);
    horn.rotation.z = -sx * 0.42;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff5978 }));
    eye.position.set(sx * 0.11, 1.7, 0.23);
    body.add(horn, eye);

    // Articulated multi-spar bat wing
    const wing = new THREE.Group();
    wing.position.set(sx * 0.36, 1.32, -0.18);
    wing.rotation.y = -sx * 0.34;
    const topSpar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 1.15, 6), basaltMat);
    topSpar.rotation.z = -sx * 1.18;
    topSpar.position.set(sx * 0.52, 0.24, 0);
    const web = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.1, 4), wingMembrane);
    web.scale.set(1, 1, 0.14);
    web.rotation.z = -sx * 1.05;
    web.position.set(sx * 0.56, -0.04, -0.04);
    wing.add(topSpar, web);
    body.add(wing);
  }

  // Double-bitted crimson-runed battleaxe
  const axePivot = new THREE.Group();
  axePivot.position.set(0.54, 1.08, 0.2);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 1.85, 8), goldTrim);
  pole.position.y = 0.44;
  for (const dir of [-1, 1]) {
    const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 12, 1, false, 0, Math.PI), magmaMat);
    bit.rotation.z = Math.PI / 2;
    bit.rotation.y = dir > 0 ? 0 : Math.PI;
    bit.position.set(0, 1.12, dir * 0.08);
    axePivot.add(bit);
  }
  axePivot.add(pole);

  body.add(torso, fissureA, fissureB, head, axePivot);
  enableShadowRecursive(body, true, true);
  root.add(createContactShadowDisc(0.88, 0.54));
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

  const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xeab038, metalness: 0.84, roughness: 0.22 }));
  const obsidianMat = track(new THREE.MeshStandardMaterial({ color: 0x2c2247, metalness: 0.62, roughness: 0.36 }));
  const amethystMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd875ff, emissive: 0x9b30ff, emissiveIntensity: 0.92, roughness: 0.18 }),
  );
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xffa82e });

  // Stepped ornate Bell-Skirt lower hull with relief rings
  const bellSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 1.22, 1.38, 16), brassMat);
  bellSkirt.position.y = 0.72;
  const skirtBand = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.08, 8, 24), obsidianMat);
  skirtBand.rotation.x = Math.PI / 2;
  skirtBand.position.y = 0.24;

  // Armored upper torso + iron furnace-grate chest cage enclosing blazing amethyst core!
  const upperChest = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.72, 1.18, 14), obsidianMat);
  upperChest.position.y = 1.84;
  const furnaceCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), amethystMat);
  furnaceCore.position.set(0, 1.86, 0.68);
  for (let gx = -0.32; gx <= 0.33; gx += 0.16) {
    const grateBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 6), brassMat);
    grateBar.position.set(gx, 1.86, 0.88);
    body.add(grateBar);
  }

  // Articulated Twin Sanctuary Shoulder Bells with hanging clappers
  for (const sx of [-1.18, 1.18]) {
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 0.76, 12), brassMat);
    bell.position.set(sx, 2.18, 0);
    bell.rotation.z = sx < 0 ? 0.24 : -0.24;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), amethystMat);
    clapper.position.set(sx * 1.05, 1.76, 0);
    body.add(bell, clapper);
  }

  // 5-Spire Horned Sun-Crown Helm
  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.66, 12), brassMat);
  helm.position.y = 2.76;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.24), fireMat);
  visor.position.set(0, 2.78, 0.36);
  for (let h = -2; h <= 2; h += 1) {
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.11, h === 0 ? 0.76 : 0.58, 6), brassMat);
    spire.position.set(h * 0.22, 3.24, 0.04);
    spire.rotation.z = -h * 0.22;
    body.add(spire);
  }

  // Colossal Double-Headed Flaming Censer Warhammer
  const maulPivot = new THREE.Group();
  maulPivot.position.set(1.24, 1.9, 0.26);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.75, 10), obsidianMat);
  shaft.position.y = 0.48;
  const hammerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.12, 10), brassMat);
  hammerHead.rotation.x = Math.PI / 2;
  hammerHead.position.y = 1.76;
  const maulFlame = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), fireMat);
  maulFlame.position.y = 2.25;
  maulPivot.add(shaft, hammerHead, maulFlame);

  const bossAura = new THREE.Mesh(
    new THREE.RingGeometry(1.32, 1.58, 36),
    new THREE.MeshBasicMaterial({ color: 0xffb833, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  bossAura.rotation.x = -Math.PI / 2;
  bossAura.position.y = 0.03;
  bossAura.userData.noShadow = true;
  root.add(bossAura);

  const bossLight = new THREE.PointLight(0xffa438, 3.6, 10.0, 1.5);
  bossLight.position.set(0, 2.6, 0.9);
  root.add(bossLight);

  body.add(bellSkirt, skirtBand, upperChest, furnaceCore, helm, visor, maulPivot);
  enableShadowRecursive(body, true, true);
  root.add(createContactShadowDisc(1.5, 0.56));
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
