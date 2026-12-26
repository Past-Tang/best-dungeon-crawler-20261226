// Builds torchlit cutaway 3D stone chambers, carved flagstone floor tiles, glowing Next-Room Doors, braziers, chests, and hazards.
import * as THREE from '../vendor/three.min.js';
import { FLOOR_THEMES } from './dungeon-floor-generator.js';

const textureCache = new Map();

function getCarvedFlagstoneTexture(theme, isBoss) {
  const key = `${theme.floorNumber}_${isBoss ? 'boss' : 'std'}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = theme.mortarColor;
  ctx.fillRect(0, 0, 512, 512);

  const cols = 4;
  const rows = 4;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const stagger = (r % 2) * (cellW * 0.5);
      for (const offset of [-cellW, 0, cellW]) {
        const x = c * cellW + stagger + offset;
        const y = r * cellH;
        if (x + cellW <= 0 || x >= 512) continue;

        const alt = (r + c) % 2 === 0;
        ctx.fillStyle = alt ? theme.stonePrimary : theme.stoneSecondary;
        ctx.fillRect(x + 4, y + 4, cellW - 8, cellH - 8);

        // Bevel highlight top-left & shadow bottom-right so tiles read crisply at 256x160
        ctx.fillStyle = 'rgba(255, 236, 195, 0.14)';
        ctx.fillRect(x + 4, y + 4, cellW - 8, 4);
        ctx.fillRect(x + 4, y + 4, 4, cellH - 8);

        ctx.fillStyle = 'rgba(7, 10, 20, 0.36)';
        ctx.fillRect(x + 4, y + cellH - 8, cellW - 8, 4);
        ctx.fillRect(x + cellW - 8, y + 4, 4, cellH - 8);

        // Subtle inlaid corner rune studs
        ctx.fillStyle = theme.inlayColor;
        ctx.globalAlpha = isBoss ? 0.42 : 0.24;
        ctx.fillRect(x + 10, y + 10, 6, 6);
        ctx.globalAlpha = 1;
      }
    }
  }

  // Astrolabe brass/jade inlaid border lines
  ctx.strokeStyle = theme.inlayColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 500, 500);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.5, 3.4);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

function getWallMasonryTexture(theme) {
  const key = `wall_${theme.floorNumber}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = theme.mortarColor;
  ctx.fillRect(0, 0, 512, 256);

  const rows = 4;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r += 1) {
    const shift = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c += 1) {
      const x = c * cw + shift;
      const y = r * rh;
      ctx.fillStyle = (r + c) % 2 === 0 ? theme.stonePrimary : theme.stoneSecondary;
      ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      ctx.fillStyle = 'rgba(255, 232, 185, 0.12)';
      ctx.fillRect(x + 3, y + 3, cw - 6, 3);
      ctx.fillStyle = 'rgba(5, 8, 18, 0.42)';
      ctx.fillRect(x + 3, y + rh - 6, cw - 6, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.5, 1.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

function getRadialGlowTexture(innerRgba, midRgba) {
  const key = `glow_${innerRgba}_${midRgba}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function createContactShadowDisc(radius = 0.65, opacity = 0.52) {
  const tex = getRadialGlowTexture('rgba(5, 8, 18, 0.92)', 'rgba(8, 12, 24, 0.48)');
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.2, radius * 2.2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.018;
  return mesh;
}

function buildDoorArchwayMesh(door, room, theme) {
  const group = new THREE.Group();
  const hw = room.halfW;
  const hd = room.halfD;

  if (door.direction === 'north') {
    group.position.set(0, 0, -hd + 0.12);
  } else if (door.direction === 'west') {
    group.position.set(-hw + 0.12, 0, -0.3);
    group.rotation.y = Math.PI / 2;
  } else if (door.direction === 'east') {
    group.position.set(hw - 0.12, 0, -0.3);
    group.rotation.y = -Math.PI / 2;
  } else {
    // South cutaway threshold return rune pad
    group.position.set(0, 0, hd - 0.35);
    const padMat = new THREE.MeshBasicMaterial({
      color: 0x45d9ff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.95, 24), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.03;
    group.add(pad);
    return {
      group,
      door,
      portalMat: padMat,
      emblemMesh: pad,
      doorLight: null,
      worldPos: new THREE.Vector3(0, 0.9, hd - 0.35),
      interactPos: { x: 0, z: hd - 0.95 },
    };
  }

  const stoneMat = new THREE.MeshStandardMaterial({ color: theme.wallColor, roughness: 0.72, metalness: 0.15 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6ac3c, roughness: 0.34, metalness: 0.72 });

  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.0, 0.68), stoneMat);
  leftPillar.position.set(-1.32, 1.5, 0);
  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.0, 0.68), stoneMat);
  rightPillar.position.set(1.32, 1.5, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.62, 0.78), stoneMat);
  lintel.position.set(0, 3.12, 0);
  const trimBar = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.16, 0.84), brassMat);
  trimBar.position.set(0, 2.82, 0);
  group.add(leftPillar, rightPillar, lintel, trimBar);

  // Carved double door panels + glowing rune seal ring inside archway
  const oakDoorMat = new THREE.MeshStandardMaterial({ color: 0x3a2419, roughness: 0.65, metalness: 0.25 });
  const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.55, 0.14), oakDoorMat);
  leftLeaf.position.set(-0.5, 1.32, 0.04);
  const rightLeaf = leftLeaf.clone();
  rightLeaf.position.x = 0.5;
  const centerBar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 0.2), brassMat);
  centerBar.position.set(0, 1.38, 0.06);
  group.add(leftLeaf, rightLeaf, centerBar);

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
    opacity: door.unlocked ? 0.85 : 0.72,
    side: THREE.DoubleSide,
  });
  const portalRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.72, 24), portalMat);
  portalRing.position.set(0, 1.42, 0.18);
  const thresholdGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.65), portalMat);
  thresholdGlow.rotation.x = -Math.PI / 2;
  thresholdGlow.position.set(0, 0.025, 0.52);
  group.add(portalRing, thresholdGlow);

  // Floating 3D reward emblem above door lintel (reason to open the next door!)
  const emblemMat = new THREE.MeshStandardMaterial({
    color: portalColor,
    emissive: portalColor,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.5,
  });
  let emblemGeom;
  if (door.targetKind === 'reliquary') {
    emblemGeom = new THREE.OctahedronGeometry(0.38, 0);
  } else if (door.targetKind === 'shrine') {
    emblemGeom = new THREE.TorusGeometry(0.3, 0.1, 10, 20);
  } else {
    emblemGeom = new THREE.DodecahedronGeometry(0.36, 0);
  }
  const emblemMesh = new THREE.Mesh(emblemGeom, emblemMat);
  emblemMesh.position.set(0, 3.78, 0.15);
  group.add(emblemMesh);

  const doorLight = new THREE.PointLight(door.unlocked ? portalColor : 0xff6238, 1.9, 6.5, 1.6);
  doorLight.position.set(0, 1.9, 0.8);
  group.add(doorLight);

  const worldPos = new THREE.Vector3(group.position.x, 1.85, group.position.z + (door.direction === 'north' ? 0.45 : 0));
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
    emblemMesh,
    doorLight,
    worldPos,
    interactPos,
  };
}

function buildBrazierFixture(brazierSpec, theme) {
  const group = new THREE.Group();
  group.position.set(brazierSpec.x, 0, brazierSpec.z);

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x4b5575, roughness: 0.42, metalness: 0.74 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe3a43b, roughness: 0.32, metalness: 0.78 });
  const isTall = brazierSpec.mount === 'pillar';
  const standH = isTall ? 1.85 : 1.05;

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(isTall ? 0.36 : 0.22, isTall ? 0.48 : 0.32, standH, 10),
    isTall ? brassMat : ironMat,
  );
  pedestal.position.y = standH * 0.5;
  group.add(pedestal);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.28, 12), ironMat);
  bowl.position.y = standH + 0.12;
  group.add(bowl);

  const coalBed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.3, 0.1, 10),
    new THREE.MeshBasicMaterial({ color: 0xff6e1a }),
  );
  coalBed.position.y = standH + 0.22;
  group.add(coalBed);

  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xff9424,
    transparent: true,
    opacity: 0.9,
  });
  const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.82, 8), outerFlameMat);
  outerFlame.position.y = standH + 0.62;
  group.add(outerFlame);

  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.17, 0.55, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff2a6 }),
  );
  innerFlame.position.y = standH + 0.54;
  group.add(innerFlame);

  const light = new THREE.PointLight(theme.brazierHex, isTall ? 5.0 : 4.2, isTall ? 14.5 : 11.5, 1.45);
  light.position.set(0, standH + 0.9, 0);
  group.add(light);

  // Warm additive golden torchlight pool on the stone floor
  const poolTex = getRadialGlowTexture('rgba(255, 188, 72, 0.52)', 'rgba(255, 128, 32, 0.18)');
  const floorPool = new THREE.Mesh(
    new THREE.PlaneGeometry(isTall ? 7.4 : 5.8, isTall ? 7.4 : 5.8),
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  floorPool.rotation.x = -Math.PI / 2;
  floorPool.position.y = 0.015;
  group.add(floorPool);
  group.add(createContactShadowDisc(0.45, 0.45));

  return {
    group,
    light,
    outerFlame,
    innerFlame,
    floorPool,
    baseY: standH + 0.62,
    baseIntensity: isTall ? 5.0 : 4.2,
    phase: brazierSpec.phase,
  };
}

export function buildTorchlitRoomScene(scene, room, floorNumber) {
  const theme = FLOOR_THEMES[floorNumber] || FLOOR_THEMES[1];
  const root = new THREE.Group();
  scene.background = new THREE.Color(theme.fogHex);
  scene.fog = new THREE.FogExp2(theme.fogHex, 0.015);

  const hw = room.halfW;
  const hd = room.halfD;

  // Balanced moody fill + warm directional key so brazier torchlight & shadows pop vividly
  const hemiLight = new THREE.HemisphereLight(0x8faeff, theme.ambientHex, 0.68);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe0ad, 0.78);
  keyLight.position.set(5.5, 13.5, 6.5);
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x6ecbff, 0.58);
  rimLight.position.set(-7.0, 8.0, -5.0);
  root.add(rimLight);

  // Carved flagstone dungeon floor
  const floorTex = getCarvedFlagstoneTexture(theme, room.kind === 'boss');
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.68,
    metalness: 0.14,
  });
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.5, hd * 2), floorMat);
  floorMesh.position.y = -0.25;
  root.add(floorMesh);

  // Central Astrolabe inlaid floor medallion
  const ringColor = room.kind === 'boss' ? 0xffbf3c : floorNumber === 2 ? 0x29f296 : 0xe3a83b;
  const centerRing = new THREE.Mesh(
    new THREE.RingGeometry(room.kind === 'boss' ? 2.6 : 1.55, room.kind === 'boss' ? 3.15 : 1.82, 36),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: room.kind === 'boss' ? 0.55 : 0.34,
      side: THREE.DoubleSide,
    }),
  );
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = 0.012;
  root.add(centerRing);

  // Cutaway perimeter stone walls with carved masonry texture
  const wallTex = getWallMasonryTexture(theme);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.72,
    metalness: 0.14,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: theme.trimColor, roughness: 0.38, metalness: 0.62 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.9, 2.75, 0.6), wallMat);
  backWall.position.set(0, 1.375, -hd - 0.25);
  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 1.0, 0.16, 0.7), trimMat);
  backTrim.position.set(0, 2.78, -hd - 0.25);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.45, hd * 2 + 0.6), wallMat);
  leftWall.position.set(-hw - 0.25, 1.225, 0);
  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.15, hd * 2 + 0.7), trimMat);
  leftTrim.position.set(-hw - 0.25, 2.48, 0);

  const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, hd * 2 + 0.6), wallMat);
  rightCurb.position.set(hw + 0.25, 0.575, 0);
  const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 1.0, 0.42, 0.5), wallMat);
  frontCurb.position.set(0, 0.21, hd + 0.22);
  root.add(backWall, backTrim, leftWall, leftTrim, rightCurb, frontCurb);

  // Interior stone pillars
  for (const p of room.layout.pillars) {
    const pGroup = new THREE.Group();
    pGroup.position.set(p.x, 0, p.z);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 2.45, 10), wallMat);
    col.position.y = 1.225;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 1.12), trimMat);
    cap.position.y = 2.48;
    pGroup.add(col, cap, createContactShadowDisc(0.78, 0.55));
    root.add(pGroup);
  }

  // Floor II glowing emerald alchemical acid canals & spike grates
  const acidMeshes = [];
  for (const pool of room.layout.acidPools) {
    const basin = new THREE.Mesh(
      new THREE.BoxGeometry(pool.w + 0.24, 0.12, pool.d + 0.24),
      new THREE.MeshStandardMaterial({ color: 0x162b33, roughness: 0.7 }),
    );
    basin.position.set(pool.x, 0.03, pool.z);
    const surfaceMat = new THREE.MeshBasicMaterial({
      color: 0x1ff28b,
      transparent: true,
      opacity: 0.88,
    });
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(pool.w, pool.d), surfaceMat);
    surface.rotation.x = -Math.PI / 2;
    surface.position.set(pool.x, 0.1, pool.z);
    const glowLight = new THREE.PointLight(0x22f590, 1.4, 5.2, 1.8);
    glowLight.position.set(pool.x, 0.6, pool.z);
    root.add(basin, surface, glowLight);
    acidMeshes.push({ pool, surfaceMat });
  }

  const spikeFixtures = [];
  for (const sg of room.layout.spikeGrates) {
    const sgGroup = new THREE.Group();
    sgGroup.position.set(sg.x, 0.02, sg.z);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.07, 1.45),
      new THREE.MeshStandardMaterial({ color: 0x303b4d, metalness: 0.7, roughness: 0.4 }),
    );
    sgGroup.add(plate);
    const spikesGroup = new THREE.Group();
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0xff7b47, emissive: 0x551100, metalness: 0.8, roughness: 0.25 });
    for (const sx of [-0.38, 0.38]) {
      for (const sz of [-0.38, 0.38]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 6), spikeMat);
        cone.position.set(sx, 0.24, sz);
        spikesGroup.add(cone);
      }
    }
    sgGroup.add(spikesGroup);
    root.add(sgGroup);
    spikeFixtures.push({ spec: sg, spikesGroup, active: false });
  }

  // Flickering wall & standing torch braziers
  const brazierFixtures = room.layout.braziers.map((b) => {
    const fix = buildBrazierFixture(b, theme);
    root.add(fix.group);
    return fix;
  });

  // Destructible oak barrels & alchemical ceramic urns
  const propEntries = new Map();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f5629, roughness: 0.68 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x3a4359, metalness: 0.75, roughness: 0.35 });
  const urnMat = new THREE.MeshStandardMaterial({ color: 0x2ca89a, roughness: 0.32, metalness: 0.28 });

  for (const prop of room.layout.destructibles) {
    if (prop.broken) continue;
    const pGroup = new THREE.Group();
    pGroup.position.set(prop.x, 0, prop.z);
    if (prop.kind === 'barrel') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.33, 0.78, 10), woodMat);
      body.position.y = 0.39;
      const hoop1 = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.035, 6, 14), bandMat);
      hoop1.rotation.x = Math.PI / 2;
      hoop1.position.y = 0.22;
      const hoop2 = hoop1.clone();
      hoop2.position.y = 0.58;
      pGroup.add(body, hoop1, hoop2);
    } else {
      const vase = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), urnMat);
      vase.scale.set(1, 1.25, 1);
      vase.position.y = 0.4;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.25, 10), trimMat);
      neck.position.y = 0.82;
      pGroup.add(vase, neck);
    }
    pGroup.add(createContactShadowDisc(0.45, 0.5));
    root.add(pGroup);
    propEntries.set(prop.id, { prop, group: pGroup });
  }

  // Reliquary gilded treasure chest + glowing weapon anvil shrine
  let chestFixture = null;
  if (room.layout.chest) {
    const c = room.layout.chest;
    const cGroup = new THREE.Group();
    cGroup.position.set(c.x, 0, c.z);
    const chestWood = new THREE.MeshStandardMaterial({ color: 0x6b3b1e, roughness: 0.55 });
    const chestGold = new THREE.MeshStandardMaterial({ color: 0xffc845, metalness: 0.82, roughness: 0.24 });

    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.68, 0.88), chestWood);
    baseBox.position.y = 0.34;
    const trimFrame = new THREE.Mesh(new THREE.BoxGeometry(1.41, 0.18, 0.94), chestGold);
    trimFrame.position.y = 0.58;

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.68, -0.42);
    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(1.37, 0.38, 0.88), chestGold);
    lidMesh.position.set(0, 0.19, 0.42);
    lidPivot.add(lidMesh);
    if (room.chestOpened) lidPivot.rotation.x = -1.05;

    const innerTreasureGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.68),
      new THREE.MeshBasicMaterial({ color: 0xffe478, side: THREE.DoubleSide }),
    );
    innerTreasureGlow.rotation.x = -Math.PI / 2;
    innerTreasureGlow.position.y = 0.69;

    const chestLight = new THREE.PointLight(0xffcf4d, 2.4, 7.0, 1.5);
    chestLight.position.set(0, 1.35, 0.3);

    cGroup.add(baseBox, trimFrame, innerTreasureGlow, lidPivot, chestLight, createContactShadowDisc(0.95, 0.58));
    root.add(cGroup);

    // Adjacent glowing Stormglass Anvil Shrine
    const anvilGroup = new THREE.Group();
    anvilGroup.position.set(c.anvilX, 0, c.anvilZ);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 0.52, 8), wallMat);
    plinth.position.y = 0.26;
    const anvilBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.46, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x4b5d82, metalness: 0.85, roughness: 0.28 }),
    );
    anvilBody.position.y = 0.72;
    const runeCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: 0x33ebff }),
    );
    runeCrystal.position.y = 1.38;
    anvilGroup.add(plinth, anvilBody, runeCrystal, createContactShadowDisc(0.85, 0.5));
    root.add(anvilGroup);

    chestFixture = { group: cGroup, lidPivot, runeCrystal, data: c };
  }

  // Alchemical Shrine healing font
  let shrineFixture = null;
  if (room.layout.shrine) {
    const s = room.layout.shrine;
    const sGroup = new THREE.Group();
    sGroup.position.set(s.x, 0, s.z);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.78, 12), trimMat);
    basin.position.y = 0.39;
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(0.78, 20),
      new THREE.MeshBasicMaterial({ color: 0x2df598 }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.8;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshBasicMaterial({ color: 0x8cffcb }),
    );
    crystal.position.y = 1.55;
    const sLight = new THREE.PointLight(0x2df598, 2.3, 7.5, 1.5);
    sLight.position.y = 1.7;
    sGroup.add(basin, pool, crystal, sLight, createContactShadowDisc(1.0, 0.55));
    root.add(sGroup);
    shrineFixture = { group: sGroup, crystal, sLight, data: s };
  }

  // Next-Room Door Archways
  const doorFixtures = Object.values(room.doors).map((door) => {
    const df = buildDoorArchwayMesh(door, room, theme);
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

export function updateFlickeringBraziers(roomScene, simTime) {
  if (!roomScene) return;
  for (const b of roomScene.brazierFixtures) {
    const wave =
      Math.sin(simTime * 7.5 + b.phase) * 0.12 +
      Math.sin(simTime * 13.1 + b.phase * 1.7) * 0.07;
    b.light.intensity = b.baseIntensity * (1 + wave);
    b.outerFlame.scale.set(1 + wave * 0.4, 1 + wave * 0.85, 1 - wave * 0.3);
    b.outerFlame.position.y = b.baseY + wave * 0.08;
    b.innerFlame.scale.setScalar(1 - wave * 0.35);
    b.floorPool.material.opacity = 0.86 + wave * 0.35;
  }

  for (const df of roomScene.doorFixtures) {
    if (df.emblemMesh && df.door.direction !== 'south') {
      df.emblemMesh.rotation.y = simTime * 1.6;
      df.emblemMesh.position.y = 3.76 + Math.sin(simTime * 2.8) * 0.1;
    }
  }

  for (const am of roomScene.acidMeshes) {
    am.surfaceMat.opacity = 0.8 + Math.sin(simTime * 4.2) * 0.1;
  }

  for (const sf of roomScene.spikeFixtures) {
    const cycle = (simTime + sf.spec.phase) % 3.2;
    const extended = cycle > 2.0 && cycle < 2.95;
    sf.active = extended;
    const targetY = extended ? 0.04 : -0.44;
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
      df.portalMat.color.setHex(unlocked ? df.portalColor : 0xff5a36);
      df.portalMat.opacity = unlocked ? 0.8 : 0.45;
      if (df.doorLight) df.doorLight.color.setHex(unlocked ? df.portalColor : 0xff5a36);
    }
  }
}

export function disposeTorchlitRoomScene(scene, roomScene) {
  if (!roomScene) return;
  scene.remove(roomScene.root);
}
