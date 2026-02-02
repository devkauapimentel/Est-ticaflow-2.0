import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Button, Input } from './UI';
import { Sparkles, Lock, AlertTriangle } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // Regra de Negócio: Login Facilitado
      // Se não tiver '@', assume que é o nome de usuário do domínio da clínica
      const emailToUse = username.includes('@') 
        ? username 
        : `${username}@cuidadoscpele.com`.toLowerCase().trim();

      const result = await login(emailToUse, password);
      
      if (!result.success) {
        if (result.error?.includes('Invalid login')) {
           setError('Usuário ou senha incorretos.');
        } else {
           setError(result.error || 'Erro ao conectar.');
        }
      }
    } catch (err) {
      setError('Erro crítico ao tentar entrar.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white max-w-sm w-full rounded-3xl shadow-2xl shadow-rose-100 p-8 animate-fade-in border border-white">
        
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-rose-50 rounded-full text-rose-500 mb-4">
            <Sparkles size={24} />
          </div>
          <h1 className="text-2xl font-bold text-graphite tracking-tight">Estética<span className="text-rose-500">Flow</span></h1>
          <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase mt-1">Acesso Restrito</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input 
            label="Usuário ou E-mail" 
            placeholder="Ex: renata"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={error ? 'border-red-300' : ''}
          />
          
          <Input 
            label="Senha" 
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={error ? 'border-red-300' : ''}
          />

          {error && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs font-medium text-center flex items-center justify-center gap-2 animate-pulse">
              <AlertTriangle size={14} /> {error}
            </div>
          )}

          <Button fullWidth disabled={isLoading} className="mt-4">
            {isLoading ? 'Autenticando...' : 'Acessar Sistema'}
          </Button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
          <p className="text-[10px] text-gray-400">
            &copy; 2026 EstéticaFlow Ultra. Acesso exclusivo para equipe autorizada.
          </p>
        </div>
      </div>
    </div>
  );
};
