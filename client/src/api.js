async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  if (options.raw) return res;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
  return data;
}

export const auth = {
  login: (username, password) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
};

export const profiles = {
  list: () => request('/api/profiles'),
  get: (id) => request(`/api/profiles/${id}`),
  create: (data) => request('/api/profiles', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) =>
    request(`/api/profiles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => request(`/api/profiles/${id}`, { method: 'DELETE' }),
  runs: (id) => request(`/api/profiles/${id}/runs`),
};

export const images = {
  upload: (file) => {
    const form = new FormData();
    form.append('image', file);
    return request('/api/images/upload', {
      method: 'POST',
      headers: {},
      body: form,
    });
  },
  history: () => request('/api/images/history'),
  fileUrl: (filename) => `/api/images/file/${filename}`,
  outputUrl: (filename, subfolder = '', type = 'output') =>
    `/api/images/output?filename=${encodeURIComponent(filename)}&subfolder=${encodeURIComponent(subfolder)}&type=${type}`,
};

export const generate = {
  run: (data) => request('/api/generate', { method: 'POST', body: JSON.stringify(data) }),
};

export const user = {
  lastInput: () => request('/api/user/last-input'),
};

export const admin = {
  allOutputs: () => request('/api/admin/all-outputs'),
};
