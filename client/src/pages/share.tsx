import { useBill } from '@/lib/store';
import { Copy, Share, CheckCheck, ExternalLink } from 'lucide-react';
import { Link } from 'wouter';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export default function SharePage() {
  const { items, participants, tax, tip } = useBill();
  const [copied, setCopied] = useState<string | null>(null);

  const calculateTotalForUser = (userId: string) => {
    let subtotal = 0;
    items.forEach(item => {
      if (item.assignedTo.includes(userId)) {
        subtotal += (item.price * item.quantity) / item.assignedTo.length;
      }
    });
    const userTax = subtotal * tax;
    const userTip = subtotal * (tip / 100);
    return { subtotal, total: subtotal + userTax + userTip };
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleWhatsApp = (participantName: string, amount: number, paymentLinkId: string) => {
      const text = `Hola ${participantName}, te toca pagar $${amount.toFixed(2)} de la cena. Paga aquí: ${window.location.origin}/p/${paymentLinkId}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="flex flex-col h-full space-y-6 pt-2">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-black">Resumen Final</h2>
        <p className="text-muted-foreground font-medium">Comparte el link para que paguen.</p>
      </div>

      <div className="space-y-4 pb-24">
        {participants.map(p => {
          const { total } = calculateTotalForUser(p.id);
          if (total === 0 && !p.isHost) return null; // Skip if they owe nothing

          return (
            <div key={p.id} className="brutal-card bg-white overflow-hidden">
              <div className={cn("p-4 border-b-2 border-black flex justify-between items-center", p.isPaid ? "bg-green-100" : "")}>
                <div className="flex items-center gap-3">
                  <div className={cn("w-3 h-3 rounded-full border border-black", p.isPaid ? "bg-green-500" : "bg-yellow-400 animate-pulse")}></div>
                  <span className="font-bold text-lg">{p.name} {p.isHost && '(Tú)'}</span>
                </div>
                <span className="font-display font-bold text-xl">${total.toFixed(2)}</span>
              </div>
              
              {!p.isHost && p.paymentLinkId && (
                  <div className="p-3 bg-gray-50 flex gap-2">
                    <button 
                        onClick={() => handleWhatsApp(p.name, total, p.paymentLinkId!)}
                        className="flex-1 bg-[#25D366] text-white font-bold py-2 px-4 rounded-lg border-2 border-black shadow-brutal-sm active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2 text-sm"
                    >
                        <Share size={16} /> WhatsApp
                    </button>
                    <button 
                        onClick={() => handleCopy(`${window.location.origin}/p/${p.paymentLinkId}`, p.id)}
                        className="bg-white text-black font-bold py-2 px-4 rounded-lg border-2 border-black shadow-brutal-sm active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center"
                    >
                        {copied === p.id ? <CheckCheck size={18} className="text-green-600"/> : <Copy size={18} />}
                    </button>
                     {/* Simulator Button for Demo */}
                    <Link href={`/p/${p.paymentLinkId}`}>
                        <a className="bg-black text-white font-bold py-2 px-4 rounded-lg border-2 border-black shadow-brutal-sm active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center" title="Simular Vista Invitado">
                             <ExternalLink size={18} />
                        </a>
                    </Link>
                  </div>
              )}
              {!p.isHost && !p.paymentLinkId && (
                   <div className="p-3 bg-gray-50 text-xs text-center text-muted-foreground font-bold uppercase">
                        Cargando link de pago...
                   </div>
              )}
              {p.isHost && (
                   <div className="p-3 bg-gray-50 text-xs text-center text-muted-foreground font-bold uppercase">
                        Recibes los pagos
                   </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
