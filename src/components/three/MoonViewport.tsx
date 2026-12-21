import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { MissionSite, MoonLayerState, RealLunarOrbiter } from '../../types/lunar';
import { STATUS_META } from '../../data/missions';
import { REAL_LUNAR_ORBITERS, sampleOrbiterPosition } from '../../data/orbiters';
import { cartesianToLatLon, formatCoord, latLonToCartesian } from '../../utils/lunarMath';
import { loadLunarTextures } from '../../three/moonTextures';
import { buildRealOrbiterMiniModel } from '../../three/satelliteModel';
import {
  attachRoomEnvironment,
  createDistantEarth,
  createManagedRenderer,
  createRenderScheduler,
  createStarfield,
  type RenderScheduler,
} from '../../three/webglUtils';

export interface MoonViewportHandle {
  focusLatLon: (lat: number, lon: number, distance?: number) => void;
  focusOrbiter: (orbiterId: string) => void;
  resetCamera: () => void;
  zoomBy: (factor: number) => void;
  setPreset: (preset: 'global' | 'nearside' | 'farside' | 'southpole' | 'northpole' | 'closeup') => void;
}

export interface MoonViewportProps {
  mode: 'hero' | 'dashboard' | 'explorer' | 'local' | 'southpole' | 'illumination';
  missions: MissionSite[];
  selectedSite: MissionSite | null;
  comparisonSite?: MissionSite | null;
  layers?: MoonLayerState;
  sunDirection?: { x: number; y: number; z: number } | null;
  sunPhaseAngleDeg?: number | null;
  showSatellite?: boolean;
  showOrbiterLabels?: boolean;
  activeOrbiterId?: string | null;
  satellitePlaying?: boolean;
  reducedMotion?: boolean;
  surfacePickEnabled?: boolean;
  showEarthBackdrop?: boolean;
  onSelectSite?: (site: MissionSite) => void;
  onSelectOrbiter?: (orbiter: RealLunarOrbiter) => void;
  onPickSurface?: (lat: number, lon: number) => void;
  onClickMoon?: () => void;
  onClickSatellite?: () => void;
  onTextureStatus?: (msg: string) => void;
  className?: string;
}

const DEFAULT_LAYERS: MoonLayerState = {
  markers: true,
  grid: true,
  labels: false,
  polarRing: true,
  wireframe: false,
  orbiters: true,
};

const _scratchA = new THREE.Vector3();
const _scratchB = new THREE.Vector3();
const _scratchProj = new THREE.Vector3();

function getInitialCameraForMode(
  mode: MoonViewportProps['mode'],
  isNarrow = false,
): { pos: THREE.Vector3; target: THREE.Vector3 } {
  switch (mode) {
    case 'hero':
      if (isNarrow) {
        return { pos: new THREE.Vector3(4.95, 0.85, 2.55), target: new THREE.Vector3(0, -0.1, 0) };
      }
      // Shift Moon gently right so hero copy sits cleanly over deep space while all 6 orbital rings fit in frame
      return { pos: new THREE.Vector3(4.78, 0.92, 2.25), target: new THREE.Vector3(0, 0.0, 0.96) };
    case 'southpole':
      return { pos: new THREE.Vector3(0.45, -2.55, 0.35), target: new THREE.Vector3(0, -0.55, 0) };
    case 'local':
      return { pos: new THREE.Vector3(1.55, 0.25, 0.45), target: new THREE.Vector3(0, 0, 0) };
    case 'dashboard':
      return { pos: new THREE.Vector3(3.95, 0.65, 1.35), target: new THREE.Vector3(0, 0, 0) };
    case 'illumination':
      return { pos: new THREE.Vector3(3.25, 0.55, 0.95), target: new THREE.Vector3(0, 0, 0) };
    case 'explorer':
    default:
      return { pos: new THREE.Vector3(3.65, 0.52, 1.15), target: new THREE.Vector3(0, -0.08, 0) };
  }
}

export const MoonViewport = forwardRef<MoonViewportHandle, MoonViewportProps>(function MoonViewport(
  {
    mode,
    missions,
    selectedSite,
    comparisonSite = null,
    layers = DEFAULT_LAYERS,
    sunDirection = null,
    sunPhaseAngleDeg = null,
    showSatellite = true,
    showOrbiterLabels = false,
    activeOrbiterId = null,
    satellitePlaying = true,
    reducedMotion = false,
    surfacePickEnabled = false,
    showEarthBackdrop = false,
    onSelectSite,
    onSelectOrbiter,
    onPickSurface,
    onClickMoon,
    onClickSatellite,
    onTextureStatus,
    className = '',
  },
  ref,
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{ label: string; sub: string; x: number; y: number } | null>(null);
  const [loadingMsg, setLoadingMsg] = useState<string>('Initializing 3D lunar scene…');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [projectedLabels, setProjectedLabels] = useState<
    { id: string; name: string; x: number; y: number; color: string; isPrimary: boolean }[]
  >([]);
  const [orbiterLabels, setOrbiterLabels] = useState<
    { id: string; name: string; x: number; y: number; color: string; isActive: boolean; orbiter: RealLunarOrbiter }[]
  >([]);

  const propsRef = useRef({
    mode,
    missions,
    selectedSite,
    comparisonSite,
    layers,
    sunDirection,
    sunPhaseAngleDeg,
    showSatellite,
    showOrbiterLabels,
    activeOrbiterId,
    satellitePlaying,
    reducedMotion,
    surfacePickEnabled,
    showEarthBackdrop,
    onSelectSite,
    onSelectOrbiter,
    onPickSurface,
    onClickMoon,
    onClickSatellite,
    onTextureStatus,
  });
  propsRef.current = {
    mode,
    missions,
    selectedSite,
    comparisonSite,
    layers,
    sunDirection,
    sunPhaseAngleDeg,
    showSatellite,
    showOrbiterLabels,
    activeOrbiterId,
    satellitePlaying,
    reducedMotion,
    surfacePickEnabled,
    showEarthBackdrop,
    onSelectSite,
    onSelectOrbiter,
    onPickSurface,
    onClickMoon,
    onClickSatellite,
    onTextureStatus,
  };

  const apiRef = useRef<{
    scheduler: RenderScheduler | null;
    camera: THREE.PerspectiveCamera | null;
    controls: OrbitControls | null;
    camGoalPos: THREE.Vector3 | null;
    camGoalTarget: THREE.Vector3 | null;
    rebuildPins: () => void;
    syncLayers: () => void;
    syncSun: () => void;
    syncOrbiters: () => void;
    syncContinuous: () => void;
    setPickedMarker: (lat: number, lon: number) => void;
    focusOrbiter: (id: string) => void;
  }>({
    scheduler: null,
    camera: null,
    controls: null,
    camGoalPos: null,
    camGoalTarget: null,
    rebuildPins: () => {},
    syncLayers: () => {},
    syncSun: () => {},
    syncOrbiters: () => {},
    syncContinuous: () => {},
    setPickedMarker: () => {},
    focusOrbiter: () => {},
  });

  useImperativeHandle(ref, () => ({
    focusLatLon(lat: number, lon: number, distance = 1.95) {
      const api = apiRef.current;
      if (!api.camera || !api.controls) return;
      const p = latLonToCartesian(lat, lon, 1);
      api.camGoalPos = new THREE.Vector3(p.x * distance, p.y * distance, p.z * distance);
      api.camGoalTarget = new THREE.Vector3(p.x * 0.12, p.y * 0.12, p.z * 0.12);
      api.scheduler?.requestRender();
    },
    focusOrbiter(orbiterId: string) {
      apiRef.current.focusOrbiter(orbiterId);
    },
    resetCamera() {
      const api = apiRef.current;
      const isNarrow = (mountRef.current?.clientWidth || 1200) < 768;
      const init = getInitialCameraForMode(propsRef.current.mode, isNarrow);
      api.camGoalPos = init.pos.clone();
      api.camGoalTarget = init.target.clone();
      api.scheduler?.requestRender();
    },
    zoomBy(factor: number) {
      const api = apiRef.current;
      if (!api.camera || !api.controls) return;
      const offset = api.camera.position.clone().sub(api.controls.target);
      const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 1.25, 7.6);
      offset.setLength(nextLen);
      api.camGoalPos = api.controls.target.clone().add(offset);
      api.camGoalTarget = api.controls.target.clone();
      api.scheduler?.requestRender();
    },
    setPreset(preset) {
      const api = apiRef.current;
      if (!api.camera) return;
      if (preset === 'global' || preset === 'nearside') {
        api.camGoalPos = new THREE.Vector3(3.35, 0.38, 0.72);
        api.camGoalTarget = new THREE.Vector3(0, 0, 0);
      } else if (preset === 'farside') {
        api.camGoalPos = new THREE.Vector3(-3.35, 0.25, -0.5);
        api.camGoalTarget = new THREE.Vector3(0, 0, 0);
      } else if (preset === 'southpole') {
        api.camGoalPos = new THREE.Vector3(0.45, -2.55, 0.35);
        api.camGoalTarget = new THREE.Vector3(0, -0.45, 0);
      } else if (preset === 'northpole') {
        api.camGoalPos = new THREE.Vector3(0.45, 2.65, 0.35);
        api.camGoalTarget = new THREE.Vector3(0, 0.45, 0);
      } else if (preset === 'closeup' && propsRef.current.selectedSite) {
        const s = propsRef.current.selectedSite;
        const p = latLonToCartesian(s.lat, s.lon, 1);
        api.camGoalPos = new THREE.Vector3(p.x * 1.48, p.y * 1.48, p.z * 1.48);
        api.camGoalTarget = new THREE.Vector3(p.x * 0.25, p.y * 0.25, p.z * 0.25);
      }
      api.scheduler?.requestRender();
    },
  }));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let isSoftwareGl = false;
    try {
      const created = createManagedRenderer(container, { alpha: false, exposure: 1.08 });
      renderer = created.renderer;
      isSoftwareGl = created.isSoftwareGl;
    } catch {
      setWebglError('WebGL is unavailable in this browser session. Use the Mission Atlas and 2D controls to inspect all 47 records.');
      return;
    }

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL rendering context was interrupted.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      apiRef.current.scheduler?.requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#05070D');
    const envTex = attachRoomEnvironment(renderer, scene, 0.45);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 160);
    const initCam = getInitialCameraForMode(propsRef.current.mode, width < 768);
    camera.position.copy(initCam.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initCam.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.26;
    controls.maxDistance = 7.6;
    controls.rotateSpeed = 0.62;
    // Always allow direct interactive rotation on the hero Moon too!
    controls.enablePan = propsRef.current.mode !== 'hero';
    controls.enableZoom = true;
    controls.update();

    apiRef.current.camera = camera;
    apiRef.current.controls = controls;

    // Realistic lunar lighting: crisp directional Sun + gentle cool Earthshine hemisphere & rim
    const hemi = new THREE.HemisphereLight('#78a6e0', '#0b1220', 0.14);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight('#fff8ec', 2.75);
    sunLight.position.set(4.5, 1.8, 4.6);
    scene.add(sunLight);

    // Subtle cool blue earthshine illuminating the unlit lunar nightside
    const earthshineLight = new THREE.DirectionalLight('#4a86e8', 0.24);
    earthshineLight.position.set(-5.0, 1.2, -3.8);
    scene.add(earthshineLight);

    const stars = createStarfield(1600, 28, 78);
    scene.add(stars);

    // Distant Earth backdrop sphere placed subtly in the open upper sky beside the Moon
    const earthBackdrop = createDistantEarth();
    earthBackdrop.group.scale.setScalar(0.68);
    earthBackdrop.group.position.set(-11.8, 2.35, -3.1);
    earthBackdrop.group.visible = Boolean(propsRef.current.showEarthBackdrop);
    scene.add(earthBackdrop.group);

    // Moon assembly
    const moonGroup = new THREE.Group();
    scene.add(moonGroup);

    const moonGeo = new THREE.SphereGeometry(1, isSoftwareGl ? 72 : 128, isSoftwareGl ? 36 : 64);
    const moonMat = new THREE.MeshStandardMaterial({
      color: 0x384150,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.04,
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonMesh.name = 'moon-surface';
    moonGroup.add(moonMesh);

    const wireGeo = new THREE.SphereGeometry(1.003, 36, 18);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x3b6e8c,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    wireMesh.visible = false;
    moonGroup.add(wireMesh);

    // Geographic grid (every 30 deg)
    const gridGroup = new THREE.Group();
    const gridMat = new THREE.LineBasicMaterial({ color: 0x3e7496, transparent: true, opacity: 0.24 });
    const eqMat = new THREE.LineBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.4 });
    const gridGeos: THREE.BufferGeometry[] = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      const pts: THREE.Vector3[] = [];
      for (let lon = 0; lon <= 360; lon += 4) {
        const p = latLonToCartesian(lat, lon, 1.004);
        pts.push(new THREE.Vector3(p.x, p.y, p.z));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      gridGeos.push(g);
      gridGroup.add(new THREE.Line(g, lat === 0 ? eqMat : gridMat));
    }
    for (let lon = 0; lon < 360; lon += 30) {
      const pts: THREE.Vector3[] = [];
      for (let lat = -88; lat <= 88; lat += 4) {
        const p = latLonToCartesian(lat, lon, 1.004);
        pts.push(new THREE.Vector3(p.x, p.y, p.z));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      gridGeos.push(g);
      gridGroup.add(new THREE.Line(g, lon === 0 ? eqMat : gridMat));
    }
    moonGroup.add(gridGroup);

    // Polar reference rings (-80°S and +80°N)
    const polarGroup = new THREE.Group();
    const polarMat = new THREE.LineBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.68 });
    const polarGeos: THREE.BufferGeometry[] = [];
    for (const lat of [-80, 80]) {
      const pts: THREE.Vector3[] = [];
      for (let lon = 0; lon <= 360; lon += 3) {
        const p = latLonToCartesian(lat, lon, 1.006);
        pts.push(new THREE.Vector3(p.x, p.y, p.z));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      polarGeos.push(g);
      polarGroup.add(new THREE.Line(g, polarMat));
    }
    moonGroup.add(polarGroup);

    // Surface-picked marker
    const pickedGeo = new THREE.RingGeometry(0.014, 0.022, 24);
    const pickedMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const pickedMesh = new THREE.Mesh(pickedGeo, pickedMat);
    pickedMesh.visible = false;
    moonGroup.add(pickedMesh);

    // Mission pins
    const pinGroup = new THREE.Group();
    moonGroup.add(pinGroup);
    let pinHits: THREE.Object3D[] = [];
    let pinGeos: THREE.BufferGeometry[] = [];
    let pinMats: THREE.Material[] = [];

    const headGeoNormal = new THREE.SphereGeometry(0.012, 10, 8);
    const headGeoPrimary = new THREE.SphereGeometry(0.019, 12, 10);
    const headGeoCompare = new THREE.SphereGeometry(0.016, 12, 10);
    const haloGeo = new THREE.TorusGeometry(0.032, 0.0036, 8, 28);
    const stemGeo = new THREE.CylinderGeometry(0.0022, 0.0016, 0.038, 6);
    const hitGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const zAxis = new THREE.Vector3(0, 0, 1);

    const rebuildPins = () => {
      pinGroup.clear();
      pinHits = [];
      pinMats.forEach((m) => m.dispose());
      pinMats = [];
      pinGeos.forEach((g) => g.dispose());
      pinGeos = [];

      const { missions: list, selectedSite: sel, comparisonSite: cmp } = propsRef.current;
      const matByColor = new Map<number, THREE.MeshBasicMaterial>();
      const getMat = (hex: number) => {
        let m = matByColor.get(hex);
        if (!m) {
          m = new THREE.MeshBasicMaterial({ color: hex });
          matByColor.set(hex, m);
          pinMats.push(m);
        }
        return m;
      };

      for (const site of list) {
        const isPrimary = sel?.name === site.name;
        const isCompare = !isPrimary && cmp?.name === site.name;
        const mat = getMat(STATUS_META[site.status].hex);

        const p = latLonToCartesian(site.lat, site.lon, 1.012);
        const normal = new THREE.Vector3(p.x, p.y, p.z).normalize();
        const holder = new THREE.Group();
        holder.position.set(p.x, p.y, p.z);
        holder.quaternion.setFromUnitVectors(zAxis, normal);

        const stem = new THREE.Mesh(stemGeo, mat);
        stem.rotation.x = Math.PI / 2;
        stem.position.z = 0.016;
        holder.add(stem);

        const head = new THREE.Mesh(
          isPrimary ? headGeoPrimary : isCompare ? headGeoCompare : headGeoNormal,
          mat,
        );
        head.position.z = 0.036;
        holder.add(head);

        if (isPrimary || isCompare) {
          const halo = new THREE.Mesh(haloGeo, getMat(isPrimary ? 0xffffff : 0xe5b85c));
          halo.position.z = 0.004;
          holder.add(halo);
        }

        const hit = new THREE.Mesh(hitGeo, hitMat);
        hit.position.z = 0.025;
        hit.userData.site = site;
        holder.add(hit);
        pinHits.push(hit);

        pinGroup.add(holder);
      }

      if (sel && cmp && sel.name !== cmp.name && propsRef.current.mode !== 'hero') {
        const v1 = latLonToCartesian(sel.lat, sel.lon, 1);
        const v2 = latLonToCartesian(cmp.lat, cmp.lon, 1);
        const a = new THREE.Vector3(v1.x, v1.y, v1.z).normalize();
        const b = new THREE.Vector3(v2.x, v2.y, v2.z).normalize();
        const arcPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 48; i += 1) {
          const t = i / 48;
          const pt = new THREE.Vector3().copy(a).lerp(b, t).normalize();
          arcPts.push(pt.multiplyScalar(1.018 + Math.sin(t * Math.PI) * 0.14));
        }
        const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts);
        const arcMat = new THREE.LineBasicMaterial({ color: 0xe5b85c, transparent: true, opacity: 0.85 });
        pinGeos.push(arcGeo);
        pinMats.push(arcMat);
        pinGroup.add(new THREE.Line(arcGeo, arcMat));
      }

      apiRef.current.scheduler?.requestRender();
    };

    // Real-life lunar satellite constellation (ALWAYS orbiting around the Moon when enabled)
    const constellationGroup = new THREE.Group();
    scene.add(constellationGroup);

    const satHitGeo = new THREE.SphereGeometry(2.6, 8, 8);
    const orbiterEntries = REAL_LUNAR_ORBITERS.map((spec) => {
      const pathPts: THREE.Vector3[] = [];
      const steps = 112;
      for (let i = 0; i <= steps; i += 1) {
        const ang = (i / steps) * Math.PI * 2;
        const p = sampleOrbiterPosition(spec, ang);
        pathPts.push(new THREE.Vector3(p.x, p.y, p.z));
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pathPts);
      const lineMat = new THREE.LineBasicMaterial({
        color: spec.hex,
        transparent: true,
        opacity: 0.42,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      constellationGroup.add(line);

      const model = buildRealOrbiterMiniModel(spec);
      const hitMesh = new THREE.Mesh(satHitGeo, hitMat);
      hitMesh.userData.orbiter = spec;
      model.root.add(hitMesh);
      constellationGroup.add(model.root);

      return {
        spec,
        phase: spec.initialPhaseRad,
        line,
        lineGeo,
        lineMat,
        model,
        hitMesh,
      };
    });

    const orbiterHitMeshes = orbiterEntries.map((e) => e.hitMesh);

    const positionOrbiters = () => {
      for (const entry of orbiterEntries) {
        const p = sampleOrbiterPosition(entry.spec, entry.phase);
        entry.model.root.position.set(p.x, p.y, p.z);
        entry.model.root.lookAt(0, 0, 0);
      }
    };
    positionOrbiters();

    const syncOrbiters = () => {
      const p = propsRef.current;
      const show = Boolean(p.showSatellite && (p.layers.orbiters ?? true));
      constellationGroup.visible = show;
      for (const entry of orbiterEntries) {
        const isActive = p.activeOrbiterId === entry.spec.id;
        entry.model.setActive(isActive);
        entry.lineMat.opacity = p.activeOrbiterId
          ? isActive
            ? 0.95
            : 0.16
          : p.mode === 'hero'
            ? 0.46
            : 0.34;
      }
      earthBackdrop.group.visible = Boolean(p.showEarthBackdrop);
      apiRef.current.scheduler?.requestRender();
    };

    const syncLayers = () => {
      const l = propsRef.current.layers;
      // Show subtle reference markers on explorer/dashboard/southpole; hero also shows clean polar ring
      pinGroup.visible = l.markers && propsRef.current.mode !== 'hero';
      gridGroup.visible = l.grid && propsRef.current.mode !== 'hero';
      polarGroup.visible = l.polarRing;
      wireMesh.visible = l.wireframe;
      syncOrbiters();
    };

    const syncSun = () => {
      const p = propsRef.current;
      if (p.sunDirection) {
        sunLight.position.set(p.sunDirection.x * 8, p.sunDirection.y * 8, p.sunDirection.z * 8);
        earthshineLight.position.set(-p.sunDirection.x * 6, 1.0, -p.sunDirection.z * 6);
      } else if (typeof p.sunPhaseAngleDeg === 'number') {
        const rad = THREE.MathUtils.degToRad(p.sunPhaseAngleDeg);
        // 0 deg = straight-on from +X (Full), +90 deg = side terminator (First Quarter), +132 = Crescent
        const sx = Math.cos(rad) * 7.5;
        const sz = Math.sin(rad) * 7.5;
        sunLight.position.set(sx, 1.65, sz);
        earthshineLight.position.set(-sx * 0.7, 1.0, -sz * 0.7);
      } else {
        sunLight.position.set(4.5, 1.8, 4.6);
        earthshineLight.position.set(-5.0, 1.2, -3.8);
      }
      apiRef.current.scheduler?.requestRender();
    };

    const syncContinuous = () => {
      const p = propsRef.current;
      const shouldAnimate =
        !p.reducedMotion &&
        ((p.showSatellite && (p.layers.orbiters ?? true) && p.satellitePlaying) || p.mode === 'hero');
      apiRef.current.scheduler?.setContinuous(shouldAnimate && !isSoftwareGl);
      apiRef.current.scheduler?.requestRender();
    };

    const focusOrbiter = (id: string) => {
      const entry = orbiterEntries.find((e) => e.spec.id === id);
      if (!entry) return;
      const pos = entry.model.root.position.clone();
      const radial = pos.clone().normalize();
      const isHero = propsRef.current.mode === 'hero';
      const dist = Math.max(isHero ? 5.15 : 3.95, pos.length() + 2.55);
      const side = new THREE.Vector3(-radial.z, 0, radial.x);
      if (side.lengthSq() < 0.0001) {
        side.set(1, 0, 0);
      } else {
        side.normalize();
      }
      apiRef.current.camGoalPos = radial
        .clone()
        .multiplyScalar(dist)
        .addScaledVector(side, isHero ? 0.95 : 0.55)
        .add(new THREE.Vector3(0, 0.92, 0));
      apiRef.current.camGoalTarget = pos.clone().multiplyScalar(isHero ? 0.16 : 0.24);
      apiRef.current.scheduler?.requestRender();
    };

    apiRef.current.rebuildPins = rebuildPins;
    apiRef.current.syncLayers = syncLayers;
    apiRef.current.syncSun = syncSun;
    apiRef.current.syncOrbiters = syncOrbiters;
    apiRef.current.syncContinuous = syncContinuous;
    apiRef.current.focusOrbiter = focusOrbiter;
    apiRef.current.setPickedMarker = (lat, lon) => {
      const pt = latLonToCartesian(lat, lon, 1.011);
      pickedMesh.position.set(pt.x, pt.y, pt.z);
      pickedMesh.quaternion.setFromUnitVectors(zAxis, new THREE.Vector3(pt.x, pt.y, pt.z).normalize());
      pickedMesh.visible = true;
      apiRef.current.scheduler?.requestRender();
    };

    rebuildPins();
    syncLayers();
    syncSun();

    // Load real NASA LROC/LOLA textures
    let alive = true;
    loadLunarTextures(renderer, (msg) => {
      if (!alive) return;
      setLoadingMsg(msg);
      propsRef.current.onTextureStatus?.(msg);
    }).then((tex) => {
      if (!alive) {
        tex.colorMap.dispose();
        tex.bumpMap?.dispose();
        return;
      }
      moonMat.color.setHex(0xffffff);
      moonMat.map = tex.colorMap;
      renderer.initTexture(tex.colorMap);
      if (tex.bumpMap) {
        moonMat.bumpMap = tex.bumpMap;
        moonMat.bumpScale = 0.016;
        if (!isSoftwareGl) {
          moonMat.displacementMap = tex.bumpMap;
          moonMat.displacementScale = 0.008;
          moonMat.displacementBias = -0.002;
        }
        renderer.initTexture(tex.bumpMap);
      }
      moonMat.needsUpdate = true;
      setLoadingMsg('');
      apiRef.current.scheduler?.requestRender();
      if (isSoftwareGl) {
        window.setTimeout(() => {
          if (alive) apiRef.current.scheduler?.requestRender();
        }, 120);
      }
    });

    // Throttled projected labels (site labels & real orbiter labels)
    let lastLabelTs = 0;
    const updateProjectedLabels = () => {
      const now = performance.now();
      if (now - lastLabelTs < 110) return;
      lastLabelTs = now;

      const p = propsRef.current;
      const w = container.clientWidth;
      const h = container.clientHeight;

      // Orbiter floating clickable labels (hidden on narrow hero viewports where selector chips sit right below)
      if (
        p.showOrbiterLabels &&
        p.showSatellite &&
        (p.layers.orbiters ?? true) &&
        !(p.mode === 'hero' && w < 1024)
      ) {
        const nextOrbs: {
          id: string;
          name: string;
          x: number;
          y: number;
          color: string;
          isActive: boolean;
          orbiter: RealLunarOrbiter;
        }[] = [];
        for (const entry of orbiterEntries) {
          _scratchB.copy(entry.model.root.position);
          _scratchProj.copy(_scratchB).project(camera);
          if (_scratchProj.z > 1) continue;
          const sx = ((_scratchProj.x + 1) / 2) * w;
          const sy = ((-_scratchProj.y + 1) / 2) * h;
          if (sx < 36 || sx > w - 40 || sy < 24 || sy > h - 24) continue;
          // Hide on hero desktop left editorial copy band unless active
          if (p.mode === 'hero' && w >= 1024 && sx < w * 0.42 && p.activeOrbiterId !== entry.spec.id) {
            continue;
          }
          nextOrbs.push({
            id: entry.spec.id,
            name: entry.spec.shortName,
            x: sx,
            y: sy,
            color: entry.spec.color,
            isActive: p.activeOrbiterId === entry.spec.id,
            orbiter: entry.spec,
          });
        }
        setOrbiterLabels(nextOrbs);
      } else {
        setOrbiterLabels((prev) => (prev.length ? [] : prev));
      }

      // Site marker labels
      if (!p.layers.labels || !p.layers.markers || p.mode === 'hero') {
        setProjectedLabels((prev) => (prev.length ? [] : prev));
        return;
      }

      const isSouthPoleMode = p.mode === 'southpole';
      const candidates: MissionSite[] = [];
      if (p.selectedSite && (!isSouthPoleMode || p.selectedSite.lat <= -50)) {
        candidates.push(p.selectedSite);
      }
      if (
        p.comparisonSite &&
        p.comparisonSite.name !== p.selectedSite?.name &&
        (!isSouthPoleMode || p.comparisonSite.lat <= -50)
      ) {
        candidates.push(p.comparisonSite);
      }
      for (const m of p.missions) {
        if (candidates.length >= (isSouthPoleMode ? 10 : 12)) break;
        if (candidates.some((c) => c.name === m.name)) continue;
        if (isSouthPoleMode) {
          if (m.lat <= -57) candidates.push(m);
        } else if (m.status === 'Crewed landing' || m.status === 'Planned target' || m.lat < -68) {
          candidates.push(m);
        }
      }

      const camDir = _scratchA.copy(camera.position).normalize();
      const next: { id: string; name: string; x: number; y: number; color: string; isPrimary: boolean }[] = [];
      for (const site of candidates) {
        const pt = latLonToCartesian(site.lat, site.lon, 1.04);
        _scratchB.set(pt.x, pt.y, pt.z).applyMatrix4(moonGroup.matrixWorld);
        if (_scratchB.clone().normalize().dot(camDir) < 0.14) continue;
        _scratchProj.copy(_scratchB).project(camera);
        if (_scratchProj.z > 1) continue;
        const sx = ((_scratchProj.x + 1) / 2) * w;
        const sy = ((-_scratchProj.y + 1) / 2) * h;
        if (sx < 28 || sx > w - 28 || sy < 24 || sy > h - 20) continue;
        const overlaps = next.some((e) => Math.abs(e.x - sx) < 88 && Math.abs(e.y - sy) < 22);
        if (overlaps) continue;
        next.push({
          id: site.id,
          name: site.name.split(' · ')[0].split(' – ')[0],
          x: sx,
          y: sy,
          color: STATUS_META[site.status].color,
          isPrimary: p.selectedSite?.name === site.name,
        });
      }
      setProjectedLabels(next);
    };

    const scheduler = createRenderScheduler(renderer, isSoftwareGl, (dt) => {
      let needsMore = false;
      const p = propsRef.current;

      if (!p.reducedMotion && p.showSatellite && (p.layers.orbiters ?? true) && p.satellitePlaying) {
        for (const entry of orbiterEntries) {
          entry.phase += dt * entry.spec.angularSpeed;
        }
        positionOrbiters();
        needsMore = true;
      }

      if (!p.reducedMotion && p.mode === 'hero' && p.satellitePlaying) {
        moonGroup.rotation.y += dt * 0.022;
        earthBackdrop.group.rotation.y += dt * 0.012;
        needsMore = true;
      }

      const api = apiRef.current;
      if (api.camGoalPos && api.camGoalTarget) {
        const alpha = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(api.camGoalPos, alpha);
        controls.target.lerp(api.camGoalTarget, alpha);
        if (
          camera.position.distanceTo(api.camGoalPos) < 0.01 &&
          controls.target.distanceTo(api.camGoalTarget) < 0.01
        ) {
          camera.position.copy(api.camGoalPos);
          controls.target.copy(api.camGoalTarget);
          api.camGoalPos = null;
          api.camGoalTarget = null;
        } else {
          needsMore = true;
        }
      }

      if (controls.update()) needsMore = true;

      renderer.render(scene, camera);
      updateProjectedLabels();
      return needsMore;
    });
    apiRef.current.scheduler = scheduler;
    syncContinuous();

    const onControlStart = () => {
      apiRef.current.camGoalPos = null;
      apiRef.current.camGoalTarget = null;
    };
    const onControlChange = () => {
      scheduler.requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverTs = 0;

    const setPointerFromEvent = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTs < 60) return;
      lastHoverTs = now;
      const rect = setPointerFromEvent(e);
      raycaster.setFromCamera(pointer, camera);

      const p = propsRef.current;
      if (p.showSatellite && (p.layers.orbiters ?? true)) {
        const satHits = raycaster.intersectObjects(orbiterHitMeshes, false);
        if (satHits.length > 0) {
          const orb = satHits[0].object.userData.orbiter as RealLunarOrbiter;
          renderer.domElement.style.cursor = 'pointer';
          setHoveredInfo({
            label: `${orb.name} (${orb.agency})`,
            sub: `${orb.altitudeLabel} · Click for details`,
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
          return;
        }
      }

      if (p.layers.markers && p.mode !== 'hero' && pinHits.length > 0) {
        const hits = raycaster.intersectObjects(pinHits, false);
        if (hits.length > 0) {
          const site = hits[0].object.userData.site as MissionSite;
          renderer.domElement.style.cursor = 'pointer';
          setHoveredInfo({
            label: site.name,
            sub: `${site.status} · ${formatCoord(site.lat, site.lon, 2)}`,
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
          return;
        }
      }

      renderer.domElement.style.cursor = p.surfacePickEnabled ? 'crosshair' : 'grab';
      setHoveredInfo(null);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      setPointerFromEvent(e);
      raycaster.setFromCamera(pointer, camera);
      const p = propsRef.current;

      if (p.showSatellite && (p.layers.orbiters ?? true)) {
        const satHits = raycaster.intersectObjects(orbiterHitMeshes, false);
        if (satHits.length > 0) {
          const orb = satHits[0].object.userData.orbiter as RealLunarOrbiter;
          if (p.onSelectOrbiter) {
            p.onSelectOrbiter(orb);
          } else {
            p.onClickSatellite?.();
          }
          return;
        }
      }

      if (p.layers.markers && p.mode !== 'hero' && pinHits.length > 0) {
        const hits = raycaster.intersectObjects(pinHits, false);
        if (hits.length > 0) {
          const site = hits[0].object.userData.site as MissionSite;
          p.onSelectSite?.(site);
          return;
        }
      }

      const moonHits = raycaster.intersectObject(moonMesh, false);
      if (moonHits.length > 0) {
        if (p.surfacePickEnabled && p.onPickSurface) {
          const localPt = moonGroup.worldToLocal(moonHits[0].point.clone());
          const { lat, lon } = cartesianToLatLon(localPt.x, localPt.y, localPt.z);
          apiRef.current.setPickedMarker(lat, lon);
          p.onPickSurface(lat, lon);
        } else if (p.mode === 'hero' && p.onClickMoon) {
          p.onClickMoon();
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      scheduler.requestRender();
    });
    ro.observe(container);

    scheduler.requestRender();

    return () => {
      alive = false;
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      scheduler.dispose();

      moonGeo.dispose();
      moonMat.map?.dispose();
      moonMat.bumpMap?.dispose();
      moonMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      gridGeos.forEach((g) => g.dispose());
      gridMat.dispose();
      eqMat.dispose();
      polarGeos.forEach((g) => g.dispose());
      polarMat.dispose();
      pickedGeo.dispose();
      pickedMat.dispose();
      headGeoNormal.dispose();
      headGeoPrimary.dispose();
      headGeoCompare.dispose();
      haloGeo.dispose();
      stemGeo.dispose();
      hitGeo.dispose();
      satHitGeo.dispose();
      hitMat.dispose();
      pinMats.forEach((m) => m.dispose());
      pinGeos.forEach((g) => g.dispose());
      orbiterEntries.forEach((e) => {
        e.lineGeo.dispose();
        e.lineMat.dispose();
        e.model.dispose();
      });
      earthBackdrop.dispose();
      stars.geometry.dispose();
      (stars.material as THREE.Material).dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    apiRef.current.rebuildPins();
  }, [missions, selectedSite?.name, comparisonSite?.name]);

  useEffect(() => {
    apiRef.current.syncLayers();
  }, [layers.markers, layers.grid, layers.labels, layers.polarRing, layers.wireframe, layers.orbiters]);

  useEffect(() => {
    apiRef.current.syncSun();
  }, [sunDirection?.x, sunDirection?.y, sunDirection?.z, sunPhaseAngleDeg]);

  useEffect(() => {
    apiRef.current.syncOrbiters();
    apiRef.current.syncContinuous();
  }, [showSatellite, activeOrbiterId, satellitePlaying, reducedMotion, mode, showEarthBackdrop]);

  if (webglError) {
    return (
      <div className={`relative flex items-center justify-center bg-[#05070D] text-center p-6 ${className}`}>
        <div className="max-w-md space-y-2">
          <p className="text-sm font-medium text-[#EEF3F9]">3D Viewport Unavailable</p>
          <p className="text-xs text-[#8A9BB2]">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#05070D] ${className}`} data-testid={`moon-viewport-${mode}`}>
      <div
        ref={mountRef}
        className="w-full h-full touch-none"
        role="img"
        aria-label="Interactive 3D Moon rendered with NASA LROC global mosaic, LOLA relief reference, distant Earth, and orbiting real-life lunar satellites"
      />

      {/* Interactive clickable real-life orbiter labels */}
      {orbiterLabels.map((lbl) => (
        <button
          key={lbl.id}
          type="button"
          onClick={() => onSelectOrbiter?.(lbl.orbiter)}
          className={`absolute -translate-x-1/2 -translate-y-full whitespace-nowrap px-2 py-0.5 text-[10px] font-mono font-medium border transition-colors ${
            lbl.isActive
              ? 'bg-[#080F1C] text-[#EEF3F9] border-white z-20'
              : 'bg-[#05070D]/88 text-[#C7D1DE] border-[#1C2B42] hover:text-[#EEF3F9] z-10'
          }`}
          style={{ left: lbl.x, top: lbl.y - 10, borderLeftWidth: 2, borderLeftColor: lbl.color }}
        >
          {lbl.name}
        </button>
      ))}

      {/* Projected landing site labels */}
      {projectedLabels.map((lbl) => (
        <span
          key={lbl.id}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap px-1.5 py-0.5 text-[11px] font-medium bg-[#05070D]/85 text-[#EEF3F9] border border-[#1C2B42]"
          style={{ left: lbl.x, top: lbl.y - 8, borderColor: lbl.isPrimary ? lbl.color : '#1C2B42' }}
        >
          {lbl.name}
        </span>
      ))}

      {/* Hover tooltip */}
      {hoveredInfo && (
        <div
          className="pointer-events-none absolute z-30 max-w-xs bg-[#080F1C]/95 border border-[#2A3F5F] px-3 py-1.5"
          style={{
            left: Math.min(hoveredInfo.x + 14, (mountRef.current?.clientWidth || 600) - 240),
            top: Math.max(12, hoveredInfo.y - 12),
          }}
        >
          <p className="text-xs font-semibold text-[#EEF3F9] truncate">{hoveredInfo.label}</p>
          <p className="text-[11px] font-mono tabular-nums text-[#8A9BB2] truncate">{hoveredInfo.sub}</p>
        </div>
      )}

      {loadingMsg && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 bg-[#080F1C]/92 border border-[#1C2B42] px-3 py-1.5 text-xs text-[#C7D1DE]">
          {loadingMsg}
        </div>
      )}
    </div>
  );
});
