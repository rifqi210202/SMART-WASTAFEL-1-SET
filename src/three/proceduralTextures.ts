import * as THREE from 'three';
import type { CounterFinishId } from './vanitySpec';

export interface StoneTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createStoneTextureSet(
  finish: CounterFinishId,
  maxAnisotropy: number,
): StoneTextureSet {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(finish === 'carrara' ? 1041 : finish === 'nero' ? 2089 : 3077);

  if (finish === 'carrara') {
    cCtx.fillStyle = '#f3f1ec';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Subtle cloudy calcite undertones
    for (let i = 0; i < 48; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 45 + rand() * 110;
      const grad = cCtx.createRadialGradient(x, y, 4, x, y, r);
      grad.addColorStop(0, 'rgba(182, 179, 173, 0.14)');
      grad.addColorStop(1, 'rgba(243, 241, 236, 0)');
      cCtx.fillStyle = grad;
      cCtx.fillRect(0, 0, size, size);
    }

    // Diagonal Carrara veining
    for (let v = 0; v < 18; v++) {
      const startX = rand() * size;
      const startY = rand() * size;
      const primary = v < 6;
      cCtx.beginPath();
      bCtx.beginPath();
      let px = startX;
      let py = startY;
      cCtx.moveTo(px, py);
      bCtx.moveTo(px, py);
      const steps = 26;
      for (let s = 0; s < steps; s++) {
        px += (14 + rand() * 14) * (primary ? 1.15 : 0.85);
        py += (rand() - 0.35) * 18;
        cCtx.lineTo(px, py);
        bCtx.lineTo(px, py);
      }
      cCtx.strokeStyle = primary
        ? `rgba(128, 126, 122, ${0.22 + rand() * 0.18})`
        : `rgba(155, 152, 146, ${0.12 + rand() * 0.12})`;
      cCtx.lineWidth = primary ? 1.6 + rand() * 2.2 : 0.7 + rand() * 1.1;
      cCtx.stroke();

      bCtx.strokeStyle = 'rgba(105, 105, 105, 0.32)';
      bCtx.lineWidth = primary ? 1.8 : 0.8;
      bCtx.stroke();
    }
  } else if (finish === 'nero') {
    cCtx.fillStyle = '#18191c';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Subtle dark charcoal & warm-stone mineral clouds matching reference Nero Marquina slab
    for (let i = 0; i < 65; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 30 + rand() * 105;
      const grad = cCtx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, i % 3 === 0 ? 'rgba(62, 54, 46, 0.30)' : 'rgba(42, 43, 47, 0.32)');
      grad.addColorStop(1, 'rgba(24, 25, 28, 0)');
      cCtx.fillStyle = grad;
      cCtx.fillRect(0, 0, size, size);
    }

    // Crisp organic white & warm-taupe calcite veins with fine branching capillaries
    for (let v = 0; v < 34; v++) {
      let px = rand() * size;
      let py = rand() * size;
      const isWarm = v % 3 === 0;
      const isPrimary = v < 10;
      cCtx.beginPath();
      bCtx.beginPath();
      cCtx.moveTo(px, py);
      bCtx.moveTo(px, py);
      const steps = isPrimary ? 32 : 18;
      for (let s = 0; s < steps; s++) {
        px += (isPrimary ? 10 : 8) + rand() * 14;
        py += (rand() - 0.48) * (isPrimary ? 16 : 12);
        cCtx.lineTo(px, py);
        bCtx.lineTo(px, py);
      }
      cCtx.strokeStyle = isWarm
        ? `rgba(196, 176, 148, ${isPrimary ? 0.36 : 0.22})`
        : `rgba(235, 232, 226, ${isPrimary ? 0.42 : 0.24})`;
      cCtx.lineWidth = isPrimary ? 1.4 + rand() * 1.4 : 0.6 + rand() * 0.8;
      cCtx.stroke();

      bCtx.strokeStyle = 'rgba(165, 165, 165, 0.35)';
      bCtx.lineWidth = isPrimary ? 1.3 : 0.8;
      bCtx.stroke();
    }
  } else {
    // Warm architectural vein-cut travertine
    cCtx.fillStyle = '#ddd0bc';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#868686';
    bCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 3) {
      const wave = Math.sin(y * 0.045) * 10 + Math.cos(y * 0.017) * 8;
      const delta = (rand() - 0.5) * 18 + wave * 0.4;
      const r = Math.min(240, Math.max(165, Math.round(218 + delta)));
      const g = Math.min(230, Math.max(150, Math.round(204 + delta * 0.92)));
      const b = Math.min(212, Math.max(130, Math.round(182 + delta * 0.82)));
      cCtx.fillStyle = `rgba(${r},${g},${b},0.65)`;
      cCtx.fillRect(0, y, size, 3.5);

      const bv = Math.round(128 + delta * 0.7);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(0, y, size, 3);
    }

    // Subtle limestone pores
    for (let p = 0; p < 220; p++) {
      const px = rand() * size;
      const py = rand() * size;
      const pw = 4 + rand() * 14;
      const ph = 1 + rand() * 2;
      cCtx.fillStyle = 'rgba(150, 134, 112, 0.22)';
      cCtx.fillRect(px, py, pw, ph);
      bCtx.fillStyle = 'rgba(72, 72, 72, 0.5)';
      bCtx.fillRect(px, py, pw, ph);
    }
  }

  return {
    map: configureTexture(colorCanvas, true, maxAnisotropy, 1.5, 0.7),
    bumpMap: configureTexture(bumpCanvas, false, maxAnisotropy, 1.5, 0.7),
  };
}

export function createWalnutWoodTextures(maxAnisotropy: number): StoneTextureSet {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(8821);
  // Deep rich roasted American walnut base matching the reference modesty panels
  cCtx.fillStyle = '#3b2314';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Authentic quarter-sawn vertical walnut planks & natural flowing wood fibers (pixel-smooth)
  const imgColor = cCtx.getImageData(0, 0, size, size);
  const imgBump = bCtx.getImageData(0, 0, size, size);
  const cData = imgColor.data;
  const bData = imgBump.data;

  // Deterministic per-column subtle veneer variation
  const colBias = new Float32Array(size);
  for (let x = 0; x < size; x++) {
    colBias[x] =
      Math.sin(x * 0.045) * 6.5 +
      Math.sin(x * 0.13 + 1.2) * 3.8 +
      (rand() - 0.5) * 3.2;
  }

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    // Soft ambient occlusion shadow under top fascia apron (top 24% of panel)
    const topAo = ny < 0.28 ? 0.62 + 0.38 * (ny / 0.28) : 1.0;

    for (let x = 0; x < size; x++) {
      const nx = x / size;
      // Gently flowing organic walnut grain coordinate (vertical with subtle crown wave)
      const crownWave =
        Math.sin(ny * Math.PI * 2.1 + Math.cos(nx * Math.PI * 3.2) * 0.8) * 10.0 +
        Math.sin(nx * 14.0 + ny * 3.4) * 4.5;
      const gCoord = x * 0.26 + crownWave * 0.38;
      const rings = Math.sin(gCoord) * 0.5 + 0.5;
      const fineFiber = Math.sin(x * 1.15 + Math.sin(y * 0.03) * 2.5) * 0.5 + 0.5;
      const darkStreak = Math.pow(Math.sin(gCoord * 0.55 + 0.8) * 0.5 + 0.5, 4.0);

      const grainDelta =
        (rings - 0.5) * 20.0 +
        (fineFiber - 0.5) * 7.5 -
        darkStreak * 15.0 +
        colBias[x];

      const r = Math.min(108, Math.max(24, Math.round((68 + grainDelta) * topAo)));
      const g = Math.min(68, Math.max(14, Math.round((41 + grainDelta * 0.65) * topAo)));
      const b = Math.min(44, Math.max(8, Math.round((24 + grainDelta * 0.44) * topAo)));

      const idx = (y * size + x) * 4;
      cData[idx] = r;
      cData[idx + 1] = g;
      cData[idx + 2] = b;
      cData[idx + 3] = 255;

      const bv = Math.min(185, Math.max(70, Math.round(128 + grainDelta * 1.1)));
      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;
    }
  }
  cCtx.putImageData(imgColor, 0, 0);
  bCtx.putImageData(imgBump, 0, 0);

  // Subtle fine dark wood pores
  for (let i = 0; i < 620; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 14 + rand() * 48;
    cCtx.fillStyle = 'rgba(20, 11, 6, 0.25)';
    cCtx.fillRect(x, y, 1, h);
    bCtx.fillStyle = 'rgba(65, 65, 65, 0.38)';
    bCtx.fillRect(x, y, 1, h);
  }

  return {
    map: configureTexture(colorCanvas, true, maxAnisotropy, 1, 1),
    bumpMap: configureTexture(bumpCanvas, false, maxAnisotropy, 1, 1),
  };
}

export function createBraidedHoseTextures(maxAnisotropy: number): StoneTextureSet {
  const size = 128;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#9ca3af';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, size, size);

  const step = 16;
  for (let i = -size; i < size * 2; i += step) {
    cCtx.strokeStyle = '#d1d5db';
    cCtx.lineWidth = 4;
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i + size, size);
    cCtx.stroke();

    cCtx.strokeStyle = '#6b7280';
    cCtx.lineWidth = 3;
    cCtx.beginPath();
    cCtx.moveTo(i + size, 0);
    cCtx.lineTo(i, size);
    cCtx.stroke();

    bCtx.strokeStyle = '#d8d8d8';
    bCtx.lineWidth = 4;
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i + size, size);
    bCtx.stroke();

    bCtx.strokeStyle = '#a8a8a8';
    bCtx.lineWidth = 3;
    bCtx.beginPath();
    bCtx.moveTo(i + size, 0);
    bCtx.lineTo(i, size);
    bCtx.stroke();
  }

  return {
    map: configureTexture(colorCanvas, true, maxAnisotropy, 10, 2),
    bumpMap: configureTexture(bumpCanvas, false, maxAnisotropy, 10, 2),
  };
}

/**
 * High-contrast architectural Hot (Red) / Cold (Blue) arc collar texture
 * mapped onto the side temperature mixer collar of each sensor faucet.
 */
export function createTempCollarTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.4;

  // Cold arc (blue, bottom-left to top-left)
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.strokeStyle = '#2563eb';
  ctx.arc(cx, cy, r, Math.PI * 0.65, Math.PI * 1.38);
  ctx.stroke();

  // Hot arc (red, top-right to bottom-right)
  ctx.beginPath();
  ctx.strokeStyle = '#dc2626';
  ctx.arc(cx, cy, r, -Math.PI * 0.38, Math.PI * 0.35);
  ctx.stroke();

  // Neutral center tick
  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - 4, 14, 8, 22);

  // Subtle C and H dots
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(cx - 56, cy + 56, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(cx + 56, cy + 56, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Subtle backlit capacitive touch switch icon etched on the bottom-center of the mirror.
 */
export function createMirrorTouchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Outer capacitive ring
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.92)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.stroke();

  // Power icon arc
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 42, -Math.PI * 0.22, Math.PI * 1.22);
  ctx.stroke();

  // Vertical power line
  ctx.beginPath();
  ctx.moveTo(cx, cy - 50);
  ctx.lineTo(cx, cy - 6);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft radial ground contact shadow texture beneath the vanity legs.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Soft wide shadow under entire vanity footprint
  ctx.save();
  ctx.scale(1, 0.5);
  const grad = ctx.createRadialGradient(w / 2, h, 36, w / 2, h, 240);
  grad.addColorStop(0, 'rgba(28, 25, 23, 0.42)');
  grad.addColorStop(0.55, 'rgba(28, 25, 23, 0.22)');
  grad.addColorStop(1, 'rgba(28, 25, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h * 2);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Large-format honed architectural porcelain tile texture for the studio wall backdrop.
 */
export function createStudioWallTileTexture(maxAnisotropy: number): StoneTextureSet {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(5512);
  cCtx.fillStyle = '#ddd7cc';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  // Subtle matte stone speckle
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 205 + Math.round((rand() - 0.5) * 18);
    cCtx.fillStyle = `rgba(${v},${v - 4},${v - 11},0.25)`;
    cCtx.fillRect(x, y, 2, 2);
  }

  // Crisp 2x2 architectural grout lines
  cCtx.strokeStyle = '#c5beb2';
  cCtx.lineWidth = 3;
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 4;

  const lines = [0, size / 2];
  for (const pos of lines) {
    cCtx.beginPath();
    cCtx.moveTo(pos, 0);
    cCtx.lineTo(pos, size);
    cCtx.moveTo(0, pos);
    cCtx.lineTo(size, pos);
    cCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(pos, 0);
    bCtx.lineTo(pos, size);
    bCtx.moveTo(0, pos);
    bCtx.lineTo(size, pos);
    bCtx.stroke();
  }

  return {
    map: configureTexture(colorCanvas, true, maxAnisotropy, 5, 3),
    bumpMap: configureTexture(bumpCanvas, false, maxAnisotropy, 5, 3),
  };
}
