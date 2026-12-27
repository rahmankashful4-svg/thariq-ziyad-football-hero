import * as THREE from 'three';
import type { StadiumData } from '../types/game';

export function createPitchTexture(stadium: StadiumData): THREE.CanvasTexture {
  const w = 1024;
  const h = 1536;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base grass stripes
  const stripeCount = 12;
  const stripeH = h / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? stadium.grassLight : stadium.grassDark;
    ctx.fillRect(0, i * stripeH, w, stripeH + 1);
  }

  // Subtle mowed grass texture noise
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(x, y, 2, 5);
  }

  // Subtle pitch apron margin
  const m = 48;
  const pw = w - m * 2;
  const ph = h - m * 2;

  // Chalk white markings
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = 7;

  // Outer boundary
  ctx.strokeRect(m, m, pw, ph);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(m, h / 2);
  ctx.lineTo(w - m, h / 2);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 128, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 10, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  const boxW = pw * 0.62;
  const boxH = ph * 0.17;
  const sixW = pw * 0.30;
  const sixH = ph * 0.06;

  // Top (Away) box
  ctx.strokeRect((w - boxW) / 2, m, boxW, boxH);
  ctx.strokeRect((w - sixW) / 2, m, sixW, sixH);
  ctx.beginPath();
  ctx.arc(w / 2, m + boxH * 0.68, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2, m + boxH * 0.68, 92, 0.64, Math.PI - 0.64);
  ctx.stroke();

  // Bottom (Home) box
  ctx.strokeRect((w - boxW) / 2, h - m - boxH, boxW, boxH);
  ctx.strokeRect((w - sixW) / 2, h - m - sixH, sixW, sixH);
  ctx.beginPath();
  ctx.arc(w / 2, h - m - boxH * 0.68, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2, h - m - boxH * 0.68, 92, Math.PI + 0.64, Math.PI * 2 - 0.64);
  ctx.stroke();

  // Corner arcs
  const cr = 26;
  ctx.beginPath();
  ctx.arc(m, m, cr, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - m, m, cr, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(m, h - m, cr, -Math.PI / 2, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - m, h - m, cr, Math.PI, -Math.PI / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoccerBallTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  // Classic bold panels for crisp spin visibility
  ctx.fillStyle = '#111827';
  const spots = [
    [64, 64], [192, 64], [320, 64], [448, 64],
    [128, 128], [256, 128], [384, 128], [0, 128], [512, 128],
    [64, 192], [192, 192], [320, 192], [448, 192],
  ];
  spots.forEach(([x, y]) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = x + Math.cos(a) * 26;
      const py = y + Math.sin(a) * 26;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  });

  // Gold accent seams
  ctx.strokeStyle = '#f5b82e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2);
  return tex;
}

export function createJerseyBackTexture(
  primary: string,
  secondary: string,
  number: number,
  shortName: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);

  // Athletic side stripes
  ctx.fillStyle = secondary;
  ctx.fillRect(0, 0, 28, 256);
  ctx.fillRect(228, 0, 28, 256);

  // Contrast check for text
  const isLight = ['#f8fafc', '#facc15', '#f5b82e', '#60a5fa', '#38bdf8'].includes(primary.toLowerCase());
  ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Player name
  ctx.font = 'bold 34px "Barlow Condensed", sans-serif';
  ctx.fillText(shortName.slice(0, 10), 128, 62);

  // Jersey number
  ctx.font = '800 124px "Barlow Condensed", sans-serif';
  ctx.fillText(String(number), 128, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAdBoardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#091a14';
  ctx.fillRect(0, 0, canvas.width, 96);

  ctx.fillStyle = '#f5b82e';
  ctx.fillRect(0, 0, canvas.width, 6);
  ctx.fillRect(0, 90, canvas.width, 6);

  ctx.font = '800 38px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels = ['THARIQ ZIYAD HERO', 'MALAYSIA HARIMAU', 'FOOTBALL HERO 3D', 'LIGA JUARA'];
  const seg = canvas.width / labels.length;
  labels.forEach((lbl, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#f5b82e' : '#f8fafc';
    ctx.fillText(lbl, i * seg + seg / 2, 50);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
