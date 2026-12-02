export function authHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return token && token !== 'undefined' ? { Authorization: `Bearer ${token}` } : {};
}

export async function fastApiFetch(path: string, signal?: AbortSignal): Promise<Response> {
  const token = localStorage.getItem('token');
  if (!token || token === 'undefined') throw new Error('Sessão ausente. Faça login novamente.');
  let response: Response;
  try {
    response = await fetch(`${import.meta.env.BASE_URL}api/${path}`, { headers: authHeaders(), signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('Erro de rede ao acessar o serviço.');
  }
  if (response.status === 401) {
    if (localStorage.getItem('token') === token) window.dispatchEvent(new Event('session-invalid'));
    throw new Error('Sessão inválida. Faça login novamente.');
  }
  if (response.status === 403) throw new Error('Usuário sem permissão para acessar estes dados.');
  if (response.status === 503) throw new Error('Serviço temporariamente indisponível.');
  if (!response.ok) throw new Error(`Erro HTTP ${response.status}.`);
  return response;
}
