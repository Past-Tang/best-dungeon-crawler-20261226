// Builds sprawling 45-degree diamond-isometric multi-chamber 3D dungeon architecture:
// tall North & West gothic corner back-walls with see-through iron portcullis archways into torchlit adjacent wings,
// low cutaway East & South stone parapets with outward corridor bridges & subterranean chasm stonework (zero black void!),
// dynamic PCFSoftShadowMap cast shadows, ignitable braziers, and explosive alchemical oil urns.
import * as THREE from '../vendor/three.min.js';
import { FLOOR_THEMES } from './dungeon-floor-generator.js';
import {
  getAlchemicalAcidTexture,
  getAstrolabeMosaicTexture,
  getChiseledStoneMaterialSet,
  getFlutedColumnMaterial,
  getGothicMasonryWallMaterial,
  getOakAndIronMaterial,
  getRadialGlowTexture,
  getSanctuaryCarpetTexture,
} from './procedural-dungeon-textures.js';

export function enableShadowRecursive(object3d, cast = true, receive = true) {
  object3d.traverse((child) => {
    if (child.isMesh && !child.userData.noShadow) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return object3d;
}

export function createContactShadowDisc(radius = 0.65, opacity = 0.48) {
  const tex = getRadialGlowTexture('rgba(4, 6, 15, 0.88)', 'rgba(6, 10, 22, 0.42)');
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.2, radius * 2.2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.016;
  mesh.userData.noShadow = true;
  return mesh;
}

function buildOrnateChestMesh(opened = false) {
  const group = new THREE.Group();
  const oakIron = getOakAndIronMaterial('chest');
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf6c042, metalness: 0.84, roughness: 0.2 });

  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.7, 0.92), oakIron);
  baseBox.position.y = 0.35;
  const trimFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.98), goldMat);
  trimFrame.position.y = 0.63;
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.1), goldMat);
  lockPlate.position.set(0, 0.58, 0.47);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.7, -0.44);
  const lidBox = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.24, 0.92), oakIron);
  lidBox.position.set(0, 0.12, 0.44);
  const lidVault = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.42, 12, 1, false, 0, Math.PI), oakIron);
  lidVault.rotation.z = Math.PI / 2;
  lidVault.rotation.x = -Math.PI / 2;
  lidVault.position.set(0, 0.22, 0.44);
  lidPivot.add(lidBox, lidVault);
  if (opened) lidPivot.rotation.x = -1.12;

  const goldPile = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.74),
    new THREE.MeshBasicMaterial({ color: 0xffe470, side: THREE.DoubleSide }),
  );
  goldPile.rotation.x = -Math.PI / 2;
  goldPile.position.y = 0.71;
  goldPile.userData.noShadow = true;

  group.add(baseBox, trimFrame, lockPlate, goldPile, lidPivot);
  enableShadowRecursive(group, true, true);
  return { group, lidPivot };
}

function buildAdjacentWingVista(door, floorMat, wallMat, colMat, trimMat) {
  const vista = new THREE.Group();

  // Wide 3.4m stone bridge/corridor opening into a sprawling 7.6 x 5.8 torchlit neighbouring dungeon wing!
  const corrFloor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.46, 3.4), floorMat);
  corrFloor.position.set(0, -0.23, -1.7);
  corrFloor.receiveShadow = true;
  vista.add(corrFloor);

  const wingFloor = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.46, 5.8), floorMat);
  wingFloor.position.set(0, -0.23, -6.1);
  wingFloor.receiveShadow = true;

  const farWall = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.8, 0.55), wallMat);
  farWall.position.set(0, 1.4, -9.0);
  const leftWingWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.7, 5.8), wallMat);
  leftWingWall.position.set(-3.9, 1.35, -6.1);
  const rightParapet = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 5.8), wallMat);
  rightParapet.position.set(3.9, 0.21, -6.1);
  vista.add(wingFloor, farWall, leftWingWall, rightParapet);

  for (const px of [-2.4, 2.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 2.3, 10), colMat);
    col.position.set(px, 1.15, -4.2);
    vista.add(col);
  }

  if (door.isDescentPortal || door.targetIsExit) {
    const stepTrim = new THREE.MeshStandardMaterial({ color: 0xf0b246, roughness: 0.36, metalness: 0.65 });
    for (let step = 0; step < 8; step += 1) {
      const sz = -1.05 - step * 0.52;
      const sy = -0.06 - step * 0.24;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 0.54), floorMat);
      slab.position.set(0, sy, sz);
      const nosing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.08), stepTrim);
      nosing.position.set(0, sy + 0.13, sz + 0.23);
      vista.add(slab, nosing);
    }
    const stairGlow = new THREE.PointLight(0x38efff, 7.2, 12.0, 1.4);
    stairGlow.position.set(0, 1.25, -2.5);
    vista.add(stairGlow);
  } else if (door.targetKind === 'reliquary') {
    const dais = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.2, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x8c1d34, roughness: 0.65 }),
    );
    dais.position.set(0, 0.1, -2.35);
    const previewChest = buildOrnateChestMesh(false);
    previewChest.group.position.set(0, 0.2, -2.35);
    previewChest.group.scale.setScalar(1.12);
    const chestLight = new THREE.PointLight(0xffca45, 8.2, 13.0, 1.4);
    chestLight.position.set(0, 1.95, -2.0);
    vista.add(dais, previewChest.group, chestLight);
  } else if (door.targetKind === 'shrine') {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.72, 0.76, 12), trimMat);
    basin.position.set(0, 0.38, -2.4);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0x42ffa8 }));
    gem.position.set(0, 1.45, -2.4);
    gem.userData.noShadow = true;
    const shrineLight = new THREE.PointLight(0x2ef59b, 7.2, 12.0, 1.45);
    shrineLight.position.set(0, 1.85, -2.1);
    vista.add(basin, gem, shrineLight);
  } else {
    const vistaLight = new THREE.PointLight(0xff9a36, 6.4, 13.0, 1.45);
    vistaLight.position.set(0, 2.0, -3.6);
    vista.add(vistaLight);
  }

  return vista;
}

function buildCutawayBridgeExit(door, room, floorMat, wallMat, trimMat) {
  // Near-camera East (+X) and South (+Z) exits render as low cutaway gate pillars + outward stone bridges (never tall occluding arches!)
  const group = new THREE.Group();
  const hw = room.halfW;
  const hd = room.halfD;

  if (door.direction === 'east') {
    // Rotate -PI/2 so local -Z (0, 0, -1) maps to (+1, 0, 0) outward along +X!
    group.position.set(hw, 0, -0.3);
    group.rotation.y = -Math.PI / 2;
  } else {
    // Rotate PI so local -Z points outward along +Z!
    group.position.set(0, 0, hd);
    group.rotation.y = Math.PI;
  }

  const portalColor =
    door.targetKind === 'reliquary'
      ? 0x33e6ff
      : door.targetKind === 'shrine'
        ? 0x2df598
        : door.targetKind === 'boss' || door.isDescentPortal
          ? 0xffc233
          : 0x55e6a5;

  // Low sculpted gate obelisks (height 0.96m) + outward torchlit stone causeway bridge spanning the chasm!
  for (const sx of [-1.52, 1.52]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.94, 0.62), wallMat);
    post.position.set(sx, 0.47, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.72), trimMat);
    cap.position.set(sx, 1.0, 0);
    group.add(post, cap);
  }

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.46, 6.8), floorMat);
  bridge.position.set(0, -0.23, -3.4);
  bridge.receiveShadow = true;
  const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 6.8), wallMat);
  curbL.position.set(-1.52, 0.16, -3.4);
  const curbR = curbL.clone();
  curbR.position.x = 1.52;
  const bridgeLight = new THREE.PointLight(0xff9e3b, 3.8, 9.5, 1.5);
  bridgeLight.position.set(0, 1.4, -2.6);
  group.add(bridge, curbL, curbR, bridgeLight);

  const portalMat = new THREE.MeshBasicMaterial({
    color: door.unlocked ? portalColor : 0xff7838,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const thresholdStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.18), portalMat);
  thresholdStrip.rotation.x = -Math.PI / 2;
  thresholdStrip.position.set(0, 0.026, 0.16);
  thresholdStrip.userData.noShadow = true;
  group.add(thresholdStrip);

  const interactPos =
    door.direction === 'east' ? { x: hw - 1.25, z: -0.3 } : { x: 0, z: hd - 1.15 };
  const worldPos =
    door.direction === 'east'
      ? new THREE.Vector3(hw - 0.4, 1.15, -0.3)
      : new THREE.Vector3(0, 1.05, hd - 0.4);

  return {
    group,
    door,
    portalMat,
    portalColor,
    portcullisGroup: null,
    emblemMesh: null,
    doorLight: null,
    worldPos,
    interactPos,
  };
}

function buildDoorArchwayMesh(door, room, floorMat, wallMat, colMat, trimMat) {
  if (door.direction === 'east' || door.direction === 'south') {
    return buildCutawayBridgeExit(door, room, floorMat, wallMat, trimMat);
  }

  const group = new THREE.Group();
  const hw = room.halfW;
  const hd = room.halfD;

  if (door.direction === 'north') {
    group.position.set(0, 0, -hd);
  } else {
    group.position.set(-hw, 0, -0.3);
    group.rotation.y = Math.PI / 2;
  }

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c344a, metalness: 0.82, roughness: 0.34 });
  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.38, 0.9), wallMat);
    plinth.position.set(side * 1.52, 0.19, 0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 2.48, 12), colMat);
    col.position.set(side * 1.52, 1.58, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 0.94), trimMat);
    cap.position.set(side * 1.52, 2.9, 0);
    group.add(plinth, col, cap);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.52, 0.9), wallMat);
  lintel.position.set(0, 3.26, 0);
  const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.7, 1.0), trimMat);
  keystone.position.set(0, 3.3, 0);
  group.add(lintel, keystone);

  // See-Through Wrought-Iron Portcullis Gate
  const portcullisGroup = new THREE.Group();
  for (let bx = -1.1; bx <= 1.11; bx += 0.37) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.68, 7), ironMat);
    bar.position.set(bx, 1.42, 0.04);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), ironMat);
    tip.rotation.x = Math.PI;
    tip.position.set(bx, 0.14, 0.04);
    portcullisGroup.add(bar, tip);
  }
  for (const hy of [0.68, 1.48, 2.28]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.1, 0.12), ironMat);
    cross.position.set(0, hy, 0.04);
    portcullisGroup.add(cross);
  }

  const portalColor =
    door.targetKind === 'reliquary'
      ? 0x33e6ff
      : door.targetKind === 'shrine'
        ? 0x2df598
        : door.targetKind === 'boss' || door.isDescentPortal
          ? 0xffc233
          : 0x55e6a5;
  const portalMat = new THREE.MeshBasicMaterial({
    color: door.unlocked ? portalColor : 0xff6238,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const lockRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.42, 20), portalMat);
  lockRing.position.set(0, 1.48, 0.12);
  lockRing.userData.noShadow = true;
  portcullisGroup.add(lockRing);

  if (door.unlocked) portcullisGroup.position.y = 2.18;
  enableShadowRecursive(portcullisGroup, true, false);
  group.add(portcullisGroup);

  const thresholdGlow = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.94, 24, 1, 0, Math.PI), portalMat);
  thresholdGlow.rotation.x = -Math.PI / 2;
  thresholdGlow.position.set(0, 0.024, 0.25);
  thresholdGlow.userData.noShadow = true;
  group.add(thresholdGlow);

  const emblemMat = new THREE.MeshStandardMaterial({
    color: portalColor,
    emissive: portalColor,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.5,
  });
  const emblemMesh = new THREE.Mesh(
    door.targetKind === 'reliquary'
      ? new THREE.OctahedronGeometry(0.32, 0)
      : door.targetKind === 'shrine'
        ? new THREE.TorusGeometry(0.26, 0.09, 10, 20)
        : new THREE.DodecahedronGeometry(0.32, 0),
    emblemMat,
  );
  emblemMesh.position.set(0, 3.86, 0.18);
  emblemMesh.userData.noShadow = true;
  group.add(emblemMesh);

  group.add(buildAdjacentWingVista(door, floorMat, wallMat, colMat, trimMat));

  const doorLight = new THREE.PointLight(door.unlocked ? portalColor : 0xff7838, 2.5, 6.8, 1.6);
  doorLight.position.set(0, 1.95, 0.75);
  group.add(doorLight);

  const worldPos = new THREE.Vector3(group.position.x, 2.35, group.position.z);
  const interactPos =
    door.direction === 'north' ? { x: 0, z: -hd + 1.35 } : { x: -hw + 1.35, z: -0.3 };

  return {
    group,
    door,
    portalMat,
    portalColor,
    portcullisGroup,
    emblemMesh,
    doorLight,
    worldPos,
    interactPos,
  };
}

function buildBrazierFixture(brazierSpec, theme, colMat, castsShadow = false) {
  const group = new THREE.Group();
  group.position.set(brazierSpec.x, 0, brazierSpec.z);

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x323b52, roughness: 0.45, metalness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6a63b, roughness: 0.3, metalness: 0.82 });
  const isTall = brazierSpec.mount === 'pillar';
  const standH = isTall ? 1.82 : 1.04;
  const isLit = brazierSpec.lit !== false;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(isTall ? 0.96 : 0.66, 0.2, isTall ? 0.96 : 0.66), colMat);
  plinth.position.y = 0.1;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(isTall ? 0.32 : 0.16, isTall ? 0.42 : 0.26, standH - 0.15, 10),
    isTall ? colMat : ironMat,
  );
  shaft.position.y = standH * 0.5 + 0.08;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(isTall ? 0.36 : 0.22, 0.05, 8, 16), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = standH - 0.04;

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.3, 12), ironMat);
  bowl.position.y = standH + 0.12;
  group.add(plinth, shaft, collar, bowl);
  for (let r = 0; r < 4; r += 1) {
    const ang = (r / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.08), brassMat);
    rib.position.set(Math.cos(ang) * 0.36, standH + 0.18, Math.sin(ang) * 0.36);
    group.add(rib);
  }
  enableShadowRecursive(group, true, true);

  const coalMat = new THREE.MeshBasicMaterial({ color: isLit ? 0xff6e1a : 0x262938 });
  const coalBed = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.1, 10), coalMat);
  coalBed.position.y = standH + 0.22;
  coalBed.userData.noShadow = true;
  group.add(coalBed);

  const flameGroup = new THREE.Group();
  flameGroup.position.y = standH + 0.26;
  flameGroup.visible = isLit;

  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.84, 9),
    new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.92 }),
  );
  outerFlame.position.y = 0.38;
  outerFlame.userData.noShadow = true;

  const midFlame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.64, 8), new THREE.MeshBasicMaterial({ color: 0xffc83b }));
  midFlame.position.set(0.05, 0.32, -0.03);
  midFlame.userData.noShadow = true;

  const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.44, 8), new THREE.MeshBasicMaterial({ color: 0xfff8c9 }));
  innerFlame.position.y = 0.25;
  innerFlame.userData.noShadow = true;

  const haloTex = getRadialGlowTexture('rgba(255, 200, 92, 0.82)', 'rgba(255, 118, 24, 0.26)');
  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  haloSprite.scale.set(isTall ? 2.6 : 2.1, isTall ? 2.6 : 2.1, 1);
  haloSprite.position.y = 0.44;
  flameGroup.add(outerFlame, midFlame, innerFlame, haloSprite);

  const emberMotes = [];
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xffd266 });
  for (let e = 0; e < 4; e += 1) {
    const mote = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.055), emberMat);
    mote.userData.noShadow = true;
    flameGroup.add(mote);
    emberMotes.push({ mesh: mote, seed: e * 1.57 + brazierSpec.phase });
  }
  group.add(flameGroup);

  const baseIntensity = isTall ? 9.5 : castsShadow ? 9.0 : 5.6;
  const light = new THREE.PointLight(theme.brazierHex, isLit ? baseIntensity : 0, isTall ? 17.0 : 14.0, 1.55);
  light.position.set(0, standH + 0.92, 0);
  if (castsShadow) {
    light.castShadow = true;
    light.shadow.mapSize.width = 512;
    light.shadow.mapSize.height = 512;
    light.shadow.camera.near = 0.4;
    light.shadow.camera.far = 19;
    light.shadow.bias = -0.0025;
  }
  group.add(light);

  const poolTex = getRadialGlowTexture('rgba(255, 182, 64, 0.46)', 'rgba(255, 114, 24, 0.14)');
  const floorPool = new THREE.Mesh(
    new THREE.PlaneGeometry(isTall ? 8.8 : 7.0, isTall ? 8.8 : 7.0),
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: isLit ? 0.9 : 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  floorPool.rotation.x = -Math.PI / 2;
  floorPool.position.y = 0.014;
  floorPool.userData.noShadow = true;
  group.add(floorPool);

  return {
    spec: brazierSpec,
    group,
    light,
    coalMat,
    flameGroup,
    outerFlame,
    midFlame,
    innerFlame,
    haloSprite,
    emberMotes,
    floorPool,
    baseIntensity,
    lit: isLit,
    phase: brazierSpec.phase,
  };
}

function addSegmentedWallWithArchGap(root, wallMat, trimMat, capMat, length, height, thickness, hasDoor, gapCenter = 0) {
  const holder = new THREE.Group();
  const halfLen = length * 0.5;
  const gapHalf = 1.72;
  const segments = hasDoor
    ? [
        [-halfLen, gapCenter - gapHalf],
        [gapCenter + gapHalf, halfLen],
      ]
    : [[-halfLen, halfLen]];

  for (const [s0, s1] of segments) {
    const segW = s1 - s0;
    if (segW <= 0.15) continue;
    const mid = (s0 + s1) * 0.5;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(segW, height, thickness), wallMat);
    wall.position.set(mid, height * 0.5, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.06, 0.16, thickness + 0.14), trimMat);
    cornice.position.set(mid, height + 0.06, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.12, thickness + 0.36), capMat);
    cap.position.set(mid, height + 0.14, -0.08);
    holder.add(wall, cornice, cap);
  }
  root.add(holder);
  return holder;
}

function buildSurroundingDungeonContext(root, room, floorNumber, floorMat, wallMat, colMat, trimMat) {
  const hw = room.halfW;
  const hd = room.halfD;

  // Dramatic North-West Gothic Corner Turret where the two tall back walls meet at the 45-deg diamond apex!
  const cornerGroup = new THREE.Group();
  cornerGroup.position.set(-hw - 0.36, 0, -hd - 0.36);
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 3.45, 12), colMat);
  turret.position.y = 1.72;
  const turretCrown = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.02, 0.34, 12), trimMat);
  turretCrown.position.y = 3.5;
  cornerGroup.add(turret, turretCrown);
  enableShadowRecursive(cornerGroup, true, true);
  root.add(cornerGroup);

  // Subterranean lower-tier fortress foundations, chasm bridges, and adjacent stone terraces filling all 4 diagonal corners (ZERO void!)
  const deepFoundation = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 1.0, 2.6, hd * 2 + 1.0), wallMat);
  deepFoundation.position.y = -1.55;
  root.add(deepFoundation);

  // If no West door exists, add an open West Vaulted Colonnade Alcove so the upper-left diagonal wing still has rich multi-room depth!
  if (!room.doors.west) {
    const westTerrace = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, hd * 1.4), floorMat);
    westTerrace.position.set(-hw - 3.3, -0.22, -0.4);
    westTerrace.receiveShadow = true;
    const westBack = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.5, 0.5), wallMat);
    westBack.position.set(-hw - 3.3, 1.25, -hd * 0.7 - 0.4);
    const westGlow = new THREE.PointLight(floorNumber === 2 ? 0x22f290 : 0xff9a38, 4.4, 10.5, 1.5);
    westGlow.position.set(-hw - 2.6, 1.9, -0.5);
    root.add(westTerrace, westBack, westGlow);
  }

  // If no North door exists (e.g. Boss Sanctum), add a grand North Apse Altar Gallery behind a colonnade!
  if (!room.doors.north) {
    const northApse = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.3, 0.45, 5.4), floorMat);
    northApse.position.set(0, -0.22, -hd - 3.1);
    northApse.receiveShadow = true;
    const apseGlow = new THREE.PointLight(0xffb43b, 5.2, 11.5, 1.5);
    apseGlow.position.set(0, 2.1, -hd - 2.4);
    root.add(northApse, apseGlow);
  }

  // Lower-tier outer causeways & buttress piers beyond the South & East cutaway parapets
  for (const [bx, bz, bw, bd] of [
    [hw + 4.2, 2.2, 6.4, 4.4],
    [2.4, hd + 4.0, 5.2, 5.8],
    [hw + 4.0, -4.2, 6.0, 4.6],
    [-4.6, hd + 4.0, 5.6, 5.4],
  ]) {
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.5, bd), floorMat);
    terrace.position.set(bx, -0.95, bz);
    terrace.receiveShadow = true;
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 2.2, 10), colMat);
    pier.position.set(bx - bw * 0.3, -0.4, bz - bd * 0.3);
    root.add(terrace, pier);
  }

  const outerRimLight = new THREE.PointLight(floorNumber === 2 ? 0x1ee888 : 0x5c7dff, 3.6, 18.0, 1.5);
  outerRimLight.position.set(hw + 3.5, 1.4, hd + 3.2);
  root.add(outerRimLight);
}

export function buildTorchlitRoomScene(scene, room, floorNumber) {
  const theme = FLOOR_THEMES[floorNumber] || FLOOR_THEMES[1];
  const root = new THREE.Group();
  scene.background = new THREE.Color(theme.fogHex);
  scene.fog = new THREE.FogExp2(theme.fogHex, 0.013);

  const hw = room.halfW;
  const hd = room.halfD;

  // Balanced moody indigo-violet ambient + crisp cool rim light so 45-deg torchlight, cast shadows & monster silhouettes pop!
  const hemiLight = new THREE.HemisphereLight(0x6982cc, 0x1a2038, 0.42);
  root.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0x8cb4ff, 0.34);
  rimLight.position.set(-8.5, 12.0, -8.5);
  root.add(rimLight);

  const floorMat = getChiseledStoneMaterialSet(theme, room.kind === 'boss');
  const wallMat = getGothicMasonryWallMaterial(theme);
  const colMat = getFlutedColumnMaterial(theme);
  const trimMat = new THREE.MeshStandardMaterial({ color: theme.trimColor, roughness: 0.34, metalness: 0.72 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x161d33, roughness: 0.85 });

  // Main chiseled flagstone floor
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.4, 0.5, hd * 2 + 0.4), floorMat);
  floorMesh.position.y = -0.25;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Ornate inlaid Astrolabe Floor Mosaic
  const mosaicSize = room.kind === 'boss' ? 8.6 : 4.8;
  const mosaic = new THREE.Mesh(
    new THREE.PlaneGeometry(mosaicSize, mosaicSize),
    new THREE.MeshBasicMaterial({
      map: getAstrolabeMosaicTexture(theme, room.kind === 'boss'),
      transparent: true,
      opacity: room.kind === 'boss' ? 0.9 : 0.66,
      depthWrite: false,
    }),
  );
  mosaic.rotation.x = -Math.PI / 2;
  mosaic.position.set(0, 0.011, room.kind === 'boss' ? -0.2 : -0.15);
  mosaic.userData.noShadow = true;
  root.add(mosaic);

  if (floorNumber === 1 || room.kind === 'reliquary') {
    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, hd * 1.5),
      new THREE.MeshStandardMaterial({ map: getSanctuaryCarpetTexture(), roughness: 0.86, metalness: 0.08 }),
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.012, -hd * 0.18);
    carpet.receiveShadow = true;
    root.add(carpet);
  }

  // Tall North (-Z) and West (-X) Gothic Back Walls (meeting at top of 45-deg diamond view!)
  const northWall = addSegmentedWallWithArchGap(
    root, wallMat, trimMat, capMat, hw * 2 + 0.8, 2.85, 0.72, Boolean(room.doors.north), 0,
  );
  northWall.position.set(0, 0, -hd - 0.32);

  const westWall = addSegmentedWallWithArchGap(
    root, wallMat, trimMat, capMat, hd * 2 + 0.8, 2.85, 0.72, Boolean(room.doors.west), 0.3,
  );
  westWall.rotation.y = Math.PI / 2;
  westWall.position.set(-hw - 0.32, 0, 0);

  // Low Cutaway East (+X) and South (+Z) Near Parapets (0.34m high — NEVER block the 45-deg camera!)
  const eastParapet = addSegmentedWallWithArchGap(
    root, wallMat, trimMat, capMat, hd * 2 + 0.8, 0.34, 0.56, Boolean(room.doors.east), -0.3,
  );
  eastParapet.rotation.y = -Math.PI / 2;
  eastParapet.position.set(hw + 0.24, 0, 0);

  const southParapet = addSegmentedWallWithArchGap(
    root, wallMat, trimMat, capMat, hw * 2 + 0.8, 0.34, 0.56, Boolean(room.doors.south), 0,
  );
  southParapet.position.set(0, 0, hd + 0.24);

  // Surrounding multi-chamber terraces, lower-tier chasm piers, and NW gothic corner turret!
  buildSurroundingDungeonContext(root, room, floorNumber, floorMat, wallMat, colMat, trimMat);

  // Interior Fluted Gothic Columns (kept on North/West back-half so they cast dramatic diagonal shadows without blocking front combat)
  for (const p of room.layout.pillars) {
    const pGroup = new THREE.Group();
    pGroup.position.set(p.x, 0, p.z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.28, 1.16), wallMat);
    plinth.position.y = 0.14;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 2.15, 14), colMat);
    shaft.position.y = 1.34;
    const capital = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 1.2), trimMat);
    capital.position.y = 2.52;
    pGroup.add(plinth, shaft, capital);
    enableShadowRecursive(pGroup, true, true);
    pGroup.add(createContactShadowDisc(0.82, 0.45));
    root.add(pGroup);
  }

  if (room.kind === 'reliquary') {
    const rackOak = getOakAndIronMaterial('barrel');
    for (const [rx, rz, rot] of [
      [-3.8, -hd + 0.42, 0],
      [-hw + 0.42, -3.1, Math.PI / 2],
    ]) {
      const bookcase = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.25, 0.56), rackOak);
      bookcase.position.set(rx, 1.12, rz);
      bookcase.rotation.y = rot;
      bookcase.castShadow = true;
      bookcase.receiveShadow = true;
      root.add(bookcase);
    }
  }

  // Floor II Jade Chasm Bridge & Swirling Emerald Alchemical Canals
  const acidMeshes = [];
  const acidTex = getAlchemicalAcidTexture();
  for (const pool of room.layout.acidPools) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(pool.w + 0.36, 0.2, pool.d + 0.36), wallMat);
    curb.position.set(pool.x, 0.08, pool.z);
    curb.receiveShadow = true;
    const surfaceMat = new THREE.MeshStandardMaterial({
      map: acidTex,
      emissive: 0x16d976,
      emissiveMap: acidTex,
      emissiveIntensity: 0.92,
      roughness: 0.12,
      metalness: 0.1,
    });
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(pool.w, pool.d), surfaceMat);
    surface.rotation.x = -Math.PI / 2;
    surface.position.set(pool.x, 0.19, pool.z);
    surface.userData.noShadow = true;

    // Wide Arched Stone Bridge spanning between the glowing emerald canals!
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.26, pool.d + 0.72), floorMat);
    bridge.position.set(pool.x > 0 ? pool.x - pool.w * 0.5 - 0.52 : pool.x + pool.w * 0.5 + 0.52, 0.13, pool.z);
    bridge.castShadow = true;
    bridge.receiveShadow = true;

    const glowLight = new THREE.PointLight(0x22f592, 3.0, 6.4, 1.6);
    glowLight.position.set(pool.x, 0.7, pool.z);
    root.add(curb, surface, bridge, glowLight);
    acidMeshes.push({ pool, surfaceMat });
  }

  const spikeFixtures = [];
  for (const sg of room.layout.spikeGrates) {
    const sgGroup = new THREE.Group();
    sgGroup.position.set(sg.x, 0.02, sg.z);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 0.08, 1.48),
      new THREE.MeshStandardMaterial({ color: 0x2a3548, metalness: 0.78, roughness: 0.36 }),
    );
    plate.receiveShadow = true;
    sgGroup.add(plate);
    const spikesGroup = new THREE.Group();
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0xff7b47, emissive: 0x661600, metalness: 0.85, roughness: 0.22 });
    for (const sx of [-0.38, 0, 0.38]) {
      for (const sz of [-0.38, 0.38]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.54, 6), spikeMat);
        cone.position.set(sx, 0.25, sz);
        spikesGroup.add(cone);
      }
    }
    sgGroup.add(spikesGroup);
    root.add(sgGroup);
    spikeFixtures.push({ spec: sg, spikesGroup, active: false });
  }

  // Flickering Torch Braziers
  const brazierFixtures = room.layout.braziers.map((b, idx) => {
    const isUnlitTactical = (room.kind === 'combat' || room.kind === 'elite') && idx === 4 && b.lit === undefined;
    const spec = isUnlitTactical ? { ...b, lit: false } : b;
    const castsShadow = idx === 0 || idx === 2;
    const fix = buildBrazierFixture(spec, theme, colMat, castsShadow);
    root.add(fix.group);
    return fix;
  });

  // Banded Oak Barrels & Explosive Alchemical Oil Urns
  const propEntries = new Map();
  const barrelOak = getOakAndIronMaterial('barrel');
  const oilUrnMat = new THREE.MeshStandardMaterial({
    color: 0xa62a1c,
    emissive: 0xff5a1a,
    emissiveIntensity: 0.4,
    roughness: 0.24,
    metalness: 0.32,
  });

  room.layout.destructibles.forEach((prop, idx) => {
    if (prop.broken) return;
    if (idx === 0 || prop.kind === 'urn') prop.isOilUrn = true;
    const pGroup = new THREE.Group();
    pGroup.position.set(prop.x, 0, prop.z);

    if (!prop.isOilUrn) {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.33, 0.8, 12), barrelOak);
      body.position.y = 0.4;
      pGroup.add(body);
    } else {
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), oilUrnMat);
      belly.scale.set(1, 1.24, 1);
      belly.position.y = 0.42;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.26, 10), trimMat);
      neck.position.y = 0.84;
      const runeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.032, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0xffb238 }),
      );
      runeRing.rotation.x = Math.PI / 2;
      runeRing.position.y = 0.45;
      runeRing.userData.noShadow = true;
      pGroup.add(belly, neck, runeRing);
    }
    enableShadowRecursive(pGroup, true, true);
    pGroup.add(createContactShadowDisc(0.46, 0.48));
    root.add(pGroup);
    propEntries.set(prop.id, { prop, group: pGroup });
  });

  // Reliquary Ornate Gilded Treasure Chest + Stormglass Anvil Forge
  let chestFixture = null;
  if (room.layout.chest) {
    const c = room.layout.chest;
    const builtChest = buildOrnateChestMesh(room.chestOpened);
    builtChest.group.position.set(c.x, 0, c.z);
    builtChest.group.rotation.y = Math.PI / 5;
    const chestLight = new THREE.PointLight(0xffcf4d, 4.8, 9.0, 1.5);
    chestLight.position.set(0, 1.5, 0.35);
    builtChest.group.add(chestLight, createContactShadowDisc(0.95, 0.52));
    root.add(builtChest.group);

    const anvilGroup = new THREE.Group();
    anvilGroup.position.set(c.anvilX, 0, c.anvilZ);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 0.52, 10), colMat);
    plinth.position.y = 0.26;
    const anvilBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.44, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x4b5d82, metalness: 0.88, roughness: 0.24 }),
    );
    anvilBody.position.y = 0.72;
    const horn = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.52, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c7099, metalness: 0.88, roughness: 0.24 }),
    );
    horn.rotation.z = -Math.PI / 2;
    horn.position.set(0.66, 0.76, 0);
    const runeCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.3, 0),
      new THREE.MeshBasicMaterial({ color: 0x38eeff }),
    );
    runeCrystal.position.y = 1.4;
    runeCrystal.userData.noShadow = true;
    anvilGroup.add(plinth, anvilBody, horn, runeCrystal);
    enableShadowRecursive(anvilGroup, true, true);
    anvilGroup.add(createContactShadowDisc(0.85, 0.48));
    root.add(anvilGroup);

    chestFixture = { group: builtChest.group, lidPivot: builtChest.lidPivot, runeCrystal, data: c };
  }

  // Alchemical Shrine Healing Font
  let shrineFixture = null;
  if (room.layout.shrine) {
    const s = room.layout.shrine;
    const sGroup = new THREE.Group();
    sGroup.position.set(s.x, 0, s.z);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.78, 12), trimMat);
    basin.position.y = 0.39;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.78, 20), new THREE.MeshBasicMaterial({ color: 0x2df598 }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.8;
    pool.userData.noShadow = true;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), new THREE.MeshBasicMaterial({ color: 0x8cffcb }));
    crystal.position.y = 1.55;
    crystal.userData.noShadow = true;
    const sLight = new THREE.PointLight(0x2df598, 4.2, 9.0, 1.5);
    sLight.position.y = 1.75;
    sGroup.add(basin, pool, crystal, sLight);
    enableShadowRecursive(sGroup, true, true);
    sGroup.add(createContactShadowDisc(1.0, 0.5));
    root.add(sGroup);
    shrineFixture = { group: sGroup, crystal, sLight, data: s };
  }

  // Connected Doors (North & West vaulted portcullis archways; East & South cutaway stone bridges)
  const doorFixtures = Object.values(room.doors).map((door) => {
    const df = buildDoorArchwayMesh(door, room, floorMat, wallMat, colMat, trimMat);
    root.add(df.group);
    return df;
  });

  scene.add(root);
  return {
    root,
    room,
    theme,
    brazierFixtures,
    propEntries,
    doorFixtures,
    acidMeshes,
    spikeFixtures,
    chestFixture,
    shrineFixture,
  };
}

export function igniteNearestUnlitBrazier(roomScene, x, z, radius = 2.4) {
  if (!roomScene) return null;
  for (const b of roomScene.brazierFixtures) {
    if (b.lit) continue;
    if (Math.hypot(b.spec.x - x, b.spec.z - z) <= radius) {
      b.lit = true;
      b.flameGroup.visible = true;
      b.coalMat.color.setHex(0xff6e1a);
      b.light.intensity = b.baseIntensity;
      b.floorPool.material.opacity = 0.9;
      return b.spec;
    }
  }
  return null;
}

export function updateFlickeringBraziers(roomScene, simTime) {
  if (!roomScene) return;
  for (const b of roomScene.brazierFixtures) {
    if (!b.lit) continue;
    const wave = Math.sin(simTime * 7.8 + b.phase) * 0.13 + Math.sin(simTime * 13.4 + b.phase * 1.7) * 0.08;
    b.light.intensity = b.baseIntensity * (1 + wave);
    b.outerFlame.scale.set(1 + wave * 0.42, 1 + wave * 0.88, 1 - wave * 0.3);
    b.midFlame.rotation.z = wave * 0.5;
    b.innerFlame.scale.setScalar(1 - wave * 0.32);
    b.floorPool.material.opacity = 0.84 + wave * 0.32;

    for (const mote of b.emberMotes) {
      const cycle = (simTime * 0.95 + mote.seed) % 1.0;
      mote.mesh.position.set(
        Math.sin(simTime * 4.2 + mote.seed) * 0.22,
        0.35 + cycle * 1.45,
        Math.cos(simTime * 3.7 + mote.seed) * 0.22,
      );
      mote.mesh.scale.setScalar(Math.max(0.15, 1 - cycle));
    }
  }

  for (const df of roomScene.doorFixtures) {
    if (df.emblemMesh) {
      df.emblemMesh.rotation.y = simTime * 1.6;
      df.emblemMesh.position.y = 3.86 + Math.sin(simTime * 2.8) * 0.09;
    }
    if (df.portcullisGroup) {
      const targetY = df.door.unlocked ? 2.18 : 0;
      df.portcullisGroup.position.y += (targetY - df.portcullisGroup.position.y) * 0.18;
    }
  }

  for (const am of roomScene.acidMeshes) {
    am.surfaceMat.emissiveIntensity = 0.82 + Math.sin(simTime * 4.2) * 0.14;
  }

  for (const sf of roomScene.spikeFixtures) {
    const cycle = (simTime + sf.spec.phase) % 3.2;
    const extended = cycle > 2.0 && cycle < 2.95;
    sf.active = extended;
    const targetY = extended ? 0.04 : -0.46;
    sf.spikesGroup.position.y += (targetY - sf.spikesGroup.position.y) * 0.35;
  }

  if (roomScene.chestFixture?.runeCrystal) {
    roomScene.chestFixture.runeCrystal.rotation.y = simTime * 2.1;
    roomScene.chestFixture.runeCrystal.position.y = 1.4 + Math.sin(simTime * 3.2) * 0.08;
  }
  if (roomScene.shrineFixture?.crystal) {
    roomScene.shrineFixture.crystal.rotation.y = simTime * 1.9;
    roomScene.shrineFixture.crystal.position.y = 1.55 + Math.sin(simTime * 2.7) * 0.1;
  }
}

export function damageDestructibleProp(roomScene, propId, dmg) {
  const entry = roomScene?.propEntries.get(propId);
  if (!entry || entry.prop.broken) return null;
  entry.prop.hp -= dmg;
  if (entry.prop.hp <= 0) {
    entry.prop.broken = true;
    roomScene.root.remove(entry.group);
    roomScene.propEntries.delete(propId);
    return entry.prop;
  }
  return null;
}

export function setNextDoorPortalState(roomScene, room) {
  if (!roomScene) return;
  for (const df of roomScene.doorFixtures) {
    const unlocked = df.door.unlocked || room.cleared;
    df.door.unlocked = unlocked;
    if (df.portalColor) {
      df.portalMat.color.setHex(unlocked ? df.portalColor : 0xff6238);
      if (df.doorLight) df.doorLight.color.setHex(unlocked ? df.portalColor : 0xff6238);
    }
  }
}

export function disposeTorchlitRoomScene(scene, roomScene) {
  if (!roomScene) return;
  scene.remove(roomScene.root);
}
