import React from 'react';
import { MainTabType } from '../types';
import { Trophy, Compass, TrendingUp, Heart, User, Sparkles, Plus } from 'lucide-react';
import { sounds } from '../utils/audio';

interface BottomNavProps {
  activeTab: MainTabType;
  onSelectTab: (tab: MainTabType) => void;
  onOpenBidModal: () => void;
  myBidsCount?: number;
  favoritesCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenBidModal,
  myBidsCount = 0,
  favoritesCount = 0,
}) => {
  const tabs = [
    { id: 'ranking' as MainTabType, label: 'Ranking', icon: Trophy },
    { id: 'explorar' as MainTabType, label: 'Explorar', icon: Compass },
    { id: 'mis_pujas' as MainTabType, label: 'Mis Pujas', icon: TrendingUp, badge: myBidsCount > 0 ? myBidsCount : undefined },
    { id: 'favoritos' as MainTabType, label: 'Favoritos', icon: Heart, badge: favoritesCount > 0 ? favoritesCount : undefined },
    { id: 'perfil' as MainTabType, label: 'Perfil', icon: User },
  ];

  return (
    <>
      {/* Floating Circular "Pujar Ahora" Action Button (High Z-Index, floats clearly above content and above bottom navigation) */}
      <div className="fixed bottom-20 sm:bottom-22 right-4 sm:right-6 z-50 pointer-events-auto">
        <button
          id="floating-bid-action-btn"
          onClick={() => {
            sounds.playDing();
            onOpenBidModal();
          }}
          className="group relative flex flex-col items-center justify-center h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-gradient-to-tr from-emerald-500 via-emerald-600 to-green-400 text-slate-950 shadow-[0_12px_35px_rgba(16,185,129,0.55),0_0_20px_rgba(16,185,129,0.35),inset_0_2px_2px_rgba(255,255,255,0.7)] ring-4 ring-emerald-400/30 backdrop-blur-xl transition-all duration-200 hover:scale-110 active:scale-95 hover:shadow-[0_16px_45px_rgba(16,185,129,0.75)] cursor-pointer"
          title="Pujar Ahora por Visibilidad"
          aria-label="Pujar Ahora por Visibilidad"
        >
          {/* Subtle pulse ring */}
          <span className="absolute -inset-1 rounded-full bg-emerald-400 opacity-25 blur-sm group-hover:opacity-60 transition-opacity animate-pulse pointer-events-none" />
          
          <TrendingUp className="h-6 w-6 sm:h-7 sm:w-7 stroke-[3] transition-transform group-hover:-translate-y-0.5" />
          <span className="text-[10px] sm:text-xs font-black tracking-tight mt-0.5 leading-tight text-center">
            Pujar<br className="sm:hidden" /> Ahora
          </span>
        </button>
      </div>

      {/* Fixed Bottom Navigation Bar (Z-40, clean with high contrast and active feedback) */}
      <nav 
        id="bottom-navigation-bar"
        aria-label="Navegación principal"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#070b14]/95 backdrop-blur-2xl px-2 py-1.5 safe-area-pb"
      >
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                id={`bottom-nav-${tab.id}`}
                onClick={() => {
                  sounds.playDing();
                  onSelectTab(tab.id);
                }}
                className={`relative flex flex-col items-center justify-center py-1 px-3 transition-colors select-none ${
                  isActive ? 'text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="relative">
                  <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
                  {tab.badge && (
                    <span className="absolute -top-1 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-black text-slate-950 shadow-sm">
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-1 tracking-tight">
                  {tab.label}
                </span>

                {/* Active Underline indicator */}
                {isActive && (
                  <span className="absolute bottom-0 h-0.5 w-6 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
