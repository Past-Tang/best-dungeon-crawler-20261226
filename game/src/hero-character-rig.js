// Multi-part sculpted 3D knight rig for Solenne, Lantern-Vanguard, with shadow-casting Sun-Lantern Buckler and runed weapons.
import * as THREE from '../vendor/three.min.js';
import { createContactShadowDisc, enableShadowRecursive } from './torchlight-room-builder.js';
import { getRadialGlowTexture } from './procedural-dungeon-textures.js';

function buildWeaponMesh(weaponId) {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4b93e, metalness: 0.84, roughness: 0.22 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdce6f7, metalness: 0.86, roughness: 0.18 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x3b241c, roughness: 0.68 });

  if (weaponId === 'stormglass_glaive') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.046, 2.05, 10), goldMat);
    shaft.position.y = 0.72;
    const cyanBladeMat = new THREE.MeshStandardMaterial({
      color: 0x38f0ff,
      emissive: 0x0ea8ff,
      emissiveIntensity: 0.92,
      roughness: 0.14,
      metalness: 0.4,
    });
    const upperBlade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.92, 6), cyanBladeMat);
    upperBlade.scale.set(0.38, 1, 1.32);
    upperBlade.position.set(0, 1.82, 0.08);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.34), cyanBladeMat);
    wing.rotation.x = 0.4;
    wing.position.set(0, 1.48, 0.16);
    const lowerBlade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.64, 6), cyanBladeMat);
    lowerBlade.scale.set(0.4, 1, 1.15);
    lowerBlade.rotation.x = Math.PI;
    lowerBlade.position.set(0, -0.34, -0.04);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 16), goldMat);
    coil.position.y = 1.32;
    group.add(shaft, upperBlade, wing, lowerBlade, coil);
    return enableShadowRecursive(group, true, false);
  }

  if (weaponId === 'astral_frostfire_staff') {
    const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 1.82, 10), goldMat);
    staffShaft.position.y = 0.66;
    const outerGimbal = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.042, 8, 22), goldMat);
    outerGimbal.position.y = 1.66;
    const innerGimbal = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.028, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0xd484ff }),
    );
    innerGimbal.rotation.y = Math.PI / 3;
    innerGimbal.position.y = 1.66;
    const starGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0x8cf8ff }),
    );
    starGem.position.y = 1.66;
    group.add(staffShaft, outerGimbal, innerGimbal, starGem);
    return enableShadowRecursive(group, true, false);
  }

  if (weaponId === 'sunking_halberd') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 2.12, 10), goldMat);
    pole.position.y = 0.76;
    const moltenMat = new THREE.MeshStandardMaterial({
      color: 0xffd44d,
      emissive: 0xff6e1a,
      emissiveIntensity: 0.95,
      metalness: 0.65,
      roughness: 0.18,
    });
    const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.76, 6), moltenMat);
    spearTip.position.y = 2.06;
    const crescentAxe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 14, 1, false, 0, Math.PI), moltenMat);
    crescentAxe.rotation.z = Math.PI / 2;
    crescentAxe.position.set(0, 1.54, 0.12);
    const backSpike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.38, 6), goldMat);
    backSpike.rotation.x = -Math.PI / 2;
    backSpike.position.set(0, 1.54, -0.24);
    group.add(pole, spearTip, crescentAxe, backSpike);
    return enableShadowRecursive(group, true, false);
  }

  // Sunforged Broadsword with fuller groove, winged sun-guard & pommel gem
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
  pommel.position.y = -0.2;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.34, 8), gripMat);
  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.58), goldMat);
  crossguard.position.y = 0.18;
  const sunGem = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff0a6 }));
  sunGem.position.y = 0.19;

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffe494,
    emissive: 0xff8c1a,
    emissiveIntensity: 0.72,
    metalness: 0.75,
    roughness: 0.18,
  });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.16, 0.24), bladeMat);
  blade.position.y = 0.8;
  const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.86, 0.07), steelMat);
  fuller.position.y = 0.74;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 4), bladeMat);
  tip.rotation.y = Math.PI / 4;
  tip.position.y = 1.52;
  group.add(pommel, hilt, crossguard, sunGem, blade, fuller, tip);
  return enableShadowRecursive(group, true, false);
}

export function createHeroMeshRig(scene) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const heroRing = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 0.68, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd257, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  heroRing.rotation.x = -Math.PI / 2;
  heroRing.position.y = 0.024;
  heroRing.userData.noShadow = true;
  root.add(heroRing, createContactShadowDisc(0.68, 0.45));

  const silverPlate = new THREE.MeshStandardMaterial({ color: 0xeee8d8, roughness: 0.28, metalness: 0.62 });
  const cobaltCloth = new THREE.MeshStandardMaterial({ color: 0x1e4ea8, roughness: 0.56, metalness: 0.15 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: 0xf2b43b, roughness: 0.24, metalness: 0.84 });
  const darkGreave = new THREE.MeshStandardMaterial({ color: 0x2c3652, roughness: 0.38, metalness: 0.74 });

  // Articulated Greaves & Knee Poleyns
  function makeLeg(sideX) {
    const leg = new THREE.Group();
    leg.position.set(sideX, 0.54, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.46, 10), darkGreave);
    shin.position.y = -0.24;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), goldTrim);
    knee.position.set(0, -0.06, 0.06);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.28), darkGreave);
    boot.position.set(0, -0.46, 0.05);
    leg.add(shin, knee, boot);
    return leg;
  }
  const leftLeg = makeLeg(-0.17);
  const rightLeg = makeLeg(0.17);
  bodyPivot.add(leftLeg, rightLeg);

  // Pleated Cobalt Surcoat + Armored Tassets + Sculpted Breastplate
  const surcoat = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.41, 0.56, 12), cobaltCloth);
  surcoat.position.y = 0.66;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12), goldTrim);
  belt.position.y = 0.86;
  const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.26, 0.5, 12), silverPlate);
  cuirass.position.y = 1.06;
  const chestEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldTrim);
  chestEmblem.position.set(0, 1.08, 0.29);
  bodyPivot.add(surcoat, belt, cuirass, chestEmblem);

  // 3-panel Flowing Heraldic Cape with Golden Border
  const cape = new THREE.Group();
  cape.position.set(0, 1.24, -0.22);
  const capeMain = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.06), cobaltCloth);
  capeMain.position.set(0, -0.42, -0.08);
  const capeHem = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.07), goldTrim);
  capeHem.position.set(0, -0.86, -0.08);
  cape.add(capeMain, capeHem);
  cape.rotation.x = 0.24;
  bodyPivot.add(cape);

  // Layered Spaulder Pauldrons
  for (const sx of [-0.38, 0.38]) {
    const upper = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), goldTrim);
    upper.scale.set(1.1, 0.85, 1.0);
    upper.position.set(sx, 1.23, 0);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.14, 10), silverPlate);
    lower.position.set(sx * 1.04, 1.12, 0);
    bodyPivot.add(upper, lower);
  }

  // Winged Vanguard Sallet Helm + Glowing Golden T-Visor
  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.34, 12), silverPlate);
  helm.position.y = 1.48;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.215, 12, 10), silverPlate);
  dome.position.y = 1.58;
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.42), goldTrim);
  crest.position.set(0, 1.72, -0.03);
  const visorGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.055, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xffe885 }),
  );
  visorGlow.position.set(0, 1.5, 0.2);
  visorGlow.userData.noShadow = true;
  bodyPivot.add(helm, dome, crest, visorGlow);

  // Left Arm: Ornate Wrought-Iron Caged Sun-Lantern Buckler + Personal Shadow-Casting Lantern Light!
  const shieldArm = new THREE.Group();
  shieldArm.position.set(-0.44, 1.04, 0.16);
  const bucklerRim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 18), goldTrim);
  bucklerRim.rotation.y = Math.PI / 2;
  const bucklerPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 16), cobaltCloth);
  bucklerPlate.rotation.z = Math.PI / 2;
  const lanternCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshBasicMaterial({ color: 0xfff0a0 }),
  );
  lanternCore.position.x = -0.08;
  lanternCore.userData.noShadow = true;
  const lanternHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getRadialGlowTexture('rgba(255, 220, 120, 0.72)', 'rgba(255, 148, 42, 0.18)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  lanternHalo.scale.set(1.15, 1.15, 1);
  lanternHalo.position.x = -0.12;
  shieldArm.add(bucklerRim, bucklerPlate, lanternCore, lanternHalo);
  bodyPivot.add(shieldArm);

  const lanternLight = new THREE.PointLight(0xffc45e, 5.2, 10.5, 1.55);
  lanternLight.position.set(0, 1.65, 0.35);
  lanternLight.castShadow = true;
  lanternLight.shadow.mapSize.width = 512;
  lanternLight.shadow.mapSize.height = 512;
  lanternLight.shadow.camera.near = 0.35;
  lanternLight.shadow.camera.far = 12;
  lanternLight.shadow.bias = -0.0025;
  root.add(lanternLight);

  // Right Arm Weapon Pivot
  const weaponArm = new THREE.Group();
  weaponArm.position.set(0.44, 1.06, 0.14);
  const gauntlet = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), goldTrim);
  weaponArm.add(gauntlet);
  const weaponHolder = new THREE.Group();
  weaponHolder.rotation.x = Math.PI * 0.32;
  weaponArm.add(weaponHolder);
  bodyPivot.add(weaponArm);

  enableShadowRecursive(bodyPivot, true, true);

  // Ground Aim Reticle
  const aimGroup = new THREE.Group();
  const reticleOuter = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.44, 24),
    new THREE.MeshBasicMaterial({ color: 0x66f0ff, transparent: true, opacity: 0.84, side: THREE.DoubleSide }),
  );
  reticleOuter.rotation.x = -Math.PI / 2;
  reticleOuter.position.y = 0.03;
  reticleOuter.userData.noShadow = true;

  const reticleDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 14),
    new THREE.MeshBasicMaterial({ color: 0xffe484, side: THREE.DoubleSide }),
  );
  reticleDot.rotation.x = -Math.PI / 2;
  reticleDot.position.y = 0.034;
  reticleDot.userData.noShadow = true;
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
  heroRig.bodyPivot.rotation.y = Math.atan2(aimDx, aimDz);

  const speed = Math.hypot(heroState.vx, heroState.vz);
  const stride = speed > 0.25 ? Math.sin(simTime * 15) * 0.48 : 0;
  heroRig.leftLeg.rotation.x = stride;
  heroRig.rightLeg.rotation.x = -stride;
  heroRig.bodyPivot.position.y =
    speed > 0.25 ? Math.abs(Math.sin(simTime * 15)) * 0.08 : Math.sin(simTime * 3.2) * 0.03;
  heroRig.cape.rotation.x = 0.24 + (speed > 0.25 ? 0.28 + Math.sin(simTime * 15) * 0.09 : 0.04);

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
