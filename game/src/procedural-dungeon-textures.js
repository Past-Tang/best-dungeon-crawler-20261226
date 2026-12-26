// Deterministic procedural CanvasTexture, bumpMap, and roughnessMap generators for weathered stonework, mosaics, oak-iron props, and flame halos.
import * as THREE from '../vendor/three.min.js';

const cache = new Map();

function hash2d(x, y, salt = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 1442695041)) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function getChiseledStoneMaterialSet(theme, isBoss = false) {
  const key = `stone_set_${theme.floorNumber}_${isBoss ? 'b' : 's'}`;
  if (cache.has(key)) return cache.get(key);

  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  // Deep recessed mortar base
  ctx.fillStyle = theme.mortarColor;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#141414';
  bctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = 0; r < rows; r += 1) {
    const stagger = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c += 1) {
      const jitterW = (hash2d(c + 10, r, 3) - 0.5) * 10;
      const x = Math.round(c * cellW + stagger + jitterW * 0.3);
      const y = r * cellH;
      const w = Math.round(cellW - 8);
      const h = Math.round(cellH - 8);
      if (x + w <= 0 || x >= size) continue;

      const shade = hash2d(c + 20, r + 5, theme.floorNumber);
      ctx.fillStyle = shade > 0.48 ? theme.stonePrimary : theme.stoneSecondary;
      ctx.fillRect(x + 4, y + 4, w, h);

      bctx.fillStyle = shade > 0.48 ? '#b8b8b8' : '#a4a4a4';
      bctx.fillRect(x + 5, y + 5, w - 2, h - 2);

      // Chiseled bevel top-left highlight & bottom-right recess
      ctx.fillStyle = 'rgba(255, 235, 190, 0.20)';
      ctx.fillRect(x + 4, y + 4, w, 4);
      ctx.fillRect(x + 4, y + 4, 4, h);
      bctx.fillStyle = '#ececec';
      bctx.fillRect(x + 4, y + 4, w, 3);
      bctx.fillRect(x + 4, y + 4, 3, h);

      ctx.fillStyle = 'rgba(4, 7, 16, 0.48)';
      ctx.fillRect(x + 4, y + h, w, 4);
      ctx.fillRect(x + w, y + 4, 4, h);
      bctx.fillStyle = '#404040';
      bctx.fillRect(x + 4, y + h, w, 4);

      // Mineral speckles & weathered pits inside each stone slab
      for (let s = 0; s < 26; s += 1) {
        const sx = x + 8 + Math.floor(hash2d(c * 31 + s, r * 17, 11) * (w - 14));
        const sy = y + 8 + Math.floor(hash2d(c * 19, r * 29 + s, 19) * (h - 14));
        const sw = 2 + Math.floor(hash2d(sx, sy, 23) * 5);
        const dark = hash2d(sx, sy, 29) > 0.45;
        ctx.fillStyle = dark ? 'rgba(9, 13, 25, 0.24)' : 'rgba(235, 224, 200, 0.13)';
        ctx.fillRect(sx, sy, sw, sw);
        bctx.fillStyle = dark ? '#767676' : '#d2d2d2';
        bctx.fillRect(sx, sy, sw, sw);
      }

      // Chiseled fracture line on some slabs
      if (hash2d(c + 7, r + 13, 41) > 0.52) {
        const cx1 = x + 14 + hash2d(c, r, 43) * (w * 0.4);
        const cy1 = y + 10;
        const cx2 = cx1 + (hash2d(c, r, 47) - 0.3) * 34;
        const cy2 = y + h - 8;
        ctx.strokeStyle = 'rgba(8, 11, 20, 0.52)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx1, cy1);
        ctx.lineTo((cx1 + cx2) * 0.5 + 7, (cy1 + cy2) * 0.5);
        ctx.lineTo(cx2, cy2);
        ctx.stroke();

        bctx.strokeStyle = '#323232';
        bctx.lineWidth = 2.5;
        bctx.beginPath();
        bctx.moveTo(cx1, cy1);
        bctx.lineTo((cx1 + cx2) * 0.5 + 7, (cy1 + cy2) * 0.5);
        bctx.lineTo(cx2, cy2);
        bctx.stroke();
      }

      // Mossy / alchemical mortar tint on Floor II or aged brass corner studs on Floor I & III
      if (theme.floorNumber === 2 && hash2d(c, r, 53) > 0.42) {
        ctx.fillStyle = 'rgba(32, 225, 136, 0.14)';
        ctx.fillRect(x + 2, y + 2, w + 4, 5);
      } else if (hash2d(c, r, 59) > 0.35) {
        ctx.fillStyle = theme.inlayColor;
        ctx.globalAlpha = isBoss ? 0.52 : 0.30;
        ctx.fillRect(x + 9, y + 9, 6, 6);
        ctx.globalAlpha = 1;
      }
    }
  }

  // Ornate inlaid rune border along tile quad
  ctx.strokeStyle = theme.inlayColor;
  ctx.globalAlpha = isBoss ? 0.44 : 0.26;
  ctx.lineWidth = 3;
  ctx.strokeRect(5, 5, size - 10, size - 10);
  ctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4.2, 3.2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4.2, 3.2);

  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.085,
    roughnessMap: bumpMap,
    roughness: 0.78,
    metalness: 0.16,
  });
  cache.set(key, mat);
  return mat;
}

export function getAstrolabeMosaicTexture(theme, isBoss = false) {
  const key = `mosaic_${theme.floorNumber}_${isBoss ? 'boss' : 'room'}`;
  if (cache.has(key)) return cache.get(key);

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = 256;
  const cy = 256;

  const gold = isBoss ? '#ffca4b' : theme.inlayColor;
  const accent = theme.floorNumber === 2 ? '#24f292' : isBoss ? '#c76bff' : '#49c6ff';

  // Outer celestial degree ring
  ctx.strokeStyle = gold;
  ctx.lineWidth = 10;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.arc(cx, cy, 236, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 212, 0, Math.PI * 2);
  ctx.stroke();

  // 24 astrolabe rune degree ticks
  for (let i = 0; i < 24; i += 1) {
    const ang = (i / 24) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 212, cy + Math.sin(ang) * 212);
    ctx.lineTo(cx + Math.cos(ang) * 236, cy + Math.sin(ang) * 236);
    ctx.stroke();
  }

  // 8-point inlaid compass star
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.65;
  for (let i = 0; i < 8; i += 1) {
    const ang = (i / 8) * Math.PI * 2;
    const nextAng = ((i + 3) / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 198, cy + Math.sin(ang) * 198);
    ctx.lineTo(cx + Math.cos(nextAng) * 198, cy + Math.sin(nextAng) * 198);
    ctx.stroke();
  }

  // Inner astrolabe rings
  ctx.strokeStyle = gold;
  ctx.lineWidth = 7;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 198, 72, 0.14)';
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 66, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function getGothicMasonryWallMaterial(theme) {
  const key = `wall_mat_${theme.floorNumber}`;
  if (cache.has(key)) return cache.get(key);

  const w = 512;
  const h = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bctx = bCanvas.getContext('2d');

  ctx.fillStyle = theme.mortarColor;
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, w, h);

  const rows = 5;
  const cols = 4;
  const rh = h / rows;
  const cw = w / cols;

  for (let r = 0; r < rows; r += 1) {
    const shift = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c += 1) {
      const x = c * cw + shift;
      const y = r * rh;
      const alt = hash2d(c + 5, r + 9, theme.floorNumber) > 0.5;
      ctx.fillStyle = alt ? theme.stonePrimary : theme.stoneSecondary;
      ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      bctx.fillStyle = alt ? '#bdbdbd' : '#9f9f9f';
      bctx.fillRect(x + 4, y + 4, cw - 8, rh - 8);

      ctx.fillStyle = 'rgba(255, 232, 185, 0.16)';
      ctx.fillRect(x + 3, y + 3, cw - 6, 3);
      ctx.fillStyle = 'rgba(4, 7, 15, 0.48)';
      ctx.fillRect(x + 3, y + rh - 6, cw - 6, 3);
    }
  }

  // Recessed gothic blind-arch niches along the masonry wall
  for (const ax of [128, 384]) {
    ctx.fillStyle = 'rgba(7, 10, 22, 0.34)';
    ctx.beginPath();
    ctx.moveTo(ax - 44, h);
    ctx.lineTo(ax - 44, 78);
    ctx.quadraticCurveTo(ax - 44, 28, ax, 18);
    ctx.quadraticCurveTo(ax + 44, 28, ax + 44, 78);
    ctx.lineTo(ax + 44, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = theme.inlayColor;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.globalAlpha = 1;

    bctx.fillStyle = '#525252';
    bctx.fillRect(ax - 38, 62, 76, h - 62);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.8, 1.0);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3.8, 1.0);

  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.075,
    roughness: 0.76,
    metalness: 0.14,
  });
  cache.set(key, mat);
  return mat;
}

export function getFlutedColumnMaterial(theme) {
  const key = `col_mat_${theme.floorNumber}`;
  if (cache.has(key)) return cache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = theme.stoneSecondary;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 16; i += 1) {
    const x = i * 16;
    ctx.fillStyle = 'rgba(8, 12, 24, 0.38)';
    ctx.fillRect(x + 3, 0, 6, 256);
    ctx.fillStyle = 'rgba(255, 236, 198, 0.18)';
    ctx.fillRect(x + 10, 0, 3, 256);
  }
  for (const y of [64, 128, 192]) {
    ctx.fillStyle = theme.mortarColor;
    ctx.fillRect(0, y, 256, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.06,
    roughness: 0.68,
    metalness: 0.18,
  });
  cache.set(key, mat);
  return mat;
}

export function getOakAndIronMaterial(variant = 'barrel') {
  const key = `oak_${variant}`;
  if (cache.has(key)) return cache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const woodA = variant === 'chest' ? '#6e3a1c' : '#854e25';
  const woodB = variant === 'chest' ? '#542a13' : '#6b3c1b';
  for (let i = 0; i < 8; i += 1) {
    const x = i * 32;
    ctx.fillStyle = i % 2 === 0 ? woodA : woodB;
    ctx.fillRect(x, 0, 32, 256);
    ctx.fillStyle = 'rgba(15, 8, 4, 0.45)';
    ctx.fillRect(x, 0, 3, 256);
    for (let g = 0; g < 6; g += 1) {
      ctx.fillStyle = 'rgba(255, 210, 150, 0.08)';
      ctx.fillRect(x + 6 + g * 4, (g * 37) % 180, 2, 70);
    }
  }

  // Riveted iron or gold bands
  const bandColor = variant === 'chest' ? '#e8ac35' : '#323a4f';
  const rivetColor = variant === 'chest' ? '#fff0ad' : '#8e9bb8';
  for (const by of [34, 206]) {
    ctx.fillStyle = bandColor;
    ctx.fillRect(0, by, 256, 20);
    for (let rx = 16; rx < 256; rx += 32) {
      ctx.fillStyle = rivetColor;
      ctx.beginPath();
      ctx.arc(rx, by + 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.05,
    roughness: variant === 'chest' ? 0.44 : 0.62,
    metalness: variant === 'chest' ? 0.36 : 0.24,
  });
  cache.set(key, mat);
  return mat;
}

export function getSanctuaryCarpetTexture() {
  const key = 'sanctuary_carpet';
  if (cache.has(key)) return cache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#6e192c';
  ctx.fillRect(8, 8, 240, 496);
  ctx.strokeStyle = '#e5a93c';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 220, 476);
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, 196, 452);

  for (let y = 64; y <= 448; y += 64) {
    ctx.strokeStyle = 'rgba(255, 208, 102, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, y - 20);
    ctx.lineTo(156, y);
    ctx.lineTo(128, y + 20);
    ctx.lineTo(100, y);
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function getAlchemicalAcidTexture() {
  const key = 'alchemical_acid_tex';
  if (cache.has(key)) return cache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#0b4f35');
  grad.addColorStop(0.5, '#17c972');
  grad.addColorStop(1, '#0b4f35');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Swirling luminous toxic currents
  for (let s = 0; s < 14; s += 1) {
    const y = 12 + s * 8;
    ctx.strokeStyle = s % 2 === 0 ? 'rgba(110, 255, 180, 0.48)' : 'rgba(9, 46, 32, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wy = y + Math.sin(x * 0.05 + s) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Bright bubbling alchemical pockets
  for (let b = 0; b < 28; b += 1) {
    const bx = 10 + Math.floor(hash2d(b, 3, 71) * 236);
    const by = 14 + Math.floor(hash2d(b, 9, 73) * 100);
    const br = 2 + Math.floor(hash2d(b, 15, 79) * 5);
    ctx.fillStyle = 'rgba(195, 255, 215, 0.78)';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function getRadialGlowTexture(innerRgba, midRgba) {
  const key = `glow_${innerRgba}_${midRgba}`;
  if (cache.has(key)) return cache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 3, 64, 64, 62);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.42, midRgba);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  cache.set(key, tex);
  return tex;
}
