import { Link } from 'wouter';
import { Plus, History, PiggyBank, User, TrendingUp, TrendingDown, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import logo from '@assets/generated_images/minimalist_bold_logo_for_grupago_app.png';

interface SpendingSummary {
  totalSpent: number;
  totalReceived: number;
  thisMonth: {
    spent: number;
    received: number;
  };
}

function LoggedOutHome() {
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
          <a href="/api/login" className="w-full brutal-btn text-lg py-4 flex items-center justify-center gap-2 group" data-testid="button-login-home">
            Iniciar Sesion
          </a>

          <Link href="/scan" className="w-full brutal-btn-secondary text-lg py-4 flex items-center justify-center gap-2" data-testid="link-try-guest">
            <Plus strokeWidth={3} />
            Probar sin cuenta
          </Link>
        </div>
      </div>

      <div className="mt-auto py-6 text-center">
        <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest">
          Hecho en Mexico
        </p>
      </div>
    </div>
  );
}

function LoggedInHome() {
  const { user } = useAuth();
  
  const { data: summary, isLoading: summaryLoading } = useQuery<SpendingSummary>({
    queryKey: ['/api/user/summary'],
    enabled: !!user,
  });

  const firstName = user?.firstName || user?.email?.split('@')[0] || 'Usuario';
  const monthSpent = summary?.thisMonth?.spent || 0;
  const monthReceived = summary?.thisMonth?.received || 0;

  const formatMoney = (cents: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(cents / 100);
  };

  return (
    <div className="flex flex-col h-full pt-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black" data-testid="text-greeting">
            Hola, {firstName}
          </h1>
          <p className="text-muted-foreground font-medium">Bienvenido de vuelta</p>
        </div>
        <Link href="/profile" className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center border-2 border-black shadow-brutal-sm hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" data-testid="link-profile">
          {user?.profileImageUrl ? (
            <img src={user.profileImageUrl} alt="Profile" className="w-full h-full rounded-full object-cover" />
          ) : (
            <User size={24} />
          )}
        </Link>
      </div>

      <div className="brutal-card bg-gradient-to-br from-primary/10 to-accent/20 p-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Este mes</h2>
        {summaryLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-xl p-4 border-2 border-black shadow-brutal-sm">
              <div className="flex items-center gap-2 text-red-500 mb-1">
                <TrendingUp size={16} />
                <span className="text-xs font-bold uppercase">Gastado</span>
              </div>
              <p className="text-2xl font-black" data-testid="text-month-spent">
                {formatMoney(monthSpent)}
              </p>
            </div>
            <div className="bg-white rounded-xl p-4 border-2 border-black shadow-brutal-sm">
              <div className="flex items-center gap-2 text-green-500 mb-1">
                <TrendingDown size={16} />
                <span className="text-xs font-bold uppercase">Cobrado</span>
              </div>
              <p className="text-2xl font-black" data-testid="text-month-received">
                {formatMoney(monthReceived)}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Acciones Rapidas</h2>
        
        <Link href="/scan" className="w-full brutal-btn text-lg py-4 flex items-center justify-center gap-2 group" data-testid="link-new-bill">
          <Plus className="group-hover:rotate-90 transition-transform" strokeWidth={3} />
          Nueva Cuenta
        </Link>

        <div className="grid grid-cols-2 gap-3">
          <Link href="/pools" className="brutal-btn-secondary py-4 flex flex-col items-center justify-center gap-1 text-sm hover:bg-accent/20" data-testid="link-pools">
            <PiggyBank size={24} className="text-primary" />
            <span>Pools / Vaquita</span>
          </Link>
          
          <Link href="/history" className="brutal-btn-secondary py-4 flex flex-col items-center justify-center gap-1 text-sm hover:bg-accent/20" data-testid="link-history">
            <History size={24} className="text-black" />
            <span>Historial</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link href="/groups" className="brutal-btn-secondary py-3 flex items-center justify-center gap-2 text-sm" data-testid="link-groups">
            Mis Grupos
          </Link>
          
          <Link href="/profile" className="brutal-btn-secondary py-3 flex items-center justify-center gap-2 text-sm" data-testid="link-profile-settings">
            Mi Perfil
          </Link>
        </div>
      </div>

      <div className="mt-auto py-6 text-center">
        <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest">
          Hecho en Mexico
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return user ? <LoggedInHome /> : <LoggedOutHome />;
}
