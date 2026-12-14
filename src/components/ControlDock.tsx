import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Droplets,
  Flame,
  Layers,
  Palette,
  Snowflake,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  COUNTER_FINISH_OPTIONS,
  HARDWARE_FINISH_OPTIONS,
  MAX_TEMP_C,
  MIN_TEMP_C,
  MIRROR_LED_OPTIONS,
  MODEL_PARTS_MANIFEST,
  computeTemperatureState,
  formatBytes,
  type CameraPresetId,
  type CounterFinishId,
  type HardwareFinishId,
  type MirrorLedMode,
} from '../three/vanitySpec';
import type { ModelStats } from '../three/buildVanitySet';

export type DockTabId = 'camera' | 'sensor' | 'material' | 'glb';

export interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  cameraPreset: CameraPresetId;
  onSelectCamera: (id: CameraPresetId) => void;
  explodedProgress: number;
  onChangeExploded: (value: number) => void;
  activeSensors: [boolean, boolean, boolean];
  onToggleSensor: (index: number) => void;
  onToggleAllSensors: () => void;
  waterTempC: number;
  onChangeWaterTemp: (tempC: number) => void;
  counterFinish: CounterFinishId;
  onChangeCounterFinish: (id: CounterFinishId) => void;
  hardwareFinish: HardwareFinishId;
  onChangeHardwareFinish: (id: HardwareFinishId) => void;
  mirrorLedMode: MirrorLedMode;
  onChangeMirrorLedMode: (mode: MirrorLedMode) => void;
  showSoapDispensers: boolean;
  onToggleSoapDispensers: () => void;
  showStudioBackdrop: boolean;
  onToggleStudioBackdrop: () => void;
  stats: ModelStats | null;
  exportState: { status: 'idle' | 'exporting' | 'success' | 'error'; byteLength?: number; error?: string };
  onExportGlb: () => void;
}

const CAMERA_ORDER: CameraPresetId[] = ['hero', 'perspective', 'faucet', 'plumbing', 'rear'];

export function ControlDock(props: ControlDockProps) {
  const [activeTab, setActiveTab] = useState<DockTabId>('camera');
  const tempInfo = computeTemperatureState(props.waterTempC);
  const allSensorsOn = props.activeSensors.every(Boolean);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-3">
      {/* Top-edge Zen / Collapse drawer handle */}
      <button
        type="button"
        onClick={props.onToggleCollapse}
        aria-expanded={!props.collapsed}
        aria-label={props.collapsed ? 'Tampilkan kontrol 3D' : 'Sembunyikan kontrol 3D'}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-lg border border-stone-700/80 bg-[#1a1816]/92 px-3.5 py-1.5 text-xs font-medium text-stone-200 shadow-md transition-colors hover:bg-stone-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-300 whitespace-nowrap shrink-0"
      >
        {props.collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tampilkan Kontrol</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sembunyikan Kontrol</span>
          </>
        )}
      </button>

      {/* Unified Collapsible Bottom Control Dock (no backdrop-blur over WebGL) */}
      <section
        aria-label="Panel Kontrol Model 3D"
        data-testid="control-dock"
        data-collapsed={props.collapsed ? 'true' : 'false'}
        className={`pointer-events-auto w-full max-w-[min(860px,96vw)] rounded-2xl border border-stone-700/80 bg-[#191715]/95 text-stone-100 shadow-2xl transition-all duration-200 ${
          props.collapsed
            ? 'pointer-events-none translate-y-[120%] opacity-0 max-h-0 overflow-hidden border-0 p-0'
            : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Tab Row */}
        <div
          role="tablist"
          aria-label="Kategori Kontrol"
          className="flex items-center justify-between gap-2 overflow-x-auto border-b border-stone-800 px-4 py-2"
        >
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'camera', label: 'Kamera & Urai', icon: Camera },
                { id: 'sensor', label: 'Kran Sensor', icon: Droplets },
                { id: 'material', label: 'Material', icon: Palette },
                { id: 'glb', label: 'Struktur GLB', icon: Layers },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const selected = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-300 ${
                    selected
                      ? 'bg-stone-100 text-stone-950'
                      : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <span className="hidden text-xs text-stone-400 sm:inline whitespace-nowrap shrink-0">
            Klik kran di 3D untuk tes sensor
          </span>
        </div>

        {/* Active Tab Body */}
        <div className="px-4 py-3">
          {activeTab === 'camera' && (
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-6">
              {/* Camera presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                {CAMERA_ORDER.map((presetId) => {
                  const preset = CAMERA_PRESETS[presetId];
                  const active = props.cameraPreset === presetId;
                  return (
                    <button
                      key={presetId}
                      type="button"
                      onClick={() => props.onSelectCamera(presetId)}
                      className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-300 ${
                        active
                          ? 'bg-stone-700 text-white'
                          : 'bg-stone-800/80 text-stone-300 hover:bg-stone-700/80 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Exploded view slider */}
              <div className="flex min-w-[230px] flex-1 items-center gap-3 md:max-w-[300px]">
                <label
                  htmlFor="exploded-slider"
                  className="text-xs font-medium text-stone-300 whitespace-nowrap shrink-0"
                >
                  Tampilan Terurai
                </label>
                <input
                  id="exploded-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(props.explodedProgress * 100)}
                  onChange={(e) => props.onChangeExploded(Number(e.target.value) / 100)}
                  className="studio-slider flex-1"
                />
                <span className="font-mono-tabular w-10 text-right text-xs text-stone-200">
                  {Math.round(props.explodedProgress * 100)}%
                </span>
              </div>
            </div>
          )}

          {activeTab === 'sensor' && (
            <div className="flex flex-col gap-2.5">
              {/* Row 1: Individual basin IR sensor triggers */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0, 1, 2].map((idx) => {
                    const isOn = props.activeSensors[idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => props.onToggleSensor(idx)}
                        aria-pressed={isOn}
                        className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-300 ${
                          isOn
                            ? 'border-sky-400/70 bg-stone-100 text-stone-950'
                            : 'border-stone-700 bg-stone-800/80 text-stone-200 hover:bg-stone-700'
                        }`}
                      >
                        Kran {idx + 1} · {isOn ? 'Aktif' : 'Siaga'}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={props.onToggleAllSensors}
                    className="min-h-[36px] rounded-lg border border-stone-700 bg-stone-800/80 px-2.5 py-1 text-xs font-medium text-stone-200 transition-colors hover:bg-stone-700 hover:text-white whitespace-nowrap shrink-0"
                  >
                    {allSensorsOn ? 'Matikan Semua' : 'Tes Semua'}
                  </button>
                </div>

                {/* Hot / Cold thermostatic water mixer control (single crisp row) */}
                <div className="flex flex-1 flex-nowrap items-center justify-end gap-2 min-w-[260px]">
                  <button
                    type="button"
                    onClick={() => props.onChangeWaterTemp(18)}
                    aria-label="Atur air dingin 18 derajat Celsius"
                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      tempInfo.modeLabel === 'Air Dingin'
                        ? 'bg-blue-600 text-white'
                        : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dingin</span>
                  </button>

                  <div className="flex min-w-[90px] max-w-[140px] flex-1 items-center">
                    <label htmlFor="water-temp-slider" className="sr-only">
                      Suhu Air Kran Panas Dingin
                    </label>
                    <input
                      id="water-temp-slider"
                      type="range"
                      min={MIN_TEMP_C}
                      max={MAX_TEMP_C}
                      step={1}
                      value={props.waterTempC}
                      onChange={(e) => props.onChangeWaterTemp(Number(e.target.value))}
                      className="studio-slider temp-slider w-full"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => props.onChangeWaterTemp(54)}
                    aria-label="Atur air panas 54 derajat Celsius"
                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      tempInfo.modeLabel === 'Air Panas'
                        ? 'bg-red-600 text-white'
                        : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Panas</span>
                  </button>

                  <span
                    data-testid="water-temp-readout"
                    className="font-mono-tabular text-right text-xs font-medium text-stone-100 whitespace-nowrap shrink-0"
                  >
                    {tempInfo.modeLabel} · {tempInfo.clampedCelsius}°C
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'material' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
              {/* Stone Countertop Finish */}
              <div>
                <p className="mb-1.5 text-xs font-medium text-stone-400">Meja Batu</p>
                <div className="flex flex-wrap gap-1.5">
                  {COUNTER_FINISH_OPTIONS.map((opt) => {
                    const selected = props.counterFinish === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => props.onChangeCounterFinish(opt.id)}
                        aria-pressed={selected}
                        className={`inline-flex min-h-[36px] items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          selected
                            ? 'border-stone-100 bg-stone-800 text-white'
                            : 'border-stone-700/80 bg-stone-900/60 text-stone-300 hover:border-stone-500'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-stone-500"
                          style={{ backgroundColor: opt.swatchHex }}
                          aria-hidden="true"
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hardware Finish */}
              <div>
                <p className="mb-1.5 text-xs font-medium text-stone-400">Kran & Bingkai</p>
                <div className="flex flex-wrap gap-1.5">
                  {HARDWARE_FINISH_OPTIONS.map((opt) => {
                    const selected = props.hardwareFinish === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => props.onChangeHardwareFinish(opt.id)}
                        aria-pressed={selected}
                        className={`inline-flex min-h-[36px] items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          selected
                            ? 'border-stone-100 bg-stone-800 text-white'
                            : 'border-stone-700/80 bg-stone-900/60 text-stone-300 hover:border-stone-500'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-stone-500"
                          style={{ backgroundColor: opt.swatchHex }}
                          aria-hidden="true"
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mirror LED */}
              <div>
                <p className="mb-1.5 text-xs font-medium text-stone-400">Lampu Cermin LED</p>
                <div className="flex flex-wrap gap-1.5">
                  {MIRROR_LED_OPTIONS.map((opt) => {
                    const selected = props.mirrorLedMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => props.onChangeMirrorLedMode(opt.id)}
                        aria-pressed={selected}
                        className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          selected
                            ? 'border-stone-100 bg-stone-800 text-white'
                            : 'border-stone-700/80 bg-stone-900/60 text-stone-300 hover:border-stone-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'glb' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-x-5 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {MODEL_PARTS_MANIFEST.map((part) => (
                  <div key={part.id} className="border-b border-stone-800/80 pb-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-stone-100">{part.name}</span>
                      <span className="font-mono-tabular text-stone-400">×{part.count}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-stone-400">{part.detail}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-3 text-xs text-stone-300">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={props.showSoapDispensers}
                      onChange={props.onToggleSoapDispensers}
                      className="h-3.5 w-3.5 accent-stone-200"
                    />
                    <span>Sertakan Dispenser Sabun Otomatis</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={props.showStudioBackdrop}
                      onChange={props.onToggleStudioBackdrop}
                      className="h-3.5 w-3.5 accent-stone-200"
                    />
                    <span>Lantai Studio (Viewer)</span>
                  </label>
                  {props.stats && (
                    <span className="font-mono-tabular text-stone-400">
                      {props.stats.meshCount} mesh · {props.stats.triangleCount.toLocaleString('id-ID')} segitiga
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={props.onExportGlb}
                  disabled={props.exportState.status === 'exporting'}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-stone-100 px-3.5 py-1.5 text-xs font-semibold text-stone-950 transition-colors hover:bg-white disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {props.exportState.status === 'exporting'
                      ? 'Menyiapkan .GLB...'
                      : props.exportState.status === 'success' && props.exportState.byteLength
                        ? `Ekspor Ulang .GLB (${formatBytes(props.exportState.byteLength)})`
                        : 'Ekspor Satu File .GLB'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
