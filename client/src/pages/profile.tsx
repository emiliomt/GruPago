import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { User, CreditCard, Phone, Percent, Users, ChevronRight, LogOut, Trash2, Check, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { User as UserType, UserPaymentMethod } from '@shared/schema';

export default function Profile() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    defaultTipPercent: 10,
    preferredPaymentMethod: 'card',
    typicalGroupSize: 4,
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
      });
    }
  }, [user]);

  const { data: paymentMethods = [] } = useQuery<UserPaymentMethod[]>({
    queryKey: ['/api/user/payment-methods'],
    enabled: !!user,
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
