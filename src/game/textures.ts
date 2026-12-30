import * as THREE from 'three';
import { BiomeId, BIOME_THEMES } from './themes';

const wallTextureCache = new Map<BiomeId, THREE.CanvasTexture>();
let waterCausticTexture: THREE.CanvasTexture | null = null;
let particleGlowTexture: THREE.CanvasTexture | null = null;

/**
 * Generates procedural wall textures in-memory so zero external network requests are made.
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

  // Base fill
  ctx.fillStyle = `#${theme.wallBaseColor.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, size, size);

  const accent = theme.accentHex;
  ctx.strokeStyle = accent;

  if (biomeId === 'cenote') {
    // Layered limestone blocks + moss streaks
    ctx.globalAlpha = 0.22;
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#132a22' : '#264d3e';
      ctx.fillRect(0, y, size, 30);
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < size; x += 64) {
        ctx.strokeRect(x + 1, y + 1, 62, 28);
      }
    }
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = accent;
    for (let i = 0; i < 24; i++) {
      const rx = (i * 53) % size;
      const ry = (i * 89) % size;
      ctx.fillRect(rx, ry, 4, 18 + (i % 16));
    }
  } else if (biomeId === 'biolume') {
    // Deep trench ridges + glowing bioluminescent spores
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 2;
    for (let y = 0; y < size; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
    for (let i = 0; i < 36; i++) {
      const cx = (i * 71 + 19) % size;
      const cy = (i * 43 + 11) % size;
      const r = 2 + (i % 5);
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = i % 3 === 0 ? '#a855f7' : accent;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biomeId === 'obsidian') {
    // Basalt hexagonal cracks + molten ember veins
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const x = (i * 47) % size;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo((x + 28) % size, size * 0.45);
      ctx.lineTo((x + 10) % size, size);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#fb923c';
    for (let y = 16; y < size; y += 64) {
      ctx.fillRect(0, y, size, 3);
    }
  } else if (biomeId === 'cryo') {
    // Faceted ice shards & frost ribs
    ctx.globalAlpha = 0.28;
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
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(0, 0, size, 6);
    ctx.fillRect(0, 128, size, 6);
  } else if (biomeId === 'neon') {
    // Crisp cyber grid + glowing vertical conduit rails
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 2;
    for (let x = 0; x < size; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    ctx.strokeStyle = '#22d3ee';
    for (let y = 0; y < size; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(0, 0, size, 4);
    ctx.fillStyle = '#e879f9';
    ctx.fillRect(0, 128, size, 4);
  } else {
    // Void sanctuary: gold runes & monolithic slabs
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 2;
    for (let y = 0; y < size; y += 64) {
      ctx.strokeRect(4, y + 4, size - 8, 56);
    }
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = '#facc15';
    for (let x = 16; x < size; x += 64) {
      ctx.fillRect(x, 12, 8, 22);
      ctx.fillRect(x + 24, 140, 8, 22);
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

  ctx.fillStyle = '#084c61';
  ctx.fillRect(0, 0, size, size);

  // Soft overlapping caustic rings
  for (let i = 0; i < 42; i++) {
    const x = ((i * 67 + 23) % size);
    const y = ((i * 97 + 41) % size);
    const r = 18 + (i % 24);
    const grad = ctx.createRadialGradient(x, y, r * 0.35, x, y, r);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.0)');
    grad.addColorStop(0.75, 'rgba(165, 243, 252, 0.34)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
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
