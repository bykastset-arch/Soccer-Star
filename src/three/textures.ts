import * as THREE from 'three';

export function createPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Base turf green
  ctx.fillStyle = '#1f6e33';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Mowed alternating grass stripes (18 bands along X length)
  const bands = 18;
  const bandW = canvas.width / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#247b3a' : '#1b642d';
    ctx.fillRect(i * bandW, 0, bandW, canvas.height);
  }

  // Cross-mow subtle horizontal weave
  ctx.globalAlpha = 0.06;
  const hBands = 12;
  const hBandH = canvas.height / hBands;
  for (let j = 0; j < hBands; j++) {
    if (j % 2 === 0) {
      ctx.fillStyle = '#bef264';
      ctx.fillRect(0, j * hBandH, canvas.width, hBandH);
    }
  }
  ctx.globalAlpha = 1;

  // Fine organic grass grain noise
  ctx.globalAlpha = 0.07;
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    ctx.fillStyle = i % 2 === 0 ? '#0d3b19' : '#4ade80';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Field markings in crisp chalk white
  // Pitch coordinates mapped inside texture with margin:
  // Pitch length = 105m, width = 68m. Let's map pitch area to margins (80px X, 60px Y)
  const padX = 90;
  const padY = 64;
  const fW = canvas.width - padX * 2;
  const fH = canvas.height - padY * 2;

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';

  // Outer touchlines
  ctx.strokeRect(padX, padY, fW, fH);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(padX + fW / 2, padY);
  ctx.lineTo(padX + fW / 2, padY + fH);
  ctx.stroke();

  // Center circle (radius 9.15m -> ~ 9.15/105 * fW)
  const mToX = fW / 105;
  const mToY = fH / 68;
  ctx.beginPath();
  ctx.ellipse(padX + fW / 2, padY + fH / 2, 9.15 * mToX, 9.15 * mToY, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Center spot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(padX + fW / 2, padY + fH / 2, 6, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes (16.5m deep, 40.32m wide)
  const penW = 16.5 * mToX;
  const penH = 40.32 * mToY;
  const penY = padY + (fH - penH) / 2;

  // Left penalty box
  ctx.strokeRect(padX, penY, penW, penH);
  // Right penalty box
  ctx.strokeRect(padX + fW - penW, penY, penW, penH);

  // 6-yard goal areas (5.5m deep, 18.32m wide)
  const sixW = 5.5 * mToX;
  const sixH = 18.32 * mToY;
  const sixY = padY + (fH - sixH) / 2;
  ctx.strokeRect(padX, sixY, sixW, sixH);
  ctx.strokeRect(padX + fW - sixW, sixY, sixW, sixH);

  // Penalty spots (11m from goal line)
  ctx.beginPath();
  ctx.arc(padX + 11 * mToX, padY + fH / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(padX + fW - 11 * mToX, padY + fH / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  // Penalty D arcs
  ctx.beginPath();
  ctx.ellipse(padX + 11 * mToX, padY + fH / 2, 9.15 * mToX, 9.15 * mToY, 0, -0.92, 0.92);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(padX + fW - 11 * mToX, padY + fH / 2, 9.15 * mToX, 9.15 * mToY, 0, Math.PI - 0.92, Math.PI + 0.92);
  ctx.stroke();

  // Corner arcs
  const cR = 1.4 * mToX;
  const corners: [number, number, number, number][] = [
    [padX, padY, 0, Math.PI / 2],
    [padX + fW, padY, Math.PI / 2, Math.PI],
    [padX + fW, padY + fH, Math.PI, Math.PI * 1.5],
    [padX, padY + fH, Math.PI * 1.5, Math.PI * 2],
  ];
  for (const [cx, cy, sa, ea] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, cR, sa, ea);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createBallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Classic modern match-ball panel pattern (Telstar / Pro league style)
  const cols = 6;
  const rows = 3;
  const cw = canvas.width / cols;
  const ch = canvas.height / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * cw + (r % 2 === 0 ? 0 : cw * 0.25);
      const cy = (r + 0.5) * ch;
      // Dark pentagon
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const px = cx + Math.cos(ang) * 20;
        const py = cy + Math.sin(ang) * 20;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // Dynamic emerald/gold speed accent lines
      ctx.strokeStyle = (r + c) % 2 === 0 ? '#10b981' : '#f59e0b';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // Seam grid
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = 2;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * cw, 0);
    ctx.lineTo(c * cw, canvas.height);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createJerseyTexture(
  primaryColor: string,
  secondaryColor: string,
  accentColor: string,
  jerseyNumber: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle diagonal pro kit pattern
  ctx.fillStyle = secondaryColor;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(0, 0, 256, 48);
  ctx.fillRect(108, 0, 40, 256);
  ctx.globalAlpha = 1;

  // Collar / side accent trim
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillRect(0, 244, 256, 12);

  // Back number on one half of UV cylinder (back faces camera in gameplay)
  ctx.fillStyle = accentColor === primaryColor ? '#ffffff' : accentColor;
  ctx.strokeStyle = '#090d14';
  ctx.lineWidth = 6;
  ctx.font = 'bold 94px Oswald, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // CylinderGeometry seam is at angle 0 (+Z front, -Z back depending on rotation)
  ctx.strokeText(String(jerseyNumber), 128, 134);
  ctx.fillText(String(jerseyNumber), 128, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createNetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.lineWidth = 4;

  const step = 32;
  for (let x = 0; x <= 128; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y <= 128; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 6);
  tex.needsUpdate = true;
  return tex;
}

export function createAdBoardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const sponsors = [
    { bg: '#0f172a', fg: '#10b981', text: 'SOCCER STAR 3D' },
    { bg: '#064e3b', fg: '#fde047', text: 'APEX STRIKE PRO' },
    { bg: '#1e293b', fg: '#38bdf8', text: 'VOLT ENERGY' },
    { bg: '#18181b', fg: '#f59e0b', text: 'EUROJET CUP' },
  ];

  const segW = canvas.width / sponsors.length;
  sponsors.forEach((sp, i) => {
    ctx.fillStyle = sp.bg;
    ctx.fillRect(i * segW, 0, segW, 128);
    ctx.fillStyle = sp.fg;
    ctx.fillRect(i * segW, 0, segW, 8);
    ctx.fillRect(i * segW, 120, segW, 8);
    ctx.font = 'bold 34px Oswald, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sp.text, i * segW + segW / 2, 66);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(5, 1);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.26)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
