import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useBill } from '@/lib/store';
import { Plus, CheckCircle2, Circle, UserPlus, Trash2, Users, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import avatar1 from '@assets/generated_images/user_avatar_young_man.png';
import avatar2 from '@assets/generated_images/user_avatar_young_woman.png';

export default function Split() {
  const { items, participants, addParticipant, assignItem, removeItemAssignment, groups, setBillId, updateParticipantsWithPaymentLinks } = useBill();
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [isGroupDialogOpen, setIsGroupDialogOpen] = useState(false);
  const [, setLocation] = useLocation();
  const [creating, setCreating] = useState(false);

  const handleAddFriend = () => {
    const names = ['Sofia', 'Mateo', 'Valentina', 'Santiago', 'Camila'];
    const randomName = names[Math.floor(Math.random() * names.length)];
    addParticipant(randomName);
  };

  const handleImportGroup = (groupId: string) => {
    const group = groups.find(g => g.id === groupId);
    if (group) {
        group.members.forEach(name => {
            // Avoid duplicates if possible, or just add them
            if (!participants.some(p => p.name === name)) {
                addParticipant(name);
            }
        });
        setIsGroupDialogOpen(false);
    }
  };

  // Helper to check if current selected item is assigned to participant
  const isAssigned = (itemId: string, participantId: string) => {
    const item = items.find(i => i.id === itemId);
    return item?.assignedTo.includes(participantId);
  };

  const toggleAssignment = (participantId: string) => {
    if (!selectedItem) return;
    if (isAssigned(selectedItem, participantId)) {
      removeItemAssignment(selectedItem, participantId);
    } else {
      assignItem(selectedItem, participantId);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      
      {/* Participants Strip */}
      <div>
        <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">¿Quiénes somos?</h3>
            
            <Dialog open={isGroupDialogOpen} onOpenChange={setIsGroupDialogOpen}>
                <DialogTrigger asChild>
                    <button className="text-xs font-bold flex items-center gap-1 bg-gray-100 px-2 py-1 rounded hover:bg-gray-200 transition-colors">
                        <Users size={14} /> Cargar Grupo
                    </button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md border-2 border-black shadow-brutal">
                    <DialogHeader>
                        <DialogTitle className="font-display text-2xl">Selecciona un Grupo</DialogTitle>
                        <DialogDescription>
                            Se agregarán todos los miembros de este grupo a la cuenta.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-4">
                        {groups.map(group => (
                            <button 
                                key={group.id}
                                onClick={() => handleImportGroup(group.id)}
                                className="w-full text-left p-3 border-2 border-black rounded-lg hover:bg-accent transition-colors flex justify-between items-center group"
                            >
                                <span className="font-bold">{group.name}</span>
                                <span className="text-xs text-muted-foreground group-hover:text-black font-medium">
                                    {group.members.length} miembros
                                </span>
                            </button>
                        ))}
                        {groups.length === 0 && (
                            <p className="text-center text-muted-foreground">No hay grupos guardados.</p>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
          {participants.map((p, idx) => (
            <div key={p.id} className="flex flex-col items-center gap-2 min-w-[70px]">
               <Avatar className={cn("w-14 h-14 border-2 border-black transition-all", 
                 selectedItem && isAssigned(selectedItem, p.id) ? "ring-4 ring-primary ring-offset-2" : ""
               )}>
                <AvatarImage src={idx === 0 ? undefined : (idx % 2 === 0 ? avatar1 : avatar2)} />
                <AvatarFallback className="bg-accent text-black font-bold text-lg">{p.name[0]}</AvatarFallback>
              </Avatar>
              <span className="text-xs font-bold truncate w-full text-center">{p.name}</span>
            </div>
          ))}
          <button 
            onClick={handleAddFriend}
            className="flex flex-col items-center gap-2 min-w-[70px] group"
          >
             <div className="w-14 h-14 rounded-full border-2 border-dashed border-black flex items-center justify-center bg-white group-hover:bg-muted transition-colors">
                <Plus />
             </div>
             <span className="text-xs font-bold text-muted-foreground">Agregar</span>
          </button>
        </div>
      </div>

      {/* Items List */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <h3 className="text-sm font-bold uppercase tracking-wider mb-3 text-muted-foreground">Asigna los platillos</h3>
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 pb-20">
            {items.map(item => {
                const isSelected = selectedItem === item.id;
                const assignedCount = item.assignedTo.length;
                
                return (
                    <div 
                        key={item.id}
                        onClick={() => setSelectedItem(isSelected ? null : item.id)}
                        className={cn(
                            "brutal-card p-4 transition-all cursor-pointer border-2",
                            isSelected ? "border-primary ring-1 ring-primary bg-primary/5" : "border-black bg-white",
                            assignedCount > 0 && !isSelected ? "border-green-600 bg-green-50" : ""
                        )}
                    >
                        <div className="flex justify-between items-start">
                            <div>
                                <div className="font-bold text-lg leading-tight">{item.name}</div>
                                <div className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                                    {item.quantity}x ${item.price} c/u
                                    {assignedCount > 0 && (
                                        <span className="bg-black text-white text-[10px] px-2 py-0.5 rounded-full">
                                            {assignedCount} {assignedCount === 1 ? 'persona' : 'personas'}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="font-display font-bold text-xl">
                                ${item.price * item.quantity}
                            </div>
                        </div>

                        {/* Selection Mode UI Overlay for this item */}
                        {isSelected && (
                            <div className="mt-4 pt-4 border-t-2 border-black/10 animate-in slide-in-from-top-2">
                                <p className="text-xs font-bold mb-2 text-primary uppercase">Toca a los amigos para asignar:</p>
                                <div className="flex flex-wrap gap-2">
                                    {participants.map(p => {
                                        const active = isAssigned(item.id, p.id);
                                        return (
                                            <button 
                                                key={p.id}
                                                onClick={(e) => { e.stopPropagation(); toggleAssignment(p.id); }}
                                                className={cn(
                                                    "px-3 py-1 rounded-full text-sm font-bold border-2 transition-all",
                                                    active 
                                                        ? "bg-primary text-white border-black shadow-brutal-sm translate-y-[-2px]" 
                                                        : "bg-white border-black text-black hover:bg-gray-100"
                                                )}
                                            >
                                                {p.name} {active && '✓'}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
      </div>

      {/* Floating Continue */}
      {items.every(i => i.assignedTo.length > 0) && (
          <div className="fixed bottom-24 left-0 right-0 px-4 flex justify-center pointer-events-none">
              <button 
                onClick={async () => {
                  setCreating(true);
                  try {
                    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                    const participantsList = participants
                      .filter(p => !p.isHost)
                      .map(p => {
                        let amount = 0;
                        items.forEach(item => {
                          if (item.assignedTo.includes(p.id)) {
                            amount += (item.price * item.quantity) / item.assignedTo.length;
                          }
                        });
                        return { name: p.name, amount };
                      });

                    const response = await fetch('/api/bills', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        title: 'Bill Split',
                        beneficiaryName: participants.find(p => p.isHost)?.name || 'Organizer',
                        participants: participantsList
                      })
                    });

                    if (!response.ok) throw new Error('Failed to create bill');
                    const data = await response.json();
                    
                    setBillId(data.billId);
                    if (data.participants) {
                      const updatedParticipants = participants.map(p => {
                        const serverParticipant = data.participants.find((sp: any) => sp.name === p.name);
                        return serverParticipant 
                          ? { ...p, paymentLinkId: serverParticipant.paymentLinkId, amount: serverParticipant.amount / 100 }
                          : p;
                      });
                      updateParticipantsWithPaymentLinks(updatedParticipants);
                    }
                    
                    setLocation('/share');
                  } catch (error) {
                    console.error('Error creating bill:', error);
                  } finally {
                    setCreating(false);
                  }
                }}
                className="brutal-btn text-xl py-4 px-12 shadow-brutal-lg pointer-events-auto animate-in slide-in-from-bottom-4 flex items-center gap-2"
                disabled={creating}
              >
                {creating ? <Loader2 className="animate-spin" size={20} /> : '→'}
                Ver Cuenta Final
              </button>
          </div>
      )}
    </div>
  );
}
