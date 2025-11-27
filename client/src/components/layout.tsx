import React from 'react';
import { Link, useLocation } from 'wouter';
import { Home, Scan, Users, Share2, BookUser, PiggyBank } from 'lucide-react';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen bg-background flex justify-center font-sans">
      <div className="w-full max-w-md bg-background flex flex-col relative min-h-screen shadow-2xl overflow-hidden">
        
        {/* Header / Notch Area */}
        <header className="px-6 py-4 flex justify-between items-center bg-background z-10">
           <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center border-2 border-black">
                    <span className="text-white font-display font-bold text-lg">G</span>
                </div>
                <span className="font-display font-bold text-xl tracking-tight">GruPago</span>
            </div>
           </Link>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 pb-24 overflow-y-auto scrollbar-hide">
          {children}
        </main>

        {/* Bottom Navigation (Only show if not on home) */}
        {location !== '/' && (
          <nav className="fixed bottom-6 left-0 right-0 flex justify-center pointer-events-none z-50">
             <div className="bg-black text-white rounded-full px-6 py-3 flex items-center gap-6 shadow-brutal pointer-events-auto border-2 border-white/20">
                <Link href="/scan">
                    <a className={`flex flex-col items-center gap-1 transition-colors ${location === '/scan' ? 'text-primary' : 'text-white/60 hover:text-white'}`}>
                        <Scan size={20} />
                    </a>
                </Link>
                <Link href="/split">
                    <a className={`flex flex-col items-center gap-1 transition-colors ${location === '/split' ? 'text-primary' : 'text-white/60 hover:text-white'}`}>
                        <Users size={20} />
                    </a>
                </Link>
                <Link href="/groups">
                    <a className={`flex flex-col items-center gap-1 transition-colors ${location === '/groups' ? 'text-primary' : 'text-white/60 hover:text-white'}`}>
                        <BookUser size={20} />
                    </a>
                </Link>
                 <Link href="/pools">
                    <a className={`flex flex-col items-center gap-1 transition-colors ${location === '/pools' ? 'text-primary' : 'text-white/60 hover:text-white'}`}>
                        <PiggyBank size={20} />
                    </a>
                </Link>
                <Link href="/share">
                    <a className={`flex flex-col items-center gap-1 transition-colors ${location === '/share' ? 'text-primary' : 'text-white/60 hover:text-white'}`}>
                        <Share2 size={20} />
                    </a>
                </Link>
             </div>
          </nav>
        )}
      </div>
    </div>
  );
}
