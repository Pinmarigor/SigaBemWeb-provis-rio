import { useState, type ReactNode, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from './AuthContext';
import type { User, LoginResponse } from '../../types/auth';

async function identity(token: string): Promise<User> {
  const response = await axios.get<User>('/sigabem/api/user', { headers: { Authorization: `Bearer ${token}` } });
  return response.data;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/Login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('token');
    if (!token || token === 'undefined') { setLoading(false); return; }
    identity(token).then(data => { if (active) setUser(data); }).catch(error => {
      if (!active) return;
      if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403)) localStorage.removeItem('token');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const invalid = () => handleLogout();
    window.addEventListener('session-invalid', invalid);
    return () => window.removeEventListener('session-invalid', invalid);
  }, [handleLogout]);

  const handleLogin = useCallback(async (cpf: string, password: string) => {
    let token: string;
    try {
      const response = await axios.post<LoginResponse>('/sigabem/api/login', { cpf, password });
      token = response.data.token;
      if (!token) throw new Error('Resposta de autenticação inválida.');
    } catch (error) {
      if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403 || error.response?.status === 400)) throw new Error('CPF ou senha inválidos.');
      throw new Error('Serviço de autenticação temporariamente indisponível.');
    }
    try {
      const data = await identity(token);
      localStorage.setItem('token', token);
      setUser(data);
      navigate('/Home', { replace: true });
    } catch (error) {
      if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403)) throw new Error('Sessão inválida. Faça login novamente.');
      throw new Error('Serviço de autenticação temporariamente indisponível.');
    }
  }, [navigate]);
  return <AuthContext.Provider value={{ user, loading, handleLogin, handleLogout }}>{children}</AuthContext.Provider>;
}
