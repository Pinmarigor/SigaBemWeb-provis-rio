import { useState, useEffect } from 'react';
import { fastApiFetch } from '../services/authenticatedFetch';
import type { DashboardStats } from '../types/dashboard';

export const useDashboardData = () => {
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const fetchData = async () => {
      try {
        const response = await fastApiFetch('dashboard', controller.signal);
        if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);
        const result: DashboardStats = await response.json();
        if (!controller.signal.aborted) setData(result);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? `Erro ao carregar dados do dashboard: ${err.message}` : 'Erro ao carregar dados do dashboard');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void fetchData();
    return () => controller.abort();
  }, []);
  return { data, loading, error };
};
