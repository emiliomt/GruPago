import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { User, CreditCard, Phone, Percent, Users, ChevronRight, LogOut, Trash2, Check, Loader2, Building2, LinkIcon, ShoppingBag, Plus, ExternalLink } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { User as UserType, UserPaymentMethod } from '@shared/schema';

export default function Profile() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [productForm, setProductForm] = useState({ name: '', description: '', priceInCents: '' });
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    defaultTipPercent: 10,
    preferredPaymentMethod: 'card',
    typicalGroupSize: 4,
    clabe: '',
    bankName: '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        defaultTipPercent: user.defaultTipPercent || 10,
        preferredPaymentMethod: user.preferredPaymentMethod || 'card',
        typicalGroupSize: user.typicalGroupSize || 4,
        clabe: user.clabe || '',
        bankName: user.bankName || '',
      });
    }
  }, [user]);

  // Handle return from Stripe Connect onboarding redirect
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('connect') === 'complete') {
      queryClient.invalidateQueries({ queryKey: ['/api/stripe/connect/status'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      toast({ title: 'Stripe Connect', description: 'Configuración de cuenta actualizada.' });
      window.history.replaceState({}, '', '/profile');
    }
  }, []);

  const { data: paymentMethods = [] } = useQuery<UserPaymentMethod[]>({
    queryKey: ['/api/user/payment-methods'],
    enabled: !!user,
  });

  const { data: connectStatus } = useQuery<{ connected: boolean; onboarded: boolean; accountId?: string; readyToProcessPayments?: boolean; requirementsStatus?: string }>({
    queryKey: ['/api/stripe/connect/status'],
    enabled: !!user,
  });

  // Fetch products from connected account
  const { data: products = [], isLoading: productsLoading } = useQuery<any[]>({
    queryKey: ['/api/stripe/connect/products'],
    enabled: !!connectStatus?.accountId,
  });

  const updateProfile = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update profile');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      setIsEditing(false);
      toast({ title: 'Perfil actualizado', description: 'Tus cambios han sido guardados.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'No se pudo guardar el perfil.', variant: 'destructive' });
    },
  });

  const deletePaymentMethod = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/user/payment-methods/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/payment-methods'] });
      toast({ title: 'Método eliminado' });
    },
  });

  const setDefaultMethod = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/user/payment-methods/${id}/default`, { method: 'PUT' });
      if (!res.ok) throw new Error('Failed to set default');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/payment-methods'] });
      toast({ title: 'Método predeterminado actualizado' });
    },
  });

  // Connect Stripe account — redirects to Stripe V2 Account Link onboarding
  const connectStripe = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/stripe/connect/onboard', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        const err: any = new Error(data.error || 'Failed to start onboarding');
        err.code = data.code;
        throw err;
      }
      return data;
    },
    onSuccess: (data) => {
      // Redirect user to Stripe's hosted onboarding page
      window.location.href = data.url;
    },
    onError: (error: any) => {
      if (error?.code === 'CONNECT_NOT_ENABLED') {
        toast({ title: 'Stripe Connect no habilitado', description: 'Activa Connect en el panel de Stripe para continuar.', variant: 'destructive' });
      } else {
        toast({ title: 'Error', description: error.message || 'No se pudo iniciar la conexión con Stripe.', variant: 'destructive' });
      }
    },
  });

  // Create product on connected account
  const createProduct = useMutation({
    mutationFn: async (form: { name: string; description: string; priceInCents: string }) => {
      const res = await fetch('/api/stripe/connect/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          priceInCents: Math.round(parseFloat(form.priceInCents) * 100),
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to create product');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/stripe/connect/products'] });
      setShowAddProduct(false);
      setProductForm({ name: '', description: '', priceInCents: '' });
      toast({ title: 'Producto creado', description: 'El producto se añadió a tu tienda.' });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  // Archive (soft-delete) a product on the connected account
  const deleteProduct = useMutation({
    mutationFn: async (productId: string) => {
      const res = await fetch(`/api/stripe/connect/products/${productId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete product');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/stripe/connect/products'] });
      toast({ title: 'Producto eliminado' });
    },
  });

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-full space-y-4">
        <h2 className="text-2xl font-bold">Inicia sesión</h2>
        <p className="text-muted-foreground">Necesitas una cuenta para ver tu perfil.</p>
        <a href="/api/login" className="brutal-btn" data-testid="button-login">
          Iniciar Sesión
        </a>
      </div>
    );
  }

  const handleSave = () => {
    updateProfile.mutate(formData);
  };

  const getInitials = () => {
    const first = user.firstName?.[0] || user.email?.[0] || 'U';
    const last = user.lastName?.[0] || '';
    return `${first}${last}`.toUpperCase();
  };

  return (
    <div className="flex flex-col h-full pt-6 space-y-6 pb-24">
      <h1 className="text-3xl font-black">Mi Perfil</h1>

      <div className="brutal-card bg-white p-5">
        <div className="flex items-center gap-4">
          <Avatar className="w-20 h-20 border-2 border-black">
            <AvatarImage src={user.profileImageUrl || undefined} className="object-cover" />
            <AvatarFallback className="bg-primary text-white text-2xl font-bold">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <h2 className="text-xl font-bold" data-testid="text-user-name">
              {user.firstName || user.email?.split('@')[0] || 'Usuario'}
              {user.lastName && ` ${user.lastName}`}
            </h2>
            <p className="text-muted-foreground text-sm" data-testid="text-user-email">{user.email}</p>
          </div>
        </div>
      </div>

      <div className="brutal-card bg-white overflow-hidden">
        <div className="p-4 border-b-2 border-black flex justify-between items-center">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <User size={20} /> Información Personal
          </h3>
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="text-primary font-bold text-sm hover:underline"
              data-testid="button-edit-profile"
            >
              Editar
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setIsEditing(false)}
                className="text-muted-foreground font-bold text-sm hover:underline"
                data-testid="button-cancel-edit"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                className="text-primary font-bold text-sm hover:underline flex items-center gap-1"
                disabled={updateProfile.isPending}
                data-testid="button-save-profile"
              >
                {updateProfile.isPending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                Guardar
              </button>
            </div>
          )}
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase text-muted-foreground">Nombre</label>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="w-full p-2 border-2 border-black rounded-lg font-medium"
                  data-testid="input-first-name"
                />
              ) : (
                <p className="font-medium" data-testid="text-first-name">{user.firstName || '-'}</p>
              )}
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-muted-foreground">Apellido</label>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  className="w-full p-2 border-2 border-black rounded-lg font-medium"
                  data-testid="input-last-name"
                />
              ) : (
                <p className="font-medium" data-testid="text-last-name">{user.lastName || '-'}</p>
              )}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-1">
              <Phone size={12} /> Teléfono
            </label>
            {isEditing ? (
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+52 55 1234 5678"
                className="w-full p-2 border-2 border-black rounded-lg font-medium"
                data-testid="input-phone"
              />
            ) : (
              <p className="font-medium" data-testid="text-phone">{user.phone || 'No configurado'}</p>
            )}
          </div>
        </div>
      </div>

      <div className="brutal-card bg-white overflow-hidden">
        <div className="p-4 border-b-2 border-black">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Building2 size={20} /> Datos Bancarios (SPEI)
          </h3>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-sm text-muted-foreground">
            Configura tu CLABE para que los participantes puedan transferirte por SPEI.
          </p>
          <div>
            <label className="text-xs font-bold uppercase text-muted-foreground">CLABE</label>
            {isEditing ? (
              <input
                type="text"
                value={formData.clabe}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').substring(0, 18);
                  setFormData({ ...formData, clabe: val });
                }}
                placeholder="18 digits"
                maxLength={18}
                className="w-full p-2 border-2 border-black rounded-lg font-mono font-medium"
                data-testid="input-clabe"
              />
            ) : (
              <p className="font-mono font-medium" data-testid="text-clabe">
                {user.clabe || 'No configurado'}
              </p>
            )}
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-muted-foreground">Banco</label>
            {isEditing ? (
              <input
                type="text"
                value={formData.bankName}
                onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                placeholder="e.g. BBVA, Banorte, HSBC"
                className="w-full p-2 border-2 border-black rounded-lg font-medium"
                data-testid="input-bank-name"
              />
            ) : (
              <p className="font-medium" data-testid="text-bank-name">
                {user.bankName || 'No configurado'}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="brutal-card bg-white overflow-hidden">
        <div className="p-4 border-b-2 border-black">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Percent size={20} /> Preferencias
          </h3>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="text-xs font-bold uppercase text-muted-foreground">Propina por defecto</label>
            {isEditing ? (
              <div className="flex gap-2 mt-1">
                {[0, 10, 15, 20].map((tip) => (
                  <button
                    key={tip}
                    onClick={() => setFormData({ ...formData, defaultTipPercent: tip })}
                    className={cn(
                      "px-4 py-2 border-2 border-black rounded-lg font-bold transition-colors",
                      formData.defaultTipPercent === tip
                        ? "bg-primary text-white"
                        : "bg-white hover:bg-gray-100"
                    )}
                    data-testid={`button-tip-${tip}`}
                  >
                    {tip}%
                  </button>
                ))}
              </div>
            ) : (
              <p className="font-medium" data-testid="text-default-tip">{user.defaultTipPercent || 10}%</p>
            )}
          </div>

          <div>
            <label className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-1">
              <Users size={12} /> Tamaño típico de grupo
            </label>
            {isEditing ? (
              <input
                type="number"
                min="1"
                max="20"
                value={formData.typicalGroupSize}
                onChange={(e) => setFormData({ ...formData, typicalGroupSize: parseInt(e.target.value) || 4 })}
                className="w-full p-2 border-2 border-black rounded-lg font-medium"
                data-testid="input-group-size"
              />
            ) : (
              <p className="font-medium" data-testid="text-group-size">{user.typicalGroupSize || 4} personas</p>
            )}
          </div>

          <div>
            <label className="text-xs font-bold uppercase text-muted-foreground">Método de pago preferido</label>
            {isEditing ? (
              <div className="flex gap-2 mt-1">
                <button
                  onClick={() => setFormData({ ...formData, preferredPaymentMethod: 'card' })}
                  className={cn(
                    "flex-1 px-4 py-2 border-2 border-black rounded-lg font-bold transition-colors flex items-center justify-center gap-2",
                    formData.preferredPaymentMethod === 'card'
                      ? "bg-primary text-white"
                      : "bg-white hover:bg-gray-100"
                  )}
                  data-testid="button-prefer-card"
                >
                  <CreditCard size={16} /> Tarjeta
                </button>
                <button
                  onClick={() => setFormData({ ...formData, preferredPaymentMethod: 'spei' })}
                  className={cn(
                    "flex-1 px-4 py-2 border-2 border-black rounded-lg font-bold transition-colors",
                    formData.preferredPaymentMethod === 'spei'
                      ? "bg-primary text-white"
                      : "bg-white hover:bg-gray-100"
                  )}
                  data-testid="button-prefer-spei"
                >
                  SPEI
                </button>
              </div>
            ) : (
              <p className="font-medium capitalize" data-testid="text-preferred-payment">
                {user.preferredPaymentMethod === 'card' ? 'Tarjeta' : 'SPEI'}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="brutal-card bg-white overflow-hidden">
        <div className="p-4 border-b-2 border-black flex justify-between items-center">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <CreditCard size={20} /> Métodos de Pago
          </h3>
        </div>

        <div className="divide-y-2 divide-gray-200">
          {paymentMethods.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              <p>No tienes métodos de pago guardados.</p>
              <p className="text-sm mt-1">Los métodos se guardan automáticamente al pagar.</p>
            </div>
          ) : (
            paymentMethods.map((method) => (
              <div key={method.id} className="p-4 flex items-center justify-between" data-testid={`payment-method-${method.id}`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-black">
                    <CreditCard size={20} />
                  </div>
                  <div>
                    <p className="font-bold capitalize">{method.brand} •••• {method.last4}</p>
                    {method.isDefault && (
                      <span className="text-xs text-primary font-bold">Predeterminado</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  {!method.isDefault && (
                    <button
                      onClick={() => setDefaultMethod.mutate(method.id)}
                      className="text-primary p-2 hover:bg-primary/10 rounded-lg"
                      data-testid={`button-set-default-${method.id}`}
                    >
                      <Check size={18} />
                    </button>
                  )}
                  <button
                    onClick={() => deletePaymentMethod.mutate(method.id)}
                    className="text-red-500 p-2 hover:bg-red-50 rounded-lg"
                    data-testid={`button-delete-method-${method.id}`}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Stripe Connect — onboards user to accept card payments via Stripe V2 Account Links */}
      <div className="brutal-card bg-white overflow-hidden">
        <div className="p-4 border-b-2 border-black">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <LinkIcon size={20} /> Stripe Connect (Recibir Pagos)
          </h3>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-sm text-muted-foreground">
            Conecta tu cuenta para recibir pagos con tarjeta directamente de tus participantes.
          </p>

          {connectStatus?.onboarded ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200" data-testid="text-connect-status">
                <Check size={20} className="text-green-600" />
                <span className="font-bold text-green-700">Cuenta conectada y activa</span>
              </div>
              {connectStatus.accountId && (
                <a
                  href={`/storefront/${connectStatus.accountId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full brutal-btn py-3 flex items-center justify-center gap-2 bg-white"
                  data-testid="link-storefront"
                >
                  <ExternalLink size={16} /> Ver mi tienda
                </a>
              )}
            </div>
          ) : connectStatus?.connected ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-3 bg-yellow-50 rounded-lg border border-yellow-200" data-testid="text-connect-status">
                <Loader2 size={20} className="text-yellow-600" />
                <span className="font-bold text-yellow-700">Configuración pendiente</span>
              </div>
              <button
                onClick={() => connectStripe.mutate()}
                disabled={connectStripe.isPending}
                className="w-full brutal-btn py-3 flex items-center justify-center gap-2"
                data-testid="button-connect-stripe"
              >
                {connectStripe.isPending ? <Loader2 size={16} className="animate-spin" /> : <LinkIcon size={16} />}
                Completar configuración
              </button>
            </div>
          ) : (
            <button
              onClick={() => connectStripe.mutate()}
              disabled={connectStripe.isPending}
              className="w-full brutal-btn py-3 flex items-center justify-center gap-2"
              data-testid="button-connect-stripe"
            >
              {connectStripe.isPending ? <Loader2 size={16} className="animate-spin" /> : <LinkIcon size={16} />}
              Conectar cuenta de Stripe
            </button>
          )}
        </div>
      </div>

      {/* Products — only shown once Stripe Connect account is active */}
      {connectStatus?.accountId && (
        <div className="brutal-card bg-white overflow-hidden">
          <div className="p-4 border-b-2 border-black flex items-center justify-between">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <ShoppingBag size={20} /> Mis Productos
            </h3>
            <button
              onClick={() => setShowAddProduct(!showAddProduct)}
              className="flex items-center gap-1 text-sm font-bold text-primary hover:underline"
              data-testid="button-add-product"
            >
              <Plus size={16} /> Agregar
            </button>
          </div>

          {showAddProduct && (
            <div className="p-4 border-b-2 border-black bg-gray-50 space-y-3">
              <h4 className="font-bold text-sm">Nuevo producto</h4>
              <input
                type="text"
                placeholder="Nombre del producto"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                className="w-full p-2 border-2 border-black rounded-lg text-sm"
                data-testid="input-product-name"
              />
              <input
                type="text"
                placeholder="Descripción (opcional)"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                className="w-full p-2 border-2 border-black rounded-lg text-sm"
                data-testid="input-product-description"
              />
              <input
                type="number"
                placeholder="Precio (ej. 199.00)"
                value={productForm.priceInCents}
                onChange={(e) => setProductForm({ ...productForm, priceInCents: e.target.value })}
                className="w-full p-2 border-2 border-black rounded-lg text-sm"
                data-testid="input-product-price"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => createProduct.mutate(productForm)}
                  disabled={createProduct.isPending || !productForm.name || !productForm.priceInCents}
                  className="flex-1 brutal-btn py-2 text-sm flex items-center justify-center gap-1"
                  data-testid="button-save-product"
                >
                  {createProduct.isPending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Guardar
                </button>
                <button
                  onClick={() => setShowAddProduct(false)}
                  className="px-4 py-2 border-2 border-black rounded-lg text-sm font-bold"
                  data-testid="button-cancel-product"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          <div className="divide-y-2 divide-gray-100">
            {productsLoading ? (
              <div className="p-4 flex justify-center">
                <Loader2 size={20} className="animate-spin text-muted-foreground" />
              </div>
            ) : products.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground text-sm">
                <p>Aún no tienes productos.</p>
                <p>Agrega tu primer producto para que aparezca en tu tienda.</p>
              </div>
            ) : (
              products.map((product: any) => {
                const price = product.default_price;
                const amount = price?.unit_amount ? price.unit_amount / 100 : null;
                const currency = price?.currency?.toUpperCase() || 'MXN';
                return (
                  <div key={product.id} className="p-4 flex items-center justify-between" data-testid={`product-${product.id}`}>
                    <div>
                      <p className="font-bold">{product.name}</p>
                      {product.description && (
                        <p className="text-sm text-muted-foreground">{product.description}</p>
                      )}
                      {amount !== null && (
                        <p className="text-sm font-bold text-primary">{amount.toFixed(2)} {currency}</p>
                      )}
                    </div>
                    <button
                      onClick={() => deleteProduct.mutate(product.id)}
                      disabled={deleteProduct.isPending}
                      className="text-red-500 p-2 hover:bg-red-50 rounded-lg"
                      data-testid={`button-delete-product-${product.id}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      <a
        href="/api/logout"
        className="brutal-card bg-white p-4 flex items-center justify-between hover:bg-red-50 transition-colors group"
        data-testid="link-logout"
      >
        <span className="font-bold flex items-center gap-2 text-red-600">
          <LogOut size={20} /> Cerrar Sesión
        </span>
        <ChevronRight className="text-red-400 group-hover:translate-x-1 transition-transform" />
      </a>
    </div>
  );
}
