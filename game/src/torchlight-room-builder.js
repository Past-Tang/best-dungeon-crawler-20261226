// Builds interconnected torchlit 3D stone chambers with dynamic PCFSoftShadowMap cast shadows, see-through iron portcullis archways,
// visible adjacent next-room vistas (Reliquary chest, Shrine crystal, Descending stairwell), ignitable braziers, and explosive oil urns.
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
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4bc3e, metalness: 0.84, roughness: 0.22 });

  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.68, 0.9), oakIron);
  baseBox.position.y = 0.34;
  const trimFrame = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.14, 0.96), goldMat);
  trimFrame.position.y = 0.62;
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.1), goldMat);
  lockPlate.position.set(0, 0.56, 0.46);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.68, -0.43);
  const lidBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 0.9), oakIron);
  lidBox.position.set(0, 0.12, 0.43);
  const lidVault = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.38, 12, 1, false, 0, Math.PI), oakIron);
  lidVault.rotation.z = Math.PI / 2;
  lidVault.rotation.x = -Math.PI / 2;
  lidVault.position.set(0, 0.22, 0.43);
  lidPivot.add(lidBox, lidVault);
  if (opened) lidPivot.rotation.x = -1.12;

  const goldPile = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.72),
    new THREE.MeshBasicMaterial({ color: 0xffe066, side: THREE.DoubleSide }),
  );
  goldPile.rotation.x = -Math.PI / 2;
  goldPile.position.y = 0.69;
  goldPile.userData.noShadow = true;

  group.add(baseBox, trimFrame, lockPlate, goldPile, lidPivot);
  enableShadowRecursive(group, true, true);
  return { group, lidPivot };
}

function buildAdjacentPreviewVista(door, floorMat, wallMat, trimMat) {
  const vista = new THREE.Group();

  // 3.0m vaulted stone corridor leading into a 6.4x4.6 adjacent chamber visible right through the iron portcullis!
  const corrFloor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.4, 3.0), floorMat);
  corrFloor.position.set(0, -0.2, -1.55);
  corrFloor.receiveShadow = true;

  const corrWallL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.7, 3.0), wallMat);
  corrWallL.position.set(-1.55, 1.35, -1.55);
  const corrWallR = corrWallL.clone();
  corrWallR.position.x = 1.55;
  vista.add(corrFloor, corrWallL, corrWallR);

  const roomFloor = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.4, 4.4), floorMat);
  roomFloor.position.set(0, -0.2, -5.1);
  roomFloor.receiveShadow = true;
  const farWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.8, 0.45), wallMat);
  farWall.position.set(0, 1.4, -7.3);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.8, 4.4), wallMat);
  sideL.position.set(-3.1, 1.4, -5.1);
  const sideR = sideL.clone();
  sideR.position.x = 3.1;
  vista.add(roomFloor, farWall, sideL, sideR);

  if (door.isDescentPortal || door.targetIsExit) {
    // Real 3D Descending Stone Stairwell framed directly behind the iron portcullis at 49-deg isometric view!
    const stepTrim = new THREE.MeshStandardMaterial({ color: 0xf0b246, roughness: 0.36, metalness: 0.65 });
    for (let step = 0; step < 7; step += 1) {
      const sz = -0.85 - step * 0.46;
      const sy = -0.06 - step * 0.22;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.24, 0.48), floorMat);
      slab.position.set(0, sy, sz);
      const nosing = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.05, 0.07), stepTrim);
      nosing.position.set(0, sy + 0.12, sz + 0.21);
      vista.add(slab, nosing);
    }
    const stairGlow = new THREE.PointLight(0x38efff, 6.8, 10.5, 1.4);
    stairGlow.position.set(0, 1.15, -2.05);
    vista.add(stairGlow);
  } else if (door.targetKind === 'reliquary') {
    // Gleaming Gilded Treasure Chest on a crimson-gold dais positioned at z=-1.68 so the entire chest shines right through the portcullis bars!
    const dais = new THREE.Mesh(
      new THREE.BoxGeometry(2.25, 0.18, 1.55),
      new THREE.MeshStandardMaterial({ color: 0x8c1d34, roughness: 0.65 }),
    );
    dais.position.set(0, 0.09, -1.68);
    const previewChest = buildOrnateChestMesh(false);
    previewChest.group.position.set(0, 0.18, -1.68);
    previewChest.group.scale.setScalar(1.08);
    const relicGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0x52f2ff }),
    );
    relicGem.position.set(0, 1.38, -1.62);
    relicGem.userData.noShadow = true;
    const chestLight = new THREE.PointLight(0xffca45, 7.8, 11.0, 1.4);
    chestLight.position.set(0, 1.75, -1.35);
    vista.add(dais, previewChest.group, relicGem, chestLight);
  } else if (door.targetKind === 'shrine') {
    // Glowing Emerald Alchemical Healing Font framed directly through the portcullis bars!
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.66, 0.72, 12), trimMat);
    basin.position.set(0, 0.36, -1.72);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      new THREE.MeshBasicMaterial({ color: 0x42ffa8 }),
    );
    gem.position.set(0, 1.34, -1.72);
    gem.userData.noShadow = true;
    const shrineLight = new THREE.PointLight(0x2ef59b, 6.8, 10.5, 1.45);
    shrineLight.position.set(0, 1.75, -1.45);
    vista.add(basin, gem, shrineLight);
  } else {
    const vistaLight = new THREE.PointLight(0xff9a36, 5.6, 10.0, 1.5);
    vistaLight.position.set(0, 1.85, -2.0);
    vista.add(vistaLight);
  }

  return vista;
}

function buildDoorArchwayMesh(door, room, floorMat, wallMat, colMat, trimMat) {
  const group = new THREE.Group();
  const hw = room.halfW;
  const hd = room.halfD;

  if (door.direction === 'north') {
    group.position.set(0, 0, -hd);
  } else if (door.direction === 'west') {
    group.position.set(-hw, 0, -0.3);
    group.rotation.y = Math.PI / 2;
  } else if (door.direction === 'east') {
    group.position.set(hw, 0, -0.3);
    group.rotation.y = -Math.PI / 2;
  } else {
    // South cutaway threshold return portal seal
    group.position.set(0, 0, hd - 0.35);
    const padMat = new THREE.MeshBasicMaterial({ color: 0x45d9ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.95, 24), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.03;
    pad.userData.noShadow = true;
    group.add(pad);
    return {
      group,
      door,
      portalMat: padMat,
      portcullisGroup: null,
      emblemMesh: pad,
      doorLight: null,
      worldPos: new THREE.Vector3(0, 0.9, hd - 0.35),
      interactPos: { x: 0, z: hd - 0.95 },
    };
  }

  // Sculpted Gothic Vaulted Archway Columns & Stepped Voussoir Arch
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c344a, metalness: 0.82, roughness: 0.34 });
  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.36, 0.88), wallMat);
    plinth.position.set(side * 1.48, 0.18, 0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 2.45, 12), colMat);
    col.position.set(side * 1.48, 1.55, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.28, 0.92), trimMat);
    cap.position.set(side * 1.48, 2.86, 0);
    group.add(plinth, col, cap);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.52, 0.88), wallMat);
  lintel.position.set(0, 3.24, 0);
  const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.98), trimMat);
  keystone.position.set(0, 3.28, 0);
  group.add(lintel, keystone);

  // See-Through Wrought-Iron Bar Portcullis Gate (raises smoothly when unlocked!)
  const portcullisGroup = new THREE.Group();
  for (let bx = -1.08; bx <= 1.09; bx += 0.36) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.68, 7), ironMat);
    bar.position.set(bx, 1.42, 0.04);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), ironMat);
    tip.rotation.x = Math.PI;
    tip.position.set(bx, 0.14, 0.04);
    portcullisGroup.add(bar, tip);
  }
  for (const hy of [0.68, 1.48, 2.28]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.1, 0.12), ironMat);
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

  // Threshold rune glow strip on flagstones in front of archway
  const thresholdGlow = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.92, 24, 1, 0, Math.PI), portalMat);
  thresholdGlow.rotation.x = -Math.PI / 2;
  thresholdGlow.position.set(0, 0.024, 0.25);
  thresholdGlow.userData.noShadow = true;
  group.add(thresholdGlow);

  // Floating 3D reward emblem above keystone
  const emblemMat = new THREE.MeshStandardMaterial({
    color: portalColor,
    emissive: portalColor,
    emissiveIntensity: 0.8,
    roughness: 0.22,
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
  emblemMesh.position.set(0, 3.85, 0.18);
  emblemMesh.userData.noShadow = true;
  group.add(emblemMesh);

  // Build real 3D adjacent corridor & preview room behind this archway!
  const vista = buildAdjacentPreviewVista(door, floorMat, wallMat, trimMat);
  group.add(vista);

  const doorLight = new THREE.PointLight(door.unlocked ? portalColor : 0xff7838, 2.2, 6.2, 1.6);
  doorLight.position.set(0, 1.95, 0.75);
  group.add(doorLight);

  const worldPos = new THREE.Vector3(
    group.position.x,
    2.45,
    group.position.z + (door.direction === 'north' ? 0.35 : 0),
  );
  const interactPos =
    door.direction === 'north'
      ? { x: 0, z: -hd + 1.35 }
      : door.direction === 'west'
        ? { x: -hw + 1.35, z: -0.3 }
        : { x: hw - 1.35, z: -0.3 };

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

  // Stepped stone plinth + sculpted iron tripod / fluted bronze pillar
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

  // Iron fire-basket with vertical cage ribs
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

  // Multi-tongue sculpted flame + additive flame halo sprite + rising ember sparks
  const flameGroup = new THREE.Group();
  flameGroup.position.y = standH + 0.26;
  flameGroup.visible = isLit;

  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.84, 9),
    new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.92 }),
  );
  outerFlame.position.y = 0.38;
  outerFlame.userData.noShadow = true;

  const midFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.64, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc83b }),
  );
  midFlame.position.set(0.05, 0.32, -0.03);
  midFlame.userData.noShadow = true;

  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.44, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff8c9 }),
  );
  innerFlame.position.y = 0.25;
  innerFlame.userData.noShadow = true;

  const haloTex = getRadialGlowTexture('rgba(255, 200, 92, 0.82)', 'rgba(255, 118, 24, 0.26)');
  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  haloSprite.scale.set(isTall ? 2.6 : 2.1, isTall ? 2.6 : 2.1, 1);
  haloSprite.position.y = 0.44;
  flameGroup.add(outerFlame, midFlame, innerFlame, haloSprite);

  // Rising glowing orange-gold ember motes
  const emberMotes = [];
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xffd266 });
  for (let e = 0; e < 4; e += 1) {
    const mote = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.055), emberMat);
    mote.userData.noShadow = true;
    flameGroup.add(mote);
    emberMotes.push({ mesh: mote, seed: e * 1.57 + brazierSpec.phase });
  }
  group.add(flameGroup);

  const baseIntensity = isTall ? 9.5 : castsShadow ? 8.8 : 5.4;
  const light = new THREE.PointLight(
    theme.brazierHex,
    isLit ? baseIntensity : 0,
    isTall ? 16.5 : 13.5,
    1.55,
  );
  light.position.set(0, standH + 0.92, 0);
  if (castsShadow) {
    light.castShadow = true;
    light.shadow.mapSize.width = 512;
    light.shadow.mapSize.height = 512;
    light.shadow.camera.near = 0.4;
    light.shadow.camera.far = 18;
    light.shadow.bias = -0.0025;
  }
  group.add(light);

  // Warm additive golden torchlight pool fading smoothly across the chiseled flagstones
  const poolTex = getRadialGlowTexture('rgba(255, 182, 64, 0.46)', 'rgba(255, 114, 24, 0.14)');
  const floorPool = new THREE.Mesh(
    new THREE.PlaneGeometry(isTall ? 8.6 : 6.8, isTall ? 8.6 : 6.8),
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
  const gapHalf = 1.68;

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

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.06, 0.16, thickness + 0.12), trimMat);
    cornice.position.set(mid, height + 0.06, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.1, thickness + 0.24), capMat);
    cap.position.set(mid, height + 0.14, -0.06);
    holder.add(wall, cornice, cap);
  }
  root.add(holder);
  return holder;
}

export function buildTorchlitRoomScene(scene, room, floorNumber) {
  const theme = FLOOR_THEMES[floorNumber] || FLOOR_THEMES[1];
  const root = new THREE.Group();
  scene.background = new THREE.Color(theme.fogHex);
  scene.fog = new THREE.FogExp2(theme.fogHex, 0.017);

  const hw = room.halfW;
  const hd = room.halfD;

  // Deep atmospheric violet-indigo ambient fill + subtle cool moonlit rim so real torchlight & cast shadows dominate!
  const hemiLight = new THREE.HemisphereLight(0x5a72b8, 0x161b30, 0.34);
  root.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0x7ca6ff, 0.24);
  rimLight.position.set(-7.5, 11.0, -5.5);
  root.add(rimLight);

  const floorMat = getChiseledStoneMaterialSet(theme, room.kind === 'boss');
  const wallMat = getGothicMasonryWallMaterial(theme);
  const colMat = getFlutedColumnMaterial(theme);
  const trimMat = new THREE.MeshStandardMaterial({ color: theme.trimColor, roughness: 0.34, metalness: 0.72 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x161d33, roughness: 0.85 });

  // Main chiseled flagstone floor (receives real PCFSoftShadowMap cast shadows!)
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.4, 0.5, hd * 2 + 0.4), floorMat);
  floorMesh.position.y = -0.25;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Ornate inlaid Astrolabe Floor Mosaic
  const mosaicSize = room.kind === 'boss' ? 8.2 : 4.6;
  const mosaic = new THREE.Mesh(
    new THREE.PlaneGeometry(mosaicSize, mosaicSize),
    new THREE.MeshBasicMaterial({
      map: getAstrolabeMosaicTexture(theme, room.kind === 'boss'),
      transparent: true,
      opacity: room.kind === 'boss' ? 0.88 : 0.64,
      depthWrite: false,
    }),
  );
  mosaic.rotation.x = -Math.PI / 2;
  mosaic.position.set(0, 0.011, room.kind === 'boss' ? -0.35 : -0.2);
  mosaic.userData.noShadow = true;
  root.add(mosaic);

  // Crimson-and-gold Sanctuary Runner Carpet leading toward the North Archway on Floor I & Reliquaries
  if (floorNumber === 1 || room.kind === 'reliquary') {
    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, hd * 1.45),
      new THREE.MeshStandardMaterial({
        map: getSanctuaryCarpetTexture(),
        roughness: 0.86,
        metalness: 0.08,
      }),
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.012, -hd * 0.2);
    carpet.receiveShadow = true;
    root.add(carpet);
  }

  // Segmented Gothic Perimeter Walls opening cleanly around North / West / East Portcullis Archways!
  const northWall = addSegmentedWallWithArchGap(
    root, wallMat, trimMat, capMat, hw * 2 + 1.1, 2.85, 0.72, Boolean(room.doors.north), 0,
  );
  northWall.position.set(0, 0, -hd - 0.32);

  const westWall = addSegmentedWallWithArchGap(
    root, wallMat, trimMat, capMat, hd * 2 + 0.8, 2.55, 0.72, Boolean(room.doors.west), 0.3,
  );
  westWall.rotation.y = Math.PI / 2;
  westWall.position.set(-hw - 0.32, 0, 0);

  const eastWall = addSegmentedWallWithArchGap(
    root, wallMat, trimMat, capMat, hd * 2 + 0.8, 1.35, 0.68, Boolean(room.doors.east), -0.3,
  );
  eastWall.rotation.y = -Math.PI / 2;
  eastWall.position.set(hw + 0.32, 0, 0);

  const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 1.2, 0.44, 0.64), wallMat);
  frontCurb.position.set(0, 0.22, hd + 0.26);
  frontCurb.receiveShadow = true;
  root.add(frontCurb);

  // Floor III Octagonal Boss Sanctum corner buttress walls
  if (room.kind === 'boss') {
    for (const [cx, cz, rot] of [
      [-hw + 1.4, -hd + 1.4, Math.PI / 4],
      [hw - 1.4, -hd + 1.4, -Math.PI / 4],
    ]) {
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.9, 0.75), wallMat);
      buttress.position.set(cx, 1.45, cz);
      buttress.rotation.y = rot;
      buttress.castShadow = true;
      buttress.receiveShadow = true;
      root.add(buttress);
    }
  }

  // Fluted Gothic Stone Columns with stepped plinths & carved capitals (cast real dynamic torch shadows!)
  for (const p of room.layout.pillars) {
    const pGroup = new THREE.Group();
    pGroup.position.set(p.x, 0, p.z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 1.18), wallMat);
    plinth.position.y = 0.14;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.15, 14), colMat);
    shaft.position.y = 1.34;
    const capital = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.28, 1.22), trimMat);
    capital.position.y = 2.52;
    pGroup.add(plinth, shaft, capital);
    enableShadowRecursive(pGroup, true, true);
    pGroup.add(createContactShadowDisc(0.82, 0.45));
    root.add(pGroup);
  }

  // Reliquary Bookshelves & Weapon Racks along back wall
  if (room.kind === 'reliquary') {
    const rackOak = getOakAndIronMaterial('barrel');
    for (const rx of [-4.6, -2.4]) {
      const bookcase = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.25, 0.56), rackOak);
      bookcase.position.set(rx, 1.12, -hd + 0.36);
      bookcase.castShadow = true;
      bookcase.receiveShadow = true;
      root.add(bookcase);
    }
  }

  // Floor II Sunken Jade Sewer-Catacombs: swirling emerald canals + arched stone bridges + spike grates
  const acidMeshes = [];
  const acidTex = getAlchemicalAcidTexture();
  for (const pool of room.layout.acidPools) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(pool.w + 0.36, 0.2, pool.d + 0.36), wallMat);
    curb.position.set(pool.x, 0.08, pool.z);
    curb.receiveShadow = true;
    const surfaceMat = new THREE.MeshStandardMaterial({
      map: acidTex,
      emissive: 0x16c96e,
      emissiveMap: acidTex,
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.1,
    });
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(pool.w, pool.d), surfaceMat);
    surface.rotation.x = -Math.PI / 2;
    surface.position.set(pool.x, 0.19, pool.z);
    surface.userData.noShadow = true;

    // Arched stone bridge walkway flanking the canal edge
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, pool.d + 0.46), floorMat);
    bridge.position.set(pool.x > 0 ? pool.x - pool.w * 0.5 - 0.35 : pool.x + pool.w * 0.5 + 0.35, 0.12, pool.z);
    bridge.castShadow = true;
    bridge.receiveShadow = true;

    const glowLight = new THREE.PointLight(0x20f58e, 2.6, 5.8, 1.7);
    glowLight.position.set(pool.x, 0.65, pool.z);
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

  // Flickering Torch Braziers (first 2 opposing braziers cast real PCFSoftShadowMap dynamic shadows!; combat rooms also include 1 ignitable unlit brazier)
  const brazierFixtures = room.layout.braziers.map((b, idx) => {
    const isUnlitTactical = (room.kind === 'combat' || room.kind === 'elite') && idx === 4 && b.lit === undefined;
    const spec = isUnlitTactical ? { ...b, lit: false } : b;
    const castsShadow = idx === 0 || idx === 1;
    const fix = buildBrazierFixture(spec, theme, colMat, castsShadow);
    root.add(fix.group);
    return fix;
  });

  // Banded Oak Barrels & Explosive Alchemical Oil Urns!
  const propEntries = new Map();
  const barrelOak = getOakAndIronMaterial('barrel');
  const oilUrnMat = new THREE.MeshStandardMaterial({
    color: 0x9c281c,
    emissive: 0xff5418,
    emissiveIntensity: 0.35,
    roughness: 0.26,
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
      // Sculpted Explosive Alchemical Oil Amphora with glowing fiery hazard ring
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), oilUrnMat);
      belly.scale.set(1, 1.24, 1);
      belly.position.y = 0.42;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.26, 10), trimMat);
      neck.position.y = 0.84;
      const runeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.032, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0xffa834 }),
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
    const chestLight = new THREE.PointLight(0xffcf4d, 4.2, 8.5, 1.5);
    chestLight.position.set(0, 1.45, 0.35);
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
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: 0x38eeff }),
    );
    runeCrystal.position.y = 1.38;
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
    const sLight = new THREE.PointLight(0x2df598, 4.0, 9.0, 1.5);
    sLight.position.y = 1.75;
    sGroup.add(basin, pool, crystal, sLight);
    enableShadowRecursive(sGroup, true, true);
    sGroup.add(createContactShadowDisc(1.0, 0.5));
    root.add(sGroup);
    shrineFixture = { group: sGroup, crystal, sLight, data: s };
  }

  // Interconnected Next-Room Portcullis Archways & Adjacent 3D Preview Rooms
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
    if (df.emblemMesh && df.door.direction !== 'south') {
      df.emblemMesh.rotation.y = simTime * 1.6;
      df.emblemMesh.position.y = 3.85 + Math.sin(simTime * 2.8) * 0.09;
    }
    if (df.portcullisGroup) {
      const targetY = df.door.unlocked ? 2.18 : 0;
      df.portcullisGroup.position.y += (targetY - df.portcullisGroup.position.y) * 0.18;
    }
  }

  for (const am of roomScene.acidMeshes) {
    am.surfaceMat.emissiveIntensity = 0.78 + Math.sin(simTime * 4.2) * 0.14;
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
    roomScene.chestFixture.runeCrystal.position.y = 1.38 + Math.sin(simTime * 3.2) * 0.08;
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
