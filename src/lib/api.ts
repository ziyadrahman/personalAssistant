const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || '/api/v1';

const getAuthHeader = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Helper to normalize MongoDB _id to id and extract string ObjectIds for foreign references
const transformId = (item: any): any => {
  if (!item) return item;
  if (Array.isArray(item)) {
    return item.map(transformId);
  }
  if (typeof item === 'object') {
    const { _id, ...rest } = item;
    const transformed: any = {
      id: _id || item.id,
      ...rest
    };
    for (const key of Object.keys(transformed)) {
      if (['areaId', 'projectId', 'mainTaskId', 'subtaskId'].includes(key)) {
        if (typeof transformed[key] === 'object' && transformed[key] !== null) {
          transformed[key] = transformed[key]._id || transformed[key].id || String(transformed[key]);
        }
      } else if (typeof transformed[key] === 'object' && transformed[key] !== null) {
        transformed[key] = transformId(transformed[key]);
      }
    }
    return transformed;
  }
  return item;
};

async function request(endpoint: string, options: RequestInit = {}, isRetry = false): Promise<any> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...((options.headers as Record<string, string>) || {})
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  if (response.status === 401 && !endpoint.startsWith('/auth/') && !isRetry) {
    localStorage.removeItem('token');
    await api.auth.ensureAuth();
    return request(endpoint, options, true);
  }

  const json = await response.json();

  if (!response.ok || !json.success) {
    const errorMessage = json?.error?.message || json?.message || 'API request failed';
    throw new Error(errorMessage);
  }

  return transformId(json.data);
}

export const api = {
  auth: {
    login: async (email: string, password: string) => {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (data?.token) {
        localStorage.setItem('token', data.token);
      }
      return data;
    },
    register: async (name: string, email: string, password: string) => {
      const data = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password })
      });
      if (data?.token) {
        localStorage.setItem('token', data.token);
      }
      return data;
    },
    ensureAuth: async () => {
      const token = localStorage.getItem('token');
      if (token) return token;

      try {
        const data = await api.auth.login('alex@example.com', 'password123');
        return data?.token || null;
      } catch (err) {
        try {
          const data = await api.auth.register('Alex Sterling', 'alex@example.com', 'password123');
          return data?.token || null;
        } catch (regErr) {
          console.warn('Failed to auto register/login:', regErr);
          return null;
        }
      }
    }
  },
  areas: {
    getAll: () => request('/areas'),
    create: (data: { name: string; color?: string }) =>
      request('/areas', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<{ name: string; color: string }>) =>
      request(`/areas/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request(`/areas/${id}`, { method: 'DELETE' })
  },
  projects: {
    getAll: (areaId?: string) =>
      request(areaId ? `/projects?areaId=${areaId}` : '/projects'),
    create: (data: { areaId: string; name: string }) =>
      request('/projects', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<{ areaId: string; name: string }>) =>
      request(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request(`/projects/${id}`, { method: 'DELETE' })
  },
  mainTasks: {
    getAll: (projectId?: string) =>
      request(projectId ? `/main-tasks?projectId=${projectId}` : '/main-tasks'),
    create: (data: { projectId: string; name: string }) =>
      request('/main-tasks', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<{ projectId: string; name: string }>) =>
      request(`/main-tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request(`/main-tasks/${id}`, { method: 'DELETE' })
  },
  subtasks: {
    getAll: (params?: Record<string, any>) => {
      const query = params ? '?' + new URLSearchParams(params).toString() : '';
      return request(`/subtasks${query}`);
    },
    create: (data: any) =>
      request('/subtasks', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) =>
      request(`/subtasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request(`/subtasks/${id}`, { method: 'DELETE' })
  },
  dailyPlans: {
    get: (date?: string) =>
      request(date ? `/daily-plans?date=${date}` : '/daily-plans'),
    save: (data: any) =>
      request('/daily-plans', { method: 'POST', body: JSON.stringify(data) }),
    update: (date: string, data: any) =>
      request(`/daily-plans/${date}`, { method: 'PATCH', body: JSON.stringify(data) })
  },
  workSessions: {
    getAll: (params?: Record<string, any>) => {
      const query = params ? '?' + new URLSearchParams(params).toString() : '';
      return request(`/work-sessions${query}`);
    },
    create: (data: any) =>
      request('/work-sessions', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) =>
      request(`/work-sessions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request(`/work-sessions/${id}`, { method: 'DELETE' })
  },
  parkingLot: {
    getAll: (status?: string) =>
      request(status ? `/parking-lot?status=${status}` : '/parking-lot'),
    create: (data: { title: string; note?: string; status?: string }) =>
      request('/parking-lot', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) =>
      request(`/parking-lot/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request(`/parking-lot/${id}`, { method: 'DELETE' })
  },
  settings: {
    get: () => request('/settings'),
    update: (data: any) =>
      request('/settings', { method: 'PATCH', body: JSON.stringify(data) })
  },
  timer: {
    recordEvent: (data: {
      subtaskId: string;
      eventType: 'START' | 'PAUSE' | 'RESUME' | 'FINISH' | 'SKIP';
      accumulatedMs?: number;
      segmentStart?: number | null;
      firstStartedAt?: number | null;
      notes?: string;
      sessionMeta?: Record<string, any>;
    }) => request('/timer/event', { method: 'POST', body: JSON.stringify(data) }),
    getEvents: (subtaskId?: string) => request(subtaskId ? `/timer/events?subtaskId=${subtaskId}` : '/timer/events')
  },
  ai: {
    getDailyAdvisor: (date?: string) =>
      request('/ai/daily-advisor', {
        method: 'POST',
        body: JSON.stringify({ date })
      })
  },
  push: {
    getVapidPublicKey: () => request('/push/vapid-public-key'),
    subscribe: (subscription: any) =>
      request('/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({ subscription })
      }),
    sendTest: () =>
      request('/push/send-test', {
        method: 'POST'
      }),
    triggerCheck: () =>
      request('/push/trigger-check', {
        method: 'POST'
      })
  },
  remoteJobs: {
    getAll: async (params?: { count?: number; geo?: string; industry?: string; tag?: string }) => {
      const query = params ? '?' + new URLSearchParams(params as any).toString() : '';
      try {
        return await request(`/remote-jobs${query}`);
      } catch (backendErr) {
        console.warn('Backend proxy fetch failed, falling back to direct Jobicy API:', backendErr);
        const directRes = await fetch(`https://jobicy.com/api/v2/remote-jobs${query}`);
        if (!directRes.ok) {
          throw new Error(`Jobicy API error: ${directRes.status}`);
        }
        return await directRes.json();
      }
    }
  }
};
