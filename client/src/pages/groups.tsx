import { useState } from 'react';
import { useBill } from '@/lib/store';
import { Users, Plus, X, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export default function Groups() {
  const { groups, createGroup } = useBill();
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);
  
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupType, setNewGroupType] = useState<'permanent' | 'temporary'>('permanent');
  const [currentMemberName, setCurrentMemberName] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState<string[]>([]);

  const handleAddMember = () => {
    if (currentMemberName.trim()) {
      setNewGroupMembers([...newGroupMembers, currentMemberName.trim()]);
      setCurrentMemberName('');
    }
  };

  const handleCreateGroup = () => {
    if (!newGroupName.trim() || newGroupMembers.length === 0) {
        toast({
            title: "Error",
            description: "Falta el nombre del grupo o miembros.",
            variant: "destructive"
        });
        return;
    }

    createGroup(newGroupName, newGroupMembers, newGroupType);
    setIsCreating(false);
    setNewGroupName('');
    setNewGroupMembers([]);
    toast({
        title: "Grupo Creado",
        description: `Se ha guardado el grupo "${newGroupName}".`
    });
  };

  return (
    <div className="flex flex-col h-full pt-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-black">Mis Grupos</h1>
        <button 
            onClick={() => setIsCreating(true)}
            className="bg-black text-white p-2 rounded-full hover:bg-gray-800 transition-colors"
        >
            <Plus />
        </button>
      </div>

      {isCreating && (
        <div className="brutal-card bg-white p-4 animate-in slide-in-from-top-4 border-2 border-primary">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Nuevo Grupo</h3>
                <button onClick={() => setIsCreating(false)}><X size={20} /></button>
            </div>
            
            <div className="space-y-4">
                <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground">Nombre del Grupo</label>
                    <input 
                        value={newGroupName}
                        onChange={(e) => setNewGroupName(e.target.value)}
                        className="w-full brutal-input mt-1"
                        placeholder="Ej. Viaje Vallarta"
                    />
                </div>

                <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground">Tipo</label>
                    <div className="flex gap-2 mt-1">
                        <button 
                            onClick={() => setNewGroupType('permanent')}
                            className={cn("px-4 py-2 rounded-lg border-2 text-sm font-bold transition-all", newGroupType === 'permanent' ? "bg-black text-white border-black" : "bg-white border-gray-200 text-gray-400")}
                        >
                            Permanente
                        </button>
                        <button 
                            onClick={() => setNewGroupType('temporary')}
                            className={cn("px-4 py-2 rounded-lg border-2 text-sm font-bold transition-all", newGroupType === 'temporary' ? "bg-black text-white border-black" : "bg-white border-gray-200 text-gray-400")}
                        >
                            Temporal
                        </button>
                    </div>
                </div>

                <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground">Miembros ({newGroupMembers.length})</label>
                    <div className="flex gap-2 mt-1 mb-2">
                        <input 
                            value={currentMemberName}
                            onChange={(e) => setCurrentMemberName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddMember()}
                            className="flex-1 brutal-input"
                            placeholder="Nombre del amigo"
                        />
                        <button onClick={handleAddMember} className="bg-gray-200 p-2 rounded-lg border-2 border-black hover:bg-gray-300"><Plus /></button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {newGroupMembers.map((m, i) => (
                            <span key={i} className="bg-accent px-2 py-1 rounded-md text-sm font-bold border border-black flex items-center gap-1">
                                {m} <button onClick={() => setNewGroupMembers(prev => prev.filter((_, idx) => idx !== i))}><X size={12}/></button>
                            </span>
                        ))}
                    </div>
                </div>

                <button onClick={handleCreateGroup} className="w-full brutal-btn mt-2">
                    <Save className="inline mr-2" size={18}/> Guardar Grupo
                </button>
            </div>
        </div>
      )}

      <div className="space-y-4 pb-24">
        {groups.map(group => (
            <div key={group.id} className="brutal-card bg-white p-4 flex justify-between items-center group hover:border-primary transition-colors">
                <div>
                    <div className="flex items-center gap-2">
                        <h3 className="font-bold text-xl">{group.name}</h3>
                        {group.type === 'temporary' && <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded border border-gray-300 text-gray-500 font-bold uppercase">Temp</span>}
                    </div>
                    <p className="text-muted-foreground text-sm font-medium mt-1">
                        {group.members.length} miembros: {group.members.join(', ')}
                    </p>
                </div>
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center border-2 border-black text-gray-400 group-hover:text-primary group-hover:border-primary transition-colors">
                    <Users size={20} />
                </div>
            </div>
        ))}

        {groups.length === 0 && (
            <div className="text-center py-10 opacity-50">
                <Users className="mx-auto mb-2" size={48} />
                <p className="font-bold">No tienes grupos guardados</p>
            </div>
        )}
      </div>
    </div>
  );
}
