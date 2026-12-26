// Sculpted 3D character rig for Solenne, Lantern-Vanguard, with dynamic 3D equipped weapon meshes and ground aim reticle.
import * as THREE from '../vendor/three.min.js';
import { createContactShadowDisc } from './torchlight-room-builder.js';

function buildWeaponMesh(weaponId) {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b63d, metalness: 0.78, roughness: 0.25 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.7 });

  if (weaponId === 'stormglass_glaive') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.95, 8), goldMat);
    shaft.position.y = 0.65;
    const cyanBladeMat = new THREE.MeshStandardMaterial({
      color: 0x36eeff,
      emissive: 0x16b8ff,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.35,
    });
    const upperBlade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.86, 5), cyanBladeMat);
    upperBlade.scale.set(0.45, 1, 1.25);
    upperBlade.position.set(0, 1.72, 0.06);
    const lowerBlade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 5), cyanBladeMat);
    lowerBlade.scale.set(0.45, 1, 1.15);
    lowerBlade.rotation.x = Math.PI;
    lowerBlade.position.set(0, -0.35, -0.04);
    const coreGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: 0xd9ffff }),
    );
    coreGem.position.y = 1.28;
    group.add(shaft, upperBlade, lowerBlade, coreGem);
    return group;
  }

  if (weaponId === 'astral_frostfire_staff') {
    const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 1.78, 8), goldMat);
    staffShaft.position.y = 0.62;
    const astrolabeRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 20), goldMat);
    astrolabeRing.position.y = 1.62;
    const starGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0x7df5ff }),
    );
    starGem.position.y = 1.62;
    const violetHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.025, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xd182ff }),
    );
    violetHalo.rotation.x = Math.PI / 3;
    violetHalo.position.y = 1.62;
    group.add(staffShaft, astrolabeRing, starGem, violetHalo);
    return group;
  }

  if (weaponId === 'sunking_halberd') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 2.05, 8), goldMat);
    pole.position.y = 0.72;
    const moltenMat = new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0xff6e1a,
      emissiveIntensity: 0.95,
      metalness: 0.6,
      roughness: 0.2,
    });
    const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 6), moltenMat);
    spearTip.position.y = 1.98;
    const axeWing = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.64, 0.56), moltenMat);
    axeWing.position.set(0, 1.5, 0.26);
    const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 18), moltenMat);
    sunRing.rotation.y = Math.PI / 2;
    sunRing.position.y = 1.5;
    group.add(pole, spearTip, axeWing, sunRing);
    return group;
  }

  // Default: Sunforged Broadsword
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.34, 8), gripMat);
  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.52), goldMat);
  crossguard.position.y = 0.18;
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffe08c,
    emissive: 0xff8c1a,
    emissiveIntensity: 0.68,
    metalness: 0.7,
    roughness: 0.2,
  });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.12, 0.22), bladeMat);
  blade.position.y = 0.78;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), bladeMat);
  tip.rotation.y = Math.PI / 4;
  tip.position.y = 1.46;
  group.add(hilt, crossguard, blade, tip);
  return group;
}

export function createHeroMeshRig(scene) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Crisp golden hero clarity ring + dark contact shadow so Solenne pops in fast action and thumbnails
  const heroRing = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 0.68, 28),
    new THREE.MeshBasicMaterial({
      color: 0xffd257,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    }),
  );
  heroRing.rotation.x = -Math.PI / 2;
  heroRing.position.y = 0.025;
  root.add(heroRing);
  root.add(createContactShadowDisc(0.68, 0.58));

  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e1, roughness: 0.36, metalness: 0.18 });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: 0x2458b8, roughness: 0.48, metalness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0b23a, roughness: 0.28, metalness: 0.78 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2a334d, roughness: 0.45, metalness: 0.68 });

  // Legs
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.52, 8), darkSteel);
  leftLeg.position.set(-0.16, 0.26, 0);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.16;
  bodyPivot.add(leftLeg, rightLeg);

  // Cobalt battle coat + ivory-gold vanguard cuirass
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.56, 10), cobaltMat);
  coat.position.y = 0.66;
  const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.26, 0.52, 10), ivoryMat);
  cuirass.position.y = 0.98;
  const chestSun = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
  chestSun.position.set(0, 1.0, 0.28);
  bodyPivot.add(coat, cuirass, chestSun);

  // Flowing cobalt-gold cape
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.86, 0.08), cobaltMat);
  cape.position.set(0, 0.84, -0.28);
  cape.rotation.x = 0.22;
  bodyPivot.add(cape);

  // Pauldrons
  const leftPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), goldMat);
  leftPauldron.position.set(-0.36, 1.18, 0);
  const rightPauldron = leftPauldron.clone();
  rightPauldron.position.x = 0.36;
  bodyPivot.add(leftPauldron, rightPauldron);

  // Vanguard hooded helm + glowing golden eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), ivoryMat);
  head.position.y = 1.44;
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.36), goldMat);
  crest.position.set(0, 1.64, -0.02);
  const visorMat = new THREE.MeshBasicMaterial({ color: 0xffe47a });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), visorMat);
  eyeL.position.set(-0.08, 1.45, 0.2);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  bodyPivot.add(head, crest, eyeL, eyeR);

  // Left arm: Sun-Lantern Buckler + personal warm lantern light
  const shieldArm = new THREE.Group();
  shieldArm.position.set(-0.42, 1.04, 0.14);
  const bucklerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14), goldMat);
  bucklerRim.rotation.z = Math.PI / 2;
  const bucklerFace = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14), cobaltMat);
  bucklerFace.rotation.z = Math.PI / 2;
  const lanternCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe68a }),
  );
  lanternCore.position.x = -0.06;
  shieldArm.add(bucklerRim, bucklerFace, lanternCore);
  bodyPivot.add(shieldArm);

  const lanternLight = new THREE.PointLight(0xffcb6b, 1.9, 8.5, 1.5);
  lanternLight.position.set(0, 1.6, 0.3);
  root.add(lanternLight);

  // Right arm weapon pivot
  const weaponArm = new THREE.Group();
  weaponArm.position.set(0.42, 1.04, 0.12);
  const weaponHolder = new THREE.Group();
  weaponHolder.rotation.x = Math.PI * 0.32;
  weaponArm.add(weaponHolder);
  bodyPivot.add(weaponArm);

  // Ground aim reticle & directional aim indicator on the dungeon floor
  const aimGroup = new THREE.Group();
  const reticleOuter = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.44, 24),
    new THREE.MeshBasicMaterial({
      color: 0x66f0ff,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    }),
  );
  reticleOuter.rotation.x = -Math.PI / 2;
  reticleOuter.position.y = 0.03;

  const reticleDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 14),
    new THREE.MeshBasicMaterial({ color: 0xffe484, side: THREE.DoubleSide }),
  );
  reticleDot.rotation.x = -Math.PI / 2;
  reticleDot.position.y = 0.034;
  aimGroup.add(reticleOuter, reticleDot);
  scene.add(aimGroup);

  scene.add(root);

  const rig = {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    cape,
    shieldArm,
    weaponArm,
    weaponHolder,
    heroRing,
    aimGroup,
    reticleOuter,
    currentWeaponId: null,
  };

  syncHeroEquippedWeaponMesh(rig, { id: 'sunforged_broadsword' });
  return rig;
}

export function syncHeroEquippedWeaponMesh(heroRig, weaponItem) {
  const nextId = weaponItem?.id || 'sunforged_broadsword';
  if (heroRig.currentWeaponId === nextId) return;
  heroRig.currentWeaponId = nextId;
  while (heroRig.weaponHolder.children.length > 0) {
    heroRig.weaponHolder.remove(heroRig.weaponHolder.children[0]);
  }
  heroRig.weaponHolder.add(buildWeaponMesh(nextId));

  const ringColor =
    nextId === 'stormglass_glaive'
      ? 0x33ebff
      : nextId === 'astral_frostfire_staff'
        ? 0xb87dff
        : nextId === 'sunking_halberd'
          ? 0xffcc33
          : 0xffb938;
  heroRig.reticleOuter.material.color.setHex(ringColor);
}

export function animateHeroLocomotionAndSwing(heroRig, heroState, aimPoint, simTime) {
  heroRig.root.position.set(heroState.x, 0, heroState.z);

  const aimDx = aimPoint.x - heroState.x;
  const aimDz = aimPoint.z - heroState.z;
  const facingYaw = Math.atan2(aimDx, aimDz);
  heroRig.bodyPivot.rotation.y = facingYaw;

  const speed = Math.hypot(heroState.vx, heroState.vz);
  const stride = speed > 0.25 ? Math.sin(simTime * 15) * 0.45 : 0;
  heroRig.leftLeg.rotation.x = stride;
  heroRig.rightLeg.rotation.x = -stride;
  heroRig.bodyPivot.position.y = speed > 0.25 ? Math.abs(Math.sin(simTime * 15)) * 0.08 : Math.sin(simTime * 3.2) * 0.03;
  heroRig.cape.rotation.x = 0.22 + (speed > 0.25 ? 0.28 + Math.sin(simTime * 15) * 0.08 : 0.04);

  // Weapon swing animation
  if (heroState.swingTimer > 0) {
    const progress = 1 - heroState.swingTimer / Math.max(0.01, heroState.swingDuration);
    const sweep = (progress - 0.5) * 2.5 * heroState.comboDir;
    heroRig.weaponArm.rotation.y = sweep;
    heroRig.weaponArm.rotation.x = -0.55;
  } else {
    heroRig.weaponArm.rotation.y = 0;
    heroRig.weaponArm.rotation.x = Math.sin(simTime * 3.2) * 0.06;
  }

  heroRig.heroRing.rotation.z = simTime * 0.8;
  heroRig.aimGroup.position.set(aimPoint.x, 0, aimPoint.z);
  heroRig.reticleOuter.rotation.z = -simTime * 2.2;
}
