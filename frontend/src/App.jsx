import { useEffect, useState } from 'react';
import { apiFetch } from './api';

const STATUSES = ['Новый', 'В работе', 'Ожидает материалы', 'Завершён'];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [error, setError] = useState('');

  async function login(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      localStorage.setItem('token', data.token);
      setToken(data.token);
    } catch (err) {
      setError(err.message);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    setToken(null);
  }

  if (!token) {
    return (
      <form onSubmit={login} className="max-w-sm mx-auto mt-20 space-y-3 p-6 bg-white rounded shadow">
        <h1 className="text-2xl font-bold">Вход</h1>
        <input name="email" placeholder="Email" className="border p-2 w-full" />
        <input name="password" type="password" placeholder="Пароль" className="border p-2 w-full" />
        <button className="bg-blue-600 text-white px-4 py-2 w-full rounded">Войти</button>
        {error && <p className="text-red-600">{error}</p>}
      </form>
    );
  }

  return <OrdersPage token={token} onLogout={logout} />;
}

function OrdersPage({ token, onLogout }) {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    try {
      const q = new URLSearchParams({ page, limit: 10, ...(status && { status }) });
      const data = await apiFetch(`/api/orders?${q}`, {}, token);
      setOrders(data.items);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeStatus(id, newStatus) {
    try {
      await apiFetch(
        `/api/orders/${id}/status`,
        { method: 'PATCH', body: JSON.stringify({ status: newStatus }) },
        token
      );
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  // Загружаем список при входе и при смене страницы
  useEffect(() => {
    load();
  }, [page]);

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Заказы</h1>
        <button onClick={onLogout} className="text-sm underline">Выйти</button>
      </div>

      <div className="flex gap-2 mb-4">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="border p-2">
          <option value="">Все статусы</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button onClick={() => { setPage(1); load(); }} className="border px-3 py-2 bg-white">
          Применить
        </button>
      </div>

      {error && <p className="text-red-600 mb-2">{error}</p>}

      <table className="w-full border text-left bg-white">
        <thead>
          <tr className="bg-gray-100">
            <th className="p-2">Номер</th>
            <th className="p-2">Название</th>
            <th className="p-2">Адрес</th>
            <th className="p-2">Статус</th>
            <th className="p-2">Изменить</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-t">
              <td className="p-2">{o.number}</td>
              <td className="p-2">{o.title}</td>
              <td className="p-2">{o.object_address}</td>
              <td className="p-2">{o.status}</td>
              <td className="p-2">
                <select
                  defaultValue=""
                  onChange={(e) => e.target.value && changeStatus(o.id, e.target.value)}
                  className="border p-1"
                >
                  <option value="">—</option>
                  {STATUSES.filter((s) => s !== o.status).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 flex items-center gap-2">
        <button disabled={page === 1} onClick={() => setPage(page - 1)} className="border px-3 py-1 bg-white">
          ←
        </button>
        <span>Страница {page}</span>
        <button onClick={() => setPage(page + 1)} className="border px-3 py-1 bg-white">
          →
        </button>
      </div>
    </div>
  );
}
