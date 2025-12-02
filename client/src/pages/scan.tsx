import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { Camera, X, Check, Loader2, Upload, RotateCw } from 'lucide-react';
import { useBill } from '@/lib/store';
import receiptImg from '@assets/generated_images/mexican_restaurant_receipt.png';

export default function Scan() {
  const [, setLocation] = useLocation();
  const { setItems } = useBill();
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [extractedItems, setExtractedItems] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [useCameraView, setUseCameraView] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraActive, setCameraActive] = useState(false);

  useEffect(() => {
    if (useCameraView && !scanned) {
      initCamera();
    }
    return () => {
      stopCamera();
    };
  }, [useCameraView, scanned]);

  const initCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (err) {
      setError('No se pudo acceder a la cámara. Usa la opción de cargar imagen.');
      setUseCameraView(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      setCameraActive(false);
    }
  };

  const captureFromCamera = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    try {
      setScanning(true);
      setError(null);

      const context = canvasRef.current.getContext('2d');
      if (!context) throw new Error('Could not get canvas context');

      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0);

      const base64Image = canvasRef.current.toDataURL('image/jpeg');
      await processImage(base64Image);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error capturing image');
      setScanning(false);
    }
  };

  const handleImageCapture = (file: File) => {
    try {
      setScanning(true);
      setError(null);

      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64Image = e.target?.result as string;
        await processImage(base64Image);
      };

      reader.readAsDataURL(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error processing image');
      setScanning(false);
    }
  };

  const processImage = async (base64Image: string) => {
    try {
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Image }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to scan receipt');
      }

      const data = await response.json();
      setExtractedItems(data.items);
      setItems(data.items);
      setScanning(false);
      setScanned(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image');
      setScanning(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageCapture(file);
    }
  };

  const handleDemoScan = async () => {
    try {
      setScanning(true);
      setError(null);

      const response = await fetch(receiptImg);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64Image = e.target?.result as string;
        await processImage(base64Image);
      };

      reader.readAsDataURL(blob);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process demo image');
      setScanning(false);
    }
  };

  if (scanned) {
    return (
      <div className="h-full flex flex-col pt-4">
        <h2 className="text-2xl font-bold mb-6">Confirmar Items</h2>
        
        <div className="flex-1 space-y-3 overflow-y-auto pb-20">
          {extractedItems.length > 0 ? (
            extractedItems.map((item) => (
              <div key={item.id} className="brutal-card p-4 flex justify-between items-center bg-white" data-testid={`item-row-${item.id}`}>
                <div>
                  <div className="font-bold text-lg">{item.quantity}x {item.name}</div>
                  <div className="text-muted-foreground text-sm">Detectado con confianza alta</div>
                </div>
                <div className="font-display font-bold text-xl" data-testid={`price-${item.id}`}>${(item.price * item.quantity).toFixed(2)}</div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">No items extracted</div>
          )}
        </div>

        <div className="sticky bottom-0 py-4 bg-background/80 backdrop-blur-sm space-y-2">
            <button 
                onClick={() => setLocation('/split')}
                className="w-full brutal-btn text-lg py-4 flex items-center justify-center gap-2"
                data-testid="button-confirm-items"
            >
                <Check strokeWidth={3} />
                Todo Correcto
            </button>
            <button 
                onClick={() => {
                  setScanned(false);
                  setExtractedItems([]);
                  setError(null);
                }}
                className="w-full brutal-btn-secondary text-lg py-4 flex items-center justify-center gap-2"
                data-testid="button-rescan"
            >
                Escanear de nuevo
            </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col relative">
      {error && (
        <div className="absolute top-4 left-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded z-20">
          {error}
        </div>
      )}

      <div className="absolute inset-0 bg-black rounded-2xl overflow-hidden border-2 border-black">
        {useCameraView && cameraActive ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
          </>
        ) : (
          <img src={receiptImg} className="w-full h-full object-cover opacity-80" alt="Camera View" />
        )}
        
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="w-64 h-80 border-2 border-white/50 rounded-lg relative">
                <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-primary -mt-1 -ml-1"></div>
                <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-primary -mt-1 -mr-1"></div>
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-primary -mb-1 -ml-1"></div>
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-primary -mb-1 -mr-1"></div>
                
                {scanning && (
                    <div className="absolute inset-x-0 h-1 bg-primary shadow-[0_0_15px_rgba(236,72,153,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>
                )}
            </div>
            <p className="text-white font-bold mt-4 bg-black/50 px-3 py-1 rounded-full backdrop-blur-md">
                {scanning ? 'Analizando ticket...' : 'Apunta al ticket'}
            </p>
        </div>
      </div>

      <div className="mt-auto relative z-10 pb-8 pt-4 flex justify-center items-center gap-4 sm:gap-8">
        <button onClick={() => window.history.back()} className="p-4 bg-white/20 rounded-full text-white backdrop-blur-md border-2 border-white/10 hover:bg-white/30 transition-colors" data-testid="button-close">
            <X />
        </button>
        
        <button 
            onClick={useCameraView ? captureFromCamera : handleDemoScan}
            disabled={scanning || (useCameraView && !cameraActive)}
            className="w-20 h-20 bg-white rounded-full border-4 border-black/20 flex items-center justify-center shadow-lg active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="button-scan-camera"
        >
            {scanning ? (
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            ) : (
              <div className="w-16 h-16 bg-primary rounded-full border-2 border-black"></div>
            )}
        </button>

        <div className="flex gap-4 sm:gap-0">
          <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={scanning}
              className="p-4 bg-white/20 rounded-full text-white backdrop-blur-md border-2 border-white/10 hover:bg-white/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="button-upload"
          >
              <Upload size={24} />
          </button>
          
          {useCameraView && (
            <button 
                onClick={() => setUseCameraView(false)}
                className="p-4 bg-white/20 rounded-full text-white backdrop-blur-md border-2 border-white/10 hover:bg-white/30 transition-colors sm:hidden"
                data-testid="button-hide-camera"
            >
                <RotateCw size={24} />
            </button>
          )}
        </div>
      </div>

      <input 
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        data-testid="input-file"
      />
      
      <style>{`
        @keyframes scan {
            0% { top: 0%; opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { top: 100%; opacity: 0; }
        }
      `}</style>
    </div>
  );
}
