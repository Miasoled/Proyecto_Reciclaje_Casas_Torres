import {
  Camera,
  ChevronDown,
  ChevronUp,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BIN_SPECS, type BinId } from '../data/bins';
import type { CameraPreset, LidMode, QualityMode } from './BinViewport';

interface ControlDockProps {
  openBins: Record<BinId, boolean>;
  selectedBinId: BinId;
  lidMode: LidMode;
  showStand: boolean;
  qualityMode: QualityMode;
  cameraPreset: CameraPreset;
  isWaveRunning: boolean;
  muted: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onToggleBin: (id: BinId) => void;
  onOpenAll: () => void;
  onCloseAll: () => void;
  onRunWave: () => void;
  onSetLidMode: (mode: LidMode) => void;
  onSetShowStand: (show: boolean) => void;
  onSetQualityMode: (mode: QualityMode) => void;
  onCapture4k: () => void;
  onSetCameraPreset: (preset: CameraPreset) => void;
  onToggleMute: () => void;
}

export default function ControlDock({
  openBins,
  selectedBinId,
  lidMode,
  showStand,
  qualityMode,
  cameraPreset,
  isWaveRunning,
  muted,
  collapsed,
  onToggleCollapse,
  onToggleBin,
  onOpenAll,
  onCloseAll,
  onRunWave,
  onSetLidMode,
  onSetShowStand,
  onSetQualityMode,
  onCapture4k,
  onSetCameraPreset,
  onToggleMute,
}: ControlDockProps) {
  const openCount = BIN_SPECS.filter((b) => openBins[b.id]).length;

  return (
    <div
      className="fixed left-1/2 bottom-3 z-20 w-[min(1040px,96vw)] -translate-x-1/2 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] pointer-events-none"
      style={{
        transform: collapsed
          ? 'translate(-50%, calc(100% - 30px))'
          : 'translate(-50%, 0)',
      }}
    >
      {/* Collapse / Expand Handle */}
      <div className="flex justify-center mb-1 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[rgba(255,255,255,0.96)] border border-slate-900/12 text-[11px] font-medium text-slate-700 hover:text-slate-950 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          aria-expanded={!collapsed}
          title="Alternar panel (tecla H)"
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Mostrar controles</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Ocultar controles</span>
            </>
          )}
        </button>
      </div>

      {/* Compact 2-Row Dock */}
      <div className="pointer-events-auto rounded-2xl bg-[rgba(255,255,255,0.96)] border border-slate-900/10 shadow-[0_12px_32px_rgba(15,23,42,0.12)] px-3 py-2.5 flex flex-col gap-2">
        {/* Row 1: 4 Bin Toggles + 4K Export */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 flex-1 min-w-[280px]">
            {BIN_SPECS.map((bin, idx) => {
              const isOpen = openBins[bin.id];
              const isSelected = selectedBinId === bin.id;
              return (
                <button
                  key={bin.id}
                  type="button"
                  onClick={() => onToggleBin(bin.id)}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-slate-900/5 border-slate-900/35'
                      : 'bg-slate-50/70 border-slate-900/8 hover:bg-slate-100/80'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs border border-black/15 shrink-0"
                      style={{ backgroundColor: bin.colorHex }}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-slate-800 truncate">
                      {idx + 1}. {bin.shortLabel}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                    {isOpen ? 'Abierta' : 'Cerrada'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onCapture4k}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Descargar captura en 3840 × 2160 (4K UHD)"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Capturar 4K</span>
            </button>
          </div>
        </div>

        {/* Row 2: Batch Controls, Modes, Resolution & Camera Presets */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-900/8 text-xs">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenAll}
              disabled={openCount === BIN_SPECS.length}
              className="px-2.5 py-1 rounded-md font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Abrir todos
            </button>
            <button
              type="button"
              onClick={onCloseAll}
              disabled={openCount === 0}
              className="px-2.5 py-1 rounded-md font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Cerrar todos
            </button>
            <button
              type="button"
              onClick={onRunWave}
              disabled={isWaveRunning}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3 h-3" />
              <span>{isWaveRunning ? 'En curso' : 'Ola'}</span>
            </button>
          </div>

          <div
            className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 border border-slate-900/8"
            role="group"
            aria-label="Modo de apertura"
          >
            <button
              type="button"
              onClick={() => onSetLidMode('latch')}
              className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                lidMode === 'latch'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fijo
            </button>
            <button
              type="button"
              onClick={() => onSetLidMode('vaiven')}
              className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                lidMode === 'vaiven'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Auto-cierre
            </button>
          </div>

          <div
            className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 border border-slate-900/8"
            role="group"
            aria-label="Configuración de estación"
          >
            <button
              type="button"
              onClick={() => onSetShowStand(true)}
              className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showStand
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Con marco
            </button>
            <button
              type="button"
              onClick={() => onSetShowStand(false)}
              className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                !showStand
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Con ruedas
            </button>
          </div>

          <div
            className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 border border-slate-900/8"
            role="group"
            aria-label="Calidad de renderizado"
          >
            <button
              type="button"
              onClick={() => onSetQualityMode('hd')}
              className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                qualityMode === 'hd'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Full HD
            </button>
            <button
              type="button"
              onClick={() => onSetQualityMode('4k')}
              className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                qualityMode === '4k'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              4K UHD
            </button>
          </div>

          <div className="flex items-center gap-1">
            <div
              className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 border border-slate-900/8"
              role="group"
              aria-label="Vistas de cámara"
            >
              {(['frontal', 'perspectiva', 'detalle'] as CameraPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onSetCameraPreset(preset)}
                  className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    cameraPreset === preset
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {preset === 'frontal'
                    ? 'Frontal'
                    : preset === 'perspectiva'
                      ? '3/4'
                      : 'Detalle'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              title={muted ? 'Activar sonido' : 'Silenciar sonido'}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
