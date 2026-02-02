import React, { useState, useEffect } from 'react';
import { Modal, Button } from './UI';
import { useSettings } from '../hooks/useSettings';
import { MessageSquare, Save } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { settings, updateSetting } = useSettings();
  
  // 1. Estado Local para controle imediato do input (sem lag)
  const [localSettings, setLocalSettings] = useState(settings);
  const [isSaving, setIsSaving] = useState(false);

  // 2. Sincroniza estado local quando o modal abre ou as settings globais mudam
  useEffect(() => {
    if (isOpen) {
      setLocalSettings(settings);
    }
  }, [isOpen, settings]);

  const handleChange = (key: 'whatsapp_confirmation' | 'whatsapp_remarketing', value: string) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  // 3. Salva apenas ao clicar no botão
  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Salva ambas as chaves
      await updateSetting('whatsapp_confirmation', localSettings.whatsapp_confirmation);
      await updateSetting('whatsapp_remarketing', localSettings.whatsapp_remarketing);
      onClose();
    } catch (error) {
      console.error("Erro ao salvar configurações", error);
      alert("Erro ao salvar. Tente novamente.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Configurações do Sistema"
      action={
        <Button fullWidth onClick={handleSave} disabled={isSaving} variant="primary">
          <Save size={18} /> {isSaving ? 'Salvando...' : 'Concluir Edição'}
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
          <h4 className="text-xs font-bold text-blue-800 uppercase mb-2 flex items-center gap-2">
            <MessageSquare size={14} /> Variáveis Disponíveis
          </h4>
          <p className="text-xs text-blue-700 leading-relaxed">
            Use os códigos abaixo para personalizar as mensagens. O sistema irá substituí-los automaticamente pelos dados do paciente.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {['{clientName}', '{date}', '{time}', '{procedure}'].map(v => (
              <span key={v} className="bg-white px-2 py-1 rounded border border-blue-200 text-[10px] font-mono font-bold text-blue-600">
                {v}
              </span>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-graphite mb-2">
            Mensagem de Confirmação (Agenda)
          </label>
          <p className="text-xs text-gray-500 mb-2">Enviada ao clicar em "Confirmar no WhatsApp".</p>
          <textarea
            className="w-full bg-white border border-gray-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-rose-500 outline-none h-32 resize-none"
            value={localSettings.whatsapp_confirmation}
            onChange={(e) => handleChange('whatsapp_confirmation', e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-graphite mb-2">
            Mensagem de Remarketing (IA Insights)
          </label>
          <p className="text-xs text-gray-500 mb-2">Enviada para recuperar pacientes ausentes.</p>
          <textarea
            className="w-full bg-white border border-gray-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-rose-500 outline-none h-32 resize-none"
            value={localSettings.whatsapp_remarketing}
            onChange={(e) => handleChange('whatsapp_remarketing', e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
};