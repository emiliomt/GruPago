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
  paymentLinkId?: string;
  amount?: number;
};

export type Group = {
  id: string;
  name: string;
  members: string[]; // List of names
  type: 'permanent' | 'temporary';
};

export type HistoryItem = {
    id: string;
    date: string;
    location: string;
    total: number;
    status: 'settled' | 'pending';
    participants: string[]; // Names
};

export type Pool = {
    id: string;
    name: string;
    targetAmount: number;
    collectedAmount: number;
    deadline?: string;
    organizer: string;
    members: {
        name: string;
        amountOwed: number;
        status: 'paid' | 'pending';
    }[];
};

type BillContextType = {
  items: BillItem[];
  participants: Participant[];
  groups: Group[];
  history: HistoryItem[];
  pools: Pool[];
  tax: number;
  tip: number;
  billId?: string;
  setItems: (items: BillItem[]) => void;
  setParticipants: (participants: Participant[]) => void;
  addParticipant: (name: string, isHost?: boolean) => void;
  assignItem: (itemId: string, participantId: string) => void;
  removeItemAssignment: (itemId: string, participantId: string) => void;
  markPaid: (participantId: string) => void;
  setTip: (percent: number) => void;
  createGroup: (name: string, members: string[], type: 'permanent' | 'temporary') => void;
  createPool: (name: string, amount: number, members: string[]) => void;
  togglePoolPayment: (poolId: string, memberName: string) => void;
  setBillId: (billId: string) => void;
  updateParticipantsWithPaymentLinks: (participants: Participant[]) => void;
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

const MOCK_HISTORY: HistoryItem[] = [
    { id: 'h1', date: '26 Nov', location: 'Taquería Orinoco', total: 1250.50, status: 'settled', participants: ['Sofia', 'Mateo', 'Yo'] },
    { id: 'h2', date: '20 Nov', location: 'Gin Gin Polanco', total: 4500.00, status: 'pending', participants: ['Carlos', 'Ana', 'Luis', 'Yo'] },
    { id: 'h3', date: '15 Nov', location: 'Uber a Aeropuerto', total: 350.00, status: 'settled', participants: ['Diego', 'Yo'] },
];

const MOCK_POOLS: Pool[] = [
    { 
        id: 'p1', 
        name: 'Boletos Corona Capital', 
        targetAmount: 12000, 
        collectedAmount: 9000, 
        deadline: '15 Dic',
        organizer: 'Yo',
        members: [
            { name: 'Yo', amountOwed: 3000, status: 'paid' },
            { name: 'Sofia', amountOwed: 3000, status: 'paid' },
            { name: 'Mateo', amountOwed: 3000, status: 'paid' },
            { name: 'Luis', amountOwed: 3000, status: 'pending' }
        ]
    }
];

export function BillProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BillItem[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([
    { id: 'host', name: 'Yo (Host)', isPaid: false, isHost: true }
  ]);
  const [groups, setGroups] = useState<Group[]>(MOCK_GROUPS);
  const [history] = useState<HistoryItem[]>(MOCK_HISTORY);
  const [pools, setPools] = useState<Pool[]>(MOCK_POOLS);
  const [tip, setTip] = useState(10);
  const [billId, setBillId] = useState<string>();

  const addParticipant = (name: string, isHost = false) => {
    const newParticipant = {
      id: Math.random().toString(36).substring(2, 11),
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
      id: Math.random().toString(36).substring(2, 11),
      name,
      members,
      type
    };
    setGroups(prev => [...prev, newGroup]);
  };

  const createPool = (name: string, amount: number, members: string[]) => {
      const splitAmount = amount / (members.length + 1); // +1 for host
      const newPool: Pool = {
          id: Math.random().toString(36).substring(2, 11),
          name,
          targetAmount: amount,
          collectedAmount: 0, // Assuming host hasn't contributed yet for simplicity, or maybe they have? Let's start 0
          organizer: 'Yo',
          members: [
              { name: 'Yo', amountOwed: splitAmount, status: 'pending' },
              ...members.map(m => ({ name: m, amountOwed: splitAmount, status: 'pending' as const }))
          ]
      };
      setPools(prev => [newPool, ...prev]);
  };

  const togglePoolPayment = (poolId: string, memberName: string) => {
      setPools(prev => prev.map(pool => {
          if (pool.id !== poolId) return pool;
          
          const updatedMembers = pool.members.map(m => {
              if (m.name === memberName) {
                  return { ...m, status: (m.status === 'paid' ? 'pending' : 'paid') as 'paid' | 'pending' };
              }
              return m;
          });

          const newCollected = updatedMembers.reduce((acc, m) => m.status === 'paid' ? acc + m.amountOwed : acc, 0);

          return { ...pool, members: updatedMembers, collectedAmount: newCollected };
      }));
  };

  const updateParticipantsWithPaymentLinks = (updatedParticipants: Participant[]) => {
    setParticipants(updatedParticipants);
  };

  return (
    <BillContext.Provider value={{ 
      items, setItems, participants, setParticipants, 
      addParticipant, assignItem, removeItemAssignment, markPaid,
      tax: 0.16, tip, setTip,
      groups, createGroup,
      history,
      pools, createPool, togglePoolPayment,
      billId, setBillId, updateParticipantsWithPaymentLinks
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
