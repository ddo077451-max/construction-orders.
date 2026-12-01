const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export async function apiFetch(path, options = {}, token) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = res.status !== 204 ? await res.json() : null;
  if (!res.ok) throw new Error(data?.error || 'Ошибка');
  return data;
}
