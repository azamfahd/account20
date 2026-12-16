import React from 'react';
import { Lock } from 'lucide-react';

export const SidebarButton = ({ active, onClick, icon, label, badge, badgeColor = 'emerald', isLocked }: any) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center justify-between p-2 rounded-xl transition-all duration-200 cursor-pointer text-right group ${
      active 
        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10 font-bold translate-x-[-1px]' 
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent hover:border-slate-100/50'
    }`}
  >
    <div className="flex items-center gap-3">
      <span className={`w-4 h-4 flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${active ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600'}`}>
        {icon}
      </span>
      <span className="text-[11px] sm:text-xs font-bold leading-none">{label}</span>
    </div>
    {isLocked ? (
      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0 ${
        active 
          ? 'bg-white/20 text-white' 
          : 'bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs'
      }`}>
        <Lock className="w-2.5 h-2.5" />
        <span>محمي</span>
      </span>
    ) : badge ? (
      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
        active 
          ? 'bg-white/20 text-white' 
          : badgeColor === 'red' 
            ? 'bg-red-50 text-red-650 border border-red-100' 
            : badgeColor === 'amber'
              ? 'bg-amber-50 text-amber-650 border border-amber-100'
              : badgeColor === 'violet'
                ? 'bg-violet-50 text-violet-650 border border-violet-100'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
      }`}>
        {badge}
      </span>
    ) : null}
  </button>
);
