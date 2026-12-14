import * as THREE from 'three';
import {
  HARDWARE_FINISH_OPTIONS,
  MIRROR_LED_OPTIONS,
  type CounterFinishId,
  type HardwareFinishId,
  type MirrorLedMode,
} from './vanitySpec';
import {
  createBraidedHoseTextures,
  createStoneTextureSet,
  createTempCollarTexture,
  createWalnutWoodTextures,
  type StoneTextureSet,
} from './proceduralTextures';

export interface VanityMaterialLibrary {
  countertop: THREE.MeshPhysicalMaterial;
  ceramic: THREE.MeshPhysicalMaterial;
  ceramicSeal: THREE.MeshStandardMaterial;
  /** Faucet & plumbing metallic hardware (Brushed Steel default) */
  hardware: THREE.MeshPhysicalMaterial;
  hardwareKnurled: THREE.MeshStandardMaterial;
  /** Architectural brushed satin brass for mirror frame, under-slab trim, and leg plinth shoes */
  brassTrim: THREE.MeshPhysicalMaterial;
  /** Matte charcoal-slate cabinet lacquer for curved outer piers, center legs, and top apron */
  cabinetCharcoal: THREE.MeshStandardMaterial;
  /** Deep recessed dark seam gap material */
  seamDark: THREE.MeshStandardMaterial;
  /** Rich dark American walnut for the 3 slanted under-counter modesty panels */
  woodCabinet: THREE.MeshStandardMaterial;
  /** Mirror reflective silvered glass with cool sky-grey tint matching reference */
  mirrorGlass: THREE.MeshPhysicalMaterial;
  mirrorBacking: THREE.MeshStandardMaterial;
  mirrorLed: THREE.MeshStandardMaterial;
  sensorLens: THREE.MeshPhysicalMaterial;
  sensorDiode: THREE.MeshStandardMaterial;
  sensorLedRings: [
    THREE.MeshStandardMaterial,
    THREE.MeshStandardMaterial,
    THREE.MeshStandardMaterial,
  ];
  tempCollar: THREE.MeshStandardMaterial;
  aeratorMesh: THREE.MeshStandardMaterial;
  drainDarkThroat: THREE.MeshStandardMaterial;
  rubberGasket: THREE.MeshStandardMaterial;
  solenoidBox: THREE.MeshStandardMaterial;
  brassManifold: THREE.MeshStandardMaterial;
  braidedHose: THREE.MeshStandardMaterial;
  hotAccentRed: THREE.MeshStandardMaterial;
  coldAccentBlue: THREE.MeshStandardMaterial;
  waterStream: THREE.MeshPhysicalMaterial;
  steamWisp: THREE.MeshBasicMaterial;
  setCounterFinish: (finish: CounterFinishId) => void;
  setHardwareFinish: (finish: HardwareFinishId) => void;
  setMirrorLedMode: (mode: MirrorLedMode) => void;
  setSensorLedState: (index: number, active: boolean, hexColor: number) => void;
  dispose: () => void;
}

export function createVanityMaterialLibrary(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): VanityMaterialLibrary {
  const stoneCache: Record<CounterFinishId, StoneTextureSet> = {
    nero: createStoneTextureSet('nero', maxAnisotropy),
    carrara: createStoneTextureSet('carrara', maxAnisotropy),
    travertine: createStoneTextureSet('travertine', maxAnisotropy),
  };

  const woodTex = createWalnutWoodTextures(maxAnisotropy);
  const hoseTex = createBraidedHoseTextures(maxAnisotropy);
  const tempCollarTex = createTempCollarTexture(maxAnisotropy);

  const countertop = new THREE.MeshPhysicalMaterial({
    name: 'Mat_Countertop_NeroMarquina',
    color: 0xffffff,
    map: stoneCache.nero.map,
    bumpMap: stoneCache.nero.bumpMap,
    bumpScale: 0.0022,
    roughness: 0.2,
    metalness: 0.03,
    clearcoat: 0.52,
    clearcoatRoughness: 0.16,
  });

  const ceramic = new THREE.MeshPhysicalMaterial({
    name: 'Mat_Vitreous_Ceramic_White',
    color: 0xf7f5f0,
    roughness: 0.09,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.9,
  });

  const ceramicSeal = new THREE.MeshStandardMaterial({
    name: 'Mat_Silicone_Sealant',
    color: 0x3f3f42,
    roughness: 0.55,
    metalness: 0.0,
  });

  const defaultHw = HARDWARE_FINISH_OPTIONS[0]; // Brushed Steel / Nickel matching reference faucets
  const hardware = new THREE.MeshPhysicalMaterial({
    name: 'Mat_Faucet_Hardware',
    color: defaultHw.colorHex,
    metalness: defaultHw.metalness,
    roughness: defaultHw.roughness,
    clearcoat: 0.2,
    clearcoatRoughness: 0.14,
  });

  const hardwareKnurled = new THREE.MeshStandardMaterial({
    name: 'Mat_Hardware_Knurled',
    color: defaultHw.colorHex,
    metalness: Math.max(0.35, defaultHw.metalness - 0.08),
    roughness: Math.min(0.65, defaultHw.roughness + 0.22),
  });

  // Warm burnished brushed antique brass matching the mirror frame, light bar, under-top band, and leg plinth shoes
  const brassTrim = new THREE.MeshPhysicalMaterial({
    name: 'Mat_Architectural_Brushed_Brass',
    color: 0x9b723b,
    metalness: 0.88,
    roughness: 0.28,
    clearcoat: 0.15,
    clearcoatRoughness: 0.24,
  });

  // Deep smooth matte charcoal-slate lacquer matching the curved outer piers, top fascia & divider legs
  const cabinetCharcoal = new THREE.MeshStandardMaterial({
    name: 'Mat_Cabinet_Charcoal_Slate',
    color: 0x161920,
    metalness: 0.12,
    roughness: 0.48,
  });

  const seamDark = new THREE.MeshStandardMaterial({
    name: 'Mat_Shadow_Seam',
    color: 0x0f1116,
    metalness: 0.05,
    roughness: 0.85,
  });

  // Rich American dark walnut wood for the 3 slanted modesty panels
  const woodCabinet = new THREE.MeshStandardMaterial({
    name: 'Mat_Dark_Walnut_Wood',
    color: 0xffffff,
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.0038,
    roughness: 0.56,
    metalness: 0.02,
  });

  // Clean unbroken silvered mirror glass with cool architectural sky-grey reflection
  const mirrorGlass = new THREE.MeshPhysicalMaterial({
    name: 'Mat_Mirror_Silvered_Glass',
    color: 0xb2c3cf,
    metalness: 0.86,
    roughness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.05,
  });

  const mirrorBacking = new THREE.MeshStandardMaterial({
    name: 'Mat_Mirror_Aluminum_Backing',
    color: 0x2e3138,
    metalness: 0.45,
    roughness: 0.6,
  });

  const mirrorLed = new THREE.MeshStandardMaterial({
    name: 'Mat_Mirror_Top_LED_Diffuser',
    color: 0xfff9ee,
    emissive: new THREE.Color(0xffe4b8),
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.0,
  });

  const sensorLens = new THREE.MeshPhysicalMaterial({
    name: 'Mat_IR_Sensor_Optical_Window',
    color: 0x0b0f17,
    metalness: 0.12,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  });

  const sensorDiode = new THREE.MeshStandardMaterial({
    name: 'Mat_IR_Diode_Core',
    color: 0x3a0f18,
    emissive: new THREE.Color(0x7f1d1d),
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.1,
  });

  const makeSensorRingMat = (idx: number) =>
    new THREE.MeshStandardMaterial({
      name: `Mat_Sensor_LED_Ring_${idx + 1}`,
      color: 0x94a3b8,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.2,
      roughness: 0.2,
      metalness: 0.2,
    });

  const sensorLedRings: [
    THREE.MeshStandardMaterial,
    THREE.MeshStandardMaterial,
    THREE.MeshStandardMaterial,
  ] = [makeSensorRingMat(0), makeSensorRingMat(1), makeSensorRingMat(2)];

  const tempCollar = new THREE.MeshStandardMaterial({
    name: 'Mat_HotCold_Indicator_Collar',
    color: 0xffffff,
    map: tempCollarTex,
    roughness: 0.35,
    metalness: 0.15,
  });

  const aeratorMesh = new THREE.MeshStandardMaterial({
    name: 'Mat_Aerator_Honeycomb',
    color: 0x26292e,
    roughness: 0.72,
    metalness: 0.4,
  });

  const drainDarkThroat = new THREE.MeshStandardMaterial({
    name: 'Mat_Drain_Interior',
    color: 0x1a1b1f,
    roughness: 0.85,
    metalness: 0.15,
  });

  const rubberGasket = new THREE.MeshStandardMaterial({
    name: 'Mat_EPDM_Rubber_Gasket',
    color: 0x18181b,
    roughness: 0.9,
    metalness: 0.02,
  });

  const solenoidBox = new THREE.MeshStandardMaterial({
    name: 'Mat_Solenoid_Control_Housing',
    color: 0x2a2f36,
    roughness: 0.48,
    metalness: 0.22,
  });

  const brassManifold = new THREE.MeshStandardMaterial({
    name: 'Mat_Thermostatic_Brass_Manifold',
    color: 0xc29a48,
    metalness: 0.88,
    roughness: 0.32,
  });

  const braidedHose = new THREE.MeshStandardMaterial({
    name: 'Mat_Braided_Stainless_Hose',
    color: 0xffffff,
    map: hoseTex.map,
    bumpMap: hoseTex.bumpMap,
    bumpScale: 0.003,
    metalness: 0.76,
    roughness: 0.34,
  });

  const hotAccentRed = new THREE.MeshStandardMaterial({
    name: 'Mat_Hot_Water_Indicator_Red',
    color: 0xdc2626,
    metalness: 0.55,
    roughness: 0.28,
  });

  const coldAccentBlue = new THREE.MeshStandardMaterial({
    name: 'Mat_Cold_Water_Indicator_Blue',
    color: 0x2563eb,
    metalness: 0.55,
    roughness: 0.28,
  });

  const waterStream = new THREE.MeshPhysicalMaterial({
    name: 'Mat_Sim_WaterStream',
    color: 0xdcf4ff,
    roughness: 0.05,
    metalness: 0.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.58 : 0.74,
    transmission: isSoftwareGl ? 0 : 0.75,
    ior: 1.333,
    thickness: 0.04,
    depthWrite: false,
  });

  const steamWisp = new THREE.MeshBasicMaterial({
    name: 'Mat_Sim_SteamWisp',
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const setCounterFinish = (finish: CounterFinishId) => {
    const tex = stoneCache[finish];
    countertop.map = tex.map;
    countertop.bumpMap = tex.bumpMap;
    countertop.roughness = finish === 'travertine' ? 0.42 : finish === 'nero' ? 0.2 : 0.24;
    countertop.clearcoat = finish === 'travertine' ? 0.22 : 0.55;
    countertop.needsUpdate = true;
  };

  const setHardwareFinish = (finish: HardwareFinishId) => {
    const opt = HARDWARE_FINISH_OPTIONS.find((o) => o.id === finish) ?? HARDWARE_FINISH_OPTIONS[0];
    hardware.color.setHex(opt.colorHex);
    hardware.metalness = opt.metalness;
    hardware.roughness = opt.roughness;
    hardware.needsUpdate = true;

    hardwareKnurled.color.setHex(opt.colorHex);
    hardwareKnurled.metalness = Math.max(0.35, opt.metalness - 0.08);
    hardwareKnurled.roughness = Math.min(0.68, opt.roughness + 0.22);
    hardwareKnurled.needsUpdate = true;
  };

  const setMirrorLedMode = (mode: MirrorLedMode) => {
    const opt = MIRROR_LED_OPTIONS.find((o) => o.id === mode) ?? MIRROR_LED_OPTIONS[0];
    mirrorLed.emissive.setHex(opt.colorHex);
    mirrorLed.emissiveIntensity = opt.intensity;
    mirrorLed.color.setHex(mode === 'off' ? 0xd4d4d8 : 0xfffdf8);
    mirrorLed.needsUpdate = true;
  };

  const setSensorLedState = (index: number, active: boolean, hexColor: number) => {
    const mat = sensorLedRings[index];
    if (!mat) return;
    mat.emissive.setHex(hexColor);
    mat.emissiveIntensity = active ? 2.2 : 0.22;
    mat.color.setHex(active ? hexColor : 0x94a3b8);
  };

  const dispose = () => {
    Object.values(stoneCache).forEach((s) => {
      s.map.dispose();
      s.bumpMap.dispose();
    });
    woodTex.map.dispose();
    woodTex.bumpMap.dispose();
    hoseTex.map.dispose();
    hoseTex.bumpMap.dispose();
    tempCollarTex.dispose();

    const allMaterials: THREE.Material[] = [
      countertop,
      ceramic,
      ceramicSeal,
      hardware,
      hardwareKnurled,
      brassTrim,
      cabinetCharcoal,
      seamDark,
      woodCabinet,
      mirrorGlass,
      mirrorBacking,
      mirrorLed,
      sensorLens,
      sensorDiode,
      ...sensorLedRings,
      tempCollar,
      aeratorMesh,
      drainDarkThroat,
      rubberGasket,
      solenoidBox,
      brassManifold,
      braidedHose,
      hotAccentRed,
      coldAccentBlue,
      waterStream,
      steamWisp,
    ];
    allMaterials.forEach((m) => m.dispose());
  };

  return {
    countertop,
    ceramic,
    ceramicSeal,
    hardware,
    hardwareKnurled,
    brassTrim,
    cabinetCharcoal,
    seamDark,
    woodCabinet,
    mirrorGlass,
    mirrorBacking,
    mirrorLed,
    sensorLens,
    sensorDiode,
    sensorLedRings,
    tempCollar,
    aeratorMesh,
    drainDarkThroat,
    rubberGasket,
    solenoidBox,
    brassManifold,
    braidedHose,
    hotAccentRed,
    coldAccentBlue,
    waterStream,
    steamWisp,
    setCounterFinish,
    setHardwareFinish,
    setMirrorLedMode,
    setSensorLedState,
    dispose,
  };
}
