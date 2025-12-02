import { Link } from 'wouter';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { useBill } from '@/lib/store';
import { Calendar, MapPin, CheckCircle2, Clock, ChevronRight, Loader2, History as HistoryIcon, CreditCard, PiggyBank, Receipt } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Transaction, PaymentBill } from '@shared/schema';

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatMoney(cents: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function getTransactionIcon(type: string) {
  switch (type) {
    case 'bill_created':
      return <Receipt size={18} />;
    case 'bill_paid':
      return <CreditCard size={18} />;
    case 'payment_received':
      return <CheckCircle2 size={18} />;
    case 'pool_contribution':
      return <PiggyBank size={18} />;
    default:
      return <HistoryIcon size={18} />;
  }
}

function getTransactionLabel(type: string): string {
  switch (type) {
    case 'bill_created':
      return 'Cuenta creada';
    case 'bill_paid':
      return 'Pago enviado';
    case 'payment_received':
      return 'Pago recibido';
    case 'pool_contribution':
      return 'Contribucion vaquita';
    default:
      return 'Transaccion';
  }
}

function getTransactionColor(type: string): string {
  switch (type) {
    case 'payment_received':
      return 'text-green-600 bg-green-50';
    case 'bill_paid':
    case 'pool_contribution':
      return 'text-red-600 bg-red-50';
    default:
      return 'text-blue-600 bg-blue-50';
  }
}

function LoggedInHistory() {
  const { data: transactions = [], isLoading: transactionsLoading } = useQuery<Transaction[]>({
    queryKey: ['/api/user/transactions'],
  });

  const { data: bills = [], isLoading: billsLoading } = useQuery<PaymentBill[]>({
    queryKey: ['/api/user/bills'],
  });

  const isLoading = transactionsLoading || billsLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const hasContent = transactions.length > 0 || bills.length > 0;

  if (!hasContent) {
    return (
      <div className="text-center py-12">
        <HistoryIcon size={48} className="mx-auto text-muted-foreground mb-4" />
        <h3 className="font-bold text-lg mb-2">No tienes historial</h3>
        <p className="text-muted-foreground mb-6">
          Tu actividad aparecera aqui cuando dividas cuentas.
        </p>
        <Link href="/scan" className="brutal-btn inline-block" data-testid="link-start-scanning">
          Escanear cuenta
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {transactions.length > 0 && (
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
            Transacciones Recientes
          </h2>
          <div className="space-y-3">
            {transactions.slice(0, 10).map((tx) => (
              <div
                key={tx.id}
                className="brutal-card bg-white p-4 flex items-center gap-4"
                data-testid={`transaction-${tx.id}`}
              >
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center",
                  getTransactionColor(tx.type)
                )}>
                  {getTransactionIcon(tx.type)}
                </div>
                <div className="flex-1">
                  <p className="font-bold">{tx.description || getTransactionLabel(tx.type)}</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Calendar size={12} />
                    {formatDate(tx.createdAt)}
                    {tx.location && (
                      <>
                        <MapPin size={12} />
                        {tx.location}
                      </>
                    )}
                  </p>
                </div>
                <div className="text-right">
                  <p className={cn(
                    "font-bold text-lg",
                    tx.type === 'payment_received' ? 'text-green-600' : 'text-black'
                  )}>
                    {tx.type === 'payment_received' ? '+' : '-'}
                    {formatMoney(tx.amount)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {bills.length > 0 && (
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
            Mis Cuentas
          </h2>
          <div className="space-y-3">
            {bills.slice(0, 10).map((bill) => (
              <Link
                key={bill.id}
                href={`/organizer/${bill.id}`}
                className="brutal-card bg-white p-4 flex items-center justify-between hover:translate-x-1 transition-transform"
                data-testid={`bill-${bill.id}`}
              >
                <div>
                  <p className="font-bold">{bill.title}</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Calendar size={12} />
                    {formatDate(bill.createdAt)}
                    <span>•</span>
                    {bill.beneficiaryName}
                  </p>
                </div>
                <ChevronRight className="text-muted-foreground" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function GuestHistory() {
  const { history } = useBill();

  if (history.length === 0) {
    return (
      <div className="text-center py-12">
        <HistoryIcon size={48} className="mx-auto text-muted-foreground mb-4" />
        <h3 className="font-bold text-lg mb-2">No tienes historial</h3>
        <p className="text-muted-foreground mb-4">
          Inicia sesion para guardar tu historial.
        </p>
        <div className="space-y-3">
          <a href="/api/login" className="brutal-btn block" data-testid="button-login-history">
            Iniciar Sesion
          </a>
          <Link href="/scan" className="brutal-btn-secondary block" data-testid="link-try-scanning">
            Probar sin cuenta
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground text-center bg-yellow-50 border-2 border-yellow-200 rounded-lg p-3">
        Este historial es temporal. Inicia sesion para guardarlo.
      </p>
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
  );
}

export default function History() {
  const { user, isLoading } = useAuth();

  return (
    <div className="flex flex-col h-full pt-6 space-y-6 pb-24">
      <h1 className="text-3xl font-black">Historial</h1>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : user ? (
        <LoggedInHistory />
      ) : (
        <GuestHistory />
      )}
    </div>
  );
}
