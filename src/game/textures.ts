import * as THREE from 'three';

export interface ProceduralTextureSet {
  terrainDetail: THREE.CanvasTexture;
  stoneWall: THREE.CanvasTexture;
  timber: THREE.CanvasTexture;
  waterRipple: THREE.CanvasTexture;
  softGlow: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  runeStone: THREE.CanvasTexture;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Subtle organic terrain micro-detail overlay
  const terrainDetail = makeCanvasTex(256, 256, true, aniso, (ctx, w, h) => {
    ctx.fillStyle = '#d8d8d8';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 1 + Math.random() * 2.5;
      const v = 195 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, r, r);
    }
    ctx.strokeStyle = 'rgba(130,130,130,0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 120; i++) {
      ctx.beginPath();
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 14);
      ctx.stroke();
    }
  });
  terrainDetail.wrapS = THREE.RepeatWrapping;
  terrainDetail.wrapT = THREE.RepeatWrapping;
  terrainDetail.repeat.set(36, 36);

  // 2. Ashlar stone masonry for ruins, pyramids & castles
  const stoneWall = makeCanvasTex(256, 256, true, aniso, (ctx, w, h) => {
    ctx.fillStyle = '#9aa1ab';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 32;
      for (let c = -1; c < 5; c++) {
        const x = c * 64 + offset;
        const y = r * rowH;
        const shade = 140 + Math.floor(Math.random() * 35);
        ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
        ctx.fillRect(x + 2, y + 2, 60, rowH - 4);
      }
    }
  });
  stoneWall.wrapS = THREE.RepeatWrapping;
  stoneWall.wrapT = THREE.RepeatWrapping;
  stoneWall.repeat.set(2, 2);

  // 3. Timber planks for cottages & bridges
  const timber = makeCanvasTex(256, 256, true, aniso, (ctx, w, h) => {
    ctx.fillStyle = '#6e472b';
    ctx.fillRect(0, 0, w, h);
    for (let p = 0; p < 8; p++) {
      const y = p * 32;
      const tone = 88 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${tone + 22},${tone},${tone - 22})`;
      ctx.fillRect(0, y + 1, w, 30);
      ctx.fillStyle = 'rgba(30,15,5,0.22)';
      ctx.fillRect(0, y, w, 2);
    }
  });
  timber.wrapS = THREE.RepeatWrapping;
  timber.wrapT = THREE.RepeatWrapping;

  // 4. Water shimmer pattern
  const waterRipple = makeCanvasTex(256, 256, true, aniso, (ctx, w, h) => {
    ctx.fillStyle = '#1b6d85';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const rad = 10 + Math.random() * 24;
      const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
      g.addColorStop(0, 'rgba(180,245,255,0.22)');
      g.addColorStop(1, 'rgba(27,109,133,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  waterRipple.wrapS = THREE.RepeatWrapping;
  waterRipple.wrapT = THREE.RepeatWrapping;
  waterRipple.repeat.set(24, 24);

  // 5. Soft radial particle glow
  const softGlow = makeCanvasTex(64, 64, true, 1, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.65)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });

  // 6. Grounded contact shadow disc
  const contactShadow = makeCanvasTex(128, 128, true, 1, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });

  // 7. Glowing ancient runes for shrines & Echo pedestals
  const runeStone = makeCanvasTex(256, 256, true, aniso, (ctx, w, h) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2, 38);
    ctx.lineTo(w / 2, h - 38);
    ctx.moveTo(38, h / 2);
    ctx.lineTo(w - 38, h / 2);
    ctx.stroke();
  });

  return { terrainDetail, stoneWall, timber, waterRipple, softGlow, contactShadow, runeStone };
}

function makeCanvasTex(
  w: number,
  h: number,
  isSRGB: boolean,
  anisotropy: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}
