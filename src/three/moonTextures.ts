import * as THREE from 'three';

export interface LunarTextureSet {
  colorMap: THREE.Texture;
  bumpMap: THREE.Texture | null;
  source: 'nasa-local' | 'procedural-fallback';
}

function createProceduralFallback(): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const w = 512;
  const h = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d')!;

  cctx.fillStyle = '#8b8e93';
  cctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let i = 0; i < 28; i += 1) {
    const x = rand() * w;
    const y = 30 + rand() * (h - 60);
    const r = 18 + rand() * 55;
    const grad = cctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    grad.addColorStop(0, 'rgba(64,68,74,0.45)');
    grad.addColorStop(1, 'rgba(64,68,74,0)');
    cctx.fillStyle = grad;
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();
  }

  for (let i = 0; i < 240; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 2 + rand() * 14;
    const shade = Math.floor(110 + rand() * 60);
    cctx.strokeStyle = `rgba(${shade + 25},${shade + 25},${shade + 28},0.28)`;
    cctx.lineWidth = 1;
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.stroke();

    bctx.fillStyle = 'rgba(55,55,55,0.4)';
    bctx.beginPath();
    bctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bctx.fill();
    bctx.strokeStyle = 'rgba(205,205,205,0.5)';
    bctx.stroke();
  }

  const color = new THREE.CanvasTexture(colorCanvas);
  color.colorSpace = THREE.SRGBColorSpace;
  color.wrapS = THREE.RepeatWrapping;
  color.wrapT = THREE.ClampToEdgeWrapping;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.ClampToEdgeWrapping;
  return { color, bump };
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadCachedImage(url: string): Promise<HTMLImageElement> {
  let cached = imageCache.get(url);
  if (!cached) {
    cached = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = (err) => {
        imageCache.delete(url);
        reject(err);
      };
      img.src = url;
    });
    imageCache.set(url, cached);
  }
  return cached;
}

function buildTextureFromImage(
  img: HTMLImageElement,
  isColor: boolean,
  maxAniso: number,
): THREE.Texture {
  const tex = new THREE.Texture(img);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export async function loadLunarTextures(
  renderer: THREE.WebGLRenderer,
  onStatus?: (msg: string) => void,
): Promise<LunarTextureSet> {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  try {
    onStatus?.('Loading NASA LROC global mosaic and LOLA relief reference…');
    const [colorRes, bumpRes] = await Promise.allSettled([
      loadCachedImage('/nasa/lroc_color_2k.jpg'),
      loadCachedImage('/nasa/ldem_3_8bit.jpg'),
    ]);

    if (colorRes.status !== 'fulfilled') {
      throw colorRes.reason;
    }

    const colorMap = buildTextureFromImage(colorRes.value, true, maxAniso);
    const bumpMap =
      bumpRes.status === 'fulfilled'
        ? buildTextureFromImage(bumpRes.value, false, maxAniso)
        : null;

    onStatus?.(
      bumpMap
        ? 'NASA LROC color mosaic + LOLA-derived relief reference loaded.'
        : 'NASA LROC color mosaic loaded (relief reference unavailable).',
    );
    return { colorMap, bumpMap, source: 'nasa-local' };
  } catch {
    const fb = createProceduralFallback();
    onStatus?.('Using procedural fallback texture (NASA mosaic unavailable).');
    return { colorMap: fb.color, bumpMap: fb.bump, source: 'procedural-fallback' };
  }
}
