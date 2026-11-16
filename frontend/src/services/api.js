import { localSimulation } from './simulation.js';
let refreshing;
const csrf = () => document.cookie.split(';').map(s => s.trim()).find(s => s.startsWith('cpc_csrf='))?.slice(9) || '';
async function request(path, {
  body,
  ...options
} = {}) {
  const mutating = options.method && !['GET', 'HEAD'].includes(options.method);
  return fetch('/api' + path, {
    credentials: 'include',
    ...options,
    headers: {
      ...(mutating || body ? {
        'Content-Type': 'application/json',
        'X-CPC-Client': 'web',
        'X-CSRF-Token': csrf()
      } : {}),
      ...options.headers
    },
    body: body !== undefined ? JSON.stringify(body) : mutating ? '{}' : undefined
  });
}
async function renew() {
  const run = async () => {
    const r = await request('/auth/refresh', {
      method: 'POST'
    });
    if (!r.ok) {
      if (r.status === 401) {
        localSimulation().syncUser(null);
        window.dispatchEvent(new Event('cpc-auth-expired'));
      }
      const data = await r.json().catch(() => ({}));
      throw Object.assign(new Error(data.error || 'No se pudo renovar la sesión. Intenta nuevamente.'), {
        status: r.status
      });
    }
  };
  if (navigator.locks?.request) return navigator.locks.request('cpc-token-refresh', run);
  return run();
}
export async function api(path, options = {}) {
  const simulation = localSimulation();
  if (!path.startsWith('/auth/')) return simulation.request(path, options);
  // La reserva es ficticia; este botón solo registra una cuenta real normal.
  const guestClaim = path === '/auth/claim';
  if (guestClaim) {
    options = {
      ...options,
      body: simulation.guestRegistration(options.body?.password)
    };
    path = '/auth/register';
  }
  let res = await request(path, options),
    data = await res.json().catch(() => ({
      error: 'Respuesta del servidor inválida.'
    }));
  if (res.status === 401 && data.code === 'ACCESS_EXPIRED' && path !== '/auth/refresh') {
    refreshing ||= renew().finally(() => {
      refreshing = null;
    });
    await refreshing;
    res = await request(path, options);
    data = await res.json().catch(() => ({
      error: 'Respuesta inválida.'
    }));
  }
  if (res.status === 401 && data.code === 'AUTH_REQUIRED') {
    window.dispatchEvent(new Event('cpc-auth-expired'));
  }
  if (!res.ok) throw Object.assign(new Error(data.error || 'No se pudo completar la solicitud.'), {
    status: res.status,
    code: data.code
  });
  if (['/auth/me', '/auth/register', '/auth/login'].includes(path)) simulation.syncUser(data);
  if (path === '/auth/logout') simulation.syncUser(null);
  if (guestClaim) simulation.attachGuest(data);
  return data;
}
