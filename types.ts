
export type AppointmentCategory = 'geral' | 'criolipolise' | 'edson' | 'viviane';
export type AppointmentStatus = 'pending' | 'confirmed' | 'no_show' | 'completed';

export interface Appointment {
  id: string;
  patientId?: string; // Added for Relational DB support
  clientName: string;
  clientPhone: string;
  procedure: string;
  category: AppointmentCategory;
  date: string; // ISO Date YYYY-MM-DD
  time: string; // HH:MM
  status: AppointmentStatus;
  messageSent: boolean;
  notes?: string;
  createdAt: number;
}

export type Tab = 'home' | 'agenda' | 'clients' | 'insights';

export interface ClientStats {
  id?: string; // Added for DB updates
  name: string;
  phone: string;
  lastVisit: string; // ISO Date
  daysSinceLastVisit: number;
  totalVisits: number;
}

export interface NewAppointmentForm {
  clientName: string;
  clientPhone: string;
  procedure: string;
  category: AppointmentCategory | '';
  date: string;
  time: string;
  notes: string;
}

// --- AUTH TYPES ---
export type Role = 'admin' | 'receptionist';

export interface User {
  id: string;      // UUID do Supabase
  email?: string;
  name: string;    // Vem de user_profiles.full_name
  role: Role;      // Vem de user_profiles.role
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isLoading: boolean;
}
