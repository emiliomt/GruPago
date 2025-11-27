import { useState } from 'react';
import { useBill } from '@/lib/store';
import { Plus, DollarSign, Calendar, Users, X, Save, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function Pools() {
  const { pools, createPool, togglePoolPayment, groups } = useBill();
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [customMembers, setCustomMembers] = useState<string[]>([]);
  const [newMember, setNewMember] = useState('');

  const handleCreate = () => {
      if (!name || !amount || (!selectedGroup && customMembers.length === 0)) {
          toast({ title: "Faltan datos", variant: "destructive" });
          return;
      }
      
      let members: string[] = [];
      if (selectedGroup) {
          const g = groups.find(g => g.id === selectedGroup);
          if (g) members = g.members;
      } else {
          members = customMembers;
      }

      createPool(name, parseFloat(amount), members);
      setIsCreating(false);
      resetForm();
      toast({ title: "Pool Creado", description: "Empieza a cobrar ahora." });
  };

  const resetForm = () => {
      setName('');
      setAmount('');
      setSelectedGroup('');
      setCustomMembers([]);
  };

  const addCustomMember = () => {
      if (newMember.trim()) {
          setCustomMembers([...customMembers, newMember.trim()]);
          setNewMember('');
      }
  };

  return (
    <div className="flex flex-col h-full pt-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-black">Pools / Vaquita</h1>
        <button 
            onClick={() => setIsCreating(true)}
            className="bg-black text-white p-2 rounded-full hover:bg-gray-800 transition-colors shadow-brutal-sm"
        >
            <Plus />
        </button>
      </div>

      {isCreating && (
          <div className="brutal-card bg-white p-5 border-2 border-primary animate-in slide-in-from-top-4 mb-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Nueva Vaquita 🐄</h3>
                <button onClick={() => setIsCreating(false)}><X size={20} /></button>
            </div>
            
            <div className="space-y-4">
                <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground">Nombre del Gasto</label>
                    <input 
                        value={name}
                        onChange={e => setName(e.target.value)}
                        className="brutal-input w-full mt-1" 
                        placeholder="Ej. Boletos Coldplay"
                    />
                </div>
                <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground">Monto Total</label>
                    <div className="relative mt-1">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input 
                            type="number"
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                            className="brutal-input w-full pl-9" 
                            placeholder="0.00"
                        />
                    </div>
                </div>
                
                <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground">Participantes</label>
                    <div className="mt-2 space-y-2">
                         <select 
                            className="brutal-input w-full"
                            value={selectedGroup}
                            onChange={e => {
                                setSelectedGroup(e.target.value);
                                setCustomMembers([]);
                            }}
                         >
                             <option value="">Seleccionar Grupo Existente...</option>
                             {groups.map(g => (
                                 <option key={g.id} value={g.id}>{g.name} ({g.members.length})</option>
                             ))}
                             <option value="custom">Personalizado...</option>
                         </select>
                         
                         {(!selectedGroup || selectedGroup === 'custom') && (
                             <div className="flex gap-2">
                                 <input 
                                    value={newMember}
                                    onChange={e => setNewMember(e.target.value)}
                                    className="brutal-input flex-1"
                                    placeholder="Nombre amigo"
                                    onKeyDown={e => e.key === 'Enter' && addCustomMember()}
                                 />
                                 <button onClick={addCustomMember} className="bg-gray-100 border-2 border-black rounded px-3"><Plus size={16} /></button>
                             </div>
                         )}
                         
                         {customMembers.length > 0 && (
                             <div className="flex flex-wrap gap-2">
                                 {customMembers.map((m, i) => (
                                     <span key={i} className="bg-accent text-xs font-bold px-2 py-1 rounded border border-black">{m}</span>
                                 ))}
                             </div>
                         )}
                    </div>
                </div>

                <button onClick={handleCreate} className="w-full brutal-btn mt-2">
                    Crear Pool
                </button>
            </div>
          </div>
      )}

      <div className="space-y-6 pb-24">
        {pools.map(pool => {
            const progress = (pool.collectedAmount / pool.targetAmount) * 100;
            return (
                <div key={pool.id} className="brutal-card bg-white p-0 overflow-hidden">
                    <div className="p-5 pb-3">
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-xl leading-tight">{pool.name}</h3>
                            <span className="font-display font-bold text-lg bg-black text-white px-2 py-0.5 rounded">
                                ${pool.targetAmount.toLocaleString()}
                            </span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground mb-4">
                            <Calendar size={12} /> Fecha límite: {pool.deadline || 'Sin fecha'}
                        </div>

                        <div className="w-full bg-gray-200 h-4 rounded-full border-2 border-black overflow-hidden mb-2">
                            <div 
                                className="bg-green-500 h-full transition-all duration-500" 
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                        <div className="flex justify-between text-xs font-bold">
                            <span className="text-green-600">${pool.collectedAmount.toLocaleString()} recolectados</span>
                            <span className="text-gray-400">${(pool.targetAmount - pool.collectedAmount).toLocaleString()} faltan</span>
                        </div>
                    </div>

                    <div className="bg-gray-50 border-t-2 border-black p-4 space-y-3">
                        <p className="text-xs font-bold uppercase text-muted-foreground mb-2">Pagos ({pool.members.filter(m => m.status === 'paid').length}/{pool.members.length})</p>
                        {pool.members.map((member, idx) => (
                            <div key={idx} className="flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <div className={cn("w-2 h-2 rounded-full", member.status === 'paid' ? "bg-green-500" : "bg-red-400")}></div>
                                    <span className={cn("text-sm font-bold", member.status === 'paid' ? "text-black" : "text-gray-500")}>{member.name}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="text-xs font-mono">${member.amountOwed.toFixed(0)}</span>
                                    <button 
                                        onClick={() => togglePoolPayment(pool.id, member.name)}
                                        className={cn(
                                            "w-6 h-6 rounded border-2 border-black flex items-center justify-center transition-colors",
                                            member.status === 'paid' ? "bg-green-500 text-white" : "bg-white hover:bg-gray-100"
                                        )}
                                    >
                                        {member.status === 'paid' && <Check size={14} strokeWidth={4} />}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            );
        })}
      </div>
    </div>
  );
}
