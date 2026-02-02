import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export interface AppSettings {
  whatsapp_confirmation: string;
  whatsapp_remarketing: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  whatsapp_confirmation: 'Olá {clientName}, confirmamos seu horário dia {date} às {time}.',
  whatsapp_remarketing: 'Oi {clientName}, saudade de você!'
};

const SETTINGS_EVENT = 'estetica_settings_updated';

export const useSettings = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetchSettings = useCallback(async () => {
    // TAREFA: Trava de segurança para impedir fetch sem usuário
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('app_settings')
        .select('id, value');

      if (error) throw error;

      if (data) {
        const newSettings: any = { ...DEFAULT_SETTINGS };
        data.forEach(item => {
          if (Object.keys(DEFAULT_SETTINGS).includes(item.id)) {
            newSettings[item.id] = item.value;
          }
        });
        setSettings(newSettings);
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // TAREFA 2: Reescrita robusta da função de salvar
  const updateSetting = async (key: keyof AppSettings, value: string) => {
    try {
      // 1. Persistência real no banco
      const { error } = await supabase
        .from('app_settings')
        .upsert(
          { id: key, value: value },
          { onConflict: 'id' } // Garante que atualiza se já existir
        );

      if (error) {
        throw error; // Lança erro para ser capturado pelo catch
      }
      
      // 2. Só atualiza o estado local se o banco confirmar sucesso (Single Source of Truth)
      setSettings(prev => ({ ...prev, [key]: value }));

      // 3. Notifica o sistema
      window.dispatchEvent(new Event(SETTINGS_EVENT));

    } catch (error: any) {
      console.error('CRITICAL SAVE ERROR:', error.message || error);
      // Opcional: Recarregar configurações do banco para garantir que a UI mostre o valor real (rollback)
      fetchSettings();
      throw error; // Repassa o erro para o componente lidar (ex: mostrar toast de erro)
    }
  };

  const parseTemplate = (template: string, variables: Record<string, string>) => {
    if (!template) return '';
    return template.replace(/{(\w+)}/g, (_, key) => {
      return variables[key] || `{${key}}`;
    });
  };

  useEffect(() => {
    if (user) {
      fetchSettings();
      
      // Listener para manter abas/componentes sincronizados
      const handleSync = () => fetchSettings();
      window.addEventListener(SETTINGS_EVENT, handleSync);
      
      return () => {
        window.removeEventListener(SETTINGS_EVENT, handleSync);
      };
    }
  }, [user, fetchSettings]);

  return {
    settings,
    loading,
    updateSetting,
    parseTemplate,
    refreshSettings: fetchSettings
  };
};