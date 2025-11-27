import { Link } from 'wouter';
import { Plus, ArrowRight, History } from 'lucide-react';
import logo from '@assets/generated_images/minimalist_bold_logo_for_grupago_app.png';

export default function Home() {
  return (
    <div className="flex flex-col h-full pt-10">
      <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8">
        
        <div className="relative">
            <div className="absolute -inset-4 bg-accent rounded-full blur-xl opacity-50 animate-pulse"></div>
            <img src={logo} alt="GruPago Logo" className="w-32 h-32 relative z-10 drop-shadow-xl" />
        </div>

        <div className="space-y-2 max-w-[80%]">
          <h1 className="text-4xl font-black text-black leading-none">
            Divide cuentas <span className="text-primary">sin drama</span>.
          </h1>
          <p className="text-muted-foreground text-lg font-medium">
            Escanea, asigna y cobra por WhatsApp en segundos.
          </p>
        </div>

        <div className="w-full space-y-4 pt-8">
          <Link href="/scan">
            <a className="w-full brutal-btn text-lg py-4 flex items-center justify-center gap-2 group">
              <Plus className="group-hover:rotate-90 transition-transform" strokeWidth={3} />
              Nueva Cuenta
            </a>
          </Link>
          
          <button className="w-full brutal-btn-secondary text-lg py-4 flex items-center justify-center gap-2 opacity-60 cursor-not-allowed">
            <History size={20} />
            Historial (Pronto)
          </button>
        </div>
      </div>

      <div className="mt-auto py-6 text-center">
        <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest">
            Hecho en CDMX 🇲🇽
        </p>
      </div>
    </div>
  );
}
