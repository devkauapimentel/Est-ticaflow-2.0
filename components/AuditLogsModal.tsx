import React, { useEffect, useState } from 'react';
import { ShieldAlert, Trash2, Filter, Search, User, Calendar, Activity } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Modal, Button } from './UI';
import { User as UserType } from '../types';

interface Log {
  id: number;
  created_at: string;
  action: string;
  entity: string;
  details: string;
  performed_by: string;
  performer_name?: string;
}

interface AuditLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserType | null;
}

export const AuditLogsModal: React.FC<AuditLogsModalProps> = ({ isOpen, onClose, currentUser }) => {
  const [logs, setLogs] = useState<Log[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filterType, setFilterType] = useState<'ALL' | 'DELETE' | 'LOGIN'>('ALL');

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      // 1. Buscar Logs
      const { data: logData, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      if (!logData || logData.length === 0) {
        setLogs([]);
        // Não usar 'return' aqui para garantir que o fluxo chegue ao finally naturalmente,
        // embora o finally execute mesmo com return.
      } else {
          // 2. Buscar Nomes dos Usuários de forma segura
          const userIds = [...new Set(logData.map(l => l.performed_by))].filter(Boolean);
          
          let profileMap = new Map();
          
          if (userIds.length > 0) {
            const { data: profiles } = await supabase
              .from('user_profiles')
              .select('id, full_name')
              .in('id', userIds);
              
            if (profiles) {
              profileMap = new Map(profiles.map(p => [p.id, p.full_name]));
            }
          }

          const enrichedLogs = logData.map(log => ({
            ...log,
            performer_name: profileMap.get(log.performed_by) || 'Sistema/Desconhecido'
          }));

          setLogs(enrichedLogs);
      }
    } catch (err) {
      console.error('Erro ao buscar logs:', err);
      setLogs([]); 
    } finally {
      // TAREFA 3: Garantia absoluta de parada do loading
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && currentUser?.role === 'admin') {
      fetchLogs();
    }
  }, [isOpen, currentUser]);

  const handleCleanup = async () => {
    if (!window.confirm('Tem certeza? Isso apagará permanentemente logs com mais de 30 dias.')) return;

    setIsLoading(true);
    try {
      const date = new Date();
      date.setDate(date.getDate() - 30);
      const isoDate = date.toISOString();

      const { error } = await supabase
        .from('audit_logs')
        .delete()
        .lt('created_at', isoDate);

      if (error) throw error;
      
      alert('Limpeza concluída com sucesso.');
      fetchLogs();
    } catch (err) {
      console.error('Erro na limpeza:', err);
      alert('Erro ao limpar logs. Verifique suas permissões.');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    if (filterType === 'ALL') return true;
    return log.action === filterType;
  });

  const getActionColor = (action: string) => {
    switch (action) {
      case 'DELETE': return 'bg-red-50 text-red-600 border-red-100';
      case 'CREATE': return 'bg-green-50 text-green-600 border-green-100';
      case 'UPDATE': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'LOGIN': return 'bg-purple-50 text-purple-600 border-purple-100';
      default: return 'bg-gray-50 text-gray-600 border-gray-100';
    }
  };

  if (currentUser?.role !== 'admin') return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Auditoria do Sistema"
      action={
        <div className="flex justify-between items-center w-full">
           <span className="text-[10px] text-gray-400">Exibindo últimos 100 registros</span>
           <Button variant="danger-outline" onClick={handleCleanup} disabled={isLoading} className="text-xs py-2">
             <Trash2 size={14} /> Limpar Antigos (+30 dias)
           </Button>
        </div>
      }
    >
      <div className="flex gap-2 mb-4 overflow-x-auto pb-2 no-scrollbar">
        <button 
          onClick={() => setFilterType('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${filterType === 'ALL' ? 'bg-graphite text-white' : 'bg-gray-100 text-gray-500'}`}
        >
          Todos
        </button>
        <button 
          onClick={() => setFilterType('DELETE')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${filterType === 'DELETE' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-500'}`}
        >
          <Trash2 size={12} /> Exclusões
        </button>
      </div>

      <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
        {isLoading ? (
          <div className="text-center py-10 text-gray-400 text-xs flex flex-col items-center">
             <Activity className="animate-spin mb-2" size={20} />
             Carregando auditoria...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-xs">
            Nenhum registro encontrado.
            <br/><span className="text-[10px] opacity-70">(Verifique se as Políticas RLS estão ativas)</span>
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div key={log.id} className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm hover:shadow-md transition-shadow text-left">
              <div className="flex justify-between items-start mb-2">
                 <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${getActionColor(log.action)}`}>
                   {log.action}
                 </span>
                 <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1">
                   <Calendar size={10} />
                   {new Date(log.created_at).toLocaleString('pt-BR')}
                 </span>
              </div>
              
              <p className="text-sm font-medium text-graphite mb-2">{log.details}</p>
              
              <div className="flex items-center gap-2 pt-2 border-t border-gray-50 mt-1">
                 <div className="bg-gray-100 rounded-full p-1">
                   <User size={10} className="text-gray-500" />
                 </div>
                 <span className="text-xs text-gray-500 font-medium">{log.performer_name}</span>
                 <span className="text-[10px] text-gray-300 mx-1">•</span>
                 <span className="text-[10px] text-gray-400 uppercase tracking-wide">{log.entity}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
};