import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildSatelliteModel } from '../../three/satelliteModel';
import { loadLunarTextures } from '../../three/moonTextures';
import {
  attachRoomEnvironment,
  createManagedRenderer,
  createRenderScheduler,
  createStarfield,
  type RenderScheduler,
} from '../../three/webglUtils';
import { SATELLITE_COMPONENTS } from '../../data/datasets';

export type SatelliteViewMode = 'orbit' | 'inspect' | 'observe';

export interface SatelliteViewportHandle {
  resetCamera: () => void;
  restartOrbit: () => void;
}

export interface SatelliteViewportProps {
  viewMode: SatelliteViewMode;
  selectedComponentId: string | null;
  playing: boolean;
  speed: number;
  cameraFollow: boolean;
  exploded: boolean;
  showLabels: boolean;
  reducedMotion: boolean;
  inclinationDeg: number;
  onSelectComponent: (id: string | null) => void;
  onClickSatelliteInOrbit?: () => void;
  className?: string;
}

const _proj = new THREE.Vector3();
const _worldPos = new THREE.Vector3();

export const SatelliteViewport = forwardRef<SatelliteViewportHandle, SatelliteViewportProps>(
  function SatelliteViewport(
    {
      viewMode,
      selectedComponentId,
      playing,
      speed,
      cameraFollow,
      exploded,
      showLabels,
      reducedMotion,
      inclinationDeg,
      onSelectComponent,
      onClickSatelliteInOrbit,
      className = '',
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [labels, setLabels] = useState<{ id: string; name: string; x: number; y: number }[]>([]);
    const [webglError, setWebglError] = useState<string | null>(null);

    const propsRef = useRef({
      viewMode,
      selectedComponentId,
      playing,
      speed,
      cameraFollow,
      exploded,
      showLabels,
      reducedMotion,
      inclinationDeg,
      onSelectComponent,
      onClickSatelliteInOrbit,
    });
    propsRef.current = {
      viewMode,
      selectedComponentId,
      playing,
      speed,
      cameraFollow,
      exploded,
      showLabels,
      reducedMotion,
      inclinationDeg,
      onSelectComponent,
      onClickSatelliteInOrbit,
    };

    const apiRef = useRef<{
      scheduler: RenderScheduler | null;
      syncMode: () => void;
      syncHighlight: () => void;
      syncInclination: () => void;
      syncContinuous: () => void;
      resetCamera: () => void;
      restartOrbit: () => void;
    }>({
      scheduler: null,
      syncMode: () => {},
      syncHighlight: () => {},
      syncInclination: () => {},
      syncContinuous: () => {},
      resetCamera: () => {},
      restartOrbit: () => {},
    });

    useImperativeHandle(ref, () => ({
      resetCamera: () => apiRef.current.resetCamera(),
      restartOrbit: () => apiRef.current.restartOrbit(),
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
        setWebglError('WebGL is unavailable in this browser session.');
        return;
      }
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#05070D');
      const envTex = attachRoomEnvironment(renderer, scene, 0.35);

      const camera = new THREE.PerspectiveCamera(
        40,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.05,
        140,
      );
      camera.position.set(3.25, 1.45, 2.75);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.minDistance = 1.2;
      controls.maxDistance = 9.0;

      const hemi = new THREE.HemisphereLight('#a8c8f0', '#0c1424', 0.28);
      scene.add(hemi);
      const keyLight = new THREE.DirectionalLight('#fff5e6', 2.05);
      keyLight.position.set(5, 3.2, 4.5);
      scene.add(keyLight);
      const rimLight = new THREE.DirectionalLight('#38bdf8', 0.65);
      rimLight.position.set(-5, 2, -4);
      scene.add(rimLight);

      const stars = createStarfield(1100, 22, 65);
      scene.add(stars);

      const moonGeo = new THREE.SphereGeometry(1, isSoftwareGl ? 64 : 96, isSoftwareGl ? 32 : 48);
      const moonMat = new THREE.MeshStandardMaterial({
        color: 0x384150,
        roughness: 0.94,
        metalness: 0,
        envMapIntensity: 0.06,
      });
      const moonMesh = new THREE.Mesh(moonGeo, moonMat);
      scene.add(moonMesh);

      const orbitGroup = new THREE.Group();
      const orbitRadius = 1.42;
      const orbitPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 128; i += 1) {
        const a = (i / 128) * Math.PI * 2;
        orbitPts.push(new THREE.Vector3(Math.cos(a) * orbitRadius, 0, Math.sin(a) * orbitRadius));
      }
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
      const orbitMat = new THREE.LineBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.7 });
      orbitGroup.add(new THREE.Line(orbitGeo, orbitMat));

      const arrowGeo = new THREE.ConeGeometry(0.028, 0.08, 8);
      const arrowMat = new THREE.MeshBasicMaterial({ color: 0x00d9ff });
      for (let k = 0; k < 4; k += 1) {
        const a = (k / 4) * Math.PI * 2;
        const cone = new THREE.Mesh(arrowGeo, arrowMat);
        cone.position.set(Math.cos(a) * orbitRadius, 0, Math.sin(a) * orbitRadius);
        const tangent = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).normalize();
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
        orbitGroup.add(cone);
      }
      scene.add(orbitGroup);

      const sat = buildSatelliteModel();
      scene.add(sat.root);

      const swathGeo = new THREE.ConeGeometry(0.28, 0.44, 24, 1, true);
      const swathMat = new THREE.MeshBasicMaterial({
        color: 0x00d9ff,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const swathCone = new THREE.Mesh(swathGeo, swathMat);
      swathCone.rotation.x = -Math.PI / 2;
      swathCone.position.z = 0.24;
      scene.add(swathCone);

      const trackPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 128; i += 1) {
        const a = (i / 128) * Math.PI * 2;
        trackPts.push(new THREE.Vector3(Math.cos(a) * 1.008, 0, Math.sin(a) * 1.008));
      }
      const trackGeo = new THREE.BufferGeometry().setFromPoints(trackPts);
      const trackMat = new THREE.LineBasicMaterial({ color: 0xe5b85c, transparent: true, opacity: 0.78 });
      const trackLine = new THREE.Line(trackGeo, trackMat);
      orbitGroup.add(trackLine);

      const orbitHitGeo = new THREE.SphereGeometry(2.0, 10, 10);
      const orbitHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const orbitHit = new THREE.Mesh(orbitHitGeo, orbitHitMat);
      sat.root.add(orbitHit);

      const inspectRingGeo = new THREE.RingGeometry(1.75, 1.78, 64);
      const inspectRingMat = new THREE.MeshBasicMaterial({
        color: 0x1c2b42,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const inspectRing = new THREE.Mesh(inspectRingGeo, inspectRingMat);
      inspectRing.rotation.x = -Math.PI / 2;
      inspectRing.position.y = -0.95;
      scene.add(inspectRing);

      let alive = true;
      loadLunarTextures(renderer).then((tex) => {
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
          moonMat.bumpScale = 0.014;
          renderer.initTexture(tex.bumpMap);
        }
        moonMat.needsUpdate = true;
        apiRef.current.scheduler?.requestRender();
        if (isSoftwareGl) {
          window.setTimeout(() => {
            if (alive) apiRef.current.scheduler?.requestRender();
          }, 120);
        }
      });

      let orbitAngle = 0.6;
      let explodeCurrent = 0;
      let camGoalPos: THREE.Vector3 | null = null;
      let camGoalTarget: THREE.Vector3 | null = null;
      let lastLabelTs = 0;

      const placeSatellite = () => {
        const mode = propsRef.current.viewMode;
        if (mode === 'inspect') {
          if (sat.root.parent !== scene) scene.add(sat.root);
          sat.root.position.set(0, 0, 0);
          sat.root.rotation.set(0, 0, 0);
          sat.root.scale.setScalar(1.0);
          swathCone.visible = false;
        } else {
          if (sat.root.parent !== orbitGroup) orbitGroup.add(sat.root);
          sat.root.scale.setScalar(mode === 'observe' ? 0.14 : 0.11);
          sat.root.position.set(
            Math.cos(orbitAngle) * orbitRadius,
            0,
            Math.sin(orbitAngle) * orbitRadius,
          );
          sat.root.lookAt(0, 0, 0);
          swathCone.visible = true;
          sat.root.updateWorldMatrix(true, false);
          sat.root.getWorldPosition(_worldPos);
          const dirToCenter = _worldPos.clone().negate().normalize();
          const height = orbitRadius - 1.0;
          swathCone.position.copy(_worldPos).addScaledVector(dirToCenter, height * 0.5);
          swathCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dirToCenter);
          swathCone.scale.setScalar(mode === 'observe' ? 1.15 : 0.65);
          swathMat.opacity = mode === 'observe' ? 0.34 : 0.14;
        }
      };

      const resetCamera = (instant = false) => {
        const mode = propsRef.current.viewMode;
        let nextPos: THREE.Vector3;
        let nextTarget: THREE.Vector3;
        if (mode === 'inspect') {
          nextPos = new THREE.Vector3(3.25, 1.48, 3.55);
          nextTarget = new THREE.Vector3(0, 0.05, 0);
        } else if (mode === 'observe') {
          nextPos = new THREE.Vector3(2.45, 1.05, 2.35);
          nextTarget = new THREE.Vector3(0, 0, 0);
        } else {
          nextPos = new THREE.Vector3(3.25, 1.45, 2.75);
          nextTarget = new THREE.Vector3(0, 0, 0);
        }
        if (instant) {
          camera.position.copy(nextPos);
          controls.target.copy(nextTarget);
          controls.update();
          camGoalPos = null;
          camGoalTarget = null;
        } else {
          camGoalPos = nextPos;
          camGoalTarget = nextTarget;
        }
        apiRef.current.scheduler?.requestRender();
      };

      const syncMode = () => {
        const mode = propsRef.current.viewMode;
        const isInspect = mode === 'inspect';
        scene.environmentIntensity = isInspect ? 0.9 : 0.25;
        hemi.intensity = isInspect ? 0.65 : 0.24;
        keyLight.intensity = isInspect ? 2.4 : 1.95;
        renderer.toneMappingExposure = isInspect ? 1.12 : 1.02;
        moonMesh.visible = !isInspect;
        orbitGroup.visible = !isInspect;
        trackLine.visible = mode === 'observe';
        inspectRing.visible = isInspect;
        orbitHit.visible = !isInspect;
        lastLabelTs = 0;
        placeSatellite();
        resetCamera(true);
      };

      const syncHighlight = () => {
        sat.setHighlighted(propsRef.current.selectedComponentId);
        apiRef.current.scheduler?.requestRender();
      };

      const syncInclination = () => {
        orbitGroup.rotation.z = THREE.MathUtils.degToRad(propsRef.current.inclinationDeg);
        orbitGroup.rotation.x = THREE.MathUtils.degToRad(10);
        placeSatellite();
        apiRef.current.scheduler?.requestRender();
      };

      const syncContinuous = () => {
        const p = propsRef.current;
        const needsLoop = !p.reducedMotion && p.viewMode !== 'inspect' && p.playing;
        apiRef.current.scheduler?.setContinuous(needsLoop && !isSoftwareGl);
        apiRef.current.scheduler?.requestRender();
      };

      apiRef.current.syncMode = syncMode;
      apiRef.current.syncHighlight = syncHighlight;
      apiRef.current.syncInclination = syncInclination;
      apiRef.current.syncContinuous = syncContinuous;
      apiRef.current.resetCamera = () => resetCamera(false);
      apiRef.current.restartOrbit = () => {
        orbitAngle = 0;
        placeSatellite();
        apiRef.current.scheduler?.requestRender();
      };

      const updateLabels = () => {
        const p = propsRef.current;
        if (p.viewMode !== 'inspect' || !p.showLabels) {
          setLabels((prev) => (prev.length ? [] : prev));
          return;
        }
        const now = performance.now();
        if (now - lastLabelTs < 100) return;
        lastLabelTs = now;
        const w = container.clientWidth;
        const h = container.clientHeight;
        const out: { id: string; name: string; x: number; y: number }[] = [];
        const labelAnchors: Record<string, { pos: THREE.Vector3; short?: string }> = {
          hga_dish: { pos: new THREE.Vector3(0, 1.18, 0.2), short: 'High-Gain Antenna (HGA)' },
          solar_port: { pos: new THREE.Vector3(-1.85, 0.24, 0), short: 'Solar Array (Port)' },
          solar_starboard: { pos: new THREE.Vector3(1.85, 0.24, 0), short: 'Solar Array (Stbd)' },
          nac_camera: { pos: new THREE.Vector3(-0.32, -0.08, 0.88) },
          lola_altimeter: { pos: new THREE.Vector3(0.32, -0.18, 0.72) },
          propulsion: { pos: new THREE.Vector3(0, -0.88, 0) },
          star_trackers: { pos: new THREE.Vector3(0.38, 0.74, -0.35) },
          radar_sar: { pos: new THREE.Vector3(0, 0.08, -0.72) },
        };
        for (const [id, anchor] of Object.entries(labelAnchors)) {
          const part = sat.parts.get(id);
          if (!part) continue;
          _proj.copy(anchor.pos).addScaledVector(part.explodeOffset, explodeCurrent).project(camera);
          if (_proj.z > 1) continue;
          const spec = SATELLITE_COMPONENTS.find((c) => c.id === id);
          if (!spec) continue;
          out.push({
            id,
            name: anchor.short || spec.name.split(' (')[0].split(' — ')[0],
            x: ((_proj.x + 1) / 2) * w,
            y: ((-_proj.y + 1) / 2) * h,
          });
        }
        setLabels(out);
      };

      const scheduler = createRenderScheduler(renderer, isSoftwareGl, (dt) => {
        let needsMore = false;
        const p = propsRef.current;

        if (!p.reducedMotion && p.viewMode !== 'inspect' && p.playing) {
          orbitAngle += dt * 0.35 * p.speed;
          moonMesh.rotation.y += dt * 0.04 * p.speed;
          placeSatellite();
          needsMore = true;
        }

        const targetExplode = p.viewMode === 'inspect' && p.exploded ? 1 : 0;
        if (Math.abs(explodeCurrent - targetExplode) > 0.004) {
          explodeCurrent = THREE.MathUtils.damp(explodeCurrent, targetExplode, 7, dt);
          sat.setExplodeFactor(explodeCurrent);
          needsMore = true;
        }

        if (p.viewMode !== 'inspect' && p.cameraFollow) {
          sat.root.updateWorldMatrix(true, false);
          sat.root.getWorldPosition(_worldPos);
          const radial = _worldPos.clone().normalize();
          const desired = _worldPos
            .clone()
            .addScaledVector(radial, 0.72)
            .add(new THREE.Vector3(0.35, 0.28, 0.35));
          camera.position.lerp(desired, 1 - Math.exp(-4.5 * dt));
          controls.target.lerp(_worldPos, 1 - Math.exp(-6.0 * dt));
          camGoalPos = null;
          camGoalTarget = null;
        } else if (camGoalPos && camGoalTarget) {
          const alpha = 1 - Math.exp(-6.0 * dt);
          camera.position.lerp(camGoalPos, alpha);
          controls.target.lerp(camGoalTarget, alpha);
          if (
            camera.position.distanceTo(camGoalPos) < 0.01 &&
            controls.target.distanceTo(camGoalTarget) < 0.01
          ) {
            camera.position.copy(camGoalPos);
            controls.target.copy(camGoalTarget);
            camGoalPos = null;
            camGoalTarget = null;
          } else {
            needsMore = true;
          }
        }

        if (controls.update()) needsMore = true;
        renderer.render(scene, camera);
        updateLabels();
        return needsMore;
      });
      apiRef.current.scheduler = scheduler;

      syncInclination();
      syncMode();
      syncHighlight();
      syncContinuous();

      const onControlStart = () => {
        camGoalPos = null;
        camGoalTarget = null;
      };
      const onControlChange = () => scheduler.requestRender();
      controls.addEventListener('start', onControlStart);
      controls.addEventListener('change', onControlChange);

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;
      const onPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };
      const onPointerUp = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const p = propsRef.current;
        if (p.viewMode === 'inspect') {
          const hits = raycaster.intersectObjects(sat.interactables, false);
          if (hits.length > 0) {
            const compId = hits[0].object.userData.componentId as string | undefined;
            if (compId) p.onSelectComponent(compId);
          } else {
            p.onSelectComponent(null);
          }
        } else {
          const hits = raycaster.intersectObject(orbitHit, false);
          if (hits.length > 0) p.onClickSatelliteInOrbit?.();
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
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

      return () => {
        alive = false;
        ro.disconnect();
        controls.removeEventListener('start', onControlStart);
        controls.removeEventListener('change', onControlChange);
        controls.dispose();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        scheduler.dispose();

        sat.dispose();
        moonGeo.dispose();
        moonMat.map?.dispose();
        moonMat.bumpMap?.dispose();
        moonMat.dispose();
        orbitGeo.dispose();
        orbitMat.dispose();
        arrowGeo.dispose();
        arrowMat.dispose();
        swathGeo.dispose();
        swathMat.dispose();
        trackGeo.dispose();
        trackMat.dispose();
        orbitHitGeo.dispose();
        orbitHitMat.dispose();
        inspectRingGeo.dispose();
        inspectRingMat.dispose();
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
      apiRef.current.syncMode();
      apiRef.current.syncContinuous();
    }, [viewMode]);

    useEffect(() => {
      apiRef.current.syncHighlight();
    }, [selectedComponentId]);

    useEffect(() => {
      apiRef.current.syncInclination();
    }, [inclinationDeg]);

    useEffect(() => {
      apiRef.current.syncContinuous();
      apiRef.current.scheduler?.requestRender();
    }, [playing, speed, cameraFollow, exploded, showLabels, reducedMotion]);

    if (webglError) {
      return (
        <div className={`flex items-center justify-center bg-[#05070D] p-6 text-center ${className}`}>
          <p className="text-xs text-[#8A9BB2]">{webglError}</p>
        </div>
      );
    }

    return (
      <div className={`relative overflow-hidden bg-[#05070D] ${className}`} data-testid="satellite-viewport">
        <div
          ref={mountRef}
          className="w-full h-full touch-none"
          role="img"
          aria-label="Interactive 3D SELENE-ORB-1 demonstration lunar orbiter"
        />
        {labels.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => onSelectComponent(l.id)}
            className={`absolute -translate-x-1/2 -translate-y-full whitespace-nowrap px-2 py-0.5 text-[11px] font-medium border transition-colors ${
              selectedComponentId === l.id
                ? 'bg-[#00D9FF] text-[#05070D] border-[#00D9FF]'
                : 'bg-[#080F1C]/90 text-[#EEF3F9] border-[#2A3F5F] hover:border-[#00D9FF]'
            }`}
            style={{ left: l.x, top: l.y - 6 }}
          >
            {l.name}
          </button>
        ))}
      </div>
    );
  },
);
