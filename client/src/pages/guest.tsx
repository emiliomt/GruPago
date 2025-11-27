import { useState } from 'react';
import { useBill, MOCK_ITEMS } from '@/lib/store';
import { Check, Copy, CreditCard } from 'lucide-react';
import { Link } from 'wouter';

// This page simulates what a guest sees when they open the link
export default function GuestPage() {
  const [paid, setPaid] = useState(false);
  const [selectedItems] = useState(['2', '3']); // Mock selection
  
  // Mock calculation based on hardcoded selection for demo
  const subtotal = MOCK_ITEMS.filter(i => selectedItems.includes(i.id)).reduce((acc, item) => acc + (item.price * item.quantity / 2), 0); // Assuming split by 2
  const total = subtotal * 1.16 * 1.10; // +Tax +Tip

  const handlePay = () => {
      setPaid(true);
  };

  if (paid) {
      return (
          <div className="min-h-screen bg-green-500 flex flex-col items-center justify-center p-8 text-center border-[12px] border-white">
              <div className="bg-white p-8 rounded-full border-4 border-black shadow-brutal mb-8 animate-bounce">
                  <Check size={64} className="text-black" strokeWidth={4} />
              </div>
              <h1 className="text-5xl font-black text-white mb-4" style={{ textShadow: '4px 4px 0 #000' }}>¡LISTO!</h1>
              <p className="text-xl font-bold text-white mb-8" style={{ textShadow: '2px 2px 0 #000' }}>
                  Le avisamos a Emilio que ya pagaste.
              </p>
              <Link href="/">
                <a className="brutal-btn bg-white text-black text-xl px-8 py-4 w-full">
                    Crear mi propia cuenta
                </a>
              </Link>
          </div>
      )
  }

  return (
    <div className="min-h-screen bg-background p-4 font-sans max-w-md mx-auto border-x-2 border-black min-h-[100dvh]">
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
             <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center border-2 border-black">
                <span className="text-white font-display font-bold text-lg">G</span>
            </div>
            <span className="font-bold text-xl">GruPago</span>
        </div>
        <div className="px-3 py-1 bg-accent border-2 border-black rounded-full text-xs font-bold">
            Invitado
        </div>
      </header>

      <div className="space-y-6">
        <div className="space-y-2">
            <h1 className="text-3xl font-black leading-none">Hola, <span className="text-primary">Mateo</span></h1>
            <p className="text-lg font-medium text-muted-foreground">Esto es lo que te toca de la cena:</p>
        </div>

        <div className="brutal-card p-6 bg-white relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-primary"></div>
            
            <div className="space-y-4 mb-6">
                 {MOCK_ITEMS.filter(i => selectedItems.includes(i.id)).map(item => (
                     <div key={item.id} className="flex justify-between text-sm font-medium border-b border-dashed border-gray-300 pb-2">
                         <span>{item.name} (½)</span>
                         <span>${(item.price * item.quantity / 2).toFixed(2)}</span>
                     </div>
                 ))}
                 <div className="flex justify-between text-sm text-muted-foreground pt-2">
                     <span>Propina (10%)</span>
                     <span>${(subtotal * 0.10).toFixed(2)}</span>
                 </div>
            </div>

            <div className="flex justify-between items-end border-t-2 border-black pt-4">
                <span className="font-bold text-lg">Total a pagar</span>
                <span className="font-display font-black text-4xl">${total.toFixed(2)}</span>
            </div>
        </div>

        <div className="bg-gray-100 p-4 rounded-xl border-2 border-black space-y-3">
            <div className="flex items-center gap-2 text-muted-foreground font-bold text-xs uppercase tracking-wider">
                <CreditCard size={14} /> Datos de pago (SPEI)
            </div>
            <div className="flex justify-between items-center">
                <div>
                    <p className="text-xs font-bold text-gray-500">CLABE (BBVA)</p>
                    <p className="font-mono text-lg font-bold">012 180 0155443322 1</p>
                </div>
                <button className="p-2 hover:bg-gray-200 rounded border border-black">
                    <Copy size={18} />
                </button>
            </div>
             <div className="flex justify-between items-center">
                <div>
                    <p className="text-xs font-bold text-gray-500">Beneficiario</p>
                    <p className="font-bold">Emilio R.</p>
                </div>
            </div>
        </div>

        <button 
            onClick={handlePay}
            className="w-full brutal-btn bg-green-500 text-white text-xl py-5 mt-4 shadow-brutal-lg hover:translate-y-[-4px] hover:shadow-[6px_6px_0px_0px_#000]"
        >
            Ya pagué ${total.toFixed(2)}
        </button>
      </div>
    </div>
  );
}
