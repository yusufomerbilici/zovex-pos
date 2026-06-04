'use client';
import { useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:5001/api/auth/login', { username, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      const role = res.data.user.role;
      if (role === 'admin') router.replace('/admin');
      else if (role === 'waiter') router.replace('/waiter');
      else if (role === 'kitchen') router.replace('/kitchen');
      else router.replace('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Giriş yapılamadı. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900 p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          {!logoError ? (
            <img src="/images/logo.png" alt="Zovex" onError={() => setLogoError(true)}
              className="w-20 h-20 mx-auto mb-4 rounded-2xl shadow-lg shadow-zinc-300" />
          ) : (
            <div className="inline-flex items-center justify-center w-20 h-20 bg-zinc-900 rounded-2xl mb-4 shadow-lg shadow-zinc-300">
              <span className="text-3xl">🍽️</span>
            </div>
          )}
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Zovex POS</h1>
          <p className="text-slate-400 mt-1 text-sm">Restoran Yönetim Sistemi</p>
        </div>

        <div className="bg-white border border-slate-200 p-8 rounded-2xl shadow-2xl">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-600 p-3 rounded-xl mb-6 text-center text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-500 mb-2">Kullanıcı Adı</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-slate-100 border border-slate-300 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200 transition"
                placeholder="Kullanıcı adınızı girin"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-500 mb-2">Şifre</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-100 border border-slate-300 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200 transition"
                placeholder="••••••••"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-white font-bold py-3 px-4 rounded-xl transition duration-200 shadow-lg shadow-zinc-300 mt-2"
            >
              {loading ? 'Giriş yapılıyor...' : 'Sisteme Gir →'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-3 gap-2 text-center text-xs text-slate-400">
            <div>👔 Müdür<br/><span className="text-slate-400">Admin Paneli</span></div>
            <div>🧑‍💼 Garson<br/><span className="text-slate-400">Sipariş Al</span></div>
            <div>👨‍🍳 Mutfak<br/><span className="text-slate-400">Siparişler</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
