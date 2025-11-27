import React, { createContext, useContext, useState, ReactNode } from 'react';

export type BillItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  assignedTo: string[]; // Participant IDs
};

export type Participant = {
  id: string;
  name: string;
  avatar?: string;
  isPaid: boolean;
  isHost?: boolean;
};

export type Group = {
  id: string;
  name: string;
  members: string[]; // List of names
  type: 'permanent' | 'temporary';
};

type BillContextType = {
  items: BillItem[];
  participants: Participant[];
  groups: Group[];
  tax: number;
  tip: number;
  setItems: (items: BillItem[]) => void;
  setParticipants: (participants: Participant[]) => void;
  addParticipant: (name: string, isHost?: boolean) => void;
  assignItem: (itemId: string, participantId: string) => void;
  removeItemAssignment: (itemId: string, participantId: string) => void;
  markPaid: (participantId: string) => void;
  setTip: (percent: number) => void;
  createGroup: (name: string, members: string[], type: 'permanent' | 'temporary') => void;
};

const BillContext = createContext<BillContextType | undefined>(undefined);

const MOCK_ITEMS: BillItem[] = [
  { id: '1', name: 'Guacamole', price: 120, quantity: 1, assignedTo: [] },
  { id: '2', name: 'Tacos al Pastor (x5)', price: 85, quantity: 2, assignedTo: [] },
  { id: '3', name: 'Cerveza Modelo', price: 45, quantity: 4, assignedTo: [] },
  { id: '4', name: 'Queso Fundido', price: 95, quantity: 1, assignedTo: [] },
  { id: '5', name: 'Agua de Horchata', price: 35, quantity: 2, assignedTo: [] },
];

const MOCK_GROUPS: Group[] = [
  { id: 'g1', name: 'Roomies Depa 402', type: 'permanent', members: ['Sofia', 'Diego', 'Ana'] },
  { id: 'g2', name: 'Cena Viernes', type: 'temporary', members: ['Carlos', 'Mariana', 'Luis', 'Fer'] }
];

export function BillProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BillItem[]>([]); // Start empty, fill on scan
  const [participants, setParticipants] = useState<Participant[]>([
    { id: 'host', name: 'Yo (Host)', isPaid: false, isHost: true }
  ]);
  const [groups, setGroups] = useState<Group[]>(MOCK_GROUPS);
  const [tip, setTip] = useState(10);

  const addParticipant = (name: string, isHost = false) => {
    const newParticipant = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      isPaid: false,
      isHost
    };
    setParticipants(prev => [...prev, newParticipant]);
  };

  const assignItem = (itemId: string, participantId: string) => {
    setItems(prev => prev.map(item => {
      if (item.id === itemId) {
        if (item.assignedTo.includes(participantId)) return item;
        return { ...item, assignedTo: [...item.assignedTo, participantId] };
      }
      return item;
    }));
  };

  const removeItemAssignment = (itemId: string, participantId: string) => {
    setItems(prev => prev.map(item => {
      if (item.id === itemId) {
        return { ...item, assignedTo: item.assignedTo.filter(id => id !== participantId) };
      }
      return item;
    }));
  };

  const markPaid = (participantId: string) => {
    setParticipants(prev => prev.map(p => p.id === participantId ? { ...p, isPaid: true } : p));
  };

  const createGroup = (name: string, members: string[], type: 'permanent' | 'temporary') => {
    const newGroup: Group = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      members,
      type
    };
    setGroups(prev => [...prev, newGroup]);
  };

  return (
    <BillContext.Provider value={{ 
      items, setItems, participants, setParticipants, 
      addParticipant, assignItem, removeItemAssignment, markPaid,
      tax: 0.16, tip, setTip,
      groups, createGroup
    }}>
      {children}
    </BillContext.Provider>
  );
}

export function useBill() {
  const context = useContext(BillContext);
  if (context === undefined) {
    throw new Error('useBill must be used within a BillProvider');
  }
  return context;
}

export { MOCK_ITEMS };
