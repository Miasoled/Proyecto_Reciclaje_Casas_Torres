import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ArrowDownToLine, Camera, CameraOff, ImagePlus, LoaderCircle } from 'lucide-react';
import { BIN_SPECS, MIN_MODEL_CONFIDENCE, MODEL_CLASS_TO_BIN, type BinId } from '../data/bins';

const WASTE_CARDS: Array<{ name: string; example: string; icon: string; binId: BinId }> = [
  { name: 'Botella', example: 'Plástico', icon: '🧴', binId: 'plastico' },
  { name: 'Manzana', example: 'Orgánicos', icon: '🍎', binId: 'organicos' },
  { name: 'Caja', example: 'Papel y cartón', icon: '📦', binId: 'papel' },
  { name: 'Hoja', example: 'Papel', icon: '📄', binId: 'papel' },
  { name: 'Frasco', example: 'Vidrio', icon: '🫙', binId: 'vidrio' },
  { name: 'Lata', example: 'Metal', icon: '🥫', binId: 'metal' },
  { name: 'Pila', example: 'Peligrosos', icon: '🔋', binId: 'peligrosos' },
  { name: 'Envoltura', example: 'Ordinarios', icon: '🧻', binId: 'ordinarios' },
];

interface Classification {
  class_name: string;
  confidence: number;
}

interface WasteCardsProps {
  onChoose: (binId: BinId) => void;
  onPrediction: (className: string, confidence: number) => void;
}

const CLASS_LABELS: Record<string, string> = {
  cardboard: 'Cartón', glass: 'Vidrio', metal: 'Metal', paper: 'Papel',
  plastic: 'Plástico', trash: 'Basura general',
};

export default function WasteCards({ onChoose, onPrediction }: WasteCardsProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameBusyRef = useRef(false);
  const stablePredictionRef = useRef<{ name: string; count: number } | null>(null);
  const activatedClassRef = useRef<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  const [classification, setClassification] = useState<Classification | null>(null);

  const classify = useCallback(async (image: Blob) => {
    const formData = new FormData();
    formData.append('image', image, 'camera-frame.jpg');
    const response = await fetch('/api/classify', { method: 'POST', body: formData });
    let payload: { error?: string } & Partial<Classification>;
    try {
      payload = await response.json();
    } catch {
      throw new Error('No se pudo conectar con el modelo. Inicia el servicio de Python.');
    }
    if (!response.ok) throw new Error(payload.error ?? 'No se pudo analizar la imagen.');
    return payload as Classification;
  }, []);

  const startCamera = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('El navegador no permite cámara aquí. Usa localhost o abre la app por HTTPS.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      stablePredictionRef.current = null;
      activatedClassRef.current = null;
      setClassification(null);
      setFileName('');
      setCameraActive(true);
    } catch (cause) {
      const errorName = cause instanceof DOMException ? cause.name : '';
      setError(errorName === 'NotAllowedError'
        ? 'Da permiso para usar la cámara en el navegador y vuelve a intentarlo.'
        : 'No se pudo iniciar la cámara. Comprueba que esté conectada y no la use otra app.');
    }
  };

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
    frameBusyRef.current = false;
    stablePredictionRef.current = null;
    activatedClassRef.current = null;
  }, []);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    const analyzeFrame = async () => {
      const video = videoRef.current;
      if (cancelled || frameBusyRef.current || !context || !video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      frameBusyRef.current = true;
      try {
        const scale = Math.min(1, 640 / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const frame = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
        if (!frame || cancelled) return;
        const result = await classify(frame);
        if (cancelled) return;
        setClassification(result);
        const confident = result.confidence >= MIN_MODEL_CONFIDENCE;
        if (!confident) {
          stablePredictionRef.current = null;
          activatedClassRef.current = null;
          return;
        }
        const previous = stablePredictionRef.current;
        const count = previous?.name === result.class_name ? previous.count + 1 : 1;
        stablePredictionRef.current = { name: result.class_name, count };
        if (count >= 3 && activatedClassRef.current !== result.class_name) {
          onPrediction(result.class_name, result.confidence);
          activatedClassRef.current = result.class_name;
        }
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Error al analizar el cuadro de cámara.');
          stopCamera();
        }
      } finally {
        frameBusyRef.current = false;
      }
    };

    const interval = window.setInterval(analyzeFrame, 1100);
    void analyzeFrame();
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [cameraActive, classify, onPrediction, stopCamera]);

  const classifyImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    setLoading(true);
    setError('');
    setClassification(null);
    setFileName(file.name);
    try {
      const result = await classify(file);
      setClassification(result);
      onPrediction(result.class_name, result.confidence);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo conectar con el modelo.');
    } finally {
      setLoading(false);
    }
  };

  const mappedBinId = classification ? MODEL_CLASS_TO_BIN[classification.class_name] : undefined;
  const resultMessage = classification && classification.confidence < MIN_MODEL_CONFIDENCE
    ? 'Confianza baja: centra el objeto y mejora la iluminación.'
    : classification && mappedBinId
      ? `Detectado: tacho de ${BIN_SPECS.find((bin) => bin.id === mappedBinId)?.shortLabel}.`
      : classification
        ? 'El modelo reconoce esta categoría, pero no existe un tacho asignado.'
        : '';

  return (
    <section className="relative mx-auto h-full max-h-full w-full max-w-[420px] overflow-y-auto rounded-2xl border border-slate-900/10 bg-white/95 p-3 shadow-[0_12px_32px_rgba(15,23,42,0.10)] sm:max-w-none sm:p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Clasifica y recicla</h2>
          <p className="text-[11px] text-slate-500">Muestra un residuo a la cámara o elige un ejemplo</p>
        </div>
        <ArrowDownToLine className="h-4 w-4 text-slate-500" aria-hidden="true" />
      </div>

      <video ref={videoRef} className={`${cameraActive ? 'block' : 'hidden'} mb-2.5 aspect-video w-full rounded-xl bg-slate-950 object-cover`} autoPlay muted playsInline aria-label="Vista en vivo de la cámara" />
      <div className="mb-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={cameraActive ? stopCamera : startCamera} className={`flex min-h-10 items-center justify-center gap-2 rounded-xl px-2 py-2 text-xs font-semibold text-white transition ${cameraActive ? 'bg-rose-700 hover:bg-rose-600' : 'bg-slate-900 hover:bg-slate-700'}`}>
          {cameraActive ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
          {cameraActive ? 'Detener cámara' : 'Iniciar cámara'}
        </button>
        <button type="button" onClick={() => inputRef.current?.click()} disabled={loading || cameraActive} className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-900/10 bg-slate-100 px-2 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-200 disabled:opacity-50">
          {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          {loading ? 'Analizando…' : 'Elegir foto'}
        </button>
      </div>
      <input ref={inputRef} className="hidden" type="file" accept="image/*" onChange={classifyImage} />
      {cameraActive && <p className="mb-2 text-center text-[10px] text-slate-500">Centra un residuo y mantenlo quieto un instante</p>}

      {classification && (
        <div className={`mb-2.5 rounded-xl border px-3 py-2 text-xs ${classification.confidence >= MIN_MODEL_CONFIDENCE ? 'border-emerald-900/10 bg-emerald-50 text-emerald-950' : 'border-amber-900/10 bg-amber-50 text-amber-950'}`} role="status">
          <span className="font-bold">{CLASS_LABELS[classification.class_name] ?? classification.class_name}</span>
          <span className="ml-1.5">· {(classification.confidence * 100).toFixed(1)}% de confianza</span>
          <span className="mt-0.5 block text-[10px]">{cameraActive && classification.confidence >= MIN_MODEL_CONFIDENCE ? 'Confirmando detección estable…' : resultMessage}</span>
          {fileName && <span className="mt-0.5 block text-[10px] opacity-75">{fileName}</span>}
        </div>
      )}
      {error && <p className="mb-2.5 rounded-lg bg-red-50 px-2.5 py-2 text-[11px] text-red-700" role="alert">{error}</p>}

      <div className="grid grid-cols-2 gap-1.5">
        {WASTE_CARDS.map((item) => {
          const bin = BIN_SPECS.find((spec) => spec.id === item.binId)!;
          return (
            <button key={item.name} type="button" onClick={() => onChoose(item.binId)} className="group flex min-h-[3.6rem] items-center gap-2 rounded-xl border border-slate-900/8 bg-slate-50/80 px-2 py-1.5 text-left transition hover:-translate-y-0.5 hover:border-slate-900/20 hover:bg-white hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900" title={`Depositar ${item.name.toLowerCase()} en ${bin.shortLabel}`}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-xl shadow-sm" aria-hidden="true">{item.icon}</span>
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-bold text-slate-800">{item.name}</span>
                <span className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: bin.colorHex }} />
                  <span className="truncate">{item.example}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
