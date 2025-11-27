import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Camera, X, Check, Loader2 } from 'lucide-react';
import { useBill, MOCK_ITEMS } from '@/lib/store';
import receiptImg from '@assets/generated_images/mexican_restaurant_receipt.png';

export default function Scan() {
  const [, setLocation] = useLocation();
  const { setItems } = useBill();
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState(false);

  const handleScan = () => {
    setScanning(true);
    // Simulate OCR delay
    setTimeout(() => {
      setScanning(false);
      setScanned(true);
      setItems(MOCK_ITEMS);
    }, 2500);
  };

  if (scanned) {
    return (
      <div className="h-full flex flex-col pt-4">
        <h2 className="text-2xl font-bold mb-6">Confirmar Items</h2>
        
        <div className="flex-1 space-y-3 overflow-y-auto pb-20">
          {MOCK_ITEMS.map((item) => (
            <div key={item.id} className="brutal-card p-4 flex justify-between items-center bg-white">
              <div>
                <div className="font-bold text-lg">{item.quantity}x {item.name}</div>
                <div className="text-muted-foreground text-sm">Detectado con confianza alta</div>
              </div>
              <div className="font-display font-bold text-xl">${item.price * item.quantity}</div>
            </div>
          ))}
        </div>

        <div className="sticky bottom-0 py-4 bg-background/80 backdrop-blur-sm">
            <button 
                onClick={() => setLocation('/split')}
                className="w-full brutal-btn text-lg py-4 flex items-center justify-center gap-2"
            >
                <Check strokeWidth={3} />
                Todo Correcto
            </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col relative">
      <div className="absolute inset-0 bg-black rounded-2xl overflow-hidden border-2 border-black">
        {/* Camera Viewfinder UI */}
        <img src={receiptImg} className="w-full h-full object-cover opacity-80" alt="Camera View" />
        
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

      <div className="mt-auto relative z-10 pb-8 pt-4 flex justify-center items-center gap-8">
        <button onClick={() => window.history.back()} className="p-4 bg-white/20 rounded-full text-white backdrop-blur-md border-2 border-white/10">
            <X />
        </button>
        
        <button 
            onClick={handleScan}
            disabled={scanning}
            className="w-20 h-20 bg-white rounded-full border-4 border-black/20 flex items-center justify-center shadow-lg active:scale-95 transition-transform"
        >
            <div className="w-16 h-16 bg-primary rounded-full border-2 border-black"></div>
        </button>

        <div className="w-12"></div> {/* Spacer for balance */}
      </div>
      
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
