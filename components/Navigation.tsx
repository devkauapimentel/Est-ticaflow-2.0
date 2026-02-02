import React from 'react';
import { Home, Calendar, Users, Sparkles, Plus, LogOut, ShieldAlert, Settings } from 'lucide-react';
import { Tab, User } from '../types';

interface NavProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  onFabClick: () => void;
  user?: User | null;
  onLogout?: () => void;
  patientCount: number;
  onOpenLogs?: () => void;
  onOpenSettings?: () => void;
}

// --- DESKTOP SIDEBAR ---
export const SideNav: React.FC<NavProps> = ({ activeTab, setActiveTab, onFabClick, user, onLogout, patientCount, onOpenLogs, onOpenSettings }) => {
  const navItems = [
    { id: 'home', icon: Home, label: 'Início' },
    { id: 'agenda', icon: Calendar, label: 'Agenda' },
    { id: 'clients', icon: Users, label: 'Pacientes' },
    { id: 'insights', icon: Sparkles, label: 'IA Insights' },
  ];

  return (
    <div className="hidden md:flex flex-col w-64 bg-white border-r border-gray-100 h-screen sticky top-0 p-6 shadow-[5px_0_30px_rgba(0,0,0,0.02)]">
      <div className="mb-8 pl-2">
        <h1 className="text-2xl font-bold text-graphite tracking-tight">Estética<span className="text-rose-500">Flow</span></h1>
        <p className="text-[10px] text-rose-500 font-bold tracking-widest uppercase mt-1">Ultra Manager</p>
      </div>

      {user && (
        <div className="mb-8 p-3 bg-rose-50 rounded-xl border border-rose-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white text-rose-500 border border-rose-200 flex items-center justify-center font-bold shadow-sm">
            {user.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-graphite truncate">{user.name}</p>
            <p className="text-[10px] text-gray-500 uppercase font-semibold tracking-wider">
              {user.role === 'admin' ? 'Gerente' : 'Recepção'}
            </p>
          </div>
        </div>
      )}

      <button 
        onClick={onFabClick}
        className="w-full bg-rose-500 text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 shadow-lg shadow-rose-500/30 hover:bg-rose-600 hover:shadow-rose-500/40 transition-all mb-8 font-bold text-sm transform hover:-translate-y-0.5"
      >
        <Plus size={18} strokeWidth={3} />
        Novo Agendamento
      </button>

      <nav className="space-y-2 flex-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as Tab)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group ${
                isActive 
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-200' 
                  : 'text-gray-600 hover:bg-rose-50 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon 
                  size={20} 
                  className={`transition-colors ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-rose-500'}`} 
                  strokeWidth={isActive ? 2.5 : 2}
                />
                <span className={`font-medium ${isActive ? 'font-bold' : ''}`}>{item.label}</span>
              </div>
              
              {/* Desktop Badge */}
              {item.id === 'clients' && patientCount > 0 && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-600'}`}>
                  {patientCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="pt-6 border-t border-gray-100 space-y-2">
        {/* BOTÃO DE LOGS & SETTINGS - ADMIN ONLY */}
        {user?.role === 'admin' && (
          <>
            <button 
              onClick={onOpenSettings}
              className="w-full flex items-center gap-3 px-4 py-2 rounded-xl text-gray-400 text-sm hover:text-rose-500 hover:bg-rose-50 cursor-pointer transition-colors font-medium"
            >
              <Settings size={18} />
              <span>Configurações</span>
            </button>
            <button 
              onClick={onOpenLogs}
              className="w-full flex items-center gap-3 px-4 py-2 rounded-xl text-gray-400 text-sm hover:text-rose-500 hover:bg-rose-50 cursor-pointer transition-colors font-medium"
            >
              <ShieldAlert size={18} />
              <span>Logs de Auditoria</span>
            </button>
          </>
        )}

        <button 
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-2 rounded-xl text-gray-400 text-sm hover:text-rose-500 hover:bg-rose-50 cursor-pointer transition-colors font-medium"
        >
          <LogOut size={18} />
          <span>Sair da conta</span>
        </button>
      </div>
    </div>
  );
};

// --- MOBILE BOTTOM NAV ---
export const BottomNav: React.FC<NavProps> = ({ activeTab, setActiveTab, onFabClick, patientCount }) => {
  const navItems = [
    { id: 'home', icon: Home, label: 'Início' },
    { id: 'agenda', icon: Calendar, label: 'Agenda' },
    { id: 'clients', icon: Users, label: 'Pacientes' },
    { id: 'insights', icon: Sparkles, label: 'IA Insights' },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none">
      {/* Container constrained to match app width to ensure alignment */}
      <div className="relative max-w-md mx-auto pointer-events-auto">
        
        {/* FAB - High z-index to sit ON TOP of the bar */}
        <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 z-50">
          <button 
            onClick={onFabClick}
            className="bg-rose-500 text-white w-14 h-14 rounded-full shadow-xl shadow-rose-500/40 flex items-center justify-center hover:scale-105 transition-transform active:scale-95 border-4 border-white cursor-pointer"
            aria-label="Novo Agendamento"
          >
            <Plus size={28} strokeWidth={3} />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="bg-white/95 backdrop-blur-md border-t border-gray-100 pb-6 pt-2 px-6 shadow-[0_-5px_20px_rgba(0,0,0,0.03)] h-20 relative z-10">
          <div className="flex justify-between items-center h-full">
            {navItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              
              // Add a spacer in the middle for the FAB (before the 3rd item, index 2)
              if (index === 2) {
                return (
                  <React.Fragment key="spacer-wrapper">
                    <div className="w-12" key="spacer" /> 
                    <button 
                      key={item.id}
                      onClick={() => setActiveTab(item.id as Tab)}
                      className={`flex flex-col items-center justify-center w-16 transition-colors relative ${
                        isActive ? 'text-rose-500' : 'text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      <div className="relative">
                        <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                        {item.id === 'clients' && patientCount > 0 && (
                          <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] bg-rose-500 text-white text-[10px] font-bold px-1 rounded-full border-2 border-white flex items-center justify-center z-20">
                            {patientCount}
                          </span>
                        )}
                      </div>
                      <span className={`text-[10px] mt-1 font-medium ${isActive ? 'text-rose-500 font-bold' : ''}`}>
                        {item.label}
                      </span>
                    </button>
                  </React.Fragment>
                );
              }
              
              return (
                <button 
                  key={item.id}
                  onClick={() => setActiveTab(item.id as Tab)}
                  className={`flex flex-col items-center justify-center w-16 transition-colors relative ${
                    isActive ? 'text-rose-500' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <div className="relative">
                    <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                    {/* Add badge for specific items if needed besides Clients which is handled above/separately */}
                    {item.id === 'clients' && patientCount > 0 && index !== 2 && (
                       <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] bg-rose-500 text-white text-[10px] font-bold px-1 rounded-full border-2 border-white flex items-center justify-center z-20">
                          {patientCount}
                       </span>
                    )}
                  </div>
                  <span className={`text-[10px] mt-1 font-medium ${isActive ? 'text-rose-500 font-bold' : ''}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};