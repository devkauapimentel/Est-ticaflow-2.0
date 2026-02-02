import React from 'react';
import { TrendingUp, AlertCircle, UserCheck, Send, RefreshCw } from 'lucide-react';
import { ClientStats } from '../types';
import { Card, Button, PatientAvatar } from './UI';

interface InsightsProps {
  missingClients: ClientStats[];
  isLoading: boolean;
  handleOpenClientHistory: (name: string, phone: string, id?: string) => void;
  sendRecoveryWhatsApp: (e: React.MouseEvent, name: string, phone: string) => void;
}

const renderLoading = () => (
  <div className="flex flex-col items-center justify-center h-64 text-gray-400">
    <RefreshCw className="animate-spin mb-2" size={32} />
    <p className="text-sm">Carregando IA Insights...</p>
  </div>
);

const Insights: React.FC<InsightsProps> = ({
  missingClients,
  isLoading,
  handleOpenClientHistory,
  sendRecoveryWhatsApp
}) => {
  return (
    <div className="w-full pb-24 md:pb-8 animate-fade-in">
      {/* Header with padding */}
      <div className="flex items-center gap-2 mb-6 px-4 md:px-0 pt-4 md:pt-0">
        <h1 className="text-2xl font-bold text-graphite">IA Comercial</h1>
        <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded">BETA</span>
      </div>

      {/* Banner with Margins (Floating Card) */}
      <div className="mx-4 mt-4 md:mx-0 md:mt-0 bg-gradient-to-br from-graphite to-gray-900 rounded-2xl p-6 text-white mb-8 shadow-xl hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 hover:shadow-rose-500/30 cursor-pointer">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-white/10 rounded-full">
            <TrendingUp size={24} className="text-rose-400" />
          </div>
          <div>
            <h3 className="font-bold text-lg">Análise de Retenção</h3>
            <p className="text-gray-300 text-sm mt-1 leading-relaxed">
              Identificamos <strong className="text-white">{missingClients.length} pacientes</strong> que não retornam há mais de 30 dias. 
              Recuperar esses pacientes é 5x mais barato que adquirir novos.
            </p>
          </div>
        </div>
      </div>

      {/* Grid with padding */}
      <div className="px-4 md:px-0">
        <h2 className="text-lg font-bold text-graphite mb-4 flex items-center gap-2">
          <AlertCircle size={18} className="text-rose-500" />
          Oportunidades de Recuperação
        </h2>

        {isLoading ? renderLoading() : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 w-full">
          {missingClients.length === 0 ? (
            <div className="p-8 text-center text-gray-400 bg-mist rounded-xl col-span-full">
              <UserCheck size={40} className="mx-auto mb-3 opacity-20" />
              <p>Parabéns! Sua retenção está excelente.</p>
            </div>
          ) : (
            missingClients.map((client, idx) => (
              <Card 
                key={idx} 
                className="bg-white border border-rose-100 flex flex-col justify-between cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => handleOpenClientHistory(client.name, client.phone, client.id)}
              >
                <div className="flex items-center gap-3 mb-3">
                  <PatientAvatar name={client.name} size="sm" />
                  <div className="min-w-0">
                    <h3 className="font-bold text-graphite truncate">{client.name}</h3>
                    <p className="text-xs text-red-400 font-medium">Ausente há {client.daysSinceLastVisit} dias</p>
                  </div>
                </div>
                <div className="flex justify-between items-center mt-auto">
                   <div className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-500">
                    {client.totalVisits} visitas total
                   </div>
                </div>
                
                <Button 
                  variant="outline" 
                  fullWidth 
                  className="text-sm py-2 text-rose-500 border-rose-200 hover:border-rose-400 hover:bg-rose-50 mt-3"
                  onClick={(e) => sendRecoveryWhatsApp(e, client.name, client.phone)}
                >
                  <Send size={14} /> Recuperar Paciente
                </Button>
              </Card>
            ))
          )}
        </div>
        )}
      </div>
    </div>
  );
};

export default Insights;