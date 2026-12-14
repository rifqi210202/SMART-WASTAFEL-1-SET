import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  VANITY_DIMENSIONS,
  computeExplodedOffsets,
  validateGlbBuffer,
} from './vanitySpec';
import type { VanityMaterialLibrary } from './vanityMaterials';
import { createContactShadowTexture } from './proceduralTextures';
import { buildCountertopAndCabinet } from './builders/buildCountertopAndCabinet';
import {
  buildAutomaticSoapDispenser,
  buildCeramicBasinUnit,
  buildSensorFaucetUnit,
  type FaucetRigHandle,
} from './builders/buildBasinAndFaucet';
import {
  buildUnderSinkPlumbing,
  buildWideMirrorUnit,
} from './builders/buildPlumbingAndMirror';

export interface WaterSimRig {
  streamMesh: THREE.Mesh;
  rippleRing: THREE.Mesh;
  steamGroup: THREE.Group;
}

export interface ModelStats {
  meshCount: number;
  triangleCount: number;
}

export interface BuiltVanityScene {
  /** Unified root group exported cleanly as 1 GLB file */
  exportRoot: THREE.Group;
  /** Layer handles for smooth exploded-view interpolation */
  layers: {
    mirror: THREE.Group;
    faucets: THREE.Group;
    soapDispensers: THREE.Group;
    basins: THREE.Group;
    countertop: THREE.Group;
    cabinet: THREE.Group;
    plumbing: THREE.Group;
  };
  /** Per-faucet animation handles */
  faucetRigs: FaucetRigHandle[];
  /** Clickable proxy meshes for 3D raycasting */
  hitTargets: THREE.Mesh[];
  /** Viewer-only animated water streams, drain ripples & hot-water steam */
  simulationGroup: THREE.Group;
  waterRigs: WaterSimRig[];
  /** Viewer-only architectural studio backdrop & grounded contact shadow */
  studioBackdrop: THREE.Group;
  /** Real mesh & triangle count inside exportRoot */
  stats: ModelStats;
  /** Applies exploded progress [0..1] cleanly to all layers */
  applyExplodedProgress: (progress: number) => void;
  /** Disposes all geometries and studio backdrop textures */
  dispose: () => void;
}

export function buildVanitySet(
  mats: VanityMaterialLibrary,
  _maxAnisotropy?: number,
): BuiltVanityScene {
  const dim = VANITY_DIMENSIONS;

  // Root unified model for GLB export
  const exportRoot = new THREE.Group();
  exportRoot.name = 'Set_Wastafel_3Basin_Complete';

  const { countertopGroup, cabinetGroup } = buildCountertopAndCabinet(mats);

  const basinsGroup = new THREE.Group();
  basinsGroup.name = 'Basins_3Units_Group';

  const faucetsGroup = new THREE.Group();
  faucetsGroup.name = 'Sensor_Faucets_3Units_Group';

  const plumbingGroup = new THREE.Group();
  plumbingGroup.name = 'UnderSink_Plumbing_3Units_Group';

  const soapGroup = new THREE.Group();
  soapGroup.name = 'Auto_Soap_Dispensers_Group';

  const faucetRigs: FaucetRigHandle[] = [];
  const hitTargets: THREE.Mesh[] = [];

  for (let i = 0; i < 3; i++) {
    const basin = buildCeramicBasinUnit(i, mats);
    basinsGroup.add(basin.group);
    hitTargets.push(basin.hitTarget);

    const faucet = buildSensorFaucetUnit(i, mats);
    faucetsGroup.add(faucet.group);
    faucetRigs.push(faucet);
    hitTargets.push(faucet.hitTarget);

    const plumbing = buildUnderSinkPlumbing(i, mats);
    plumbingGroup.add(plumbing);
  }

  for (let s = 0; s < 2; s++) {
    soapGroup.add(buildAutomaticSoapDispenser(s, mats));
  }

  const mirrorGroup = buildWideMirrorUnit(mats);

  exportRoot.add(
    countertopGroup,
    cabinetGroup,
    basinsGroup,
    faucetsGroup,
    soapGroup,
    plumbingGroup,
    mirrorGroup,
  );

  // Store base positions for exploded-view offsetting
  const basePositions = {
    mirror: mirrorGroup.position.clone(),
    faucets: faucetsGroup.position.clone(),
    soapDispensers: soapGroup.position.clone(),
    basins: basinsGroup.position.clone(),
    countertop: countertopGroup.position.clone(),
    cabinet: cabinetGroup.position.clone(),
    plumbing: plumbingGroup.position.clone(),
  };

  // =========================================================================
  // VIEWER-ONLY INTERACTIVE WATER STREAM, RIPPLES & STEAM SIMULATION
  // =========================================================================
  const simulationGroup = new THREE.Group();
  simulationGroup.name = 'Viewer_Water_Simulation';

  const waterRigs: WaterSimRig[] = [];
  const basinDrainY = dim.counterTopY + 0.028;

  for (let i = 0; i < 3; i++) {
    const tip = faucetRigs[i].aeratorWorldTip;
    const drainX = dim.basinPositionsX[i];
    const drainZ = dim.basinCenterZ - 0.008;
    const relDrainX = drainX - tip.x;
    const relDrainZ = drainZ - tip.z;

    // Gentle parabolic laminar stream in local coords around aerator tip so shimmer scaling stays centered
    const streamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, tip.y, 0),
      new THREE.Vector3(relDrainX * 0.45, tip.y - (tip.y - basinDrainY) * 0.42, relDrainZ * 0.56),
      new THREE.Vector3(relDrainX, basinDrainY, relDrainZ),
    ]);
    const streamGeo = new THREE.TubeGeometry(streamCurve, 20, 0.0046, 12, false);
    const streamMesh = new THREE.Mesh(streamGeo, mats.waterStream);
    streamMesh.position.set(tip.x, 0, tip.z);
    streamMesh.visible = false;
    streamMesh.renderOrder = 2;
    simulationGroup.add(streamMesh);

    const rippleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.014, 0.04, 28),
      mats.waterStream,
    );
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.set(drainX, basinDrainY + 0.004, drainZ);
    rippleRing.visible = false;
    rippleRing.renderOrder = 3;
    simulationGroup.add(rippleRing);

    // Subtle rising steam wisps when hot water (>40C) is flowing
    const steamGroup = new THREE.Group();
    steamGroup.position.set(drainX, basinDrainY + 0.045, drainZ);
    steamGroup.visible = false;
    const wispGeo = new THREE.SphereGeometry(0.026, 10, 10);
    for (let w = 0; w < 5; w++) {
      const wisp = new THREE.Mesh(wispGeo, mats.steamWisp);
      wisp.position.set((w - 2) * 0.018, w * 0.036, ((w % 2) - 0.5) * 0.02);
      wisp.scale.set(1.1, 1.45, 1.1);
      steamGroup.add(wisp);
    }
    simulationGroup.add(steamGroup);

    waterRigs.push({ streamMesh, rippleRing, steamGroup });
  }

  // =========================================================================
  // VIEWER-ONLY ARCHITECTURAL STUDIO FLOOR & CONTACT SHADOW (NO TILED WALL)
  // =========================================================================
  const studioBackdrop = new THREE.Group();
  studioBackdrop.name = 'Studio_Architectural_Backdrop';

  // Seamless bright architectural studio floor matching reference presentation
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xf4f3ef,
    roughness: 0.88,
    metalness: 0.01,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.001;
  floor.receiveShadow = true;
  studioBackdrop.add(floor);

  // Soft radial contact shadow plane directly beneath the vanity footprint
  const contactShadowTex = createContactShadowTexture();
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.15), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.002, 0.02);
  studioBackdrop.add(contactShadow);

  // Compute exact mesh & triangle count inside exportRoot (excluding invisible hitTargets)
  let meshCount = 0;
  let triangleCount = 0;
  exportRoot.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.visible && !hitTargets.includes(obj)) {
      meshCount += 1;
      const geo = obj.geometry;
      if (geo.index) {
        triangleCount += Math.floor(geo.index.count / 3);
      } else if (geo.attributes.position) {
        triangleCount += Math.floor(geo.attributes.position.count / 3);
      }
    }
  });

  const applyExplodedProgress = (progress: number) => {
    const off = computeExplodedOffsets(progress);
    mirrorGroup.position.set(
      basePositions.mirror.x + off.mirror[0],
      basePositions.mirror.y + off.mirror[1],
      basePositions.mirror.z + off.mirror[2],
    );
    faucetsGroup.position.set(
      basePositions.faucets.x + off.faucets[0],
      basePositions.faucets.y + off.faucets[1],
      basePositions.faucets.z + off.faucets[2],
    );
    soapGroup.position.set(
      basePositions.soapDispensers.x + off.soapDispensers[0],
      basePositions.soapDispensers.y + off.soapDispensers[1],
      basePositions.soapDispensers.z + off.soapDispensers[2],
    );
    basinsGroup.position.set(
      basePositions.basins.x + off.basins[0],
      basePositions.basins.y + off.basins[1],
      basePositions.basins.z + off.basins[2],
    );
    countertopGroup.position.set(
      basePositions.countertop.x + off.countertop[0],
      basePositions.countertop.y + off.countertop[1],
      basePositions.countertop.z + off.countertop[2],
    );
    cabinetGroup.position.set(
      basePositions.cabinet.x + off.cabinet[0],
      basePositions.cabinet.y + off.cabinet[1],
      basePositions.cabinet.z + off.cabinet[2],
    );
    plumbingGroup.position.set(
      basePositions.plumbing.x + off.plumbing[0],
      basePositions.plumbing.y + off.plumbing[1],
      basePositions.plumbing.z + off.plumbing[2],
    );
  };

  const dispose = () => {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposeTree = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry && !disposedGeos.has(obj.geometry)) {
          obj.geometry.dispose();
          disposedGeos.add(obj.geometry);
        }
      });
    };
    disposeTree(exportRoot);
    disposeTree(simulationGroup);
    disposeTree(studioBackdrop);
    contactShadowTex.dispose();
    floorMat.dispose();
    contactShadowMat.dispose();
  };

  return {
    exportRoot,
    layers: {
      mirror: mirrorGroup,
      faucets: faucetsGroup,
      soapDispensers: soapGroup,
      basins: basinsGroup,
      countertop: countertopGroup,
      cabinet: cabinetGroup,
      plumbing: plumbingGroup,
    },
    faucetRigs,
    hitTargets,
    simulationGroup,
    waterRigs,
    studioBackdrop,
    stats: { meshCount, triangleCount },
    applyExplodedProgress,
    dispose,
  };
}

export interface GlbExportResult {
  byteLength: number;
  valid: boolean;
  filename: string;
}

/**
 * Exports the complete unified 3-basin vanity + mirror + sensor faucet set
 * as a clean, industry-standard binary glTF 2.0 (.glb) file.
 */
export async function exportVanityToGlb(
  built: BuiltVanityScene,
  currentExplodedProgress: number,
  filename = 'set-wastafel-3-basin-sensor.glb',
): Promise<GlbExportResult> {
  const exporter = new GLTFExporter();

  // Temporarily assemble cleanly at exploded = 0 and detach invisible hit targets
  built.applyExplodedProgress(0);
  const detachedTargets: Array<{ parent: THREE.Object3D; mesh: THREE.Mesh }> = [];
  for (const target of built.hitTargets) {
    if (target.parent) {
      detachedTargets.push({ parent: target.parent, mesh: target });
      target.parent.remove(target);
    }
  }
  built.exportRoot.updateMatrixWorld(true);

  try {
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      exporter.parse(
        built.exportRoot,
        (result) => {
          if (result instanceof ArrayBuffer) {
            resolve(result);
          } else {
            reject(new Error('GLTFExporter did not return binary ArrayBuffer'));
          }
        },
        (error) => reject(error),
        {
          binary: true,
          onlyVisible: true,
          includeCustomExtensions: false,
        },
      );
    });

    const validation = validateGlbBuffer(buffer);
    if (!validation.valid) {
      throw new Error('Generated GLB binary header validation failed');
    }

    // Trigger clean client-side download
    const blob = new Blob([buffer], { type: 'model/gltf-binary' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);

    return {
      byteLength: validation.byteLength,
      valid: validation.valid,
      filename,
    };
  } finally {
    // Always restore invisible raycast targets & exploded state
    for (const item of detachedTargets) {
      item.parent.add(item.mesh);
    }
    built.applyExplodedProgress(currentExplodedProgress);
    built.exportRoot.updateMatrixWorld(true);
  }
}
