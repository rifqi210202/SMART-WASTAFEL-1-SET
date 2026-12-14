import * as THREE from 'three';
import { VANITY_DIMENSIONS } from '../vanitySpec';
import type { VanityMaterialLibrary } from '../vanityMaterials';

export interface FaucetRigHandle {
  index: number;
  group: THREE.Group;
  tempLeverPivot: THREE.Group;
  aeratorWorldTip: THREE.Vector3;
  hitTarget: THREE.Mesh;
}

/**
 * Generates a hollow, double-walled soft-rectangular (squircle) above-counter
 * ceramic vessel basin with gently tapered lower belly, rounded rim, concave bowl,
 * and outward-facing smooth vertex normals.
 */
function createSquircleVesselGeometry(
  width: number,
  depth: number,
  rimHeight: number,
): THREE.BufferGeometry {
  const halfW = width / 2;
  const halfD = depth / 2;
  const radialSegs = 64;

  // Profile rings ordered from outer base bottom -> UP outer wall -> OVER rounded rim -> DOWN inner bowl -> drain edge
  // Each entry: [scaleRadiusX, scaleRadiusZ, heightY, squircleExponent]
  const rings: ReadonlyArray<readonly [number, number, number, number]> = [
    // Flat ceramic bottom base resting on dark marble countertop
    [0.14, 0.14, 0.0, 2.0],
    [0.52, 0.48, 0.0, 3.6],
    [0.78, 0.74, 0.002, 4.2],
    // Smooth graceful upward taper along outer lower belly
    [0.86, 0.83, 0.012, 4.3],
    [0.92, 0.90, 0.032, 4.4],
    [0.96, 0.95, 0.058, 4.5],
    [0.985, 0.982, 0.088, 4.5],
    [1.0, 1.0, rimHeight - 0.014, 4.5],
    // Smooth softly-rounded thick ceramic rim lip
    [0.996, 0.995, rimHeight - 0.005, 4.5],
    [0.98, 0.976, rimHeight, 4.5],
    [0.955, 0.948, rimHeight, 4.5],
    [0.935, 0.925, rimHeight - 0.006, 4.5],
    // Concave glossy white inner basin walls sloping smoothly toward center drain
    [0.915, 0.90, rimHeight - 0.022, 4.4],
    [0.875, 0.855, 0.068, 4.3],
    [0.80, 0.77, 0.042, 4.1],
    [0.66, 0.62, 0.026, 3.6],
    [0.44, 0.40, 0.019, 2.8],
    [0.24, 0.22, 0.016, 2.2],
    [0.12, 0.12, 0.015, 2.0],
    [0.12, 0.12, 0.0, 2.0],
  ];

  const ringCount = rings.length;
  const cols = radialSegs + 1;
  const positions = new Float32Array(ringCount * cols * 3);
  const uvs = new Float32Array(ringCount * cols * 2);

  for (let r = 0; r < ringCount; r++) {
    const [sx, sz, py, exp] = rings[r];
    const p = 2 / exp;
    for (let c = 0; c <= radialSegs; c++) {
      const u = c / radialSegs;
      const theta = u * Math.PI * 2;
      const ct = Math.cos(theta);
      const st = Math.sin(theta);

      // Squircle superellipse point
      const x = Math.sign(ct) * Math.pow(Math.abs(ct), p) * halfW * sx;
      const z = Math.sign(st) * Math.pow(Math.abs(st), p) * halfD * sz;

      const idx = r * cols + c;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = py;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = r / (ringCount - 1);
    }
  }

  const indices: number[] = [];
  for (let r = 0; r < ringCount - 1; r++) {
    for (let c = 0; c < radialSegs; c++) {
      const a = r * cols + c;
      const b = r * cols + (c + 1);
      const d = (r + 1) * cols + c;
      const e = (r + 1) * cols + (c + 1);
      // Winding verified: as theta increases (X->Z clockwise in XZ), (a, d, b) yields outward normals
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds one sculpted above-counter squircle ceramic vessel washbasin matching the reference mockup:
 * - Soft-rectangular tapered glazed white vitreous china vessel sitting on top of the marble slab
 * - Horizontal recessed pill-slot overflow port on the rear inner wall
 * - Multi-part chrome pop-up drain flange & mushroom cap
 */
export function buildCeramicBasinUnit(
  index: number,
  mats: VanityMaterialLibrary,
): { group: THREE.Group; hitTarget: THREE.Mesh } {
  const dim = VANITY_DIMENSIONS;
  const bx = dim.basinPositionsX[index];
  const bz = dim.basinCenterZ;

  const group = new THREE.Group();
  group.name = `Basin_Unit_${index + 1}`;
  group.position.set(bx, dim.counterTopY, bz);

  // 1. Hollow double-walled squircle vessel ceramic bowl
  const bowlGeo = createSquircleVesselGeometry(dim.basinWidth, dim.basinDepth, dim.basinRimHeight);
  const bowlMesh = new THREE.Mesh(bowlGeo, mats.ceramic);
  bowlMesh.name = `Ceramic_Vessel_Bowl_${index + 1}`;
  bowlMesh.castShadow = true;
  bowlMesh.receiveShadow = true;
  group.add(bowlMesh);

  // Subtle base contact gasket beneath the vessel basin
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.03, 0.14, 32),
    mats.ceramicSeal,
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.001;
  group.add(baseRing);

  // 2. Horizontal elongated pill-slot overflow port on rear inner basin wall (matches reference!)
  const overflowGroup = new THREE.Group();
  overflowGroup.name = `Overflow_Slot_${index + 1}`;
  overflowGroup.position.set(0, dim.basinRimHeight - 0.028, -dim.basinDepth * 0.448);
  overflowGroup.rotation.x = 0.15;

  const slotBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.009, 0.005),
    mats.hardware,
  );
  overflowGroup.add(slotBezel);

  const slotOpening = new THREE.Mesh(
    new THREE.BoxGeometry(0.034, 0.0048, 0.006),
    mats.drainDarkThroat,
  );
  slotOpening.position.z = 0.0005;
  overflowGroup.add(slotOpening);
  group.add(overflowGroup);

  // 3. Multi-part Chrome Pop-Up Drain Assembly at inner basin floor center
  const drainGroup = new THREE.Group();
  drainGroup.name = `PopUp_Drain_${index + 1}`;
  drainGroup.position.set(0, 0.016, 0);

  const flangePts = [
    new THREE.Vector2(0.02, -0.016),
    new THREE.Vector2(0.02, 0.002),
    new THREE.Vector2(0.03, 0.004),
    new THREE.Vector2(0.033, 0.002),
    new THREE.Vector2(0.033, 0.0),
    new THREE.Vector2(0.024, -0.004),
    new THREE.Vector2(0.024, -0.016),
  ];
  const flangeMesh = new THREE.Mesh(new THREE.LatheGeometry(flangePts, 32), mats.hardware);
  drainGroup.add(flangeMesh);

  const throatMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.018, 0.02, 24),
    mats.drainDarkThroat,
  );
  throatMesh.position.y = -0.007;
  drainGroup.add(throatMesh);

  const capPts = [
    new THREE.Vector2(0.0, 0.013),
    new THREE.Vector2(0.017, 0.0125),
    new THREE.Vector2(0.024, 0.0105),
    new THREE.Vector2(0.024, 0.0075),
    new THREE.Vector2(0.02, 0.0065),
    new THREE.Vector2(0.0, 0.0065),
  ];
  const capMesh = new THREE.Mesh(new THREE.LatheGeometry(capPts, 32), mats.hardware);
  capMesh.castShadow = true;
  drainGroup.add(capMesh);

  const stemMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.0045, 0.014, 14),
    mats.hardware,
  );
  stemMesh.position.y = 0.003;
  drainGroup.add(stemMesh);

  group.add(drainGroup);

  // Invisible proxy hit target for click-to-trigger sensor raycasting
  const hitTarget = new THREE.Mesh(
    new THREE.BoxGeometry(dim.basinWidth, dim.basinRimHeight + 0.06, dim.basinDepth),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, dim.basinRimHeight / 2, 0);
  hitTarget.userData = { basinIndex: index, kind: 'basin' };
  group.add(hitTarget);

  return { group, hitTarget };
}

/**
 * Builds one sleek, compact architectural monobloc automatic IR sensor hot/cold faucet
 * matching the reference mockup silhouette:
 * - Sculpted vertical tapered oval-square brushed steel body rising behind the vessel basin
 * - Short sleek angled architectural horizontal spout nose with recessed honeycomb aerator
 * - Front recessed smoked optical IR motion sensor window + dual diodes + dynamic thermal LED ring
 * - Compact side thermostatic Hot/Cold temperature mixer lever with Red/Blue engraved collar
 */
export function buildSensorFaucetUnit(
  index: number,
  mats: VanityMaterialLibrary,
): FaucetRigHandle {
  const dim = VANITY_DIMENSIONS;
  const fx = dim.basinPositionsX[index];
  const fz = dim.faucetCenterZ;

  const group = new THREE.Group();
  group.name = `Sensor_Faucet_HotCold_${index + 1}`;
  group.position.set(fx, dim.counterTopY, fz);

  // 1. Deck Rubber Gasket + Machined Circular/Oval Escutcheon Base Plate
  const gasket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0265, 0.027, 0.003, 32),
    mats.rubberGasket,
  );
  gasket.position.y = 0.0015;
  group.add(gasket);

  const baseCollarPts = [
    new THREE.Vector2(0.014, 0.003),
    new THREE.Vector2(0.026, 0.003),
    new THREE.Vector2(0.026, 0.008),
    new THREE.Vector2(0.022, 0.013),
    new THREE.Vector2(0.0185, 0.015),
    new THREE.Vector2(0.017, 0.168),
    new THREE.Vector2(0.0145, 0.184),
    new THREE.Vector2(0.0, 0.188),
  ];
  const bodyGeo = new THREE.LatheGeometry(baseCollarPts, 36);
  // Subtle architectural oval/pill cross-section (slightly deeper front-to-back than wide)
  bodyGeo.scale(0.92, 1.0, 1.12);
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.hardware);
  bodyMesh.name = `Faucet_Monobloc_Body_${index + 1}`;
  bodyMesh.rotation.x = 0.06; // Subtle 3.5-degree forward architectural stance matching reference
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // 2. Sculpted Compact Horizontal-Angled Architectural Spout Nose (matching reference!)
  const spoutShape = new THREE.Shape();
  // Side profile of the compact monobloc spout in YZ plane (extruded along X)
  spoutShape.moveTo(0.0, 0.145);
  spoutShape.lineTo(0.018, 0.186);
  spoutShape.quadraticCurveTo(0.022, 0.194, 0.036, 0.194);
  spoutShape.lineTo(0.118, 0.188);
  spoutShape.quadraticCurveTo(0.128, 0.187, 0.128, 0.178);
  spoutShape.lineTo(0.124, 0.168);
  spoutShape.lineTo(0.02, 0.152);
  spoutShape.closePath();

  const spoutWidth = 0.022;
  const spoutBevel = 0.0045;
  const spoutGeo = new THREE.ExtrudeGeometry(spoutShape, {
    depth: spoutWidth,
    bevelEnabled: true,
    bevelThickness: spoutBevel,
    bevelSize: spoutBevel,
    bevelSegments: 4,
    curveSegments: 20,
  });
  // Center extrusion along Z, then rotate -90 deg around Y so 2D +X maps to 3D +Z (forward over basin)
  spoutGeo.translate(0, 0, -spoutWidth / 2);
  spoutGeo.rotateY(-Math.PI / 2);
  const spoutMesh = new THREE.Mesh(spoutGeo, mats.hardware);
  spoutMesh.name = `Faucet_Architectural_Spout_${index + 1}`;
  spoutMesh.castShadow = true;
  spoutMesh.receiveShadow = true;
  group.add(spoutMesh);

  // Underside recessed honeycomb aerator nozzle at front spout tip
  const aeratorGroup = new THREE.Group();
  aeratorGroup.name = `Aerator_Nozzle_${index + 1}`;
  aeratorGroup.position.set(0, 0.166, 0.112);
  aeratorGroup.rotation.x = 0.12;

  const aeratorBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0095, 0.0088, 0.006, 24),
    mats.hardwareKnurled,
  );
  aeratorGroup.add(aeratorBezel);

  const aeratorScreen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0076, 0.0076, 0.0025, 22),
    mats.aeratorMesh,
  );
  aeratorScreen.position.y = -0.0028;
  aeratorGroup.add(aeratorScreen);
  group.add(aeratorGroup);

  // 3. Front Recessed Automatic Infrared (IR) Motion Sensor Module (cleanly above 12.2cm vessel rim!)
  const sensorGroup = new THREE.Group();
  sensorGroup.name = `IR_Sensor_Module_${index + 1}`;
  sensorGroup.position.set(0, 0.143, 0.0255);
  sensorGroup.rotation.x = 0.14; // Aimed slightly down toward hands inside vessel bowl

  const bezelGeo = new THREE.CylinderGeometry(0.0092, 0.0098, 0.0045, 26);
  bezelGeo.rotateX(Math.PI / 2);
  bezelGeo.scale(1.16, 0.72, 1);
  const bezelMesh = new THREE.Mesh(bezelGeo, mats.hardwareKnurled);
  sensorGroup.add(bezelMesh);

  const lensGeo = new THREE.CylinderGeometry(0.0076, 0.0078, 0.0038, 22);
  lensGeo.rotateX(Math.PI / 2);
  lensGeo.scale(1.14, 0.7, 1);
  const lensMesh = new THREE.Mesh(lensGeo, mats.sensorLens);
  lensMesh.name = `IR_Optical_Lens_${index + 1}`;
  lensMesh.position.z = 0.0014;
  sensorGroup.add(lensMesh);

  const diodeGeo = new THREE.SphereGeometry(0.0017, 10, 10);
  for (const dx of [-0.0031, 0.0031]) {
    const diode = new THREE.Mesh(diodeGeo, mats.sensorDiode);
    diode.position.set(dx, 0, 0.002);
    sensorGroup.add(diode);
  }

  const ledRingGeo = new THREE.TorusGeometry(0.0084, 0.0009, 10, 26);
  ledRingGeo.scale(1.15, 0.71, 1);
  const ledRing = new THREE.Mesh(ledRingGeo, mats.sensorLedRings[index]);
  ledRing.name = `IR_Thermal_LED_Ring_${index + 1}`;
  ledRing.position.z = 0.0026;
  sensorGroup.add(ledRing);

  group.add(sensorGroup);

  // 4. Compact Side Thermostatic Hot/Cold Temperature Mixer Lever (Right Flank, cleanly above rim!)
  const mixerGroup = new THREE.Group();
  mixerGroup.name = `HotCold_Temp_Mixer_${index + 1}`;
  mixerGroup.position.set(0.0155, 0.136, 0.006);

  const boss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0088, 0.0098, 0.0075, 22),
    mats.hardware,
  );
  boss.rotation.z = -Math.PI / 2;
  boss.position.x = 0.0025;
  mixerGroup.add(boss);

  // Engraved Hot (Red) / Cold (Blue) Temperature Indicator Collar
  const indicatorDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0102, 0.0102, 0.0026, 28),
    [mats.hardwareKnurled, mats.tempCollar, mats.hardwareKnurled],
  );
  indicatorDisc.name = `HotCold_Indicator_Collar_${index + 1}`;
  indicatorDisc.rotation.z = -Math.PI / 2;
  indicatorDisc.position.x = 0.0064;
  mixerGroup.add(indicatorDisc);

  // Rotating side mixer lever pivot
  const tempLeverPivot = new THREE.Group();
  tempLeverPivot.name = `HotCold_Mixer_Lever_${index + 1}`;
  tempLeverPivot.position.set(0.009, 0, 0);

  const knobBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0078, 0.0082, 0.01, 22),
    mats.hardwareKnurled,
  );
  knobBarrel.rotation.z = -Math.PI / 2;
  knobBarrel.position.x = 0.0038;
  knobBarrel.castShadow = true;
  tempLeverPivot.add(knobBarrel);

  const leverArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0022, 0.0032, 0.028, 14),
    mats.hardware,
  );
  leverArm.position.set(0.0056, 0.014, 0);
  leverArm.castShadow = true;
  tempLeverPivot.add(leverArm);

  const leverTip = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 10, 10), mats.hardware);
  leverTip.position.set(0.0056, 0.028, 0);
  tempLeverPivot.add(leverTip);

  // Tactile Hot (Red) & Cold (Blue) indicator dots
  const hotDot = new THREE.Mesh(new THREE.SphereGeometry(0.0014, 10, 10), mats.hotAccentRed);
  hotDot.position.set(0.003, 0.0058, -0.0062);
  mixerGroup.add(hotDot);

  const coldDot = new THREE.Mesh(new THREE.SphereGeometry(0.0014, 10, 10), mats.coldAccentBlue);
  coldDot.position.set(0.003, 0.0058, 0.0062);
  mixerGroup.add(coldDot);

  mixerGroup.add(tempLeverPivot);
  group.add(mixerGroup);

  // Under-deck threaded brass mounting shank
  const shank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.056, 18),
    mats.brassManifold,
  );
  shank.name = `Faucet_Threaded_Shank_${index + 1}`;
  shank.position.y = -0.028;
  group.add(shank);

  // Invisible raycast hit proxy
  const hitTarget = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.22, 0.18),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, 0.11, 0.06);
  hitTarget.userData = { basinIndex: index, kind: 'faucet' };
  group.add(hitTarget);

  const aeratorWorldTip = new THREE.Vector3(fx, dim.counterTopY + 0.163, fz + 0.112);

  return {
    index,
    group,
    tempLeverPivot,
    aeratorWorldTip,
    hitTarget,
  };
}

/**
 * Optional deck-mounted automatic sensor foam soap dispenser (hidden by default to match reference).
 */
export function buildAutomaticSoapDispenser(
  index: number,
  mats: VanityMaterialLibrary,
): THREE.Group {
  const dim = VANITY_DIMENSIONS;
  const sx = dim.soapPositionsX[index];
  const sz = dim.faucetCenterZ + 0.01;

  const group = new THREE.Group();
  group.name = `Auto_Soap_Dispenser_${index + 1}`;
  group.position.set(sx, dim.counterTopY, sz);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.018, 0.008, 24),
    mats.hardware,
  );
  collar.position.y = 0.004;
  group.add(collar);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.006, 0),
    new THREE.Vector3(0, 0.075, 0.002),
    new THREE.Vector3(0, 0.108, 0.032),
    new THREE.Vector3(0, 0.104, 0.088),
  ]);
  const body = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, 0.009, 18, false),
    mats.hardware,
  );
  body.castShadow = true;
  group.add(body);

  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0048, 0.01, 16),
    mats.sensorLens,
  );
  nozzle.position.set(0, 0.097, 0.084);
  group.add(nozzle);

  return group;
}
