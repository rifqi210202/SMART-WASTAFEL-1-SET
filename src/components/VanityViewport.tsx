import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CAMERA_PRESETS,
  computeTemperatureState,
  type CameraPresetId,
  type CounterFinishId,
  type HardwareFinishId,
  type MirrorLedMode,
} from '../three/vanitySpec';
import { createVanityMaterialLibrary, type VanityMaterialLibrary } from '../three/vanityMaterials';
import {
  buildVanitySet,
  exportVanityToGlb,
  type BuiltVanityScene,
  type GlbExportResult,
  type ModelStats,
} from '../three/buildVanitySet';

export interface VanityViewportProps {
  counterFinish: CounterFinishId;
  hardwareFinish: HardwareFinishId;
  mirrorLedMode: MirrorLedMode;
  explodedProgress: number;
  activeSensors: [boolean, boolean, boolean];
  waterTempC: number;
  showSoapDispensers: boolean;
  showStudioBackdrop: boolean;
  cameraPreset: CameraPresetId;
  cameraRequestNonce: number;
  onBasinClicked: (index: number) => void;
  onStatsReady: (stats: ModelStats) => void;
  exportTriggerRef: React.MutableRefObject<(() => Promise<GlbExportResult>) | null>;
}

// Reusable scratch vectors allocated once outside render loop (zero GC)
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _ndc = new THREE.Vector2();

function detectSoftwareGl(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function VanityViewport(props: VanityViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest React props & callbacks in refs so WebGL mounts once cleanly
  const propsRef = useRef(props);
  propsRef.current = props;

  const engineRef = useRef<{
    mats: VanityMaterialLibrary;
    built: BuiltVanityScene;
    requestRender: () => void;
    startCameraPreset: (presetId: CameraPresetId) => void;
    syncFromProps: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f4f1);
    scene.fog = new THREE.Fog(0xf5f4f1, 7.5, 18);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 40);
    const initialPreset = CAMERA_PRESETS[propsRef.current.cameraPreset];
    camera.position.set(...initialPreset.position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'vanity-3d-canvas');
    container.appendChild(renderer.domElement);

    // Mandatory studio environment map for crisp chrome, mirror & ceramic reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Architectural Studio Lighting Rig (<= 1 shadow caster)
    const hemiFill = new THREE.HemisphereLight(0xf8fbff, 0x9c9285, 0.95);
    hemiFill.position.set(0, 6, 0);
    scene.add(hemiFill);

    const keyLight = new THREE.DirectionalLight(0xfff7ec, 1.65);
    keyLight.position.set(2.4, 3.8, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    // Subtle warm front-left fill so recessed slanted walnut panels & matte charcoal bevels read clearly
    const frontFill = new THREE.DirectionalLight(0xfff4e6, 0.52);
    frontFill.position.set(-2.0, 1.15, 3.1);
    scene.add(frontFill);

    const rimLight = new THREE.DirectionalLight(0xdcebff, 0.55);
    rimLight.position.set(-2.6, 2.4, -2.2);
    scene.add(rimLight);

    // Soft overhead studio softbox on hardware GPUs
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const overheadSoftbox = new THREE.RectAreaLight(0xfffaf2, 2.2, 2.8, 0.7);
      overheadSoftbox.position.set(0, 2.6, 0.55);
      overheadSoftbox.lookAt(0, 0.9, 0);
      scene.add(overheadSoftbox);
    }

    // Build PBR materials & ultra-detailed 3-basin vanity set
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const mats = createVanityMaterialLibrary(maxAnisotropy, isSoftwareGl);
    const built = buildVanitySet(mats, maxAnisotropy);
    scene.add(built.studioBackdrop);
    scene.add(built.exportRoot);
    scene.add(built.simulationGroup);

    propsRef.current.onStatsReady(built.stats);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.42;
    controls.maxDistance = 6.2;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minPolarAngle = 0.08;
    controls.update();

    // Animation & damping state
    let currentExploded = propsRef.current.explodedProgress;
    let currentLeverAngle = computeTemperatureState(propsRef.current.waterTempC).leverAngleRad;
    let camTransitionActive = false;
    _targetCamPos.set(...initialPreset.position);
    _targetLookAt.set(...initialPreset.target);

    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTimeMs = performance.now();
    let simClock = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepAndRender() {
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTimeMs) / 1000));
      lastTimeMs = now;

      let needsMoreFrames = false;
      const p = propsRef.current;

      // 1. Smoothly damp camera preset transitions
      if (camTransitionActive) {
        if (isSoftwareGl) {
          camera.position.copy(_targetCamPos);
          controls.target.copy(_targetLookAt);
          camTransitionActive = false;
        } else {
          const factor = 1 - Math.exp(-7 * dt);
          camera.position.lerp(_targetCamPos, factor);
          controls.target.lerp(_targetLookAt, factor);
          if (
            camera.position.distanceToSquared(_targetCamPos) < 0.0002 &&
            controls.target.distanceToSquared(_targetLookAt) < 0.0002
          ) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetLookAt);
            camTransitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }
      }

      // 2. Smoothly damp exploded assembly progress
      if (Math.abs(currentExploded - p.explodedProgress) > 0.001) {
        currentExploded = isSoftwareGl
          ? p.explodedProgress
          : THREE.MathUtils.damp(currentExploded, p.explodedProgress, 8, dt);
        if (Math.abs(currentExploded - p.explodedProgress) <= 0.001) {
          currentExploded = p.explodedProgress;
        } else {
          needsMoreFrames = true;
        }
        built.applyExplodedProgress(currentExploded);
      }

      // 3. Smoothly damp hot/cold side mixer lever rotation & sensor LEDs
      const tempState = computeTemperatureState(p.waterTempC);
      if (Math.abs(currentLeverAngle - tempState.leverAngleRad) > 0.002) {
        currentLeverAngle = isSoftwareGl
          ? tempState.leverAngleRad
          : THREE.MathUtils.damp(currentLeverAngle, tempState.leverAngleRad, 9, dt);
        if (Math.abs(currentLeverAngle - tempState.leverAngleRad) <= 0.002) {
          currentLeverAngle = tempState.leverAngleRad;
        } else {
          needsMoreFrames = true;
        }
      }

      let anyWaterFlowing = false;
      for (let i = 0; i < 3; i++) {
        built.faucetRigs[i].tempLeverPivot.rotation.x = currentLeverAngle;
        const active = p.activeSensors[i] && currentExploded < 0.05;
        mats.setSensorLedState(i, active, tempState.ledHex);

        const rig = built.waterRigs[i];
        rig.streamMesh.visible = active;
        rig.rippleRing.visible = active;
        rig.steamGroup.visible = active && tempState.steamIntensity > 0.01;
        if (active) anyWaterFlowing = true;
      }

      // 4. Animate water stream shimmer, drain ripples & rising steam wisps when sensors are active
      if (anyWaterFlowing) {
        simClock += dt;
        const waterTint = tempState.clampedCelsius >= 42 ? 0xffe9dc : 0xd9f3ff;
        mats.waterStream.color.setHex(waterTint);
        mats.steamWisp.opacity = tempState.steamIntensity * 0.42;

        for (let i = 0; i < 3; i++) {
          if (!p.activeSensors[i]) continue;
          const rig = built.waterRigs[i];
          const pulse = 0.92 + Math.sin(simClock * 16 + i * 2.1) * 0.08;
          rig.streamMesh.scale.set(pulse, 1, pulse);

          const ripplePhase = (simClock * 1.4 + i * 0.33) % 1;
          const rScale = 0.55 + ripplePhase * 1.65;
          rig.rippleRing.scale.set(rScale, rScale, 1);

          if (rig.steamGroup.visible) {
            rig.steamGroup.children.forEach((child, wIdx) => {
              const phase = (simClock * 0.75 + wIdx * 0.22 + i * 0.17) % 1;
              child.position.y = phase * 0.22;
              child.position.x = Math.sin(simClock * 2.2 + wIdx * 1.4) * 0.025 + (wIdx - 2) * 0.012;
              const s = 0.65 + phase * 1.1;
              child.scale.set(s, s * 1.35, s);
            });
          }
        }
        // On hardware GPUs animate continuously; on software WebGL draw on state changes & interactions so UI stays snappy
        if (!isSoftwareGl) {
          needsMoreFrames = true;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      return needsMoreFrames;
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const keepGoing = stepAndRender();
        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || keepGoing) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const syncFromProps = () => {
      const p = propsRef.current;
      mats.setCounterFinish(p.counterFinish);
      mats.setHardwareFinish(p.hardwareFinish);
      mats.setMirrorLedMode(p.mirrorLedMode);
      built.layers.soapDispensers.visible = p.showSoapDispensers;
      built.studioBackdrop.visible = p.showStudioBackdrop;
      requestRender();
    };

    const startCameraPreset = (presetId: CameraPresetId) => {
      const preset = CAMERA_PRESETS[presetId];
      _targetCamPos.set(...preset.position);
      _targetLookAt.set(...preset.target);
      camTransitionActive = true;
      requestRender();
    };

    // Cancel camera auto-transition as soon as the user manually drags/zooms
    const onControlStart = () => {
      camTransitionActive = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Click-to-trigger automatic IR sensor directly on any faucet or basin in 3D
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dx = ev.clientX - pointerDownPos.x;
      const dy = ev.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return; // Ignore orbit drags

      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_ndc, camera);
      const hits = raycaster.intersectObjects(built.hitTargets, false);
      if (hits.length > 0) {
        const basinIndex = hits[0].object.userData.basinIndex;
        if (typeof basinIndex === 'number') {
          propsRef.current.onBasinClicked(basinIndex);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // WebGL context loss/restore guards
    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // ResizeObserver for crisp responsive framing
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    // Pre-warm shaders on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Wire real binary GLB export handle
    propsRef.current.exportTriggerRef.current = async () => {
      const result = await exportVanityToGlb(built, currentExploded);
      requestRender();
      return result;
    };

    engineRef.current = {
      mats,
      built,
      requestRender,
      startCameraPreset,
      syncFromProps,
    };

    // Initial sync & first frame
    syncFromProps();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      propsRef.current.exportTriggerRef.current = null;
      engineRef.current = null;
      built.dispose();
      mats.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync material / simulation / exploded / visibility updates without remounting WebGL
  useEffect(() => {
    engineRef.current?.syncFromProps();
  }, [
    props.counterFinish,
    props.hardwareFinish,
    props.mirrorLedMode,
    props.explodedProgress,
    props.activeSensors,
    props.waterTempC,
    props.showSoapDispensers,
    props.showStudioBackdrop,
  ]);

  // Trigger camera preset transition when requested
  useEffect(() => {
    if (props.cameraRequestNonce === 0) return;
    engineRef.current?.startCameraPreset(props.cameraPreset);
  }, [props.cameraPreset, props.cameraRequestNonce]);

  return (
    <div className="relative w-full h-full">
      {/* Dedicated empty mount container isolated from React overlays */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {contextLost && (
        <div
          role="alert"
          className="absolute inset-0 z-20 flex items-center justify-center bg-[#f5f4f1] p-6"
        >
          <div className="max-w-sm rounded-xl border border-stone-300 bg-white px-6 py-5 text-center shadow-sm">
            <p className="text-base font-semibold text-stone-900">Konteks WebGL terputus</p>
            <p className="mt-1 text-sm text-stone-600">
              Muat ulang halaman untuk memulihkan tampilan 3D set wastafel.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
