import { Link } from 'wouter';
import { useBill } from '@/lib/store';
import { Calendar, MapPin, CheckCircle2, Clock, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function History() {
  const { history } = useBill();

  return (
    <div className="flex flex-col h-full pt-6 space-y-6">
      <h1 className="text-3xl font-black">Historial</h1>

      <div className="space-y-4 pb-24">
        {history.map(bill => (
            <div key={bill.id} className="brutal-card bg-white p-4 flex flex-col gap-3 hover:translate-x-1 transition-transform">
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="font-bold text-xl">{bill.location}</h3>
                        <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium mt-1">
                            <Calendar size={14} /> {bill.date}
                        </div>
                    </div>
                    <div className="text-right">
                        <span className="font-display font-bold text-xl block">${bill.total.toFixed(2)}</span>
                        <span className={cn(
                            "text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1",
                            bill.status === 'settled' ? "text-green-600" : "text-yellow-600"
                        )}>
                            {bill.status === 'settled' ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                            {bill.status === 'settled' ? 'Pagado' : 'Pendiente'}
                        </span>
                    </div>
                </div>
                
                <div className="h-px bg-gray-200 w-full" />
                
                <div className="flex justify-between items-center">
                    <div className="flex -space-x-2">
                        {bill.participants.slice(0, 4).map((p, i) => (
                             <div key={i} className="w-8 h-8 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-[10px] font-bold text-gray-600">
                                {p[0]}
                             </div>
                        ))}
                        {bill.participants.length > 4 && (
                            <div className="w-8 h-8 rounded-full bg-gray-800 border-2 border-white flex items-center justify-center text-[10px] font-bold text-white">
                                +{bill.participants.length - 4}
                            </div>
                        )}
                    </div>
                    <button className="text-sm font-bold hover:underline flex items-center">
                        Ver detalle <ChevronRight size={16} />
                    </button>
                </div>
            </div>
        ))}
      </div>
    </div>
  );
}
