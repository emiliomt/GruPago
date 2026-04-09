import { useState } from 'react';
import { useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { ShoppingBag, ShoppingCart, Check, Loader2, ArrowLeft } from 'lucide-react';

export default function Storefront() {
  // NOTE: In production, use a human-readable slug instead of the raw Stripe account ID in the URL
  const [, params] = useRoute('/storefront/:accountId');
  const accountId = params?.accountId || '';

  const [buyingProductId, setBuyingProductId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState('');

  const searchParams = new URLSearchParams(window.location.search);
  const purchaseSuccess = searchParams.get('success') === 'true';
  const purchaseCancelled = searchParams.get('cancelled') === 'true';

  const { data: products = [], isLoading, error } = useQuery<any[]>({
    queryKey: [`/api/storefront/${accountId}/products`],
    enabled: !!accountId,
  });

  const handleBuy = async (product: any) => {
    const price = product.default_price;
    if (!price?.id) return;

    setBuyingProductId(product.id);
    try {
      const res = await fetch(`/api/storefront/${accountId}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: price.id,
          unitAmount: price.unit_amount,
        }),
      });

      if (!res.ok) throw new Error('Failed to create checkout');
      const { url } = await res.json();
      // Redirect to Stripe Checkout (hosted checkout via direct charge)
      window.location.href = url;
    } catch (err) {
      console.error('Checkout error:', err);
      alert('No se pudo iniciar el pago. Intenta de nuevo.');
    } finally {
      setBuyingProductId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => window.history.back()}
            className="p-2 border-2 border-black rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Volver"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-black flex items-center gap-2">
              <ShoppingBag size={28} /> Tienda
            </h1>
            <p className="text-muted-foreground text-sm">Selecciona un producto para comprar</p>
          </div>
        </div>

        {purchaseSuccess && (
          <div className="flex items-center gap-3 p-4 bg-green-50 border-2 border-green-400 rounded-xl" data-testid="text-purchase-success">
            <Check size={24} className="text-green-600 shrink-0" />
            <div>
              <p className="font-bold text-green-700">¡Compra exitosa!</p>
              <p className="text-sm text-green-600">Tu pago fue procesado correctamente.</p>
            </div>
          </div>
        )}

        {purchaseCancelled && (
          <div className="p-4 bg-yellow-50 border-2 border-yellow-400 rounded-xl" data-testid="text-purchase-cancelled">
            <p className="font-bold text-yellow-700">Compra cancelada</p>
            <p className="text-sm text-yellow-600">Puedes intentarlo de nuevo cuando gustes.</p>
          </div>
        )}

        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 size={32} className="animate-spin text-muted-foreground" />
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 border-2 border-red-400 rounded-xl">
            <p className="font-bold text-red-700">Error al cargar productos</p>
            <p className="text-sm text-red-600">No se encontró esta tienda.</p>
          </div>
        )}

        {!isLoading && !error && products.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <ShoppingBag size={48} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg font-bold">Esta tienda no tiene productos aún.</p>
          </div>
        )}

        <div className="grid gap-4">
          {products.map((product: any) => {
            const price = product.default_price;
            const amount = price?.unit_amount ? price.unit_amount / 100 : null;
            const currency = price?.currency?.toUpperCase() || 'MXN';
            const isBuying = buyingProductId === product.id;

            return (
              <div
                key={product.id}
                className="bg-white border-2 border-black rounded-xl overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                data-testid={`storefront-product-${product.id}`}
              >
                <div className="p-5 flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h2 className="text-xl font-black truncate">{product.name}</h2>
                    {product.description && (
                      <p className="text-muted-foreground text-sm mt-1">{product.description}</p>
                    )}
                    {amount !== null && (
                      <p className="text-2xl font-black mt-3">
                        {amount.toLocaleString('es-MX', { style: 'currency', currency: currency.toLowerCase() === 'mxn' ? 'MXN' : currency })}
                        <span className="text-sm font-normal text-muted-foreground ml-1">{currency}</span>
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleBuy(product)}
                    disabled={isBuying || !price?.id}
                    className="shrink-0 flex items-center gap-2 px-5 py-3 bg-black text-white font-bold rounded-lg border-2 border-black hover:bg-gray-900 active:translate-y-0.5 transition-all disabled:opacity-50"
                    data-testid={`button-buy-${product.id}`}
                  >
                    {isBuying ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <ShoppingCart size={18} />
                    )}
                    {isBuying ? 'Procesando...' : 'Comprar'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground pt-4">
          Pagos procesados de forma segura por Stripe
        </p>
      </div>
    </div>
  );
}
