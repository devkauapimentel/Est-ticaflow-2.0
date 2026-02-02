import React from 'react';
import { UserPlus, RefreshCw } from 'lucide-react';
import { ClientStats } from '../types';
import { formatDate, formatPhoneForDisplay } from '../utils/helpers';
import { Card, PatientAvatar } from './UI';

interface ClientsProps {
  uniqueClients: ClientStats[];
  isLoading: boolean;
  setIsNewPatientModalOpen: (isOpen: boolean) => void;
  fetchAppointments: (silent?: boolean) => void;
  handleOpenClientHistory: (name: string, phone: string, id?: string) => void;
}

const renderLoading = () => (
  <div className="flex flex-col items-center justify-center h-64 text-gray-400">
    <RefreshCw className="animate-spin mb-2" size={32} />
    <p className="text-sm">Carregando Pacientes...</p>
  </div>
);

const Clients: React.FC<ClientsProps> = ({
  uniqueClients,
  isLoading,
  setIsNewPatientModalOpen,
  fetchAppointments,
  handleOpenClientHistory
}) => {
  return (
    <div className="px-4 md:px-0 pb-24 md:pb-8 animate-fade-in">
      <div className="flex justify-between items-center mb-6 pt-4 md:pt-0">
         <h1 className="text-2xl font-bold text-graphite">Carteira</h1>
         <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsNewPatientModalOpen(true)}
              className="bg-rose-500 hover:bg-rose-600 text-white p-2 rounded-xl shadow-md shadow-rose-200 transition-all flex items-center gap-2"
            >
              <UserPlus size={18} />
              <span className="text-xs font-bold hidden sm:inline">Novo Paciente</span>
            </button>
            <button 
              onClick={() => fetchAppointments(false)} 
              className="p-2 bg-white rounded-full shadow-sm border border-gray-100 text-gray-400 hover:text-rose-500"
              title="Atualizar lista"
            >
              <RefreshCw size={18} />
            </button>
         </div>
      </div>

      {isLoading ? renderLoading() : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {uniqueClients.map((client, idx) => (
          <Card 
            key={idx} 
            onClick={() => handleOpenClientHistory(client.name, client.phone, client.id)}
            className="flex flex-col gap-3 group relative overflow-hidden border-l-4 border-l-rose-500/50 hover:border-l-rose-500 cursor-pointer hover:shadow-md transition-all active:scale-[0.98]"
          >
            <div className="flex items-center gap-4">
                <PatientAvatar name={client.name} size="md" />
                
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-graphite truncate">{client.name}</h3>
                  <p className="text-xs text-gray-400 truncate">{formatPhoneForDisplay(client.phone)}</p>
                </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-gray-50 mt-1">
                <div className="flex flex-col">
                    <span className="text-[10px] text-gray-400 font-semibold uppercase">Última visita</span>
                    <span className="text-xs font-bold text-graphite">
                      {client.lastVisit ? formatDate(client.lastVisit) : 'Nenhuma'}
                    </span>
                </div>
                <div className="text-xs bg-gray-50 text-gray-500 px-2 py-1 rounded-md font-medium">
                  {client.totalVisits} visitas
                </div>
            </div>
          </Card>
        ))}
      </div>
      )}
    </div>
  );
};

export default Clients;