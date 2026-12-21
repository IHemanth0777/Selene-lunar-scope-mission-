import * as THREE from 'three';
import type { RealLunarOrbiter } from '../types/lunar';

function createSolarCellTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c1f40';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#336699';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y <= 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createMliBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  let seed = 7731;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  for (let i = 0; i < 160; i += 1) {
    const shade = Math.floor(70 + rand() * 115);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.moveTo(rand() * 128, rand() * 128);
    ctx.lineTo(rand() * 128, rand() * 128);
    ctx.lineTo(rand() * 128, rand() * 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export interface SatellitePartEntry {
  id: string;
  group: THREE.Group;
  explodeOffset: THREE.Vector3;
  basePos: THREE.Vector3;
  materials: THREE.MeshStandardMaterial[];
}

export interface BuiltSatellite {
  root: THREE.Group;
  parts: Map<string, SatellitePartEntry>;
  interactables: THREE.Object3D[];
  setHighlighted: (id: string | null) => void;
  setExplodeFactor: (factor: number) => void;
  dispose: () => void;
}

/**
 * Detailed 11-part composite 3D SELENE-ORB-1 demonstration lunar orbiter.
 */
export function buildSatelliteModel(): BuiltSatellite {
  const root = new THREE.Group();
  const parts = new Map<string, SatellitePartEntry>();
  const interactables: THREE.Object3D[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const solarTex = createSolarCellTexture();
  const mliBump = createMliBumpTexture();

  const makeMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(opts);
    mats.push(m);
    return m;
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const addPart = (
    id: string,
    explodeOffset: THREE.Vector3,
    build: (g: THREE.Group, partMats: THREE.MeshStandardMaterial[]) => void,
  ) => {
    const group = new THREE.Group();
    const partMats: THREE.MeshStandardMaterial[] = [];
    build(group, partMats);
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.userData.componentId = id;
        interactables.push(obj);
      }
    });
    root.add(group);
    parts.set(id, { id, group, explodeOffset, basePos: group.position.clone(), materials: partMats });
  };

  const goldMli = makeMat({
    color: 0xd4a644,
    metalness: 0.85,
    roughness: 0.36,
    bumpMap: mliBump,
    bumpScale: 0.03,
  });
  const titanium = makeMat({ color: 0xaab4c2, metalness: 0.82, roughness: 0.32 });
  const darkAnodized = makeMat({ color: 0x263142, metalness: 0.7, roughness: 0.42 });
  const whiteDish = makeMat({ color: 0xe6ecf5, metalness: 0.12, roughness: 0.48 });
  const solarMat = makeMat({
    color: 0xffffff,
    map: solarTex,
    metalness: 0.38,
    roughness: 0.22,
  });

  // 1. Primary spacecraft bus
  addPart('bus', new THREE.Vector3(0, 0, 0), (g, pm) => {
    const m = goldMli.clone();
    mats.push(m);
    pm.push(m);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.82, 0.92)), m);
    g.add(body);
    const trim = makeMat({ color: 0x3b485b, metalness: 0.75, roughness: 0.35 });
    pm.push(trim);
    const topCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.06, 0.97)), trim);
    topCap.position.y = 0.42;
    g.add(topCap);
    const botCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.06, 0.97)), trim);
    botCap.position.y = -0.42;
    g.add(botCap);
  });

  // 2. Solar array port
  addPart('solar_port', new THREE.Vector3(-0.75, 0, 0), (g, pm) => {
    const sMat = solarMat.clone();
    mats.push(sMat);
    pm.push(sMat);
    const fMat = titanium.clone();
    mats.push(fMat);
    pm.push(fMat);
    const boom = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.46, 10)), fMat);
    boom.rotation.z = Math.PI / 2;
    boom.position.x = -0.7;
    g.add(boom);
    for (let i = 0; i < 2; i += 1) {
      const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.035, 0.54)), sMat);
      panel.position.set(-1.32 - i * 0.93, 0, 0);
      panel.rotation.x = 0.25;
      g.add(panel);
    }
  });

  // 3. Solar array starboard
  addPart('solar_starboard', new THREE.Vector3(0.75, 0, 0), (g, pm) => {
    const sMat = solarMat.clone();
    mats.push(sMat);
    pm.push(sMat);
    const fMat = titanium.clone();
    mats.push(fMat);
    pm.push(fMat);
    const boom = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.46, 10)), fMat);
    boom.rotation.z = Math.PI / 2;
    boom.position.x = 0.7;
    g.add(boom);
    for (let i = 0; i < 2; i += 1) {
      const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.035, 0.54)), sMat);
      panel.position.set(1.32 + i * 0.93, 0, 0);
      panel.rotation.x = 0.25;
      g.add(panel);
    }
  });

  // 4. High-gain antenna (HGA)
  addPart('hga_dish', new THREE.Vector3(0, 0.65, 0.15), (g, pm) => {
    const dMat = whiteDish.clone();
    mats.push(dMat);
    pm.push(dMat);
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.04, 0.52, 10)), titanium);
    mast.position.set(0, 0.64, 0.06);
    g.add(mast);

    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i += 1) {
      const t = i / 10;
      pts.push(new THREE.Vector2(t * 0.56, t * t * 0.22));
    }
    const dish = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(pts, 28)), dMat);
    dish.position.set(0, 0.92, 0.12);
    dish.rotation.x = 0.55;
    g.add(dish);

    const feed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.035, 0.34, 8)), darkAnodized);
    feed.position.set(0, 1.05, 0.24);
    feed.rotation.x = 0.55;
    g.add(feed);
  });

  // 5. NAC camera
  addPart('nac_camera', new THREE.Vector3(-0.22, -0.1, 0.58), (g, pm) => {
    const m = darkAnodized.clone();
    mats.push(m);
    pm.push(m);
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.56, 16)), m);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(-0.22, -0.05, 0.58);
    g.add(barrel);
    const lens = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 16)),
      makeMat({ color: 0x00a8cc, metalness: 0.9, roughness: 0.1 }),
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(-0.22, -0.05, 0.87);
    g.add(lens);
  });

  // 6. LOLA altimeter
  addPart('lola_altimeter', new THREE.Vector3(0.28, -0.12, 0.52), (g, pm) => {
    const m = titanium.clone();
    mats.push(m);
    pm.push(m);
    const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.34)), m);
    housing.position.set(0.26, -0.08, 0.54);
    g.add(housing);
    const optic = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 12)),
      makeMat({ color: 0x38bdf8, emissive: 0x004c6d, emissiveIntensity: 0.5, roughness: 0.15 }),
    );
    optic.rotation.x = Math.PI / 2;
    optic.position.set(0.26, -0.08, 0.72);
    g.add(optic);
  });

  // 7. SAR radar panel
  addPart('radar_sar', new THREE.Vector3(0, 0, -0.58), (g, pm) => {
    const m = makeMat({ color: 0x526178, metalness: 0.65, roughness: 0.38 });
    pm.push(m);
    const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.42, 0.08)), m);
    plate.position.set(0, 0.05, -0.52);
    g.add(plate);
  });

  // 8. Star trackers
  addPart('star_trackers', new THREE.Vector3(0.22, 0.52, -0.28), (g, pm) => {
    const m = whiteDish.clone();
    mats.push(m);
    pm.push(m);
    for (const sx of [-0.26, 0.26]) {
      const hood = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.045, 0.2, 12)), m);
      hood.position.set(sx, 0.52, -0.32);
      hood.rotation.x = -0.5;
      hood.rotation.z = sx > 0 ? -0.35 : 0.35;
      g.add(hood);
    }
  });

  // 9. Thermal radiator
  addPart('radiator', new THREE.Vector3(0, 0.55, 0.2), (g, pm) => {
    const m = makeMat({ color: 0xdbe5f0, metalness: 0.45, roughness: 0.25 });
    pm.push(m);
    const rad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.04, 0.38)), m);
    rad.position.set(0, 0.47, 0.24);
    g.add(rad);
  });

  // 10. Propulsion bell
  addPart('propulsion', new THREE.Vector3(0, -0.62, 0), (g, pm) => {
    const m = darkAnodized.clone();
    mats.push(m);
    pm.push(m);
    const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.2, 0.34, 18)), m);
    nozzle.position.set(0, -0.62, 0);
    g.add(nozzle);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.2, 0.02, 8, 18)), titanium);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -0.78, 0);
    g.add(ring);
  });

  // 11. Omni LGA mast + beacon
  addPart('lga_omni', new THREE.Vector3(-0.35, 0.58, 0.35), (g, pm) => {
    const m = titanium.clone();
    mats.push(m);
    pm.push(m);
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.018, 0.32, 8)), m);
    mast.position.set(-0.34, 0.6, 0.32);
    g.add(mast);
    const tip = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.045, 10, 10)),
      makeMat({ color: 0x00d9ff, emissive: 0x0099cc, emissiveIntensity: 0.75 }),
    );
    tip.position.set(-0.34, 0.78, 0.32);
    g.add(tip);
  });

  const setHighlighted = (id: string | null) => {
    parts.forEach((entry) => {
      const isSelected = id === entry.id;
      entry.materials.forEach((m) => {
        m.emissive.setHex(isSelected ? 0x005577 : 0x000000);
        m.emissiveIntensity = isSelected ? 0.65 : 0;
      });
    });
  };

  const setExplodeFactor = (factor: number) => {
    parts.forEach((entry) => {
      entry.group.position.copy(entry.basePos).addScaledVector(entry.explodeOffset, factor);
    });
  };

  return {
    root,
    parts,
    interactables,
    setHighlighted,
    setExplodeFactor,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      solarTex.dispose();
      mliBump.dispose();
    },
  };
}

/**
 * Compact composite multi-part 3D model for real-life lunar orbiters orbiting the Moon.
 * Distinct silhouettes let users visually tell LRO, Queqiao-2 relay, CAPSTONE CubeSat,
 * and ARTEMIS magnetospheric probe apart at a glance.
 */
export function buildRealOrbiterMiniModel(
  spec: RealLunarOrbiter,
): { root: THREE.Group; setActive: (active: boolean) => void; dispose: () => void } {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const makeM = (p: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(p);
    mats.push(m);
    return m;
  };

  const busMat = makeM({ color: 0xd4a644, metalness: 0.78, roughness: 0.36 });
  const silverMat = makeM({ color: 0xd9e4f2, metalness: 0.68, roughness: 0.32 });
  const solarMat = makeM({ color: 0x163d73, metalness: 0.45, roughness: 0.25 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: spec.hex });
  mats.push(beaconMat);

  if (spec.shapeVariant === 'relay') {
    // Queqiao-2 style with oversized gold-mesh umbrella parabolic relay dish
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.56, 0.62)), silverMat);
    root.add(body);
    const dishPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.32, 0.06),
      new THREE.Vector2(0.68, 0.2),
      new THREE.Vector2(0.88, 0.38),
    ];
    const dish = new THREE.Mesh(
      track(new THREE.LatheGeometry(dishPts, 20)),
      makeM({ color: 0xe5b85c, metalness: 0.72, roughness: 0.4, side: THREE.DoubleSide }),
    );
    dish.position.y = 0.36;
    root.add(dish);
    const wingL = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.04, 0.42)), solarMat);
    wingL.position.x = -0.88;
    const wingR = wingL.clone();
    wingR.position.x = 0.88;
    root.add(wingL, wingR);
  } else if (spec.shapeVariant === 'cubesat') {
    // CAPSTONE 12U compact CubeSat with twin short wings
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.62, 0.44)), silverMat);
    root.add(body);
    const wingL = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.03, 0.32)), solarMat);
    wingL.position.x = -0.62;
    const wingR = wingL.clone();
    wingR.position.x = 0.62;
    root.add(wingL, wingR);
  } else if (spec.shapeVariant === 'probe') {
    // ARTEMIS P1 octagonal magnetospheric probe with long magnetometer booms
    const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.46, 0.36, 8)), busMat);
    root.add(body);
    const boomGeo = track(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 6));
    const boom1 = new THREE.Mesh(boomGeo, silverMat);
    boom1.rotation.z = Math.PI / 2;
    const boom2 = new THREE.Mesh(boomGeo, silverMat);
    boom2.rotation.x = Math.PI / 2;
    root.add(boom1, boom2);
  } else {
    // LRO / Chandrayaan-2 / Danuri classic dual-wing lunar orbiter
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.56, 0.64)), busMat);
    root.add(body);
    const wingL = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 0.04, 0.44)), solarMat);
    wingL.position.x = -0.94;
    const wingR = wingL.clone();
    wingR.position.x = 0.94;
    root.add(wingL, wingR);
    const dish = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.05, 0.16, 12)), silverMat);
    dish.position.set(0, 0.42, 0.14);
    root.add(dish);
  }

  // Distinct crisp status beacon sphere + subtle highlight ring (never muddy, readable over dark space)
  const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 10, 8)), beaconMat);
  beacon.position.y = 0.68;
  root.add(beacon);

  const ringMat = new THREE.MeshBasicMaterial({
    color: spec.hex,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.45,
  });
  mats.push(ringMat);
  const ring = new THREE.Mesh(track(new THREE.RingGeometry(1.15, 1.32, 24)), ringMat);
  ring.rotation.x = Math.PI / 2;
  root.add(ring);

  root.scale.setScalar(spec.modelScale);

  const setActive = (active: boolean) => {
    ringMat.opacity = active ? 0.95 : 0.35;
    ring.scale.setScalar(active ? 1.25 : 1.0);
    root.scale.setScalar(active ? spec.modelScale * 1.28 : spec.modelScale);
  };

  return {
    root,
    setActive,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
