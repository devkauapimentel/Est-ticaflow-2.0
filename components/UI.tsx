import React from 'react';
import { X } from 'lucide-react';

// --- BADGES ---

export const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    pending: 'bg-yellow-50 text-yellow-600 border-yellow-100',
    confirmed: 'bg-green-50 text-green-600 border-green-100',
    no_show: 'bg-red-50 text-red-600 border-red-100',
    completed: 'bg-emerald-50 text-emerald-600 border-emerald-100'
  };
  const labels: Record<string, string> = {
    pending: 'Pendente',
    confirmed: 'Confirmado',
    no_show: 'Faltou',
    completed: 'Concluído'
  };

  return (
    <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wide ${styles[status] || 'bg-gray-50 text-gray-500 border-gray-100'}`}>
      {labels[status] || status}
    </span>
  );
};

export const CategoryBadge = ({ category }: { category: string }) => {
  const labels: Record<string, string> = {
    geral: 'Geral',
    criolipolise: 'Crio',
    edson: 'Dr. Edson',
    viviane: 'Dra. Viviane'
  };
  const colors: Record<string, string> = {
    geral: 'bg-gray-100 text-gray-600',
    criolipolise: 'bg-cyan-50 text-cyan-600',
    edson: 'bg-purple-50 text-purple-600',
    viviane: 'bg-pink-50 text-pink-600'
  };
  return (
    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${colors[category] || colors.geral}`}>
      {labels[category] || category}
    </span>
  );
};

// --- NOVO COMPONENTE: PATIENT AVATAR ---
interface PatientAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const PatientAvatar: React.FC<PatientAvatarProps> = ({ name, size = 'md', className = '' }) => {
  const initial = name ? name.charAt(0).toUpperCase() : '?';
  
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-lg',
    lg: 'w-16 h-16 text-2xl',
    xl: 'w-20 h-20 text-3xl'
  };

  return (
    <div className={`rounded-full bg-rose-50 text-rose-500 border border-rose-100 flex items-center justify-center font-bold shadow-sm shrink-0 ${sizeClasses[size]} ${className}`}>
      {initial}
    </div>
  );
};

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, className = '', onClick }) => (
  <div 
    onClick={onClick}
    className={`bg-white border border-gray-100 rounded-2xl p-4 shadow-sm active:scale-[0.98] transition-transform duration-200 ${className}`}
  >
    {children}
  </div>
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline' | 'danger-outline';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '', 
  ...props 
}) => {
  const baseStyles = "px-4 py-3 rounded-xl font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2";
  
  const variants = {
    primary: "bg-rose-500 text-white shadow-md shadow-rose-500/30 hover:bg-rose-600 hover:shadow-rose-500/40 border border-transparent",
    secondary: "bg-graphite text-white hover:bg-gray-800 border border-transparent",
    danger: "bg-red-50 text-red-600 border border-red-100 hover:bg-red-100",
    ghost: "bg-transparent text-gray-500 hover:text-gray-900 border border-transparent hover:bg-gray-50",
    outline: "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 shadow-sm hover:border-gray-300",
    'danger-outline': "bg-white text-red-500 border border-red-200 hover:bg-red-50 shadow-sm hover:border-red-300"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: boolean | string; // Prop de erro adicionada
}

export const Input: React.FC<InputProps> = ({ label, error, className = '', ...props }) => (
  <div className="flex flex-col gap-1.5 mb-4">
    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">{label}</label>
    <input 
      className={`bg-white text-gray-900 border rounded-xl px-4 py-3 focus:outline-none transition-colors placeholder-gray-300 ${
        error 
          ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500' 
          : 'border-gray-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
      } ${className}`}
      {...props}
    />
    {error && typeof error === 'string' && (
      <span className="text-[10px] text-red-500 font-medium ml-1">{error}</span>
    )}
    {error && typeof error === 'boolean' && (
      <span className="text-[10px] text-red-500 font-medium ml-1">Campo obrigatório</span>
    )}
  </div>
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: { value: string; label: string }[];
  error?: boolean;
}

export const Select: React.FC<SelectProps> = ({ label, options, error, className = '', ...props }) => (
  <div className="flex flex-col gap-1.5 mb-4">
    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">{label}</label>
    <div className="relative">
      <select 
        className={`w-full bg-white text-gray-900 border rounded-xl px-4 py-3 focus:outline-none transition-colors appearance-none ${
           error 
          ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500' 
          : 'border-gray-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
        } ${className}`}
        {...props}
      >
        <option value="" disabled>Selecione...</option>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-gray-500">
        <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
          <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" fillRule="evenodd"></path>
        </svg>
      </div>
    </div>
  </div>
);

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, action }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pointer-events-none">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm pointer-events-auto transition-opacity"
        onClick={onClose}
      />
      
      {/* Content */}
      <div className="relative w-[95%] max-w-lg bg-white rounded-t-3xl sm:rounded-2xl p-6 shadow-2xl pointer-events-auto animate-slide-up sm:animate-fade-in max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-6 border-b border-gray-50 pb-4 shrink-0">
          <h2 className="text-xl font-bold text-graphite">{title}</h2>
          <button onClick={onClose} className="p-2 bg-gray-50 rounded-full hover:bg-gray-100 text-gray-500 hover:text-rose-500 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        {/* Added 'no-scrollbar' class to hide scrollbar visually but keep functionality */}
        <div className="space-y-4 grow overflow-y-auto no-scrollbar">
          {children}
        </div>

        {action && (
          <div className="mt-6 pt-4 border-t border-gray-100 shrink-0">
            {action}
          </div>
        )}
      </div>
    </div>
  );
};