import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let cachedSoftwareGl: boolean | null = null;

/**
 * Detects software WebGL renderers (SwiftShader, llvmpipe, WARP) strictly for rendering budget.
 */
export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function createManagedRenderer(
  container: HTMLElement,
  options?: { alpha?: boolean; exposure?: number },
): { renderer: THREE.WebGLRenderer; isSoftwareGl: boolean } {
  const isSoftwareGl = detectSoftwareGl();
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: options?.alpha ?? false,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options?.exposure ?? 1.06;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const width = Math.max(1, container.clientWidth);
  const height = Math.max(1, container.clientHeight);
  renderer.setSize(width, height, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  return { renderer, isSoftwareGl };
}

export function attachRoomEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  intensity = 0.55,
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = intensity;
  pmrem.dispose();
  return envTex;
}

export interface RenderScheduler {
  requestRender: () => void;
  setContinuous: (active: boolean) => void;
  dispose: () => void;
}

export function createRenderScheduler(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  onFrame: (dtSec: number) => boolean,
): RenderScheduler {
  let frameId = 0;
  let timerId = 0;
  let busy = false;
  let dirty = false;
  let continuous = false;
  let disposed = false;
  let lastTs = performance.now();

  const afterDraw = (cb: () => void) => {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        }
      };
      timerId = window.setTimeout(poll, 5);
    } else {
      timerId = window.setTimeout(cb, 80);
    }
  };

  const scheduleNext = () => {
    if (disposed || busy) {
      dirty = true;
      return;
    }
    busy = true;
    frameId = requestAnimationFrame((now) => {
      if (disposed) return;
      dirty = false;
      const dt = Math.min(0.1, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const needsMore = onFrame(dt);
      const done = () => {
        busy = false;
        if (!disposed && (dirty || continuous || needsMore)) {
          scheduleNext();
        }
      };
      if (isSoftwareGl) {
        afterDraw(done);
      } else {
        done();
      }
    });
  };

  return {
    requestRender: () => {
      if (!disposed) scheduleNext();
    },
    setContinuous: (active: boolean) => {
      continuous = active;
      if (active && !disposed) {
        lastTs = performance.now();
        scheduleNext();
      }
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timerId);
    },
  };
}

/**
 * Deterministic deep-space starfield using seeded PRNG.
 */
export function createStarfield(count = 1500, radiusMin = 28, radiusMax = 75): THREE.Points {
  let seed = 0x5e1e9e1;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color('#eef4ff'),
    new THREE.Color('#cfe4ff'),
    new THREE.Color('#fff5e4'),
    new THREE.Color('#b6d4ff'),
  ];
  for (let i = 0; i < count; i += 1) {
    const u = rand();
    const v = rand();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = radiusMin + rand() * (radiusMax - radiusMin);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const c = palette[Math.floor(rand() * palette.length)];
    const brightness = 0.45 + rand() * 0.55;
    colors[i * 3] = c.r * brightness;
    colors[i * 3 + 1] = c.g * brightness;
    colors[i * 3 + 2] = c.b * brightness;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.14,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

/**
 * Creates a realistic procedural distant Earth backdrop sphere (blue ocean, continents, thin atmosphere halo)
 * to anchor the lunar scene with Earthrise / earthshine spatial realism.
 */
export function createDistantEarth(): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Deep ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#cfe6ff');
  grad.addColorStop(0.14, '#1a4f8f');
  grad.addColorStop(0.5, '#0c3568');
  grad.addColorStop(0.86, '#184b85');
  grad.addColorStop(1, '#d8ebff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Stylized muted landmasses
  let seed = 10913;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  ctx.fillStyle = 'rgba(82, 128, 86, 0.72)';
  for (let i = 0; i < 18; i += 1) {
    ctx.beginPath();
    ctx.ellipse(
      rand() * 256,
      20 + rand() * 88,
      10 + rand() * 22,
      6 + rand() * 14,
      rand() * Math.PI,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  // Soft cloud wisps
  ctx.fillStyle = 'rgba(232, 244, 255, 0.42)';
  for (let i = 0; i < 28; i += 1) {
    ctx.beginPath();
    ctx.ellipse(
      rand() * 256,
      12 + rand() * 104,
      14 + rand() * 28,
      2.5 + rand() * 4.5,
      (rand() - 0.5) * 0.25,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  const earthTex = new THREE.CanvasTexture(canvas);
  earthTex.colorSpace = THREE.SRGBColorSpace;
  earthTex.wrapS = THREE.RepeatWrapping;
  earthTex.wrapT = THREE.ClampToEdgeWrapping;

  const sphereGeo = new THREE.SphereGeometry(1.15, 28, 20);
  const sphereMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: earthTex,
    roughness: 0.78,
    metalness: 0.0,
    envMapIntensity: 0.15,
  });
  const earth = new THREE.Mesh(sphereGeo, sphereMat);
  group.add(earth);

  // Subtle Rayleigh blue atmosphere limb shell
  const atmoGeo = new THREE.SphereGeometry(1.22, 24, 18);
  const atmoMat = new THREE.MeshBasicMaterial({
    color: 0x4ea8ff,
    transparent: true,
    opacity: 0.2,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const atmo = new THREE.Mesh(atmoGeo, atmoMat);
  group.add(atmo);

  return {
    group,
    dispose: () => {
      sphereGeo.dispose();
      sphereMat.dispose();
      earthTex.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
    },
  };
}
