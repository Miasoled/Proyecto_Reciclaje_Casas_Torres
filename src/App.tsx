import { useCallback, useEffect, useRef, useState } from 'react';
import BinViewport, {
  type CameraPreset,
  type LidMode,
  type QualityMode,
} from './components/BinViewport';
import WasteCards from './components/WasteCards';
import { BIN_SPECS, MIN_MODEL_CONFIDENCE, MODEL_CLASS_TO_BIN, type BinFinishPreset, type BinId } from './data/bins';
import { binAudio } from './three/audio';

const INITIAL_OPEN_STATE: Record<BinId, boolean> = {
  plastico: false,
  ordinarios: false,
  organicos: false,
  papel: false,
  vidrio: false,
  metal: false,
  peligrosos: false,
};

export default function App() {
  const [openBins, setOpenBins] = useState<Record<BinId, boolean>>(INITIAL_OPEN_STATE);
  const [selectedBinId, setSelectedBinId] = useState<BinId>('plastico');
  const [lidMode, setLidMode] = useState<LidMode>('latch');
  const [showStand, setShowStand] = useState(true);
  const [finishPreset] = useState<BinFinishPreset>('satin_color');
  const [qualityMode, setQualityMode] = useState<QualityMode>('4k');
  const [captureNonce, setCaptureNonce] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('perspectiva');
  const [cameraRequestNonce, setCameraRequestNonce] = useState(0);
  const [dropRequest, setDropRequest] = useState<{ binId: BinId; nonce: number } | null>(
    null
  );
  const [isWaveRunning, setIsWaveRunning] = useState(false);
  const [muted, setMuted] = useState(false);

  const vaivenTimersRef = useRef<Partial<Record<BinId, number>>>({});
  const waveTimersRef = useRef<number[]>([]);
  const openBinsRef = useRef(openBins);
  const lidModeRef = useRef(lidMode);

  useEffect(() => {
    openBinsRef.current = openBins;
  }, [openBins]);

  useEffect(() => {
    lidModeRef.current = lidMode;
  }, [lidMode]);

  const clearWaveTimers = useCallback(() => {
    waveTimersRef.current.forEach((id) => window.clearTimeout(id));
    waveTimersRef.current = [];
    setIsWaveRunning(false);
  }, []);

  const clearVaivenTimer = useCallback((id: BinId) => {
    const existing = vaivenTimersRef.current[id];
    if (existing !== undefined) {
      window.clearTimeout(existing);
      delete vaivenTimersRef.current[id];
    }
  }, []);

  const setBinOpenState = useCallback(
    (id: BinId, nextOpen: boolean) => {
      clearVaivenTimer(id);
      setOpenBins((prev) => {
        if (prev[id] === nextOpen) return prev;
        if (nextOpen) binAudio.playFlapOpen();
        else binAudio.playFlapClose();
        return { ...prev, [id]: nextOpen };
      });

      if (nextOpen && lidModeRef.current === 'vaiven') {
        vaivenTimersRef.current[id] = window.setTimeout(() => {
          setOpenBins((prev) => {
            if (!prev[id]) return prev;
            binAudio.playFlapClose();
            return { ...prev, [id]: false };
          });
          delete vaivenTimersRef.current[id];
        }, 950);
      }
    },
    [clearVaivenTimer]
  );

  const handleToggleBin = useCallback(
    (id: BinId) => {
      setSelectedBinId(id);
      const currentlyOpen = openBinsRef.current[id];
      setBinOpenState(id, !currentlyOpen);
    },
    [setBinOpenState]
  );

  const handleOpenAll = useCallback(() => {
    clearWaveTimers();
    BIN_SPECS.forEach((bin) => clearVaivenTimer(bin.id));
    binAudio.playFlapOpen();
    setOpenBins({
      plastico: true,
      ordinarios: true,
      organicos: true,
      papel: true,
      vidrio: true,
      metal: true,
      peligrosos: true,
    });

    if (lidModeRef.current === 'vaiven') {
      const t = window.setTimeout(() => {
        binAudio.playFlapClose();
        setOpenBins({ ...INITIAL_OPEN_STATE });
      }, 1050);
      waveTimersRef.current.push(t);
    }
  }, [clearVaivenTimer, clearWaveTimers]);

  const handleCloseAll = useCallback(() => {
    clearWaveTimers();
    BIN_SPECS.forEach((bin) => clearVaivenTimer(bin.id));
    binAudio.playFlapClose();
    setOpenBins({ ...INITIAL_OPEN_STATE });
  }, [clearVaivenTimer, clearWaveTimers]);

  const handleRunWave = useCallback(() => {
    clearWaveTimers();
    BIN_SPECS.forEach((bin) => clearVaivenTimer(bin.id));
    setIsWaveRunning(true);

    BIN_SPECS.forEach((bin, idx) => {
      const openDelay = idx * 170;
      const closeDelay = openDelay + 650;

      const tOpen = window.setTimeout(() => {
        setSelectedBinId(bin.id);
        setOpenBins((prev) => {
          if (!prev[bin.id]) binAudio.playFlapOpen();
          return { ...prev, [bin.id]: true };
        });
      }, openDelay);

      const tClose = window.setTimeout(() => {
        setOpenBins((prev) => {
          if (prev[bin.id]) binAudio.playFlapClose();
          return { ...prev, [bin.id]: false };
        });
        if (idx === BIN_SPECS.length - 1) {
          setIsWaveRunning(false);
        }
      }, closeDelay);

      waveTimersRef.current.push(tOpen, tClose);
    });
  }, [clearVaivenTimer, clearWaveTimers]);

  const handleSimulateDrop = useCallback((id: BinId) => {
    setSelectedBinId(id);
    setDropRequest({ binId: id, nonce: Date.now() });
  }, []);

  const handleModelPrediction = useCallback((className: string, confidence: number) => {
    const binId = MODEL_CLASS_TO_BIN[className];
    if (binId && confidence >= MIN_MODEL_CONFIDENCE) handleSimulateDrop(binId);
  }, [handleSimulateDrop]);

  const handleSetCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraRequestNonce((n) => n + 1);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      binAudio.muted = next;
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (/^[1-9]$/.test(e.key) && Number(e.key) <= BIN_SPECS.length) {
        const spec = BIN_SPECS[Number(e.key) - 1];
        if (spec) handleToggleBin(spec.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleBin]);

  useEffect(() => {
    return () => {
      clearWaveTimers();
      BIN_SPECS.forEach((b) => clearVaivenTimer(b.id));
      binAudio.dispose();
    };
  }, [clearVaivenTimer, clearWaveTimers]);

  const openCount = BIN_SPECS.filter((b) => openBins[b.id]).length;

  return (
    <main className="grid h-dvh min-h-[560px] w-full grid-cols-1 grid-rows-[auto_minmax(240px,1fr)_minmax(0,35dvh)] overflow-hidden bg-[#e6dfd6] select-none sm:grid-cols-[minmax(280px,340px)_minmax(0,1fr)] sm:grid-rows-[auto_minmax(0,1fr)]">
      <header className="z-10 col-span-full flex flex-col gap-2 border-b border-slate-900/10 bg-white/85 px-4 py-3 shadow-sm backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">Simulación interactiva 3D</p>
          <h1 className="font-display text-lg font-bold leading-tight tracking-tight text-slate-900 sm:text-xl">Estación de reciclaje</h1>
          <p className="mt-0.5 text-xs text-slate-600">Clasifica un residuo y mira cómo se abre su tacho.</p>
        </div>
        <div className="flex items-center gap-2 self-start text-[11px] font-semibold tabular-nums sm:self-center">
          <span className="rounded-full border border-slate-900/10 bg-white px-3 py-1.5 text-slate-700">{BIN_SPECS.length} tachos</span>
          <span className="rounded-full border border-emerald-900/10 bg-emerald-50 px-3 py-1.5 text-emerald-800">{openCount} abiertos</span>
          <span className="hidden rounded-full bg-slate-100 px-3 py-1.5 text-slate-600 md:inline-flex">Teclas 1–7 para abrir</span>
        </div>
      </header>
      <section className="relative row-start-2 min-h-0 overflow-hidden sm:col-start-2 sm:row-start-2">
      <BinViewport
        openBins={openBins}
        selectedBinId={selectedBinId}
        lidMode={lidMode}
        showStand={showStand}
        finishPreset={finishPreset}
        qualityMode={qualityMode}
        captureNonce={captureNonce}
        cameraPreset={cameraPreset}
        cameraRequestNonce={cameraRequestNonce}
        dropRequest={dropRequest}
        onToggleBin={handleToggleBin}
        onSelectBin={setSelectedBinId}
      />
      </section>

      <aside className="z-10 row-start-3 min-h-0 overflow-hidden border-t border-slate-900/10 bg-[#f7f6f2] p-3 sm:row-start-2 sm:border-r sm:border-t-0 sm:p-4">
      <WasteCards onChoose={handleSimulateDrop} onPrediction={handleModelPrediction} />
      </aside>

    </main>
  );
}
