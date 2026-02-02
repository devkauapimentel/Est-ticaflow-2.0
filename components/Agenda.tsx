import React from 'react';
import { History, Search, Archive } from 'lucide-react';
import { Appointment, AppointmentCategory } from '../types';
import { formatDate, isToday, getStatusBorder, getClientNameStyle } from '../utils/helpers';
import { Card, CategoryBadge } from './UI';
import { RefreshCw } from 'lucide-react';

interface AgendaProps {
  appointments: Appointment[];
  activeTab: string;
  agendaFilter: AppointmentCategory;
  setAgendaFilter: (cat: AppointmentCategory) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isLoading: boolean;
  showHistory: boolean;
  setShowHistory: (show: boolean) => void;
  setSelectedAppointment: (app: Appointment) => void;
  noticeBanner: React.ReactNode;
  fetchAppointments: (silent?: boolean) => void;
}

const AGENDA_TABS: { id: AppointmentCategory; label: string }[] = [
  { id: 'geral', label: 'Avaliações/Geral' },
  { id: 'criolipolise', label: 'Criolipólise' },
  { id: 'edson', label: 'Dr. Edson' },
  { id: 'viviane', label: 'Dra. Viviane' }
];

const renderLoading = () => (
  <div className="flex flex-col items-center justify-center h-64 text-gray-400">
    <RefreshCw className="animate-spin mb-2" size={32} />
    <p className="text-sm">Carregando Agenda...</p>
  </div>
);

const Agenda: React.FC<AgendaProps> = ({
  appointments,
  agendaFilter,
  setAgendaFilter,
  searchQuery,
  setSearchQuery,
  isLoading,
  showHistory,
  setShowHistory,
  setSelectedAppointment,
  noticeBanner,
  fetchAppointments
}) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const categoryFilteredAppointments = appointments.filter(app => app.category === agendaFilter);
  const timeFilteredAppointments = categoryFilteredAppointments.filter(app => {
    const isPast = app.date < todayStr;
    return showHistory ? isPast : !isPast;
  });
  const filteredAppointments = timeFilteredAppointments.filter(app => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      app.clientName.toLowerCase().includes(query) || 
      app.clientPhone.includes(query)
    );
  });

  const grouped = filteredAppointments.reduce((acc, app) => {
    if (!acc[app.date]) acc[app.date] = [];
    acc[app.date].push(app);
    return acc;
  }, {} as Record<string, Appointment[]>);

  const sortedDates = Object.keys(grouped).sort((a, b) => {
    return showHistory 
      ? new Date(b).getTime() - new Date(a).getTime() 
      : new Date(a).getTime() - new Date(b).getTime();
  });

  return (
    <div className="pb-24 md:pb-8 animate-fade-in">
      {noticeBanner}

      <div className="px-4 md:px-0">
        <div className="flex justify-between items-center mb-4">
           <div className="flex items-center gap-3">
             <h1 className="text-2xl font-bold text-graphite">Agenda</h1>
             <button 
               onClick={() => fetchAppointments(false)} 
               className="p-2 bg-white rounded-full shadow-sm border border-gray-100 text-gray-400 hover:text-rose-500 transition-colors"
               title="Atualizar agenda"
             >
               <RefreshCw size={18} />
             </button>
           </div>
           
           <div className="bg-mist p-1 rounded-xl flex">
             <button onClick={() => setShowHistory(false)} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${!showHistory ? 'bg-white text-graphite shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>Próximos</button>
             <button onClick={() => setShowHistory(true)} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${showHistory ? 'bg-white text-graphite shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}><History size={12} /> Arquivo</button>
           </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-4 mb-2 no-scrollbar">
          {AGENDA_TABS.map(tab => {
            const isActive = agendaFilter === tab.id;
            return (
              <button key={tab.id} onClick={() => setAgendaFilter(tab.id)} className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${isActive ? 'bg-rose-500 text-white shadow-md shadow-rose-200' : 'bg-white text-gray-500 border border-gray-100 hover:bg-gray-50'}`}>
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="relative mb-6">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} className="text-gray-400" />
          </div>
          <input type="text" placeholder="Buscar por nome ou telefone..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors placeholder-gray-400 shadow-sm"/>
        </div>
        
        {isLoading ? renderLoading() : sortedDates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
             <Archive size={48} className="mb-4 opacity-20" />
             <p className="text-sm">
               {searchQuery ? `Nenhum resultado para "${searchQuery}"` : `Nenhum agendamento ${showHistory ? 'arquivado' : 'futuro'} nesta categoria.`}
             </p>
          </div>
        ) : (
          sortedDates.map(date => (
            <div key={date} className="mb-6">
              <h3 className={`text-sm font-bold uppercase tracking-wider mb-3 sticky top-0 bg-white/95 md:bg-gray-50/95 backdrop-blur py-2 z-10 flex items-center justify-between ${showHistory ? 'text-gray-400' : 'text-rose-500'}`}>
                <span>{isToday(date) ? 'Hoje' : formatDate(date)}</span>
                {showHistory && <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded text-gray-400">Encerrado</span>}
              </h3>
              <div className="space-y-3 md:grid md:grid-cols-2 md:gap-6 md:space-y-0">
                {grouped[date].sort((a,b) => a.time.localeCompare(b.time)).map(app => (
                  <Card key={app.id} onClick={() => setSelectedAppointment(app)} className={`bg-white transition-opacity cursor-pointer hover:shadow-md ${getStatusBorder(app.status)}`}>
                    <div className="flex items-center gap-4">
                      <div className="flex flex-col items-center justify-center min-w-[50px] border-r border-gray-100 pr-4">
                        <span className={`text-lg font-bold ${app.status === 'completed' || app.status === 'no_show' ? 'text-gray-400 line-through' : 'text-graphite'}`}>{app.time}</span>
                      </div>
                      <div className="flex-1">
                        <div className="flex gap-2 mb-1">
                          <CategoryBadge category={app.category} />
                        </div>
                        <h4 className={`font-semibold ${getClientNameStyle(app.status)}`}>{app.clientName}</h4>
                        <p className="text-xs text-gray-500">{app.procedure}</p>
                      </div>
                      <div className="flex flex-col gap-1 items-end">
                        {app.messageSent && <span className="text-[9px] text-green-600 font-medium">Msg Enviada</span>}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Agenda;