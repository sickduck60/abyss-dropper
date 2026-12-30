import * as THREE from 'three';
import { BiomeId, BIOME_THEMES } from './themes';

const wallTextureCache = new Map<BiomeId, THREE.CanvasTexture>();
let waterCausticTexture: THREE.CanvasTexture | null = null;
let particleGlowTexture: THREE.CanvasTexture | null = null;
let starSparkleTexture: THREE.CanvasTexture | null = null;

/**
 * Generates low-contrast cool procedural wall textures (#2B3544 range) so walls
 * stay visually behind the action and never compete with the 30% spirit or 10% hazards.
 */
export function getWallTexture(biomeId: BiomeId): THREE.CanvasTexture {
  const cached = wallTextureCache.get(biomeId);
  if (cached) return cached;

  const theme = BIOME_THEMES[biomeId];
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base Muted Blue-Grey (#2B3544)
  ctx.fillStyle = `#${theme.wallBaseColor.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, size, size);

  const subtleLine = `#${theme.wallAccentColor.toString(16).padStart(6, '0')}`;
  ctx.strokeStyle = subtleLine;

  if (biomeId === 'cenote') {
    ctx.globalAlpha = 0.2;
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#222b38' : '#303b4c';
      ctx.fillRect(0, y, size, 30);
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < size; x += 64) {
        ctx.strokeRect(x + 1, y + 1, 62, 28);
      }
    }
  } else if (biomeId === 'biolume') {
    ctx.globalAlpha = 0.18;
    ctx.lineWidth = 2;
    for (let y = 0; y < size; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const cx = (i * 71 + 19) % size;
      const cy = (i * 43 + 11) % size;
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#7ce8ff';
      ctx.beginPath();
      ctx.arc(cx, cy, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biomeId === 'obsidian') {
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const x = (i * 47) % size;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo((x + 28) % size, size * 0.45);
      ctx.lineTo((x + 10) % size, size);
      ctx.stroke();
    }
  } else if (biomeId === 'cryo') {
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    for (let i = -size; i < size * 2; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 64, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 64, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
  } else if (biomeId === 'neon') {
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.5;
    for (let x = 0; x < size; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    for (let y = 0; y < size; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
  } else {
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    for (let y = 0; y < size; y += 64) {
      ctx.strokeRect(4, y + 4, size - 8, 56);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  wallTextureCache.set(biomeId, tex);
  return tex;
}

export function getWaterCausticTexture(): THREE.CanvasTexture {
  if (waterCausticTexture) return waterCausticTexture;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0e383c';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const x = (i * 67 + 23) % size;
    const y = (i * 97 + 41) % size;
    const r = 18 + (i % 24);
    const grad = ctx.createRadialGradient(x, y, r * 0.35, x, y, r);
    grad.addColorStop(0, 'rgba(124, 232, 255, 0.0)');
    grad.addColorStop(0.75, 'rgba(124, 232, 255, 0.34)');
    grad.addColorStop(1, 'rgba(124, 232, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  waterCausticTexture = tex;
  return tex;
}

export function getParticleGlowTexture(): THREE.CanvasTexture {
  if (particleGlowTexture) return particleGlowTexture;

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.4, 'rgba(255, 255, 255, 0.65)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  particleGlowTexture = tex;
  return tex;
}

export function getStarSparkleTexture(): THREE.CanvasTexture {
  if (starSparkleTexture) return starSparkleTexture;

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const c = size / 2;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.moveTo(c, 2);
  ctx.quadraticCurveTo(c + 4, c - 4, size - 2, c);
  ctx.quadraticCurveTo(c + 4, c + 4, c, size - 2);
  ctx.quadraticCurveTo(c - 4, c + 4, 2, c);
  ctx.quadraticCurveTo(c - 4, c - 4, c, 2);
  ctx.fill();

  const grad = ctx.createRadialGradient(c, c, 1, c, c, 24);
  grad.addColorStop(0, 'rgba(255, 243, 176, 0.9)');
  grad.addColorStop(1, 'rgba(124, 232, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(c, c, 24, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  starSparkleTexture = tex;
  return tex;
}
