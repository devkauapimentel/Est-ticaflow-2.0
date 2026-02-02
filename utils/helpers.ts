export const generateId = (): string => {
  return Math.random().toString(36).substr(2, 9);
};

export const formatDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const date = new Date(dateStr + 'T00:00:00');
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
};

export const isToday = (dateStr: string): boolean => {
  const today = new Date().toISOString().split('T')[0];
  return dateStr === today;
};

export const formatPhoneForDisplay = (phone: string): string => {
  return phone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
};

export const cleanPhoneForWhatsapp = (phone: string): string => {
  return phone.replace(/\D/g, '');
};

export const getDaysDifference = (dateStr: string): number => {
  const date = new Date(dateStr);
  const today = new Date();
  const diffTime = Math.abs(today.getTime() - date.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// --- STYLE HELPERS ---

export const getStatusBorder = (status: string) => {
  if (status === 'completed') return 'border-l-4 border-l-green-500'; 
  if (status === 'no_show') return 'border-l-4 border-l-red-500';     
  if (status === 'confirmed') return 'border-l-4 border-l-blue-500';  
  return 'border-l-4 border-l-transparent'; 
};

export const getClientNameStyle = (status: string) => {
  if (status === 'completed' || status === 'no_show') {
    return 'line-through text-gray-400 opacity-70';
  }
  return 'text-graphite';
};
