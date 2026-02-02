import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

type ActionType = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN';
type EntityType = 'AGENDAMENTO' | 'PACIENTE' | 'AVISO' | 'SISTEMA';

export const useAuditLog = () => {
  const { user } = useAuth();

  const logAction = async (action: ActionType, entity: EntityType, details: string) => {
    if (!user) {
      console.warn('Tentativa de log sem usuário autenticado');
      return;
    }

    try {
      const { error } = await supabase.from('audit_logs').insert({
        action,
        entity,
        details,
        performed_by: user.id
      });

      if (error) {
        console.error('Erro ao gravar log de auditoria:', error);
      }
    } catch (err) {
      console.error('Erro inesperado no log:', err);
    }
  };

  return { logAction };
};
