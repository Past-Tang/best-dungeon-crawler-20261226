// Distinct, high-contrast 3D monster archetypes and Floor III Boss rig (Vaelgor, The Brass Bell-Colossus).
import * as THREE from '../vendor/three.min.js';
import { createContactShadowDisc } from './torchlight-room-builder.js';

export const MONSTER_ARCHETYPES = {
  cinder_marauder: { kind: 'cinder_marauder', name: 'Cinder-Bone Marauder', maxHp: 78, damage: 16, speed: 3.05, radius: 0.48, attackRange: 1.45, cooldown: 1.35, hpBarHeight: 1.95, accentHex: 0xff8c2b },
  ember_hound: { kind: 'ember_hound', name: 'Clockwork Ember-Hound', maxHp: 62, damage: 15, speed: 4.35, radius: 0.46, attackRange: 2.35, cooldown: 1.45, hpBarHeight: 1.45, accentHex: 0xff6229 },
  plague_slime: { kind: 'plague_slime', name: 'Verdant Plague-Slime', maxHp: 86, damage: 17, speed: 2.35, radius: 0.56, attackRange: 5.8, cooldown: 1.9, hpBarHeight: 1.65, accentHex: 0x22f58d },
  obsidian_gargoyle: { kind: 'obsidian_gargoyle', name: 'Obsidian Gargoyle Warden', isElite: true, maxHp: 175, damage: 25, speed: 2.65, radius: 0.68, attackRange: 2.7, cooldown: 2.15, hpBarHeight: 2.45, accentHex: 0xff3b5c },
  vaelgor_colossus: { kind: 'vaelgor_colossus', name: 'VAELGOR, THE BRASS BELL-COLOSSUS', isBoss: true, isElite: true, maxHp: 2200, damage: 32, speed: 2.2, radius: 1.25, attackRange: 3.6, cooldown: 2.25, hpBarHeight: 3.85, accentHex: 0xffbe3b },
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
    const boneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xefe7d3, roughness: 0.42 }));
    const bronzeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb87430, metalness: 0.68, roughness: 0.34 }));
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff6e1a });

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.55, 8), bronzeMat);
    pelvis.position.y = 0.35;
    const ribs = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.22, 0.52, 8), boneMat);
    ribs.position.y = 0.88;
    const emberCore = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), emberMat);
    emberCore.position.set(0, 0.88, 0.08);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 9), boneMat);
    skull.position.y = 1.38;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), emberMat);
    eyeL.position.set(-0.08, 1.4, 0.19);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;

    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 10), bronzeMat);
    shield.rotation.z = Math.PI / 2;
    shield.position.set(-0.38, 0.92, 0.14);

    const cleaverArm = new THREE.Group();
    cleaverArm.position.set(0.38, 0.98, 0.12);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.82, 0.26),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xdbe2f0, metalness: 0.8, roughness: 0.22 })),
    );
    blade.position.set(0, 0.32, 0.22);
    blade.rotation.x = 0.45;
    cleaverArm.add(blade);

    body.add(pelvis, ribs, emberCore, skull, eyeL, eyeR, shield, cleaverArm);
    root.add(createContactShadowDisc(0.6, 0.54));
    return { root, body, weaponPivot: cleaverArm, hitMaterials };
  }

  if (kind === 'ember_hound') {
    const copperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9692c, metalness: 0.65, roughness: 0.32 }));
    const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b3247, metalness: 0.72, roughness: 0.38 }));
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff8c24 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.96), copperMat);
    torso.position.y = 0.54;
    const furnace = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.54), lavaMat);
    furnace.position.y = 0.56;
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 6), ironMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.68, 0.64);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.12), lavaMat);
    visor.position.set(0, 0.74, 0.56);

    for (const lx of [-0.22, 0.22]) {
      for (const lz of [-0.32, 0.32]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.44, 6), ironMat);
        leg.position.set(lx, 0.22, lz);
        body.add(leg);
      }
    }
    body.add(torso, furnace, snout, visor);
    root.add(createContactShadowDisc(0.62, 0.52));
    return { root, body, weaponPivot: snout, hitMaterials };
  }

  if (kind === 'plague_slime') {
    const gelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1ff28a,
        emissive: 0x0ca85a,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.84,
        roughness: 0.15,
      }),
    );
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.84, 0.92), gelMat);
    cube.position.y = 0.44;
    const innerCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.25, 0),
      new THREE.MeshBasicMaterial({ color: 0xd4ff70 }),
    );
    innerCore.position.y = 0.48;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x10291e });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), eyeMat);
    eyeL.position.set(-0.18, 0.56, 0.45);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.18;
    body.add(cube, innerCore, eyeL, eyeR);
    root.add(createContactShadowDisc(0.7, 0.5));
    return { root, body, weaponPivot: innerCore, hitMaterials };
  }

  // Obsidian Gargoyle Warden (Elite)
  const basaltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3552, roughness: 0.46, metalness: 0.45 }));
  const crimsonTrim = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff3b5c, emissive: 0x99112b, emissiveIntensity: 0.65, roughness: 0.28 }),
  );
  const goldTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0xe3a83b, metalness: 0.78, roughness: 0.26 }));

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 1.15, 8), basaltMat);
  torso.position.y = 0.86;
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crimsonTrim);
  chestGem.position.set(0, 1.04, 0.36);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.44), basaltMat);
  head.position.y = 1.62;
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 6), goldTrim);
  hornL.position.set(-0.24, 1.92, -0.05);
  hornL.rotation.z = 0.35;
  const hornR = hornL.clone();
  hornR.position.x = 0.24;
  hornR.rotation.z = -0.35;

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.1), basaltMat);
  wingL.position.set(-0.75, 1.28, -0.25);
  wingL.rotation.z = 0.28;
  wingL.rotation.y = 0.3;
  const wingR = wingL.clone();
  wingR.position.x = 0.75;
  wingR.rotation.z = -0.28;
  wingR.rotation.y = -0.3;

  const halberdPivot = new THREE.Group();
  halberdPivot.position.set(0.52, 1.08, 0.2);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.75, 6), goldTrim);
  pole.position.y = 0.4;
  const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.46), crimsonTrim);
  axeHead.position.set(0, 1.05, 0.2);
  halberdPivot.add(pole, axeHead);

  body.add(torso, chestGem, head, hornL, hornR, wingL, wingR, halberdPivot);
  root.add(createContactShadowDisc(0.88, 0.62));
  return { root, body, weaponPivot: halberdPivot, hitMaterials };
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

  const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xe6a835, metalness: 0.82, roughness: 0.24 }));
  const obsidianMat = track(new THREE.MeshStandardMaterial({ color: 0x2f254a, metalness: 0.55, roughness: 0.4 }));
  const amethystMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd06bff, emissive: 0x8d2be2, emissiveIntensity: 0.85, roughness: 0.2 }),
  );
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xff9b26 });

  // Bell-skirt armored lower hull
  const bellSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.18, 1.35, 14), brassMat);
  bellSkirt.position.y = 0.72;
  const upperChest = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.7, 1.15, 12), obsidianMat);
  upperChest.position.y = 1.82;
  const furnaceCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), amethystMat);
  furnaceCore.position.set(0, 1.86, 0.74);

  // Twin bell shoulder pauldrons
  const bellL = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.52, 0.72, 10), brassMat);
  bellL.position.set(-1.12, 2.15, 0);
  bellL.rotation.z = 0.24;
  const bellR = bellL.clone();
  bellR.position.x = 1.12;
  bellR.rotation.z = -0.24;

  // Crowned colossus head
  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.65, 10), brassMat);
  helm.position.y = 2.74;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.22), fireMat);
  visor.position.set(0, 2.76, 0.34);
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 6), brassMat);
  hornL.position.set(-0.42, 3.22, 0);
  hornL.rotation.z = 0.36;
  const hornR = hornL.clone();
  hornR.position.x = 0.42;
  hornR.rotation.z = -0.36;

  // Flaming Astrolabe Censer-Maul
  const maulPivot = new THREE.Group();
  maulPivot.position.set(1.18, 1.88, 0.25);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), obsidianMat);
  shaft.position.y = 0.45;
  const maulHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), brassMat);
  maulHead.position.y = 1.72;
  const maulFlame = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), fireMat);
  maulFlame.position.y = 1.72;
  maulPivot.add(shaft, maulHead, maulFlame);

  const bossAura = new THREE.Mesh(
    new THREE.RingGeometry(1.28, 1.54, 36),
    new THREE.MeshBasicMaterial({ color: 0xffb833, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
  );
  bossAura.rotation.x = -Math.PI / 2;
  bossAura.position.y = 0.03;
  root.add(bossAura);

  const bossLight = new THREE.PointLight(0xffa438, 2.4, 9.0, 1.5);
  bossLight.position.set(0, 2.5, 0.8);
  root.add(bossLight);

  body.add(bellSkirt, upperChest, furnaceCore, bellL, bellR, helm, visor, hornL, hornR, maulPivot);
  root.add(createContactShadowDisc(1.45, 0.68));
  return { root, body, weaponPivot: maulPivot, hitMaterials, bossAura };
}

let nextMonsterId = 1;

export function resetMonsterIdCounter() {
  nextMonsterId = 1;
}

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
    phase: 1,
    droppedPhaseLoot: false,
    isMiniSlime: scaleOverride < 1,
    alive: true,
    rig,
  };
}

export function spawnRoomMonsterPack(scene, room, floorNumber) {
  if (room.cleared) return [];
  return room.layout.monsterSpawns.map((s) =>
    spawnMonsterInstance(scene, s.kind, s.x, s.z, floorNumber),
  );
}
