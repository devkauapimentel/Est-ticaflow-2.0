import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuthContextType, User, Role } from '../types';
import { supabase } from '../lib/supabase';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Função auxiliar para buscar o perfil (Role e Nome)
  const fetchUserProfile = async (userId: string, email?: string) => {
    try {
      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('role, full_name')
        .eq('id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Erro ao buscar perfil:', error);
      }

      const userData: User = {
        id: userId,
        email: email,
        name: profile?.full_name || email?.split('@')[0] || 'Usuário',
        role: (profile?.role as Role) || 'receptionist'
      };

      setUser(userData);
    } catch (err) {
      console.error('Erro no fetchUserProfile:', err);
      // Fallback para usuário básico em caso de erro no banco
      setUser({
        id: userId,
        email: email,
        name: email?.split('@')[0] || 'Usuário',
        role: 'receptionist'
      });
    }
  };

  useEffect(() => {
    // 1. Verificar sessão atual ao carregar
    const initializeAuth = async () => {
      try {
        // Limpeza de legado (opcional)
        const legacyUser = localStorage.getItem('estetica_user');
        if (legacyUser && !legacyUser.includes('sb-')) {
           localStorage.removeItem('estetica_user');
        }

        // Tenta obter a sessão. Se o token for inválido (Erro 400), isso joga um erro ou retorna error.
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) throw error;

        if (session?.user) {
          await fetchUserProfile(session.user.id, session.user.email);
        }
      } catch (error: any) {
        // FIX: Tratamento específico para erros de abortamento (comum em StrictMode ou rede instável)
        // Se a operação foi abortada, não devemos deslogar o usuário, apenas parar o loading.
        if (error?.message?.includes('aborted') || error?.name === 'AbortError') {
           console.warn("Inicialização da Auth abortada (timeout/rede). Ignorando logout forçado.");
           setIsLoading(false);
           return;
        }

        console.error("Erro crítico na inicialização da auth (Token Inválido):", error);
        
        // BLINDAGEM CONTRA LOOP INFINITO:
        // Se deu erro ao pegar a sessão (ex: token corrompido/expirado),
        // forçamos o SignOut para limpar o localStorage e permitir novo login.
        await supabase.auth.signOut().catch(() => {});
        setUser(null);
      } finally {
        // CRUCIAL: Libera a tela de carregamento independente do sucesso ou falha
        setIsLoading(false);
      }
    };

    initializeAuth();

    // 2. Escutar mudanças de autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Evita setar loading se for apenas uma atualização de token silenciosa
      if (event === 'TOKEN_REFRESHED') return;

      try {
        if (event === 'SIGNED_IN' && session?.user) {
          await fetchUserProfile(session.user.id, session.user.email);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
        }
      } catch (error) {
        console.error("Erro no fluxo de AuthChange:", error);
      } finally {
        // Garante que o loading seja removido em qualquer transição de estado
        setIsLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const login = async (emailOrUsername: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailOrUsername,
        password: password,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err) {
      return { success: false, error: 'Erro inesperado ao tentar entrar.' };
    }
  };

  const logout = async () => {
    // TAREFA 1: Limpeza Local Imediata (Otimista) antes da rede
    // Isso garante que a UI reaja instantaneamente e não fique presa
    setUser(null);
    localStorage.clear(); // Limpa todos os itens (tokens, cache de settings, notices)

    try {
      // Tenta avisar o servidor, mas não bloqueia se falhar (Fire-and-forget)
      await supabase.auth.signOut();
    } catch (error) {
      console.warn("Logout server error handled (ignored for UX)", error);
    } finally {
      // TAREFA 2: Hard Reload para limpar memória do React e garantir estado limpo
      window.location.href = '/';
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};