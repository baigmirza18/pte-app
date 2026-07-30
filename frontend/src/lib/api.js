const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

function getToken() {
  return localStorage.getItem('pte_token');
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, auth: false }),
  me: () => request('/auth/me'),

  taskTypes: () => request('/questions/meta/task-types', { auth: false }),
  counts: () => request('/questions/meta/counts', { auth: false }),
  listQuestions: (params) => request(`/questions?${new URLSearchParams(params)}`, { auth: false }),
  randomQuestion: (params) => request(`/questions/random?${new URLSearchParams(params)}`, { auth: false }),
  getQuestion: (id) => request(`/questions/${id}`, { auth: false }),

  submitAttempt: (payload) => request('/attempts', { method: 'POST', body: payload }),
  history: (params) => request(`/attempts?${new URLSearchParams(params)}`),
  summary: () => request('/attempts/summary'),
  insights: () => request('/attempts/insights'),
};

export { getToken, BASE_URL };
