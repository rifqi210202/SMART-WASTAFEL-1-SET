import * as THREE from 'three';
import { VANITY_DIMENSIONS } from '../vanitySpec';
import type { VanityMaterialLibrary } from '../vanityMaterials';

/**
 * Builds complete under-sink hot & cold plumbing for each basin, cleanly positioned
 * behind the slanted walnut modesty panels (visible in Perpipaan, Belakang, and Exploded views):
 * - Chrome drain tailpiece & slip nuts
 * - Cylindrical Bottle P-Trap + wall waste pipe & escutcheon
 * - Automatic IR Solenoid Valve & Thermostatic Brass Mixing Control Box
 * - Dual braided stainless flexible supply hoses with Red (Hot) & Blue (Cold) collars
 * - Quarter-turn wall angle-stop valves (Hot left / Cold right)
 */
export function buildUnderSinkPlumbing(
  index: number,
  mats: VanityMaterialLibrary,
): THREE.Group {
  const dim = VANITY_DIMENSIONS;
  const bx = dim.basinPositionsX[index];
  const bz = dim.basinCenterZ;
  const wallZ = -dim.tableDepth / 2 + 0.016;

  const group = new THREE.Group();
  group.name = `UnderSink_Plumbing_${index + 1}`;

  // 1. Drain Tailpiece & Bottle P-Trap tucked behind slanted modesty panel
  const drainTopY = dim.counterTopY - dim.slabThickness + 0.005; // ~0.739m
  const trapCenterY = 0.49;
  const trapZ = -0.025; // Slight offset toward rear via neat S-tailpiece so trap sits behind walnut panel

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(bx, drainTopY, bz),
    new THREE.Vector3(bx, drainTopY - 0.06, bz - 0.01),
    new THREE.Vector3(bx, trapCenterY + 0.11, trapZ),
    new THREE.Vector3(bx, trapCenterY + 0.05, trapZ),
  ]);
  const tailpiece = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve, 20, 0.0155, 18, false),
    mats.hardware,
  );
  tailpiece.name = `Drain_Tailpiece_${index + 1}`;
  tailpiece.castShadow = true;
  group.add(tailpiece);

  // Upper & trap slip-joint hex compression nuts
  const topNut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.018, 6),
    mats.hardwareKnurled,
  );
  topNut.position.set(bx, drainTopY - 0.012, bz);
  group.add(topNut);

  const trapNut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.018, 6),
    mats.hardwareKnurled,
  );
  trapNut.position.set(bx, trapCenterY + 0.052, trapZ);
  group.add(trapNut);

  // Cylindrical Bottle P-Trap (LatheGeometry)
  const trapPts = [
    new THREE.Vector2(0.0, -0.066),
    new THREE.Vector2(0.025, -0.066),
    new THREE.Vector2(0.028, -0.058),
    new THREE.Vector2(0.028, 0.044),
    new THREE.Vector2(0.022, 0.05),
    new THREE.Vector2(0.016, 0.05),
  ];
  const bottleTrap = new THREE.Mesh(new THREE.LatheGeometry(trapPts, 28), mats.hardware);
  bottleTrap.name = `Bottle_PTrap_${index + 1}`;
  bottleTrap.position.set(bx, trapCenterY, trapZ);
  bottleTrap.castShadow = true;
  group.add(bottleTrap);

  // Horizontal waste pipe from Bottle Trap into rear wall flange
  const wasteLen = trapZ - wallZ;
  const wastePipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0155, 0.0155, wasteLen, 20),
    mats.hardware,
  );
  wastePipe.rotation.x = Math.PI / 2;
  wastePipe.position.set(bx, trapCenterY + 0.014, wallZ + wasteLen / 2);
  wastePipe.castShadow = true;
  group.add(wastePipe);

  const wasteEscutcheon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.034, 0.008, 24),
    mats.hardware,
  );
  wasteEscutcheon.rotation.x = Math.PI / 2;
  wasteEscutcheon.position.set(bx, trapCenterY + 0.014, wallZ + 0.004);
  group.add(wasteEscutcheon);

  // 2. Under-Counter Automatic IR Solenoid & Thermostatic Brass Mixing Control Box
  const solenoidX = bx;
  const solenoidY = 0.56;
  const solenoidZ = wallZ + 0.052;

  const solenoidGroup = new THREE.Group();
  solenoidGroup.name = `Solenoid_Control_Unit_${index + 1}`;
  solenoidGroup.position.set(solenoidX, solenoidY, solenoidZ);

  const boxBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.084, 0.058),
    mats.solenoidBox,
  );
  boxBody.castShadow = true;
  solenoidGroup.add(boxBody);

  const ear = new THREE.Mesh(
    new THREE.BoxGeometry(0.132, 0.02, 0.008),
    mats.cabinetCharcoal,
  );
  ear.position.set(0, 0, -0.027);
  solenoidGroup.add(ear);

  const manifold = new THREE.Mesh(
    new THREE.BoxGeometry(0.074, 0.026, 0.03),
    mats.brassManifold,
  );
  manifold.name = `Thermostatic_Brass_Manifold_${index + 1}`;
  manifold.position.set(0, -0.052, 0.002);
  solenoidGroup.add(manifold);

  const portGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.015, 6);
  const hotPort = new THREE.Mesh(portGeo, mats.hotAccentRed);
  hotPort.position.set(-0.025, -0.068, 0.002);
  solenoidGroup.add(hotPort);

  const coldPort = new THREE.Mesh(portGeo, mats.coldAccentBlue);
  coldPort.position.set(0.025, -0.068, 0.002);
  solenoidGroup.add(coldPort);

  const outPort = new THREE.Mesh(portGeo, mats.brassManifold);
  outPort.position.set(0, 0.048, 0.002);
  solenoidGroup.add(outPort);

  group.add(solenoidGroup);

  // 3. Dual Wall Angle-Stop Valves & Braided Flexible Supply Hoses (Hot Red Left, Cold Blue Right)
  const valveY = 0.39;
  const hotX = bx - 0.095;
  const coldX = bx + 0.095;

  const buildAngleValve = (vx: number, isHot: boolean) => {
    const vGroup = new THREE.Group();
    vGroup.name = `${isHot ? 'Hot' : 'Cold'}_Angle_Valve_${index + 1}`;
    vGroup.position.set(vx, valveY, wallZ);

    const rosette = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.007, 22),
      mats.hardware,
    );
    rosette.rotation.x = Math.PI / 2;
    rosette.position.z = 0.0035;
    vGroup.add(rosette);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.044, 16),
      mats.hardware,
    );
    stem.rotation.x = Math.PI / 2;
    stem.position.z = 0.025;
    vGroup.add(stem);

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.011, 0.015, 16),
      mats.hardwareKnurled,
    );
    handle.rotation.x = Math.PI / 2;
    handle.position.z = 0.052;
    vGroup.add(handle);

    const colorCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0068, 0.0068, 0.004, 16),
      isHot ? mats.hotAccentRed : mats.coldAccentBlue,
    );
    colorCap.rotation.x = Math.PI / 2;
    colorCap.position.z = 0.06;
    vGroup.add(colorCap);

    const outletNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0095, 0.0095, 0.017, 6),
      isHot ? mats.hotAccentRed : mats.coldAccentBlue,
    );
    outletNut.position.set(0, 0.015, 0.032);
    vGroup.add(outletNut);

    group.add(vGroup);
  };

  buildAngleValve(hotX, true);
  buildAngleValve(coldX, false);

  const hotHoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(hotX, valveY + 0.022, wallZ + 0.032),
    new THREE.Vector3(hotX - 0.01, valveY + 0.072, wallZ + 0.068),
    new THREE.Vector3(solenoidX - 0.044, solenoidY - 0.095, solenoidZ + 0.022),
    new THREE.Vector3(solenoidX - 0.025, solenoidY - 0.07, solenoidZ + 0.002),
  ]);
  const hotHose = new THREE.Mesh(
    new THREE.TubeGeometry(hotHoseCurve, 26, 0.0058, 12, false),
    mats.braidedHose,
  );
  hotHose.name = `Braided_Hot_Supply_Hose_${index + 1}`;
  group.add(hotHose);

  const coldHoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(coldX, valveY + 0.022, wallZ + 0.032),
    new THREE.Vector3(coldX + 0.01, valveY + 0.072, wallZ + 0.068),
    new THREE.Vector3(solenoidX + 0.044, solenoidY - 0.095, solenoidZ + 0.022),
    new THREE.Vector3(solenoidX + 0.025, solenoidY - 0.07, solenoidZ + 0.002),
  ]);
  const coldHose = new THREE.Mesh(
    new THREE.TubeGeometry(coldHoseCurve, 26, 0.0058, 12, false),
    mats.braidedHose,
  );
  coldHose.name = `Braided_Cold_Supply_Hose_${index + 1}`;
  group.add(coldHose);

  const mixedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(solenoidX, solenoidY + 0.048, solenoidZ + 0.002),
    new THREE.Vector3(solenoidX - 0.012, solenoidY + 0.11, solenoidZ + 0.028),
    new THREE.Vector3(bx, dim.counterTopY - 0.052, dim.faucetCenterZ),
  ]);
  const mixedHose = new THREE.Mesh(
    new THREE.TubeGeometry(mixedCurve, 22, 0.0058, 12, false),
    mats.braidedHose,
  );
  mixedHose.name = `Mixed_Outlet_Supply_Hose_${index + 1}`;
  group.add(mixedHose);

  const sensorWireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(solenoidX + 0.032, solenoidY + 0.042, solenoidZ + 0.01),
    new THREE.Vector3(solenoidX + 0.036, solenoidY + 0.11, solenoidZ + 0.042),
    new THREE.Vector3(bx + 0.01, dim.counterTopY - 0.048, dim.faucetCenterZ),
  ]);
  const sensorWire = new THREE.Mesh(
    new THREE.TubeGeometry(sensorWireCurve, 18, 0.0026, 8, false),
    mats.rubberGasket,
  );
  sensorWire.name = `IR_Sensor_Signal_Cable_${index + 1}`;
  group.add(sensorWire);

  return group;
}

/**
 * Builds the 1 wide architectural Brushed-Brass Framed Mirror with Top Linear LED Canopy Light Bar
 * matching the reference mockup 100%:
 * - Clean, unbroken silvered mirror glass pane (no inner LED box or touch icon)
 * - Rectilinear architectural warm Brushed Brass perimeter frame with stepped inner recess
 * - Full-width Top Linear Brass Canopy LED Light Bar mounted cleanly along the top edge
 * - Rear structural aluminum backing & French-cleat wall mounting rail
 */
export function buildWideMirrorUnit(mats: VanityMaterialLibrary): THREE.Group {
  const dim = VANITY_DIMENSIONS;
  const mw = dim.mirrorWidth;
  const mh = dim.mirrorHeight;
  const centerY = dim.mirrorBottomY + mh / 2;
  const frameDepth = 0.044;
  const frameFace = 0.026;

  const group = new THREE.Group();
  group.name = 'Wide_LED_Mirror_Assembly';
  group.position.set(0, centerY, dim.mirrorBackZ + frameDepth / 2);

  // 1. Rear aluminum sub-chassis & French-cleat wall hanging rail
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(mw - 0.02, mh - 0.02, 0.014),
    mats.mirrorBacking,
  );
  backing.name = 'Mirror_Rear_Chassis';
  backing.position.z = -0.011;
  backing.castShadow = true;
  group.add(backing);

  const cleatBar = new THREE.Mesh(
    new THREE.BoxGeometry(mw * 0.72, 0.044, 0.012),
    mats.cabinetCharcoal,
  );
  cleatBar.name = 'Mirror_FrenchCleat_Mount';
  cleatBar.position.set(0, mh * 0.28, -frameDepth / 2 - 0.003);
  group.add(cleatBar);

  // 2. Warm Brushed Brass 4-Sided Architectural Box Perimeter Frame
  const frameGroup = new THREE.Group();
  frameGroup.name = 'Mirror_Brushed_Brass_Frame';

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(mw, frameFace, frameDepth), mats.brassTrim);
  topRail.position.set(0, mh / 2 - frameFace / 2, 0);
  topRail.castShadow = true;
  topRail.receiveShadow = true;

  const botRail = new THREE.Mesh(new THREE.BoxGeometry(mw, frameFace, frameDepth), mats.brassTrim);
  botRail.position.set(0, -mh / 2 + frameFace / 2, 0);
  botRail.castShadow = true;
  botRail.receiveShadow = true;

  const sideH = mh - frameFace * 2;
  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(frameFace, sideH, frameDepth), mats.brassTrim);
  leftRail.position.set(-mw / 2 + frameFace / 2, 0, 0);
  leftRail.castShadow = true;
  leftRail.receiveShadow = true;

  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(frameFace, sideH, frameDepth), mats.brassTrim);
  rightRail.position.set(mw / 2 - frameFace / 2, 0, 0);
  rightRail.castShadow = true;
  rightRail.receiveShadow = true;

  // Fine stepped inner brass rabbet lip for museum-grade architectural framing depth
  const innerLipW = mw - frameFace * 2;
  const innerLipH = mh - frameFace * 2;
  const lipT = 0.005;
  const lipZ = frameDepth / 2 - 0.009;
  const lipTop = new THREE.Mesh(new THREE.BoxGeometry(innerLipW, lipT, 0.01), mats.seamDark);
  lipTop.position.set(0, innerLipH / 2 - lipT / 2, lipZ);
  const lipBot = lipTop.clone();
  lipBot.position.y = -innerLipH / 2 + lipT / 2;

  frameGroup.add(topRail, botRail, leftRail, rightRail, lipTop, lipBot);
  group.add(frameGroup);

  // 3. Clean Unbroken Expansive Silvered Mirror Glass Pane (slightly recessed inside brass box frame)
  const glassW = mw - frameFace * 2;
  const glassH = mh - frameFace * 2;
  const glassMesh = new THREE.Mesh(
    new THREE.BoxGeometry(glassW, glassH, 0.006),
    mats.mirrorGlass,
  );
  glassMesh.name = 'Mirror_Silvered_Glass_Pane';
  glassMesh.position.z = frameDepth / 2 - 0.012;
  glassMesh.receiveShadow = true;
  group.add(glassMesh);

  // 4. Full-Width Top Linear Brushed-Brass Canopy LED Light Bar (signature detail from reference!)
  const lightBarGroup = new THREE.Group();
  lightBarGroup.name = 'Mirror_Top_Linear_LED_Bar';
  const barW = mw - 0.032;
  const barBaseY = mh / 2 + 0.002;
  const barZ = 0.012; // Slightly forward of mirror face to cast warm wash downward

  // Warm diffused glowing LED acrylic bar
  const ledDiffuser = new THREE.Mesh(
    new THREE.BoxGeometry(barW - 0.008, 0.016, 0.032),
    mats.mirrorLed,
  );
  ledDiffuser.name = 'Mirror_Top_LED_Diffuser';
  ledDiffuser.position.set(0, barBaseY + 0.01, barZ);
  lightBarGroup.add(ledDiffuser);

  // Sleek brushed-brass top canopy cap & end caps
  const brassCap = new THREE.Mesh(
    new THREE.BoxGeometry(barW, 0.007, 0.042),
    mats.brassTrim,
  );
  brassCap.name = 'Mirror_Top_LED_Brass_Canopy';
  brassCap.position.set(0, barBaseY + 0.021, barZ + 0.002);
  brassCap.castShadow = true;
  lightBarGroup.add(brassCap);

  // Subtle brass standoff mounting brackets connecting LED bar to mirror top rail
  for (const bx of [-barW * 0.42, 0, barW * 0.42]) {
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.012, 0.024),
      mats.brassTrim,
    );
    bracket.position.set(bx, barBaseY + 0.002, -0.004);
    lightBarGroup.add(bracket);
  }

  group.add(lightBarGroup);

  return group;
}
