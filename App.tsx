import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { Clock, Calendar as CalendarIcon, Phone, Trash2, Edit2, Send, AlertCircle, TrendingUp, CheckCircle, History, XCircle, LogOut, Megaphone, Save, X, ThumbsUp, MessageCircle, RefreshCw, UserPlus, ShieldAlert } from 'lucide-react';
import { Appointment, Tab, NewAppointmentForm, ClientStats, AppointmentCategory } from './types';
import { formatDate, isToday, cleanPhoneForWhatsapp, formatPhoneForDisplay, getDaysDifference, getStatusBorder, getClientNameStyle } from './utils/helpers';
import { BottomNav, SideNav } from './components/Navigation';
import { Card, Button, Input, Modal, Select, PatientAvatar, CategoryBadge, StatusBadge } from './components/UI';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Login } from './components/Login';
import { supabase } from './lib/supabase';
import { useAuditLog } from './hooks/useAuditLog';
import { useSettings } from './hooks/useSettings'; 
import { AuditLogsModal } from './components/AuditLogsModal';
import { SettingsModal } from './components/SettingsModal'; 
import ErrorBoundary from './components/ErrorBoundary';

// Lazy Load Components
const Agenda = lazy(() => import('./components/Agenda'));
const Clients = lazy(() => import('./components/Clients'));
const Insights = lazy(() => import('./components/Insights'));

const CATEGORY_OPTIONS = [
  { value: 'geral', label: 'Avaliações/Geral' },
  { value: 'criolipolise', label: 'Criolipólise' },
  { value: 'edson', label: 'Dr. Edson' },
  { value: 'viviane', label: 'Dra. Viviane' }
];

const LoadingFallback = () => (
  <div className="flex flex-col items-center justify-center h-full min-h-[50vh] text-rose-500">
    <RefreshCw className="animate-spin mb-4" size={40} />
    <p className="text-gray-500 font-medium">Carregando módulo...</p>
  </div>
);

// --- MAIN DASHBOARD COMPONENT (Protected) ---
const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const { logAction } = useAuditLog();
  const { settings, parseTemplate } = useSettings(); 
  
  // --- STATE ---
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [allPatients, setAllPatients] = useState<any[]>([]); 
  const [isLoading, setIsLoading] = useState(true);

  // Agenda Filter State
  const [agendaFilter, setAgendaFilter] = useState<AppointmentCategory>('geral');

  // Search State
  const [searchQuery, setSearchQuery] = useState('');

  // Client Editing & History State (MODALS)
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<{id?: string, name: string, phone: string} | null>(null);
  const [historyModalData, setHistoryModalData] = useState<{clientName: string, clientPhone: string, appointments: Appointment[], clientId?: string} | null>(null);

  // New Patient State
  const [isNewPatientModalOpen, setIsNewPatientModalOpen] = useState(false);
  const [newPatientData, setNewPatientData] = useState({ name: '', phone: '', notes: '' });
  const [formErrors, setFormErrors] = useState<{name?: boolean, phone?: boolean}>({});

  // Unified Deletion State
  const [deleteTarget, setDeleteTarget] = useState<{type: 'appointment' | 'patient', id: string, name: string} | null>(null);

  // Notice Banner State
  const [noticeText, setNoticeText] = useState('');
  const [isEditingNotice, setIsEditingNotice] = useState(false);
  const [tempNotice, setTempNotice] = useState('');

  // Logs & Settings Modal State
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false); 

  // UI State
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Form State
  const [formData, setFormData] = useState<NewAppointmentForm>({
    clientName: '', clientPhone: '', procedure: '', category: '', date: '', time: '', notes: ''
  });
  const [appointmentFormErrors, setAppointmentFormErrors] = useState<{clientName?: boolean, category?: boolean, date?: boolean, time?: boolean}>({});
  const [isEditing, setIsEditing] = useState(false);

  // --- SUPABASE FETCHING ---
  // CORREÇÃO: Adicionado parâmetro 'silent' para evitar Loading Global em atualizações de fundo
  const fetchAppointments = async (silent = false) => {
    if (!silent) setIsLoading(true);
    
    try {
      const { data: appData, error: appError } = await supabase
        .from('appointments')
        .select(`
          *,
          patients (
            id,
            name,
            phone
          )
        `)
        .order('date', { ascending: true });

      if (appError) throw appError;

      const { data: patData, error: patError } = await supabase
        .from('patients')
        .select('*')
        .order('name', { ascending: true });
        
      if (patError) throw patError;

      if (patData) {
        setAllPatients(patData);
      }

      if (appData) {
        const formatted: Appointment[] = appData.map((app: any) => ({
          id: app.id,
          patientId: app.patient_id,
          clientName: app.patients?.name || 'Desconhecido',
          clientPhone: app.patients?.phone || '',
          procedure: app.procedure,
          category: app.category,
          date: app.date,
          time: app.time,
          status: app.status,
          messageSent: app.message_sent,
          notes: app.notes,
          createdAt: new Date(app.created_at).getTime()
        }));
        setAppointments(formatted);
      }
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  const fetchNotice = async () => {
    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('content')
        .limit(1)
        .single();

      if (data && !error) {
        setNoticeText(data.content);
        setTempNotice(data.content);
      } else {
        const saved = localStorage.getItem('estetica_notice');
        const defaultMsg = 'Lembrete: Reunião de equipe toda segunda-feira às 08h.';
        setNoticeText(saved || defaultMsg);
        setTempNotice(saved || defaultMsg);
      }
    } catch (e) {
      // Silent error
    }
  };

  useEffect(() => {
    fetchAppointments();
    fetchNotice();
  }, []);

  // --- ACTIONS ---

  // CORREÇÃO: Função centralizada para abrir agendamentos e resetar estados conflitantes
  const handleEventClick = (app: Appointment) => {
    setIsNewModalOpen(false);
    setIsEditing(false); // Limpa estado "sujo" de edição
    setSelectedAppointment(app);
  };

  const handleSaveNotice = async () => {
    setIsEditingNotice(false);
    setNoticeText(tempNotice); 
    
    try {
      const { data } = await supabase.from('announcements').select('id').limit(1);
      
      if (data && data.length > 0) {
        await supabase
          .from('announcements')
          .update({ content: tempNotice })
          .eq('id', data[0].id);
        
        logAction('UPDATE', 'AVISO', 'Atualizou o quadro de avisos');
      } else {
        await supabase
          .from('announcements')
          .insert({ content: tempNotice });
      }
    } catch (e) {
      console.error('Error saving notice to DB', e);
      localStorage.setItem('estetica_notice', tempNotice); 
    }
  };

  const handleOpenNewAppointment = () => {
    const defaultCategory = activeTab === 'agenda' ? agendaFilter : '';
    setFormData({ 
      clientName: '', 
      clientPhone: '', 
      procedure: '', 
      category: defaultCategory, 
      date: '', 
      time: '', 
      notes: '' 
    });
    setAppointmentFormErrors({});
    setIsEditing(false);
    setIsNewModalOpen(true);
  };

  const handleSaveAppointment = async () => {
    const errors: {clientName?: boolean, category?: boolean, date?: boolean, time?: boolean} = {};
    if (!formData.clientName.trim()) errors.clientName = true;
    if (!formData.date) errors.date = true;
    if (!formData.time) errors.time = true; 
    if (!formData.category) errors.category = true;
    
    if (Object.keys(errors).length > 0) {
       setAppointmentFormErrors(errors);
       return;
    }

    setIsSaving(true);
    try {
      const cleanPhone = cleanPhoneForWhatsapp(formData.clientPhone);
      let patientId = null;

      const { data: existingPatient } = await supabase
        .from('patients')
        .select('id')
        .eq('phone', cleanPhone)
        .single();

      if (existingPatient) {
        patientId = existingPatient.id;
        await supabase
            .from('patients')
            .update({ name: formData.clientName })
            .eq('id', patientId);
      } else {
        const { data: newPatient, error: createError } = await supabase
          .from('patients')
          .insert({ name: formData.clientName, phone: cleanPhone })
          .select()
          .single();
        
        if (createError) throw createError;
        patientId = newPatient.id;
        
        logAction('CREATE', 'PACIENTE', `Criou paciente ${formData.clientName} via agendamento`);
      }

      if (isEditing && selectedAppointment?.id) {
        const { error } = await supabase
          .from('appointments')
          .update({
             patient_id: patientId,
             procedure: formData.procedure,
             category: formData.category,
             date: formData.date,
             time: formData.time,
             notes: formData.notes
          })
          .eq('id', selectedAppointment.id);
        if (error) throw error;

        logAction('UPDATE', 'AGENDAMENTO', `Editou agendamento de ${formData.clientName} para ${formData.date} às ${formData.time}`);

      } else {
        const { error } = await supabase
          .from('appointments')
          .insert({
            patient_id: patientId,
            procedure: formData.procedure || 'Consulta',
            category: formData.category,
            date: formData.date,
            time: formData.time,
            notes: formData.notes,
            status: 'pending',
            message_sent: false
          });
        if (error) throw error;

        logAction('CREATE', 'AGENDAMENTO', `Agendou ${formData.clientName} para ${formData.date} às ${formData.time}`);
      }

      // CORREÇÃO: Liberar UI imediatamente após sucesso no banco (Otimista)
      setIsNewModalOpen(false);
      setIsSaving(false);
      resetForm();
      setSelectedAppointment(null);

      // Atualiza dados em SILÊNCIO (sem spinner global)
      await fetchAppointments(true);

    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar agendamento. Tente novamente.');
      setIsSaving(false); // Destrava apenas em erro, pois sucesso já destravou acima
    }
  };

  const handleCreatePatient = async () => {
    const errors: {name?: boolean, phone?: boolean} = {};
    if (!newPatientData.name.trim()) errors.name = true;
    if (!newPatientData.phone.trim()) errors.phone = true;
    
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return; 
    }

    setIsSaving(true);
    try {
      const cleanPhone = cleanPhoneForWhatsapp(newPatientData.phone);
      
      const { error } = await supabase
        .from('patients')
        .insert({ 
          name: newPatientData.name, 
          phone: cleanPhone,
        });

      if (error) throw error;

      logAction('CREATE', 'PACIENTE', `Cadastrou novo paciente manualmente: ${newPatientData.name}`);

      // CORREÇÃO: Fechar modal e liberar UI imediatamente
      setIsNewPatientModalOpen(false);
      setNewPatientData({ name: '', phone: '', notes: '' });
      setFormErrors({});
      setIsSaving(false);

      // Refetch silencioso
      await fetchAppointments(true); 

    } catch (error) {
      console.error('Erro ao criar paciente:', error);
      alert('Erro ao criar paciente. Verifique se o telefone já não está cadastrado.');
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setIsSaving(true);
    try {
      if (deleteTarget.type === 'appointment') {
         const { error } = await supabase
          .from('appointments')
          .delete()
          .eq('id', deleteTarget.id);
         
         if (error) throw error;
         
         logAction('DELETE', 'AGENDAMENTO', `Excluiu agendamento de ${deleteTarget.name}`);

         // Atualização local imediata para sensação instantânea
         setAppointments(prev => prev.filter(app => app.id !== deleteTarget.id));
         setSelectedAppointment(null); 

      } else if (deleteTarget.type === 'patient') {
         await supabase.from('appointments').delete().eq('patient_id', deleteTarget.id);
         
         const { error } = await supabase
          .from('patients')
          .delete()
          .eq('id', deleteTarget.id);

         if (error) throw error;

         logAction('DELETE', 'PACIENTE', `Excluiu permanentemente o paciente ${deleteTarget.name} e todo seu histórico`);

         setHistoryModalData(null);
         
         // Apenas para pacientes precisamos dar refetch para limpar stats
         await fetchAppointments(true); 
      }

      setDeleteTarget(null); 
      
    } catch (error) {
      console.error('Erro ao excluir:', error);
      alert('Erro ao excluir. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveClientEdit = async () => {
    if (!editingClient || !editingClient.name || !editingClient.phone || !editingClient.id) return;

    setIsSaving(true);
    try {
      const cleanPhone = cleanPhoneForWhatsapp(editingClient.phone);
      
      const { error } = await supabase
        .from('patients')
        .update({ name: editingClient.name, phone: cleanPhone })
        .eq('id', editingClient.id);

      if (error) throw error;

      logAction('UPDATE', 'PACIENTE', `Atualizou dados cadastrais de ${editingClient.name}`);

      // CORREÇÃO: Liberar UI imediatamente
      setIsClientModalOpen(false);
      setEditingClient(null);
      setIsSaving(false);

      // Refetch silencioso
      await fetchAppointments(true);

    } catch (error) {
      console.error('Erro ao atualizar paciente:', error);
      alert('Erro ao atualizar dados do paciente.');
      setIsSaving(false);
    }
  };

  const handleOpenClientHistory = (clientName: string, clientPhone: string, patientId?: string) => {
    const clientHistory = appointments
      .filter(app => app.patientId === patientId || app.clientName === clientName)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    setHistoryModalData({
      clientName,
      clientPhone,
      appointments: clientHistory,
      clientId: patientId
    });
  };

  const handleOpenClientEdit = (clientName: string, clientPhone: string, patientId?: string) => {
    const id = patientId || appointments.find(a => a.clientName === clientName)?.patientId;

    setEditingClient({
      id: id,
      name: clientName,
      phone: clientPhone
    });
    setHistoryModalData(null);
    setIsClientModalOpen(true);
  };

  const handleStatusChange = async (app: Appointment, newStatus: Appointment['status']) => {
    try {
      setAppointments(prev => prev.map(item => item.id === app.id ? { ...item, status: newStatus } : item));
      if (selectedAppointment && selectedAppointment.id === app.id) {
        setSelectedAppointment({ ...selectedAppointment, status: newStatus });
      }

      const { error } = await supabase
        .from('appointments')
        .update({ status: newStatus })
        .eq('id', app.id);
      
      if (error) throw error;

      logAction('UPDATE', 'AGENDAMENTO', `Alterou status de ${app.clientName} para: ${newStatus.toUpperCase()}`);

    } catch (error) {
      console.error('Erro status:', error);
      // Se der erro, reverte (fetch silencioso)
      fetchAppointments(true);
    }
  };

  const handleOpenEdit = (app: Appointment) => {
    setFormData({
      clientName: app.clientName,
      clientPhone: app.clientPhone,
      procedure: app.procedure,
      category: app.category,
      date: app.date,
      time: app.time,
      notes: app.notes || ''
    });
    setAppointmentFormErrors({});
    setIsEditing(true);
    setSelectedAppointment(app); 
    setIsNewModalOpen(true); 
  };

  const resetForm = () => {
    setFormData({ clientName: '', clientPhone: '', procedure: '', category: '', date: '', time: '', notes: '' });
    setAppointmentFormErrors({});
    setIsEditing(false);
  };

  // --- MENSAGENS DINÂMICAS REVISADAS (CORREÇÃO DE LÓGICA) ---

  const sendWhatsApp = (app: Appointment) => {
    const phone = cleanPhoneForWhatsapp(app.clientPhone);
    
    const message = parseTemplate(settings.whatsapp_confirmation, {
      clientName: app.clientName,
      date: formatDate(app.date),
      time: app.time,
      procedure: app.procedure
    });

    const url = `https://wa.me/55${phone}?text=${encodeURIComponent(message)}`;
    
    // CORREÇÃO: Abertura IMEDIATA (Fire-and-Forget) para evitar bloqueio de popup e atraso
    window.open(url, '_blank');
    
    // 2. Persistência e Logs em Background
    (async () => {
      try {
        await supabase.from('appointments').update({ message_sent: true }).eq('id', app.id);
        
        // Atualiza estado local para feedback visual imediato
        setAppointments(prev => prev.map(item => 
          item.id === app.id ? { ...item, messageSent: true } : item
        ));
        
        if (selectedAppointment && selectedAppointment.id === app.id) {
          setSelectedAppointment({ ...selectedAppointment, messageSent: true });
        }
        
        logAction('UPDATE', 'AGENDAMENTO', `Enviou confirmação WhatsApp para ${app.clientName}`);
      } catch (e) { 
        console.warn("Background persistence failed", e);
      }
    })();
  };
  
  const openDirectWhatsApp = (clientName: string, phone: string) => {
    const cleanPhone = cleanPhoneForWhatsapp(phone);
    const url = `https://wa.me/55${cleanPhone}`;
    window.open(url, '_blank');
  };

  const sendRecoveryWhatsApp = (e: React.MouseEvent, clientName: string, phone: string) => {
    e.stopPropagation(); 
    const cleanPhone = cleanPhoneForWhatsapp(phone);

    const message = parseTemplate(settings.whatsapp_remarketing, {
      clientName: clientName
    });

    const url = `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(message)}`;
    
    // 1. Abertura Imediata
    window.open(url, '_blank');

    // 2. Log em Background
    logAction('UPDATE', 'PACIENTE', `Iniciou recuperação (WhatsApp) de ${clientName}`);
  };

  const todayAppointments = useMemo(() => 
    appointments
      .filter(app => isToday(app.date))
      .sort((a, b) => a.time.localeCompare(b.time)), 
  [appointments]);

  const upcomingAppointments = useMemo(() => 
    appointments
      .filter(app => 
        !isToday(app.date) && 
        new Date(app.date) >= new Date(new Date().setHours(0,0,0,0)) &&
        app.status === 'pending' // FILTER: Only show pending in upcoming list
      )
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 5),
  [appointments]);

  const uniqueClients = useMemo(() => {
    return allPatients.map(patient => {
      const patientApps = appointments.filter(a => a.patientId === patient.id || a.clientPhone === patient.phone);
      
      let lastVisitStr = '';
      let daysDiff = 0;
      let total = patientApps.length;

      if (total > 0) {
        const sorted = [...patientApps].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        lastVisitStr = sorted[0].date;
        daysDiff = getDaysDifference(lastVisitStr);
      } else {
        daysDiff = -1; 
      }

      return {
        id: patient.id,
        name: patient.name,
        phone: patient.phone,
        lastVisit: lastVisitStr,
        daysSinceLastVisit: daysDiff,
        totalVisits: total
      } as ClientStats;
    });
  }, [allPatients, appointments]);

  const missingClients = useMemo(() => 
    uniqueClients.filter(c => c.daysSinceLastVisit > 30),
  [uniqueClients]);

  const renderNoticeBanner = () => (
    <div className="mx-4 mt-4 md:mx-0 md:mt-0 mb-6 bg-red-50 border-b border-t md:border border-red-100 rounded-2xl p-4 md:p-5 shadow-sm relative overflow-hidden group animate-fade-in">
       <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
         <AlertCircle size={80} className="text-red-600" />
       </div>
       <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2 text-red-700 font-bold text-sm uppercase tracking-wider">
            <Megaphone size={16} />
            <span>Avisos Importantes</span>
          </div>
          {isEditingNotice ? (
            <div className="mt-2 animate-fade-in">
              <textarea 
                value={tempNotice}
                onChange={(e) => setTempNotice(e.target.value)}
                className="w-full bg-white border border-red-200 rounded-xl p-3 text-sm text-gray-700 focus:ring-2 focus:ring-red-500 outline-none resize-none mb-3 shadow-inner"
                rows={3}
              />
              <div className="flex items-center gap-2">
                <button onClick={handleSaveNotice} className="flex items-center gap-1 bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-700 transition-colors shadow-sm">
                  <Save size={14} /> Salvar
                </button>
                <button onClick={() => { setIsEditingNotice(false); setTempNotice(noticeText); }} className="flex items-center gap-1 bg-white text-gray-500 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-gray-100 transition-colors border border-gray-200">
                  <X size={14} /> Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="flex justify-between items-start group-hover:bg-red-100/50 transition-colors rounded-lg p-1 -ml-1">
              <p className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap">{noticeText}</p>
              {user?.role === 'admin' && (
                <button onClick={() => { setTempNotice(noticeText); setIsEditingNotice(true); }} className="ml-4 p-1.5 text-red-600 bg-white/60 hover:bg-white rounded-lg shadow-sm border border-transparent hover:border-red-200 transition-all opacity-0 group-hover:opacity-100" title="Editar aviso">
                  <Edit2 size={14} />
                </button>
              )}
            </div>
          )}
       </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="space-y-4 md:space-y-6 pb-24 md:pb-8 animate-fade-in">
      {/* CORREÇÃO VISUAL: bg-white/95 em vez de /50 para evitar "hover preto" ao scrollar */}
      <header className="px-4 md:px-0 pb-4 md:pt-0 bg-white/95 backdrop-blur-md sticky top-0 z-10 md:static md:bg-transparent flex justify-between items-start md:block">
        <div>
           <h1 className="text-2xl font-bold text-graphite">Olá, {user?.name.split(' ')[0]}</h1>
           <p className="text-gray-500 text-sm mt-1">Aqui está o resumo do seu dia.</p>
        </div>
        <div className="flex items-center gap-2">
           {user?.role === 'admin' && (
             <button onClick={() => setIsLogsModalOpen(true)} className="md:hidden p-2 text-gray-400 hover:text-rose-500">
               <ShieldAlert size={20} />
             </button>
           )}
           <button onClick={logout} className="md:hidden p-2 text-gray-400 hover:text-red-500">
             <LogOut size={20} />
           </button>
        </div>
      </header>

      {renderNoticeBanner()}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-64 text-gray-400">
          <RefreshCw className="animate-spin mb-2" size={32} />
          <p className="text-sm">Sincronizando com a nuvem...</p>
        </div>
      ) : (
      <div className="md:grid md:grid-cols-2 md:gap-8 md:items-start">
        <section className="px-4 md:px-0">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-graphite">Atendimentos de Hoje</h2>
            <span className="bg-rose-50 text-rose-500 text-xs font-bold px-2 py-1 rounded-full">
              {todayAppointments.length}
            </span>
          </div>
          {todayAppointments.length === 0 ? (
            <div className="bg-mist rounded-2xl p-6 text-center border border-dashed border-gray-200">
              <p className="text-gray-400 text-sm">Nenhum agendamento para hoje.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayAppointments.map(app => (
                <Card 
                  key={app.id} 
                  onClick={() => handleEventClick(app)} 
                  className={`bg-white hover:shadow-md cursor-pointer ${getStatusBorder(app.status)}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <CategoryBadge category={app.category} />
                      </div>
                      <h3 className={`font-bold ${getClientNameStyle(app.status)}`}>{app.clientName}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{app.procedure}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="bg-gray-50 px-2 py-1 rounded-lg text-xs font-bold text-gray-600 flex items-center gap-1">
                        <Clock size={12} /> {app.time}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="mt-6 md:mt-0 px-4 md:px-0">
          <h2 className="text-lg font-semibold text-graphite mb-4">Próximos Pacientes</h2>
          <div className="space-y-3">
            {upcomingAppointments.map(app => (
              <Card key={app.id} onClick={() => handleEventClick(app)} className={`flex items-center justify-between cursor-pointer hover:bg-white transition-colors ${getStatusBorder(app.status)}`}>
                <div>
                  <h3 className="font-medium text-graphite">{app.clientName}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <CategoryBadge category={app.category} />
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <CalendarIcon size={10} /> {formatDate(app.date)}
                    </span>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Clock size={10} /> {app.time}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-gray-50 font-sans text-gray-900 selection:bg-rose-500/30 overflow-hidden">
      
      <SideNav 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onFabClick={handleOpenNewAppointment}
        user={user}
        onLogout={logout}
        patientCount={uniqueClients.length}
        onOpenLogs={() => setIsLogsModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)} // Abertura do Modal de Settings
      />

      <main className="flex-1 h-screen overflow-y-auto bg-gray-50 relative w-full">
        <div className="w-full max-w-7xl mx-auto p-0 md:p-6 lg:p-8">
          <div className="w-full min-h-screen bg-gray-50 md:bg-transparent shadow-none md:shadow-none">
             <ErrorBoundary>
               <Suspense fallback={<LoadingFallback />}>
                 {activeTab === 'home' && renderDashboard()}
                 {activeTab === 'agenda' && (
                   <Agenda 
                     appointments={appointments}
                     activeTab={activeTab}
                     agendaFilter={agendaFilter}
                     setAgendaFilter={setAgendaFilter}
                     searchQuery={searchQuery}
                     setSearchQuery={setSearchQuery}
                     isLoading={isLoading}
                     showHistory={showHistory}
                     setShowHistory={setShowHistory}
                     setSelectedAppointment={handleEventClick}
                     noticeBanner={renderNoticeBanner()}
                     fetchAppointments={fetchAppointments} // PASSING FETCH FUNCTION TO AGENDA
                   />
                 )}
                 {activeTab === 'clients' && (
                   <Clients 
                     uniqueClients={uniqueClients}
                     isLoading={isLoading}
                     setIsNewPatientModalOpen={setIsNewPatientModalOpen}
                     fetchAppointments={fetchAppointments}
                     handleOpenClientHistory={handleOpenClientHistory}
                   />
                 )}
                 {activeTab === 'insights' && (
                   <Insights 
                     missingClients={missingClients}
                     isLoading={isLoading}
                     handleOpenClientHistory={handleOpenClientHistory}
                     sendRecoveryWhatsApp={sendRecoveryWhatsApp}
                   />
                 )}
               </Suspense>
             </ErrorBoundary>
          </div>
        </div>
      </main>

      <BottomNav 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onFabClick={handleOpenNewAppointment} 
        patientCount={uniqueClients.length}
      />

      <AuditLogsModal 
        isOpen={isLogsModalOpen} 
        onClose={() => setIsLogsModalOpen(false)} 
        currentUser={user} 
      />

      {/* NOVO MODAL DE CONFIGURAÇÕES */}
      <SettingsModal 
        isOpen={isSettingsModalOpen} 
        onClose={() => setIsSettingsModalOpen(false)} 
      />

      <Modal 
        isOpen={isNewPatientModalOpen} 
        onClose={() => {
           setIsNewPatientModalOpen(false);
           setFormErrors({});
        }} 
        title="Novo Paciente"
        action={
          <Button fullWidth onClick={handleCreatePatient} disabled={isSaving}>
            {isSaving ? "Salvando..." : "Cadastrar Paciente"}
          </Button>
        }
      >
        <div className="bg-gray-50 p-4 rounded-xl mb-4 border border-gray-100">
           <div className="flex items-center gap-2 text-rose-500 mb-1">
             <UserPlus size={16} />
             <span className="text-xs font-bold uppercase">Cadastro Rápido</span>
           </div>
           <p className="text-xs text-gray-500">Adicione um paciente à carteira sem precisar agendar um horário imediatamente.</p>
        </div>
        <Input 
          label="Nome Completo (Obrigatório)" 
          value={newPatientData.name} 
          onChange={e => setNewPatientData({...newPatientData, name: e.target.value})} 
          placeholder="Ex: Ana Silva"
          error={formErrors.name} 
        />
        <Input 
          label="WhatsApp (Obrigatório)" 
          value={newPatientData.phone} 
          type="tel"
          onChange={e => setNewPatientData({...newPatientData, phone: e.target.value})} 
          placeholder="Ex: 11999990000"
          error={formErrors.phone}
        />
      </Modal>

      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
             <div 
               className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
               onClick={() => setDeleteTarget(null)}
             />
             
             <div className="relative bg-white rounded-2xl p-6 shadow-2xl max-w-sm w-full transform transition-all scale-100 border border-red-100">
                <div className="flex flex-col items-center text-center">
                   <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4 text-red-500 ring-4 ring-red-50/50">
                      <Trash2 size={32} />
                   </div>
                   
                   <h3 className="text-xl font-bold text-graphite mb-2">
                     {deleteTarget.type === 'appointment' ? 'Excluir Agendamento?' : `Excluir Paciente?`}
                   </h3>
                   
                   <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                      {deleteTarget.type === 'appointment' 
                        ? <>Tem certeza que deseja remover permanentemente o agendamento de <span className="font-bold text-gray-700">{deleteTarget.name}</span>?</>
                        : <>Tem certeza que deseja remover <span className="font-bold text-gray-700">{deleteTarget.name}</span> e todo o seu histórico?</>
                      }
                   </p>
                   
                   <div className="flex gap-3 w-full">
                      <Button variant="outline" fullWidth onClick={() => setDeleteTarget(null)} className="border-gray-200 text-gray-600 hover:bg-gray-50 py-3">
                        Cancelar
                      </Button>
                      
                      <Button 
                        fullWidth 
                        onClick={handleConfirmDelete} 
                        className="!bg-red-600 !text-white !hover:bg-red-700 border-transparent shadow-lg shadow-red-500/30 py-3"
                      >
                        Excluir
                      </Button>
                   </div>
                </div>
             </div>
        </div>
      )}

      <Modal 
        isOpen={isNewModalOpen} 
        onClose={() => setIsNewModalOpen(false)} 
        title={isEditing ? "Editar Agendamento" : "Novo Agendamento"}
        action={
          <Button fullWidth onClick={handleSaveAppointment} disabled={isSaving}>
            {isSaving ? "Salvando..." : (isEditing ? "Salvar Alterações" : "Confirmar Agendamento")}
          </Button>
        }
      >
        <Input 
          label="Nome do Paciente" 
          value={formData.clientName} 
          onChange={e => setFormData({...formData, clientName: e.target.value})} 
          placeholder="Ex: Maria Silva"
          error={appointmentFormErrors.clientName} 
        />
        <Input 
          label="WhatsApp" 
          value={formData.clientPhone} 
          type="tel"
          onChange={e => setFormData({...formData, clientPhone: e.target.value})} 
          placeholder="Ex: 11999990000"
        />
        <Select 
          label="Categoria"
          value={formData.category}
          onChange={e => setFormData({...formData, category: e.target.value as any})}
          options={CATEGORY_OPTIONS}
          error={appointmentFormErrors.category} 
        />
        <div className="grid grid-cols-2 gap-4">
          <Input 
            label="Data" 
            type="date" 
            value={formData.date} 
            onChange={e => setFormData({...formData, date: e.target.value})} 
            error={appointmentFormErrors.date} 
          />
          <Input 
            label="Horário" 
            type="time" 
            value={formData.time} 
            onChange={e => setFormData({...formData, time: e.target.value})}
            error={appointmentFormErrors.time}
          />
        </div>
        <Input 
          label="Procedimento" 
          value={formData.procedure} 
          onChange={e => setFormData({...formData, procedure: e.target.value})} 
          placeholder="Ex: Redução de Medidas"
        />
        <Input 
          label="Observações (Opcional)" 
          value={formData.notes} 
          onChange={e => setFormData({...formData, notes: e.target.value})} 
        />
      </Modal>

      <Modal 
        isOpen={isClientModalOpen} 
        onClose={() => setIsClientModalOpen(false)} 
        title="Editar Dados do Paciente"
        action={
          <Button fullWidth onClick={handleSaveClientEdit} disabled={isSaving}>
            {isSaving ? "Salvando..." : "Salvar Dados"}
          </Button>
        }
      >
        <div className="bg-rose-50 p-4 rounded-xl mb-4 text-xs text-rose-800">
           Atenção: Ao alterar os dados aqui, todos os agendamentos futuros e passados vinculados a este nome serão atualizados (Banco de Dados).
        </div>
        <Input 
          label="Nome Completo" 
          value={editingClient?.name || ''} 
          onChange={e => setEditingClient(prev => prev ? {...prev, name: e.target.value} : null)} 
        />
        <Input 
          label="Telefone / WhatsApp" 
          value={editingClient?.phone || ''} 
          type="tel"
          onChange={e => setEditingClient(prev => prev ? {...prev, phone: e.target.value} : null)} 
        />
      </Modal>

      <Modal
        isOpen={!!historyModalData}
        onClose={() => setHistoryModalData(null)}
        title="Prontuário Digital"
        action={
           <div className="flex gap-3">
              <Button 
                variant="danger-outline"
                className="flex-1"
                onClick={() => historyModalData && setDeleteTarget({ type: 'patient', id: historyModalData.clientId || '', name: historyModalData.clientName })}
              >
                <Trash2 size={16} /> Excluir Paciente
              </Button>
              <Button 
                variant="outline"
                className="flex-1"
                onClick={() => historyModalData && handleOpenClientEdit(historyModalData.clientName, historyModalData.clientPhone, historyModalData.clientId)}
              >
                <Edit2 size={16} /> Editar Dados
              </Button>
           </div>
        }
      >
         {historyModalData && (
           <>
             <div className="flex flex-col items-center justify-center p-5 bg-gradient-to-b from-gray-50 to-white rounded-2xl mb-6 border border-gray-100 shadow-sm">
                <PatientAvatar name={historyModalData.clientName} size="xl" className="mb-3 ring-4 ring-rose-50" />
                
                <h3 className="text-xl font-bold text-graphite tracking-tight">{historyModalData.clientName}</h3>
                <div className="flex items-center gap-2 mt-2 bg-white px-3 py-1 rounded-full border border-gray-200 shadow-sm">
                   <Phone size={14} className="text-gray-400" />
                   <span className="text-sm text-gray-600 font-medium">{formatPhoneForDisplay(historyModalData.clientPhone)}</span>
                   <div className="h-4 w-[1px] bg-gray-200 mx-1"></div>
                   <button 
                     onClick={() => openDirectWhatsApp(historyModalData.clientName, historyModalData.clientPhone)} 
                     className="text-[#25D366] hover:scale-110 transition-transform flex items-center gap-1"
                     title="Abrir WhatsApp"
                   >
                     <MessageCircle size={16} />
                     <span className="text-[10px] font-bold uppercase">WhatsApp</span>
                   </button>
                </div>
             </div>

             <div className="flex items-center gap-2 mb-3 ml-1">
               <History size={16} className="text-gray-400" />
               <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Histórico de Visitas</h4>
             </div>
             
             <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-1">
                {historyModalData.appointments.length === 0 ? (
                   <div className="py-8 text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                     <CalendarIcon size={24} className="mx-auto mb-2 opacity-30" />
                     <p className="text-sm">Nenhum histórico encontrado (Paciente Novo).</p>
                   </div>
                ) : (
                   historyModalData.appointments.map(app => (
                     <div key={app.id} className={`p-4 rounded-xl border border-gray-100 flex items-center justify-between transition-colors ${app.status === 'completed' ? 'bg-green-50/40' : 'bg-white hover:border-rose-200'}`}>
                        <div>
                           <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-bold text-gray-500 flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded-md">
                                 <CalendarIcon size={10} /> {formatDate(app.date)}
                              </span>
                              <span className="text-xs text-gray-400">{app.time}</span>
                           </div>
                           <p className="text-sm font-bold text-graphite mt-1">{app.procedure}</p>
                        </div>
                        <StatusBadge status={app.status} />
                     </div>
                   ))
                )}
             </div>
           </>
         )}
      </Modal>

      <Modal 
        isOpen={!!selectedAppointment && !isEditing} 
        onClose={() => {
           setSelectedAppointment(null);
           setDeleteTarget(null); 
        }}
        title="Ficha do Agendamento"
      >
        {selectedAppointment && (
          <div className="space-y-6">
            <div className="text-center pb-4 border-b border-gray-50">
              <div className="mb-2 flex justify-center">
                <CategoryBadge category={selectedAppointment.category} />
              </div>
              <h2 className={`text-2xl font-bold ${selectedAppointment.status === 'completed' || selectedAppointment.status === 'no_show' ? 'text-gray-400 line-through' : 'text-graphite'}`}>
                {selectedAppointment.clientName}
              </h2>
              <p className="text-gray-600 font-medium mt-1 text-lg">{selectedAppointment.procedure}</p>
              
              <div className="flex justify-center items-center gap-3 mt-3 text-gray-500 text-sm">
                <span className="flex items-center gap-1"><CalendarIcon size={14}/> {formatDate(selectedAppointment.date)}</span>
                <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                <span className="flex items-center gap-1"><Clock size={14}/> {selectedAppointment.time}</span>
              </div>

              <div className="mt-4 flex flex-col items-center gap-2">
                 <StatusBadge status={selectedAppointment.status} />
                 {selectedAppointment.messageSent && (
                   <span className="text-xs text-green-600 flex items-center gap-1">
                     <CheckCircle size={12} /> Confirmação enviada
                   </span>
                 )}
              </div>
            </div>

            {selectedAppointment.notes && (
              <div className="bg-yellow-50/50 p-4 rounded-xl border border-yellow-100">
                <p className="text-xs font-bold text-yellow-800 uppercase mb-1">Observações</p>
                <p className="text-sm text-gray-700">{selectedAppointment.notes}</p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3">
              {selectedAppointment.status !== 'completed' && selectedAppointment.status !== 'no_show' && (
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => handleStatusChange(selectedAppointment, 'completed')}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-md py-2 transition-colors shadow-sm flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={18} /> Concluir
                  </button>
                  <button 
                    onClick={() => handleStatusChange(selectedAppointment, 'no_show')}
                    className="w-full bg-red-500 hover:bg-red-600 text-white font-medium rounded-md py-2 transition-colors shadow-sm flex items-center justify-center gap-2"
                  >
                    <XCircle size={18} /> Faltou
                  </button>
                </div>
              )}

              {(selectedAppointment.status === 'completed' || selectedAppointment.status === 'no_show') && (
                 <button 
                    onClick={() => handleStatusChange(selectedAppointment, 'confirmed')}
                    className="w-full bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium rounded-md py-2 transition-colors flex items-center justify-center gap-2"
                  >
                    Reabrir Agendamento
                  </button>
              )}
              
              {(selectedAppointment.status === 'pending' || selectedAppointment.status === 'confirmed') && (
                <button 
                  onClick={() => handleStatusChange(selectedAppointment, selectedAppointment.status === 'pending' ? 'confirmed' : 'pending')}
                  className="w-full bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium rounded-md py-2 transition-colors flex items-center justify-center gap-2"
                >
                  {selectedAppointment.status === 'pending' ? (
                     <><ThumbsUp size={18} /> Confirmar Presença</>
                  ) : (
                     <><Clock size={18} /> Voltar para Pendente</>
                  )}
                </button>
              )}

              <button onClick={() => sendWhatsApp(selectedAppointment)} className="w-full bg-green-500 hover:bg-green-600 text-white font-medium rounded-md py-2 transition-colors shadow-sm flex items-center justify-center gap-2">
                <Send size={18} /> {selectedAppointment.messageSent ? 'Reenviar WhatsApp' : 'Confirmar no WhatsApp'}
              </button>
              
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => handleOpenEdit(selectedAppointment)}
                  className="flex-1 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium rounded-md py-2 transition-colors flex items-center justify-center gap-2"
                >
                  <Edit2 size={18} /> Editar
                </button>
                <button 
                   onClick={() => setDeleteTarget({ type: 'appointment', id: selectedAppointment.id, name: selectedAppointment.clientName })}
                   className="flex-1 bg-white border border-red-200 text-red-600 hover:bg-red-50 font-medium rounded-md py-2 transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 size={18} /> Excluir
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
};

const AppContent: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingFallback />;
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return <Dashboard />;
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;