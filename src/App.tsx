import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Download, Loader2 } from 'lucide-react';
import {
  formatBytes,
  type CameraPresetId,
  type CounterFinishId,
  type HardwareFinishId,
  type MirrorLedMode,
} from './three/vanitySpec';
import type { GlbExportResult, ModelStats } from './three/buildVanitySet';
import { VanityViewport } from './components/VanityViewport';
import { ControlDock } from './components/ControlDock';

export default function App() {
  const [counterFinish, setCounterFinish] = useState<CounterFinishId>('nero');
  const [hardwareFinish, setHardwareFinish] = useState<HardwareFinishId>('brushed-nickel');
  const [mirrorLedMode, setMirrorLedMode] = useState<MirrorLedMode>('warm');
  const [explodedProgress, setExplodedProgress] = useState(0);
  const [activeSensors, setActiveSensors] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [waterTempC, setWaterTempC] = useState(36);
  const [showSoapDispensers, setShowSoapDispensers] = useState(false);
  const [showStudioBackdrop, setShowStudioBackdrop] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [cameraRequestNonce, setCameraRequestNonce] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [stats, setStats] = useState<ModelStats | null>(null);

  const [exportState, setExportState] = useState<{
    status: 'idle' | 'exporting' | 'success' | 'error';
    byteLength?: number;
    error?: string;
  }>({ status: 'idle' });

  const exportTriggerRef = useRef<(() => Promise<GlbExportResult>) | null>(null);

  const handleSelectCamera = useCallback((id: CameraPresetId) => {
    setCameraPreset(id);
    setCameraRequestNonce((n) => n + 1);
  }, []);

  const handleToggleSensor = useCallback((index: number) => {
    setActiveSensors((prev) => {
      const next: [boolean, boolean, boolean] = [prev[0], prev[1], prev[2]];
      next[index] = !next[index];
      return next;
    });
  }, []);

  const handleToggleAllSensors = useCallback(() => {
    setActiveSensors((prev) => {
      const allOn = prev.every(Boolean);
      return allOn ? [false, false, false] : [true, true, true];
    });
  }, []);

  const handleExportGlb = useCallback(async () => {
    const trigger = exportTriggerRef.current;
    if (!trigger) return;
    setExportState({ status: 'exporting' });
    try {
      const res = await trigger();
      setExportState({ status: 'success', byteLength: res.byteLength });
    } catch (err) {
      setExportState({
        status: 'error',
        error: err instanceof Error ? err.message : 'Gagal mengekspor GLB',
      });
    }
  }, []);

  // Keyboard shortcut 'H' to toggle Zen / collapse control dock
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
      if (ev.key === 'h' || ev.key === 'H') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main
      className="relative h-screen w-screen overflow-hidden bg-[#f5f4f1]"
      data-export-status={exportState.status}
      data-export-bytes={exportState.byteLength ?? 0}
    >
      {/* Full-viewport unobstructed 3D Studio Canvas */}
      <VanityViewport
        counterFinish={counterFinish}
        hardwareFinish={hardwareFinish}
        mirrorLedMode={mirrorLedMode}
        explodedProgress={explodedProgress}
        activeSensors={activeSensors}
        waterTempC={waterTempC}
        showSoapDispensers={showSoapDispensers}
        showStudioBackdrop={showStudioBackdrop}
        cameraPreset={cameraPreset}
        cameraRequestNonce={cameraRequestNonce}
        onBasinClicked={handleToggleSensor}
        onStatsReady={setStats}
        exportTriggerRef={exportTriggerRef}
      />

      {/* Minimal Top Overlay Strip: Title (Left) + Single Primary GLB Export CTA (Right) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex w-full max-w-full items-start justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-4">
        <div className="pointer-events-auto min-w-0 rounded-xl border border-stone-300/75 bg-[#f5f4f1]/94 px-3 py-2 shadow-sm">
          <h1 className="truncate text-sm font-bold tracking-tight text-stone-900 sm:text-base">
            Set Wastafel 3 Basin
          </h1>
          <p className="mt-0.5 hidden text-xs text-stone-600 sm:block">
            <span className="font-mono-tabular">244 × 56 × 198 cm</span>
            <span aria-hidden="true"> · </span>
            <span>3 Kran Sensor Panas/Dingin</span>
            <span aria-hidden="true"> · </span>
            <span>1 Cermin Brass LED</span>
          </p>
        </div>

        <div className="pointer-events-auto flex max-w-[48vw] flex-col items-end gap-1 shrink-0 sm:max-w-none">
          <button
            type="button"
            onClick={handleExportGlb}
            disabled={exportState.status === 'exporting'}
            data-testid="primary-export-glb-btn"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-stone-50 shadow-md transition-colors hover:bg-stone-800 disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 whitespace-nowrap shrink-0 sm:gap-2 sm:px-4 sm:text-sm"
          >
            {exportState.status === 'exporting' ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : exportState.status === 'success' ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {exportState.status === 'exporting' ? 'Mengekspor...' : 'Unduh .GLB'}
            </span>
          </button>

          {exportState.status === 'success' && exportState.byteLength && (
            <p
              className="font-mono-tabular max-w-full truncate rounded-md bg-[#f5f4f1]/92 px-2 py-0.5 text-[11px] font-medium text-stone-800"
              role="status"
            >
              <span className="hidden sm:inline">set-wastafel-3-basin-sensor.glb · </span>
              <span>GLB {formatBytes(exportState.byteLength)}</span>
            </p>
          )}
          {exportState.status === 'error' && (
            <p className="rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700" role="alert">
              {exportState.error}
            </p>
          )}
        </div>
      </header>

      {/* Collapsible Bottom Control Dock */}
      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        cameraPreset={cameraPreset}
        onSelectCamera={handleSelectCamera}
        explodedProgress={explodedProgress}
        onChangeExploded={setExplodedProgress}
        activeSensors={activeSensors}
        onToggleSensor={handleToggleSensor}
        onToggleAllSensors={handleToggleAllSensors}
        waterTempC={waterTempC}
        onChangeWaterTemp={setWaterTempC}
        counterFinish={counterFinish}
        onChangeCounterFinish={setCounterFinish}
        hardwareFinish={hardwareFinish}
        onChangeHardwareFinish={setHardwareFinish}
        mirrorLedMode={mirrorLedMode}
        onChangeMirrorLedMode={setMirrorLedMode}
        showSoapDispensers={showSoapDispensers}
        onToggleSoapDispensers={() => setShowSoapDispensers((v) => !v)}
        showStudioBackdrop={showStudioBackdrop}
        onToggleStudioBackdrop={() => setShowStudioBackdrop((v) => !v)}
        stats={stats}
        exportState={exportState}
        onExportGlb={handleExportGlb}
      />
    </main>
  );
}
