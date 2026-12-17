import * as THREE from "three";
import { BIN_SPECS, type BinId, type BinSpec } from "../data/bins";

function drawMinimalRecycleMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(4, r * 0.14);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * 2 * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.32);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(r * 0.38, -r * 0.38);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(r * 0.18, -r * 0.46);
    ctx.lineTo(r * 0.38, -r * 0.38);
    ctx.lineTo(r * 0.35, -r * 0.58);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Friendly, soft-rounded icon pictograms with clean visual weight and welcoming geometry.
 */
function drawFriendlyPictogram(
  ctx: CanvasRenderingContext2D,
  id: BinId,
  cx: number,
  cy: number,
  primaryColor: string,
  cutoutAccent: string,
  scale = 1,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = primaryColor;
  ctx.fillStyle = primaryColor;
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (id === "plastico") {
    // Friendly rounded PET bottle with soft waist and label wave
    ctx.beginPath();
    ctx.moveTo(-22, -98);
    ctx.lineTo(22, -98);
    ctx.quadraticCurveTo(24, -72, 48, -42);
    ctx.lineTo(48, 88);
    ctx.quadraticCurveTo(48, 110, 26, 110);
    ctx.lineTo(-26, 110);
    ctx.quadraticCurveTo(-48, 110, -48, 88);
    ctx.lineTo(-48, -42);
    ctx.quadraticCurveTo(-24, -72, -22, -98);
    ctx.closePath();
    ctx.fill();

    // Rounded cap
    ctx.beginPath();
    ctx.roundRect(-22, -124, 44, 18, 8);
    ctx.fill();

    // Soft negative-space label band
    ctx.fillStyle = cutoutAccent;
    ctx.beginPath();
    ctx.roundRect(-34, -4, 68, 48, 10);
    ctx.fill();
  } else if (id === "ordinarios") {
    // Friendly soft-rounded waste basket + tidy bag knot
    ctx.beginPath();
    ctx.roundRect(-62, -52, 124, 152, 26);
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(-72, -74, 144, 24, 12);
    ctx.fill();

    // Cute soft vertical ribs in cutout accent
    ctx.fillStyle = cutoutAccent;
    ctx.beginPath();
    ctx.roundRect(-32, -16, 14, 78, 7);
    ctx.roundRect(-7, -16, 14, 78, 7);
    ctx.roundRect(18, -16, 14, 78, 7);
    ctx.fill();
  } else if (id === "organicos") {
    // Friendly plump apple / botanical leaf
    ctx.beginPath();
    ctx.arc(-20, 24, 52, 0, Math.PI * 2);
    ctx.arc(20, 24, 52, 0, Math.PI * 2);
    ctx.fill();

    // Leaf
    ctx.beginPath();
    ctx.moveTo(4, -36);
    ctx.quadraticCurveTo(10, -94, 62, -96);
    ctx.quadraticCurveTo(56, -42, 4, -36);
    ctx.fill();

    // Stem
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(-4, -64, -18, -82);
    ctx.stroke();

    // Soft highlight crescent
    ctx.strokeStyle = cutoutAccent;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(-26, 20, 26, Math.PI * 0.9, Math.PI * 1.45);
    ctx.stroke();
  } else if (id === "papel") {
    // Friendly rounded stacked sheets / folder
    ctx.beginPath();
    ctx.roundRect(-64, -92, 114, 154, 18);
    ctx.fill();

    ctx.fillStyle = cutoutAccent;
    ctx.beginPath();
    ctx.roundRect(-38, -46, 62, 12, 6);
    ctx.roundRect(-38, -14, 62, 12, 6);
    ctx.roundRect(-38, 18, 42, 12, 6);
    ctx.fill();

    // Second sheet peeking behind
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(64, -56);
    ctx.lineTo(64, 78);
    ctx.quadraticCurveTo(64, 96, 46, 96);
    ctx.lineTo(-34, 96);
    ctx.stroke();
  } else if (id === "vidrio") {
    // Friendly rounded glass jar with lid
    ctx.beginPath();
    ctx.roundRect(-52, -46, 104, 148, 28);
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(-38, -86, 76, 30, 12);
    ctx.fill();

    // Subtle glass reflection mark
    ctx.strokeStyle = cutoutAccent;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-26, -12);
    ctx.lineTo(-26, 64);
    ctx.stroke();
  } else if (id === "metal") {
    // Friendly soda/beverage can
    ctx.beginPath();
    ctx.roundRect(-50, -84, 100, 184, 28);
    ctx.fill();

    // Can rim + tab
    ctx.beginPath();
    ctx.roundRect(-38, -104, 76, 14, 7);
    ctx.fill();

    ctx.fillStyle = cutoutAccent;
    ctx.beginPath();
    ctx.roundRect(-34, -26, 68, 66, 12);
    ctx.fill();
  } else if (id === "peligrosos") {
    // Friendly rounded hazard shield/triangle
    ctx.beginPath();
    ctx.moveTo(0, -96);
    ctx.lineTo(96, 78);
    ctx.quadraticCurveTo(106, 96, 86, 96);
    ctx.lineTo(-86, 96);
    ctx.quadraticCurveTo(-106, 96, -96, 78);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = cutoutAccent;
    ctx.beginPath();
    ctx.roundRect(-9, -34, 18, 66, 9);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 62, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Fine satin polymer micro-grain normal & roughness maps for realistic soft light diffusion.
 */
export function createPolymerGrainTextures(maxAnisotropy: number): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const hData = new Float32Array(size * size);

  let seed = 2026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < size * size; i++) {
    hData[i] = rand() * 0.65 + rand() * 0.35;
  }

  const nCanvas = document.createElement("canvas");
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext("2d")!;
  const nImg = nCtx.createImageData(size, size);

  const rCanvas = document.createElement("canvas");
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d")!;
  const rImg = rCtx.createImageData(size, size);

  const strength = 0.65;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const hL = hData[y * size + ((x - 1 + size) % size)];
      const hR = hData[y * size + ((x + 1) % size)];
      const hU = hData[((y - 1 + size) % size) * size + x];
      const hD = hData[((y + 1) % size) * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const p = idx * 4;
      nImg.data[p] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      nImg.data[p + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      nImg.data[p + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      nImg.data[p + 3] = 255;

      const rVal = Math.round((0.84 + (hData[idx] - 0.5) * 0.14) * 255);
      rImg.data[p] = rVal;
      rImg.data[p + 1] = rVal;
      rImg.data[p + 2] = rVal;
      rImg.data[p + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(7, 5);
  normalMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(7, 5);
  roughnessMap.anisotropy = maxAnisotropy;

  return { normalMap, roughnessMap };
}

/**
 * Friendly designer front graphic with soft medallion backdrop, rounded typography, and clean hierarchy.
 */
export function createFrontDecalTexture(
  spec: BinSpec,
  decalMode: "dark" | "light",
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const width = 1024;
  const height = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, width, height);

  const isDarkInk = decalMode === "dark";
  const primaryInk = isDarkInk ? "#1d2128" : "#ffffff";
  const secondaryInk = isDarkInk
    ? "rgba(29, 33, 40, 0.60)"
    : "rgba(255, 255, 255, 0.82)";
  const medallionBg = isDarkInk
    ? "rgba(29, 33, 40, 0.06)"
    : "rgba(255, 255, 255, 0.16)";
  const cutoutColor = isDarkInk ? "#f1ede6" : spec.colorHex;
  const accentBarColor = isDarkInk
    ? spec.colorHex
    : "rgba(255, 255, 255, 0.90)";

  const cx = width * 0.5;

  // 1. Friendly pill accent bar at top
  ctx.fillStyle = accentBarColor;
  ctx.beginPath();
  ctx.roundRect(cx - 96, 128, 192, 14, 7);
  ctx.fill();

  // 2. Category Title
  ctx.fillStyle = primaryInk;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const titleFontSize = spec.headerTitle.length > 10 ? 84 : 100;
  ctx.font = `700 ${titleFontSize}px "Outfit", "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(spec.headerTitle, cx, 240);

  // 3. Friendly Subtitle
  ctx.fillStyle = secondaryInk;
  ctx.font = '500 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(spec.headerSubtitle, cx, 326);

  // 4. Soft Circular Medallion + Friendly Pictogram
  ctx.fillStyle = medallionBg;
  ctx.beginPath();
  ctx.arc(cx, 735, 238, 0, Math.PI * 2);
  ctx.fill();

  drawFriendlyPictogram(ctx, spec.id, cx, 735, primaryInk, cutoutColor, 1.25);

  // 5. Friendly capacity & index footer
  drawMinimalRecycleMark(ctx, cx - 98, 1250, 32, secondaryInk);

  ctx.fillStyle = secondaryInk;
  ctx.font = '600 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(`0${spec.keyNumber} · ${spec.capacityLabel}`, cx - 42, 1254);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createLidTopTexture(
  spec: BinSpec,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, size, size);

  // Subtle soft circle behind top icon
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.42, 185, 0, Math.PI * 2);
  ctx.fill();

  drawFriendlyPictogram(
    ctx,
    spec.id,
    size * 0.5,
    size * 0.42,
    "rgba(255,255,255,0.95)",
    spec.lidColorHex,
    0.96,
  );

  ctx.fillStyle = "rgba(255,255,255,0.95)";
  const fontSize = spec.headerTitle.length > 10 ? 60 : 70;
  ctx.font = `700 ${fontSize}px "Outfit", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(spec.headerTitle, size * 0.5, size * 0.74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Warm, friendly architectural overhead signage board with color-coded badges & icons.
 */
export function createStationHeaderTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const width = 4096;
  const height = 300;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  // Warm charcoal architectural fascia
  ctx.fillStyle = "#242830";
  ctx.fillRect(0, 0, width, height);

  const panelW = width / BIN_SPECS.length;
  BIN_SPECS.forEach((spec, idx) => {
    const x = idx * panelW;
    const pad = 20;

    // Soft rounded card inside the rail
    ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
    ctx.beginPath();
    ctx.roundRect(x + pad, 20, panelW - pad * 2, height - 40, 22);
    ctx.fill();

    // Color-coded pill header accent
    ctx.fillStyle = spec.lidColorHex;
    ctx.beginPath();
    ctx.roundRect(x + pad + 26, 36, panelW - (pad + 26) * 2, 16, 8);
    ctx.fill();

    const centerX = x + panelW * 0.5;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#ffffff";
    const titleSize = spec.headerTitle.length > 10 ? 52 : 60;
    ctx.font = `700 ${titleSize}px "Outfit", sans-serif`;
    ctx.fillText(spec.headerTitle, centerX, 140);

    ctx.fillStyle = "rgba(226, 232, 240, 0.78)";
    ctx.font = '500 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.headerSubtitle, centerX, 214);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Warm honed terrazzo / natural architectural stone floor with delicate aggregate flecks.
 */
export function createFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d")!;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  ctx.fillStyle = "#dad4c8";
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#c4c4c4";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#888888";
  bCtx.fillRect(0, 0, size, size);

  const tiles = 2;
  const tileSize = size / tiles;
  const grout = 4;

  let seed = 77;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const x = c * tileSize + grout * 0.5;
      const y = r * tileSize + grout * 0.5;
      const w = tileSize - grout;
      const h = tileSize - grout;

      const base = (r + c) % 2 === 0 ? 236 : 232;
      ctx.fillStyle = `rgb(${base}, ${base - 4}, ${base - 11})`;
      ctx.fillRect(x, y, w, h);

      // Subtle warm terrazzo aggregate flecks
      for (let s = 0; s < 480; s++) {
        const sx = x + rand() * w;
        const sy = y + rand() * h;
        const sr = 1.2 + rand() * 3.8;
        const pick = rand();
        ctx.fillStyle =
          pick < 0.33
            ? "rgba(155,142,126,0.065)"
            : pick < 0.66
              ? "rgba(195,180,162,0.07)"
              : "rgba(255,252,248,0.09)";
        ctx.beginPath();
        ctx.arc(sx, sy, sr * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }

      rCtx.fillStyle = "#6c6c6c";
      rCtx.fillRect(x, y, w, h);
      bCtx.fillStyle = "#dadada";
      bCtx.fillRect(x, y, w, h);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7, 5);
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(7, 5);
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(7, 5);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap, bumpMap };
}

/**
 * Warm architectural light-oak acoustic wood slat wall + soft plaster backdrop.
 * Makes the environment feel welcoming, organic, and photorealistic.
 */
export function createWallTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const width = 2048;
  const height = 1024;
  const cCanvas = document.createElement("canvas");
  cCanvas.width = width;
  cCanvas.height = height;
  const ctx = cCanvas.getContext("2d")!;

  const bCanvas = document.createElement("canvas");
  bCanvas.width = width;
  bCanvas.height = height;
  const bCtx = bCanvas.getContext("2d")!;

  const rCanvas = document.createElement("canvas");
  rCanvas.width = width;
  rCanvas.height = height;
  const rCtx = rCanvas.getContext("2d")!;

  // Soft warm plaster background
  ctx.fillStyle = "#ece7de";
  ctx.fillRect(0, 0, width, height);
  bCtx.fillStyle = "#909090";
  bCtx.fillRect(0, 0, width, height);
  rCtx.fillStyle = "#dedede";
  rCtx.fillRect(0, 0, width, height);

  // Subtle vertical acoustic warm-oak wood slats in the central zone & repeating panels
  const slats = 48;
  const slatPitch = width / slats;
  const slatW = slatPitch * 0.64;

  let seed = 313;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < slats; i++) {
    const x = i * slatPitch;
    // Acoustic felt shadow gap between slats
    ctx.fillStyle = "#b9b1a5";
    ctx.fillRect(x + slatW, 0, slatPitch - slatW, height);
    bCtx.fillStyle = "#383838";
    bCtx.fillRect(x + slatW, 0, slatPitch - slatW, height);
    rCtx.fillStyle = "#f2f2f2";
    rCtx.fillRect(x + slatW, 0, slatPitch - slatW, height);

    // Warm natural light ash/oak slat
    const toneShift = (rand() - 0.5) * 14;
    const R = Math.round(218 + toneShift);
    const G = Math.round(198 + toneShift * 0.9);
    const B = Math.round(172 + toneShift * 0.75);
    ctx.fillStyle = `rgb(${R}, ${G}, ${B})`;
    ctx.fillRect(x, 0, slatW, height);

    // Subtle longitudinal wood grain lines
    for (let g = 0; g < 6; g++) {
      const gx = x + rand() * (slatW - 2);
      ctx.fillStyle =
        g % 2 === 0 ? "rgba(135, 102, 68, 0.08)" : "rgba(255, 248, 238, 0.08)";
      ctx.fillRect(gx, 0, 1.8, height);
    }

    // Slat edge bevel highlight
    ctx.fillStyle = "rgba(255,250,242,0.18)";
    ctx.fillRect(x, 0, 2, height);
    ctx.fillStyle = "rgba(105,82,58,0.15)";
    ctx.fillRect(x + slatW - 2, 0, 2, height);

    bCtx.fillStyle = "#d8d8d8";
    bCtx.fillRect(x, 0, slatW, height);
    rCtx.fillStyle = "#a8a8a8";
    rCtx.fillRect(x, 0, slatW, height);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(3.2, 1);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.repeat.set(3.2, 1);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.repeat.set(3.2, 1);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.06,
    size * 0.5,
    size * 0.5,
    size * 0.5,
  );
  grad.addColorStop(0, "rgba(15, 23, 42, 0.58)");
  grad.addColorStop(0.5, "rgba(15, 23, 42, 0.22)");
  grad.addColorStop(1, "rgba(15, 23, 42, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
