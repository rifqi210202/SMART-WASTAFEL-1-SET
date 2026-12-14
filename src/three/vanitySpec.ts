export type CounterFinishId = 'nero' | 'carrara' | 'travertine';
export type HardwareFinishId = 'brushed-nickel' | 'chrome' | 'brushed-brass' | 'matte-black';
export type MirrorLedMode = 'warm' | 'neutral' | 'off';
export type CameraPresetId = 'hero' | 'perspective' | 'faucet' | 'plumbing' | 'rear';

export interface VanityDimensions {
  /** Total countertop & vanity width in meters (X axis) */
  tableWidth: number;
  /** Countertop depth front-to-back in meters (Z axis) */
  tableDepth: number;
  /** Front corner radius of countertop & outer end piers in meters */
  frontCornerRadius: number;
  /** Top surface of countertop from floor Y=0 in meters */
  counterTopY: number;
  /** Thickness of stone countertop slab in meters */
  slabThickness: number;
  /** Width of rear backsplash upstand in meters */
  backsplashWidth: number;
  /** Height of rear backsplash upstand in meters */
  backsplashHeight: number;
  /** Thickness of backsplash in meters */
  backsplashDepth: number;
  /** X-axis centers of the 3 basins in meters */
  basinPositionsX: readonly [number, number, number];
  /** Z-axis center of the basins in meters */
  basinCenterZ: number;
  /** Outer vessel basin width (X) in meters */
  basinWidth: number;
  /** Outer vessel basin depth (Z) in meters */
  basinDepth: number;
  /** Above-counter vessel basin height in meters */
  basinRimHeight: number;
  /** Inner vessel bowl depth in meters */
  basinBowlDepth: number;
  /** Z-axis center of compact sensor faucets behind basins */
  faucetCenterZ: number;
  /** X-axis positions for optional between-basin automatic soap dispensers */
  soapPositionsX: readonly [number, number];
  /** Mirror width in meters */
  mirrorWidth: number;
  /** Mirror height in meters */
  mirrorHeight: number;
  /** Mirror bottom edge height from floor in meters */
  mirrorBottomY: number;
  /** Mirror rear Z plane */
  mirrorBackZ: number;
}

export const VANITY_DIMENSIONS: VanityDimensions = {
  tableWidth: 2.44,
  tableDepth: 0.56,
  frontCornerRadius: 0.078,
  counterTopY: 0.78,
  slabThickness: 0.046,
  backsplashWidth: 2.24,
  backsplashHeight: 0.108,
  backsplashDepth: 0.024,
  basinPositionsX: [-0.76, 0, 0.76] as const,
  basinCenterZ: 0.04,
  basinWidth: 0.48,
  basinDepth: 0.36,
  basinRimHeight: 0.122,
  basinBowlDepth: 0.105,
  faucetCenterZ: -0.185,
  soapPositionsX: [-0.38, 0.38] as const,
  mirrorWidth: 2.24,
  mirrorHeight: 0.96,
  mirrorBottomY: 0.985,
  mirrorBackZ: -0.275,
};

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  position: readonly [number, number, number];
  target: readonly [number, number, number];
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  hero: {
    id: 'hero',
    label: 'Depan',
    position: [0.0, 1.05, 3.65],
    target: [0, 0.96, 0],
  },
  perspective: {
    id: 'perspective',
    label: 'Perspektif',
    position: [1.85, 1.38, 3.25],
    target: [0, 0.94, -0.02],
  },
  faucet: {
    id: 'faucet',
    label: 'Detail Kran',
    position: [0.24, 1.05, 0.34],
    target: [0, 0.91, -0.09],
  },
  plumbing: {
    id: 'plumbing',
    label: 'Perpipaan',
    position: [0.95, 0.42, -1.65],
    target: [0, 0.46, -0.08],
  },
  rear: {
    id: 'rear',
    label: 'Belakang',
    position: [-1.45, 1.25, -2.55],
    target: [0, 0.95, -0.06],
  },
};

export interface TemperatureVisualState {
  clampedCelsius: number;
  normalized: number;
  leverAngleRad: number;
  ledHex: number;
  cssColor: string;
  modeLabel: 'Air Dingin' | 'Air Hangat' | 'Air Panas';
  steamIntensity: number;
}

export const MIN_TEMP_C = 15;
export const MAX_TEMP_C = 60;

export function computeTemperatureState(celsius: number): TemperatureVisualState {
  const clampedCelsius = Math.max(MIN_TEMP_C, Math.min(MAX_TEMP_C, Math.round(celsius)));
  const normalized = (clampedCelsius - MIN_TEMP_C) / (MAX_TEMP_C - MIN_TEMP_C);
  const leverAngleRad = (normalized * 2 - 1) * 0.58;

  let ledHex = 0x38bdf8;
  let cssColor = '#2563eb';
  let modeLabel: TemperatureVisualState['modeLabel'] = 'Air Dingin';

  if (clampedCelsius <= 27) {
    ledHex = 0x2563eb;
    cssColor = '#2563eb';
    modeLabel = 'Air Dingin';
  } else if (clampedCelsius <= 41) {
    ledHex = 0xf59e0b;
    cssColor = '#d97706';
    modeLabel = 'Air Hangat';
  } else {
    ledHex = 0xef4444;
    cssColor = '#dc2626';
    modeLabel = 'Air Panas';
  }

  const steamIntensity =
    clampedCelsius <= 40 ? 0 : Math.min(0.65, ((clampedCelsius - 40) / (MAX_TEMP_C - 40)) * 0.65);

  return {
    clampedCelsius,
    normalized,
    leverAngleRad,
    ledHex,
    cssColor,
    modeLabel,
    steamIntensity,
  };
}

export interface ExplodedOffsets {
  mirror: readonly [number, number, number];
  faucets: readonly [number, number, number];
  soapDispensers: readonly [number, number, number];
  basins: readonly [number, number, number];
  countertop: readonly [number, number, number];
  cabinet: readonly [number, number, number];
  plumbing: readonly [number, number, number];
}

export function computeExplodedOffsets(progress: number): ExplodedOffsets {
  const t = Math.max(0, Math.min(1, progress));
  if (t === 0) {
    return {
      mirror: [0, 0, 0],
      faucets: [0, 0, 0],
      soapDispensers: [0, 0, 0],
      basins: [0, 0, 0],
      countertop: [0, 0, 0],
      cabinet: [0, 0, 0],
      plumbing: [0, 0, 0],
    };
  }
  return {
    mirror: [0, 0.24 * t, 0.04 * t],
    faucets: [0, 0.34 * t, 0.04 * t],
    soapDispensers: [0, 0.26 * t, 0.03 * t],
    basins: [0, 0.2 * t, 0.14 * t],
    countertop: [0, 0.06 * t, 0],
    cabinet: [0, -0.05 * t, 0.06 * t],
    plumbing: [0, -0.18 * t, -0.14 * t],
  };
}

export function validateGlbBuffer(buffer: ArrayBuffer): { valid: boolean; byteLength: number; version: number } {
  const byteLength = buffer.byteLength;
  if (byteLength < 12) {
    return { valid: false, byteLength, version: 0 };
  }
  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const declaredLength = view.getUint32(8, true);
  return {
    valid: magic === 0x46546c67 && version === 2 && declaredLength === byteLength,
    byteLength,
    version,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface CounterFinishOption {
  id: CounterFinishId;
  label: string;
  swatchHex: string;
  accentHex: string;
}

export const COUNTER_FINISH_OPTIONS: readonly CounterFinishOption[] = [
  { id: 'nero', label: 'Nero Marquina', swatchHex: '#262628', accentHex: '#78716c' },
  { id: 'carrara', label: 'Marmer Carrara', swatchHex: '#f1efea', accentHex: '#a8a29e' },
  { id: 'travertine', label: 'Travertine Krem', swatchHex: '#d8cbb8', accentHex: '#a38f75' },
];

export interface HardwareFinishOption {
  id: HardwareFinishId;
  label: string;
  swatchHex: string;
  colorHex: number;
  metalness: number;
  roughness: number;
}

export const HARDWARE_FINISH_OPTIONS: readonly HardwareFinishOption[] = [
  {
    id: 'brushed-nickel',
    label: 'Brushed Steel',
    swatchHex: '#cfd2d6',
    colorHex: 0xd5d8dc,
    metalness: 0.92,
    roughness: 0.21,
  },
  {
    id: 'chrome',
    label: 'Chrome Kilap',
    swatchHex: '#e6e9ed',
    colorHex: 0xedf0f4,
    metalness: 0.96,
    roughness: 0.09,
  },
  {
    id: 'brushed-brass',
    label: 'Brushed Brass',
    swatchHex: '#be9558',
    colorHex: 0xc2985a,
    metalness: 0.92,
    roughness: 0.24,
  },
  {
    id: 'matte-black',
    label: 'Hitam Doff',
    swatchHex: '#252527',
    colorHex: 0x222326,
    metalness: 0.45,
    roughness: 0.42,
  },
];

export interface MirrorLedOption {
  id: MirrorLedMode;
  label: string;
  colorHex: number;
  intensity: number;
}

export const MIRROR_LED_OPTIONS: readonly MirrorLedOption[] = [
  { id: 'warm', label: 'Hangat 3000K', colorHex: 0xffe4b8, intensity: 1.8 },
  { id: 'neutral', label: 'Netral 4000K', colorHex: 0xf6f9ff, intensity: 1.6 },
  { id: 'off', label: 'Mati', colorHex: 0x6b7280, intensity: 0.08 },
];

export interface ModelPartSummary {
  id: string;
  name: string;
  count: number;
  detail: string;
}

export const MODEL_PARTS_MANIFEST: readonly ModelPartSummary[] = [
  {
    id: 'table',
    name: 'Meja Marmer & Kabinet Lengkung',
    count: 1,
    detail: 'Top marmer sudut lengkung, lis kuningan, kaki slate-navy, panel miring walnut',
  },
  {
    id: 'basins',
    name: 'Wastafel Vessel Kotak Lengkung',
    count: 3,
    detail: 'Keramik putih tirus di atas meja, slot overflow horizontal, afur pop-up',
  },
  {
    id: 'faucets',
    name: 'Kran Sensor IR Panas/Dingin',
    count: 3,
    detail: 'Bodi monobloc ringkas, lensa sensor inframerah, tuas mixer suhu & LED',
  },
  {
    id: 'plumbing',
    name: 'Perpipaan & Solenoid Mixer',
    count: 3,
    detail: 'Bottle P-trap, kotak solenoid, selang anyam panas (merah) & dingin (biru)',
  },
  {
    id: 'mirror',
    name: 'Cermin Bingkai Brass & Lampu Atas',
    count: 1,
    detail: 'Kaca lebar 224×94 cm, bingkai brushed brass, lampu batang LED atas',
  },
];
