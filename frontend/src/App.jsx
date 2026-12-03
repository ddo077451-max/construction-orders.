import { useEffect, useState } from 'react';
import { apiFetch } from './api';

const STATUSES = ['Новый', 'В работе', 'Ожидает материалы', 'Завершён'];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(localStorage.getItem('role'));

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setToken(null);
    setRole(null);
  }

  if (!token) {
    return <AuthForm onAuth={(t, r) => { setToken(t); setRole(r); }} />;
  }
  return <OrdersPage token={token} role={role} onLogout={logout} />;
}

function AuthForm({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    const body = Object.fromEntries(new FormData(e.target).entries());
    try {
      if (mode === 'register') {
        await apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(body) });
        setMessage('Регистрация успешна, теперь войдите');
        setMode('login');
      } else {
        const data = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: body.email, password: body.password }),
        });
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', data.role);
        onAuth(data.token, data.role);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-sm mx-auto mt-20 space-y-3 p-6 bg-white rounded shadow">
      <h1 className="text-2xl font-bold">{mode === 'login' ? 'Вход' : 'Регистрация'}</h1>

      {mode === 'register' && (
        <input name="name" placeholder="Имя" required className="border p-2 w-full" />
      )}
      <input name="email" type="email" placeholder="Email" required className="border p-2 w-full" />
      <input name="password" type="password" placeholder="Пароль (минимум 6 символов)" required className="border p-2 w-full" />

      <button className="bg-blue-600 text-white px-4 py-2 w-full rounded">
        {mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
      </button>

      <button
        type="button"
        onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setMessage(''); }}
        className="border px-4 py-2 w-full rounded bg-white"
      >
        {mode === 'login' ? 'Регистрация' : 'Назад ко входу'}
      </button>

      {message && <p className="text-green-600">{message}</p>}
      {error && <p className="text-red-600">{error}</p>}
    </form>
  );
}

function CreateOrderForm({ token, onCreated }) {
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    const body = Object.fromEntries(new FormData(e.target).entries());
    if (!body.foreman_id) delete body.foreman_id;
    try {
      await apiFetch('/api/orders', { method: 'POST', body: JSON.stringify(body) }, token);
      setMessage('Заказ создан');
      e.target.reset();
      onCreated();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={submit} className="bg-white border p-4 mb-6 grid grid-cols-2 gap-2">
      <h2 className="col-span-2 font-bold">Новый заказ</h2>
      <input name="number" placeholder="Номер (например ORD-003)" required className="border p-2" />
      <input name="title" placeholder="Название" required className="border p-2" />
      <input name="object_address" placeholder="Адрес объекта" required className="border p-2" />
      <input name="foreman_id" type="number" placeholder="ID прораба (необязательно)" className="border p-2" />
      <button className="col-span-2 bg-blue-600 text-white px-4 py-2 rounded">Создать</button>
      {message && <p className="col-span-2 text-green-600">{message}</p>}
      {error && <p className="col-span-2 text-red-600">{error}</p>}
    </form>
  );
}

function OrdersPage({ token, role, onLogout }) {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const canCreate = role === 'manager' || role === 'admin';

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

  useEffect(() => {
    load();
  }, [page]);

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Заказы <span className="text-sm font-normal text-gray-500">({role})</span></h1>
        <button onClick={onLogout} className="text-sm underline">Выйти</button>
      </div>

      {canCreate && <CreateOrderForm token={token} onCreated={load} />}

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
